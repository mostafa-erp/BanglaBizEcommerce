const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

const uploadDirectory = path.join(
    __dirname,
    "..",
    "uploads",
    "products"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedExtensions = [
    ".jpg",
    ".jpeg",
    ".png",
    ".webp",
    ".gif"
];

const storage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, uploadDirectory);
    },

    filename: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        const safeName = `${Date.now()}-${require("crypto").randomUUID()}${extension}`;

        callback(null, safeName);
    }
});

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },

    fileFilter: (req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        const allowedMimeTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/gif"
        ];

        if (
            allowedExtensions.includes(extension) &&
            allowedMimeTypes.includes(file.mimetype)
        ) {
            return callback(null, true);
        }

        callback(new Error("Only JPG, PNG, WEBP, and GIF images are allowed."));
    }
});

// GET images for a product — existing API preserved
router.get("/:productId", async (req, res) => {
    try {
        const { productId } = req.params;

        const result = await pool.query(
            `
            SELECT
                image_id,
                product_id,
                image_url,
                alt_text,
                sort_order,
                is_primary,
                created_at
            FROM product_images
            WHERE product_id = $1
            ORDER BY sort_order, image_id
            `,
            [productId]
        );

        res.json({
            success: true,
            count: result.rows.length,
            images: result.rows
        });

    } catch (error) {
        console.error("Product Images API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load product images",
            error: error.message
        });
    }
});

// POST upload a product image — admin only
router.post(
    "/:productId",
    authenticateToken,
    requireAdmin,
    (req, res, next) => {
        upload.single("image")(req, res, (error) => {
            if (error) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            next();
        });
    },
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            const productId = Number(req.params.productId);

            if (!Number.isSafeInteger(productId) || productId <= 0) {
                if (req.file) {
                    fs.unlink(req.file.path, () => {});
                }

                return res.status(400).json({
                    success: false,
                    message: "Invalid product ID"
                });
            }

            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: "Please select an image file"
                });
            }

            const imageUrl = `/uploads/products/${req.file.filename}`;

            client = await pool.connect();

            await client.query("BEGIN");
            transactionStarted = true;

            const productResult = await client.query(
                "SELECT product_id FROM products WHERE product_id = $1",
                [productId]
            );

            if (productResult.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                fs.unlink(req.file.path, () => {});

                return res.status(404).json({
                    success: false,
                    message: "Product not found"
                });
            }

            await client.query(
                `
                UPDATE product_images
                SET is_primary = false
                WHERE product_id = $1
                `,
                [productId]
            );

            const imageResult = await client.query(
                `
                INSERT INTO product_images (
                    product_id,
                    image_url,
                    alt_text,
                    sort_order,
                    is_primary
                )
                VALUES ($1, $2, $3, 0, true)
                RETURNING
                    image_id,
                    product_id,
                    image_url,
                    alt_text,
                    sort_order,
                    is_primary,
                    created_at
                `,
                [
                    productId,
                    imageUrl,
                    req.body.alt_text || null
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(201).json({
                success: true,
                message: "Product image uploaded successfully",
                image: imageResult.rows[0]
            });

        } catch (error) {
            if (client && transactionStarted) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error("Image upload rollback error:", rollbackError.message);
                }
            }

            if (req.file) {
                fs.unlink(req.file.path, () => {});
            }

            console.error("Product image upload error:", error);

            return res.status(500).json({
                success: false,
                message: "Failed to upload product image"
            });

        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

module.exports = router;
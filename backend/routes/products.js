const express = require("express");
const router = express.Router();
const pool = require("../config/db");

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// GET /api/products - Load all active products
// ============================================================
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                p.product_id,
                p.category_id,
                c.category_name,
                c.category_slug,
                p.product_code,
                p.product_name,
                p.slug,
                p.sku,
                p.barcode,
                p.short_description,
                p.description,
                p.purchase_price,
                p.sale_price,
                p.discount_price,
                p.tax_rate,
                p.weight,
                p.stock_quantity,
                p.minimum_stock,
                p.is_featured,
                p.is_active,
                p.created_at,
                p.updated_at
            FROM products p
            LEFT JOIN categories c
                ON p.category_id = c.category_id
            WHERE p.is_active = TRUE
            ORDER BY p.product_id
        `);

        return res.json({
            success: true,
            count: result.rows.length,
            products: result.rows
        });
    } catch (error) {
        console.error("Products API error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load products"
        });
    }
});

// ============================================================
// POST /api/products - Create product and initial inventory
// ============================================================
router.post("/", async (req, res) => {
    const {
        category_id,
        product_code,
        product_name,
        slug,
        sku,
        barcode,
        short_description,
        description,
        purchase_price = 0,
        sale_price = 0,
        discount_price,
        tax_rate = 0,
        weight,
        length,
        width,
        height,
        stock_quantity = 0,
        minimum_stock = 0,
        is_featured = false,
        is_active = true,
        warehouse_id = 1
    } = req.body;

    // Required field validation
    if (
        category_id === undefined ||
        !String(product_code || "").trim() ||
        !String(product_name || "").trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Category, product code, and product name are required."
        });
    }

    // Convert and validate numeric fields
    const numericFields = {
        category_id,
        purchase_price,
        sale_price,
        tax_rate,
        stock_quantity,
        minimum_stock,
        warehouse_id
    };

    for (const [field, value] of Object.entries(numericFields)) {
        if (
            value === null ||
            value === "" ||
            !Number.isFinite(Number(value))
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid numeric value for ${field}.`
            });
        }
    }

    const optionalNumericFields = {
        discount_price,
        weight,
        length,
        width,
        height
    };

    for (const [field, value] of Object.entries(optionalNumericFields)) {
        if (
            value !== undefined &&
            value !== null &&
            value !== "" &&
            !Number.isFinite(Number(value))
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid numeric value for ${field}.`
            });
        }
    }

    if (
        Number(category_id) <= 0 ||
        Number(warehouse_id) <= 0 ||
        Number(purchase_price) < 0 ||
        Number(sale_price) < 0 ||
        Number(tax_rate) < 0 ||
        Number(stock_quantity) < 0 ||
        Number(minimum_stock) < 0
    ) {
        return res.status(400).json({
            success: false,
            message: "IDs must be positive and prices, tax, and stock cannot be negative."
        });
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // Confirm category exists
        const categoryResult = await client.query(
            `SELECT category_id
             FROM categories
             WHERE category_id = $1`,
            [Number(category_id)]
        );

        if (categoryResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "Selected category does not exist."
            });
        }

        // Confirm active warehouse exists
        const warehouseResult = await client.query(
            `SELECT warehouse_id
             FROM warehouses
             WHERE warehouse_id = $1
               AND is_active = TRUE`,
            [Number(warehouse_id)]
        );

        if (warehouseResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "Selected warehouse does not exist or is inactive."
            });
        }

        const productCode = String(product_code).trim();
        const productName = String(product_name).trim();
        const productSlug = String(
            slug || productName
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
        ).trim();

        if (!productSlug) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                success: false,
                message: "A valid product slug is required."
            });
        }

        // Create product
        const productResult = await client.query(
            `INSERT INTO products (
                category_id,
                product_code,
                product_name,
                slug,
                sku,
                barcode,
                short_description,
                description,
                purchase_price,
                sale_price,
                discount_price,
                tax_rate,
                weight,
                length,
                width,
                height,
                stock_quantity,
                minimum_stock,
                is_featured,
                is_active
            ) VALUES (
                $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
                $11, $12, $13, $14, $15, $16, $17, $18, $19, $20
            )
            RETURNING *`,
            [
                Number(category_id),
                productCode,
                productName,
                productSlug,
                sku || null,
                barcode || null,
                short_description || null,
                description || null,
                Number(purchase_price),
                Number(sale_price),
                discount_price === "" || discount_price == null
                    ? null : Number(discount_price),
                Number(tax_rate),
                weight === "" || weight == null ? null : Number(weight),
                length === "" || length == null ? null : Number(length),
                width === "" || width == null ? null : Number(width),
                height === "" || height == null ? null : Number(height),
                Number(stock_quantity),
                Number(minimum_stock),
                Boolean(is_featured),
                Boolean(is_active)
            ]
        );

        const product = productResult.rows[0];

        // Create initial stock for the selected warehouse.
        // variant_id is NULL for a product without variants.
        await client.query(
            `INSERT INTO inventory (
                warehouse_id,
                product_id,
                variant_id,
                quantity,
                reserved_quantity,
                reorder_level,
                average_cost
            ) VALUES ($1, $2, NULL, $3, 0, $4, $5)`,
            [
                Number(warehouse_id),
                product.product_id,
                Number(stock_quantity),
                Number(minimum_stock),
                Number(purchase_price)
            ]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            success: true,
            message: "Product created successfully.",
            product
        });
    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Create product API error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "A product with a duplicate code, SKU, slug, or other unique value already exists."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "A referenced category or warehouse does not exist."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to create product."
        });
    } finally {
        client.release();
    }
});

/* ============================================================
   PUT /api/products/:id - Update product details
   Does not change inventory quantity or product images.
============================================================ */
router.put("/:id", authenticateToken, requireAdmin, async (req, res) => {
    const productId = Number(req.params.id);

    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
            success: false,
            message: "Invalid product ID."
        });
    }

    const {
        category_id,
        product_code,
        product_name,
        slug,
        sku,
        barcode,
        short_description,
        description,
        purchase_price,
        sale_price,
        discount_price,
        tax_rate,
        weight,
        length,
        width,
        height,
        minimum_stock,
        is_featured,
        is_active
    } = req.body;

    if (
        category_id === undefined ||
        !String(product_code || "").trim() ||
        !String(product_name || "").trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Category, product code, and product name are required."
        });
    }

    const requiredNumericFields = {
        category_id,
        purchase_price,
        sale_price,
        tax_rate,
        minimum_stock
    };

    for (const [field, value] of Object.entries(requiredNumericFields)) {
        if (
            value === null ||
            value === "" ||
            !Number.isFinite(Number(value))
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid numeric value for ${field}.`
            });
        }
    }

    const optionalNumericFields = {
        discount_price,
        weight,
        length,
        width,
        height
    };

    for (const [field, value] of Object.entries(optionalNumericFields)) {
        if (
            value !== undefined &&
            value !== null &&
            value !== "" &&
            !Number.isFinite(Number(value))
        ) {
            return res.status(400).json({
                success: false,
                message: `Invalid numeric value for ${field}.`
            });
        }
    }

    if (
        Number(category_id) <= 0 ||
        Number(purchase_price) < 0 ||
        Number(sale_price) < 0 ||
        Number(tax_rate) < 0 ||
        Number(minimum_stock) < 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Category ID must be positive; prices, tax, and minimum stock cannot be negative."
        });
    }

    try {
        const categoryResult = await pool.query(
            `SELECT category_id
             FROM categories
             WHERE category_id = $1`,
            [Number(category_id)]
        );

        if (categoryResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Selected category does not exist."
            });
        }

        const productName = String(product_name).trim();

        const productSlug = String(
            slug ||
            productName
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")
        ).trim();

        if (!productSlug) {
            return res.status(400).json({
                success: false,
                message: "A valid product slug is required."
            });
        }

        const result = await pool.query(
            `UPDATE products
             SET
                category_id = $1,
                product_code = $2,
                product_name = $3,
                slug = $4,
                sku = $5,
                barcode = $6,
                short_description = $7,
                description = $8,
                purchase_price = $9,
                sale_price = $10,
                discount_price = $11,
                tax_rate = $12,
                weight = $13,
                length = COALESCE($14, length),
                width = COALESCE($15, width),
                height = COALESCE($16, height),
                minimum_stock = $17,
                is_featured = $18,
                is_active = $19,
                updated_at = CURRENT_TIMESTAMP
             WHERE product_id = $20
             RETURNING *`,
            [
                Number(category_id),
                String(product_code).trim(),
                productName,
                productSlug,
                sku || null,
                barcode || null,
                short_description || null,
                description || null,
                Number(purchase_price),
                Number(sale_price),
                discount_price === "" || discount_price == null
                    ? null : Number(discount_price),
                Number(tax_rate),
                weight === "" || weight == null ? null : Number(weight),
                length === "" || length == null ? null : Number(length),
                width === "" || width == null ? null : Number(width),
                height === "" || height == null ? null : Number(height),
                Number(minimum_stock),
                is_featured === undefined ? false : Boolean(is_featured),
                is_active === undefined ? true : Boolean(is_active),
                productId
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found."
            });
        }

        return res.json({
            success: true,
            message: "Product updated successfully.",
            product: result.rows[0]
        });
    } catch (error) {
        console.error("Update product API error:", error);

        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "A product with a duplicate code, SKU, slug, or other unique value already exists."
            });
        }

        if (error.code === "23503") {
            return res.status(400).json({
                success: false,
                message: "A referenced category does not exist."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to update product."
        });
    }
});

module.exports = router;

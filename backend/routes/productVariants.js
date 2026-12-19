const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// GET variants for a product
router.get("/:productId", async (req, res) => {
    try {
        const { productId } = req.params;

        const result = await pool.query(
            `
            SELECT
                variant_id,
                product_id,
                variant_name,
                sku,
                barcode,
                additional_price,
                stock_quantity,
                is_active,
                created_at,
                updated_at
            FROM product_variants
            WHERE product_id = $1
              AND is_active = TRUE
            ORDER BY variant_id
            `,
            [productId]
        );

        res.json({
            success: true,
            count: result.rows.length,
            variants: result.rows
        });

    } catch (error) {
        console.error("Product Variants API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load product variants",
            error: error.message
        });
    }
});

module.exports = router;
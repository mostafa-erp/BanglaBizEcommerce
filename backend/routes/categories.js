const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// GET all active categories
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                category_id,
                parent_category_id,
                category_name,
                category_slug,
                description,
                image_url,
                sort_order,
                is_active,
                created_at,
                updated_at
            FROM categories
            WHERE is_active = TRUE
            ORDER BY sort_order, category_name
        `);

        res.json({
            success: true,
            count: result.rows.length,
            categories: result.rows
        });

    } catch (error) {
        console.error("Categories API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load categories",
            error: error.message
        });
    }
});

module.exports = router;
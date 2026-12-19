const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// GET all active shipping methods
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                shipping_method_id,
                method_name,
                description,
                base_charge,
                estimated_days,
                is_active,
                created_at,
                updated_at
            FROM shipping_methods
            WHERE is_active = TRUE
            ORDER BY shipping_method_id
        `);

        res.json({
            success: true,
            count: result.rows.length,
            shipping_methods: result.rows
        });

    } catch (error) {
        console.error("Shipping Methods API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load shipping methods",
            error: error.message
        });
    }
});

module.exports = router;
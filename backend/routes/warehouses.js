const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/", function (req, res) {
    pool.query("SELECT warehouse_id, warehouse_code, warehouse_name, address, city, district, is_default, is_active FROM warehouses WHERE is_active = TRUE ORDER BY warehouse_id")
        .then(function (result) {
            res.json({
                success: true,
                count: result.rows.length,
                warehouses: result.rows
            });
        })
        .catch(function (error) {
            console.error("Warehouses API error:", error);
            res.status(500).json({
                success: false,
                message: "Failed to load warehouses",
                error: error.message
            });
        });
});

module.exports = router;

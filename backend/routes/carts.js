const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// GET active cart for a customer
router.get("/customer/:customerId", async (req, res) => {
    try {
        const { customerId } = req.params;

        const result = await pool.query(
            `
            SELECT
                cart_id,
                customer_id,
                status,
                created_at,
                updated_at
            FROM carts
            WHERE customer_id = $1
              AND status = 'ACTIVE'
            ORDER BY cart_id DESC
            LIMIT 1
            `,
            [customerId]
        );

        res.json({
            success: true,
            count: result.rows.length,
            cart: result.rows[0] || null
        });

    } catch (error) {
        console.error("Cart API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load cart",
            error: error.message
        });
    }
});


// CREATE OR REUSE ACTIVE CART
router.post("/", async (req, res) => {
    try {
        const { customer_id } = req.body;

        if (!customer_id) {
            return res.status(400).json({
                success: false,
                message: "customer_id is required"
            });
        }

        // Check for existing ACTIVE cart
        const existingCart = await pool.query(
            `
            SELECT
                cart_id,
                customer_id,
                status,
                created_at,
                updated_at
            FROM carts
            WHERE customer_id = $1
              AND status = 'ACTIVE'
            ORDER BY cart_id DESC
            LIMIT 1
            `,
            [customer_id]
        );

        // Reuse existing cart
        if (existingCart.rows.length > 0) {
            return res.json({
                success: true,
                message: "Existing active cart found",
                cart: existingCart.rows[0]
            });
        }

        // Create new cart
        const result = await pool.query(
            `
            INSERT INTO carts (
                customer_id,
                status
            )
            VALUES ($1, 'ACTIVE')
            RETURNING
                cart_id,
                customer_id,
                status,
                created_at,
                updated_at
            `,
            [customer_id]
        );

        res.status(201).json({
            success: true,
            message: "Cart created successfully",
            cart: result.rows[0]
        });

    } catch (error) {
        console.error("Create Cart API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create cart",
            error: error.message
        });
    }
});


module.exports = router;

const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const router = express.Router();

// ============================================================
// POST /api/auth/login
// ============================================================
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        // ----------------------------------------------------
        // Validation
        // ----------------------------------------------------
        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: "Username and password are required"
            });
        }

        // ----------------------------------------------------
        // Get User + Customer Information
        // ----------------------------------------------------
        const result = await pool.query(
            `
            SELECT
                u.user_id,
                u.username,
                u.password_hash,
                u.full_name,
                u.email,
                u.phone,
                u.customer_id,
                u.role,
                u.is_active,
                c.customer_code,
                c.customer_name
            FROM users u
            LEFT JOIN customers c
                ON c.customer_id = u.customer_id
            WHERE u.username = $1
            LIMIT 1
            `,
            [username]
        );

        // ----------------------------------------------------
        // User not found
        // ----------------------------------------------------
        if (result.rows.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        const user = result.rows[0];

        // ----------------------------------------------------
        // Check Active Status
        // ----------------------------------------------------
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: "User account is inactive"
            });
        }

        // ----------------------------------------------------
        // Verify Password
        // ----------------------------------------------------
        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid username or password"
            });
        }

        // ----------------------------------------------------
        // Create JWT Token
        // ----------------------------------------------------
        const token = jwt.sign(
            {
                user_id: user.user_id,
                username: user.username,
                customer_id: user.customer_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1d"
            }
        );

        // ----------------------------------------------------
        // Successful Login
        // ----------------------------------------------------
        return res.json({
            success: true,
            message: "Login successful",
            token,
            user: {
                user_id: user.user_id,
                username: user.username,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone,
                customer_id: user.customer_id || null,
                customer_code: user.customer_code || null,
                customer_name: user.customer_name || null,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message
        });
    }
});

module.exports = router;

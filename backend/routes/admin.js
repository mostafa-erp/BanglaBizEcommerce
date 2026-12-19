
const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../config/db");

const router = express.Router();

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// ADMIN TEST - PRESERVED
// ============================================================
router.get(
    "/test",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            res.json({
                success: true,
                message: "Admin access granted",
                user: req.user
            });
        } catch (error) {
            console.error("Admin Test Error:", error);

            res.status(500).json({
                success: false,
                message: "Server error"
            });
        }
    }
);

// ============================================================
// LIST USERS - ADMIN ONLY
// Password hashes are never returned.
// ============================================================
router.get(
    "/users",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT
                    user_id,
                    username,
                    full_name,
                    email,
                    phone,
                    role,
                    customer_id,
                    is_active,
                    created_at
                FROM users
                ORDER BY user_id DESC
            `);

            res.json({
                success: true,
                count: result.rows.length,
                users: result.rows
            });
        } catch (error) {
            console.error("Admin List Users Error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to load users."
            });
        }
    }
);

// ============================================================
// ADD USER - ADMIN ONLY
// ============================================================

router.post(
    "/users",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        let client;
        let transactionStarted = false;

        try {
            const {
                username,
                password,
                full_name,
                email,
                phone,
                role
            } = req.body;

            if (
                typeof username !== "string" ||
                !username.trim() ||
                typeof password !== "string" ||
                password.length < 8 ||
                typeof full_name !== "string" ||
                !full_name.trim()
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Username, full name, and a password of at least 8 characters are required."
                });
            }

            const normalizedUsername = username.trim();
            const normalizedFullName = full_name.trim();

            const normalizedEmail =
                typeof email === "string" && email.trim()
                    ? email.trim()
                    : null;

            const normalizedPhone =
                typeof phone === "string" && phone.trim()
                    ? phone.trim()
                    : null;

            const normalizedRole =
                typeof role === "string"
                    ? role.trim().toUpperCase()
                    : "CUSTOMER";

            if (!["ADMIN", "CUSTOMER"].includes(normalizedRole)) {
                return res.status(400).json({
                    success: false,
                    message: "Role must be ADMIN or CUSTOMER."
                });
            }

            const passwordHash = await bcrypt.hash(password, 12);

            client = await pool.connect();

            await client.query("BEGIN");
            transactionStarted = true;

            const existingUser = await client.query(
                `SELECT user_id
                 FROM users
                 WHERE LOWER(username) = LOWER($1)`,
                [normalizedUsername]
            );

            if (existingUser.rows.length > 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(409).json({
                    success: false,
                    message: "Username already exists."
                });
            }

            let customerId = null;

            if (normalizedRole === "CUSTOMER") {
                const customerCode = `CUS-${Date.now()}`;

                const customerResult = await client.query(
                    `INSERT INTO customers (
                        customer_code,
                        customer_name,
                        email,
                        phone,
                        mobile,
                        is_active,
                        created_at
                    )
                    VALUES ($1, $2, $3, $4, $4, TRUE, CURRENT_TIMESTAMP)
                    RETURNING customer_id`,
                    [
                        customerCode,
                        normalizedFullName,
                        normalizedEmail,
                        normalizedPhone
                    ]
                );

                customerId = customerResult.rows[0].customer_id;
            }

            const result = await client.query(
                `INSERT INTO users (
                    username,
                    password_hash,
                    full_name,
                    email,
                    phone,
                    role,
                    customer_id,
                    is_active
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE)
                RETURNING
                    user_id,
                    username,
                    full_name,
                    email,
                    phone,
                    role,
                    customer_id,
                    is_active,
                    created_at`,
                [
                    normalizedUsername,
                    passwordHash,
                    normalizedFullName,
                    normalizedEmail,
                    normalizedPhone,
                    normalizedRole,
                    customerId
                ]
            );

            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(201).json({
                success: true,
                message:
                    normalizedRole === "CUSTOMER"
                        ? "User and customer account created successfully."
                        : "Admin user created successfully.",
                user: result.rows[0]
            });
        } catch (error) {
            if (client && transactionStarted) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error("User creation rollback error:", rollbackError);
                }
            }

            console.error("Admin Add User Error:", error);

            if (error.code === "23505") {
                return res.status(409).json({
                    success: false,
                    message:
                        "Username or customer code already exists. Please retry."
                });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to create user. Check the backend log."
            });
        } finally {
            if (client) {
                client.release();
            }
        }
    }
);

module.exports = router;

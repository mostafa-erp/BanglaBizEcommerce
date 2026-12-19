const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// GET all payments
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                payment_id,
                order_id,
                payment_no,
                payment_date,
                payment_method,
                payment_status,
                transaction_id,
                amount,
                currency,
                gateway_name,
                gateway_response,
                remarks,
                created_at,
                updated_at
            FROM payments
            ORDER BY payment_id DESC
        `);

        res.json({
            success: true,
            count: result.rows.length,
            payments: result.rows
        });

    } catch (error) {
        console.error("Payments API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load payments",
            error: error.message
        });
    }
});

const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");
// CREATE PAYMENT
router.post(
    "/",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            order_id,
            payment_method,
            amount,
            payment_verified,
            transaction_id = null,
            gateway_name = null,
            gateway_response = null,
            remarks = null
        } = req.body;

        if (!order_id || !payment_method || !amount) {
            return res.status(400).json({
                success: false,
                message: "order_id, payment_method and amount are required"
            });
        }
       if (payment_verified !== true) {
           return res.status(400).json({
                 success: false,
                 message: "Payment must be confirmed as received or verified before recording."
             });
        }
        const paymentAmount = Number(amount);

        if (paymentAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Payment amount must be greater than 0"
            });
        }

        await client.query("BEGIN");

        // Get order
        const orderResult = await client.query(
            `
            SELECT
                order_id,
                order_no,
                total_amount,
                paid_amount,
                due_amount,
                payment_status
            FROM orders
            WHERE order_id = $1
            FOR UPDATE
            `,
            [order_id]
        );

        if (orderResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        const order = orderResult.rows[0];

        const dueAmount = Number(order.due_amount);

        if (paymentAmount > dueAmount) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: `Payment cannot exceed due amount of ${dueAmount}`
            });
        }

        const newPaidAmount =
            Number(order.paid_amount) + paymentAmount;

        const newDueAmount =
            Number(order.total_amount) - newPaidAmount;

        let newPaymentStatus = "PARTIAL";

        if (newDueAmount <= 0) {
            newPaymentStatus = "PAID";
        }

        // Generate payment number
        const paymentNo = `PAY-${Date.now()}`;

        // Create payment
        const paymentResult = await client.query(
            `
            INSERT INTO payments (
                order_id,
                payment_no,
                payment_date,
                payment_method,
                payment_status,
                transaction_id,
                amount,
                currency,
                gateway_name,
                gateway_response,
                remarks
            )
            VALUES (
                $1,
                $2,
                CURRENT_TIMESTAMP,
                $3,
                $9,
                $4,
                $5,
                'BDT',
                $6,
                $7,
                $8
            )
            RETURNING
                payment_id,
                order_id,
                payment_no,
                payment_date,
                payment_method,
                payment_status,
                transaction_id,
                amount,
                currency,
                gateway_name,
                remarks,
                created_at
            `,
            [
                order_id,
                paymentNo,
                payment_method,
                transaction_id,
                paymentAmount,
                gateway_name,
                gateway_response,
                remarks,
                "SUCCESS"
             ]
        );

        // Update order payment information
        await client.query(
            `
            UPDATE orders
            SET
                paid_amount = $1,
                due_amount = $2,
                payment_status = $3,
                updated_at = CURRENT_TIMESTAMP
            WHERE order_id = $4
            `,
            [
                newPaidAmount,
                newDueAmount,
                newPaymentStatus,
                order_id
            ]
        );

        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Payment created successfully",
            payment: paymentResult.rows[0],
            order_payment: {
                order_id: order_id,
                total_amount: Number(order.total_amount),
                paid_amount: newPaidAmount,
                due_amount: newDueAmount,
                payment_status: newPaymentStatus
            }
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Create Payment API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create payment",
            error: error.message
        });

    } finally {
        client.release();
    }
});


module.exports = router;
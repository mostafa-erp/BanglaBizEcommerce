const express = require("express");
const router = express.Router();

const pool = require("../config/db");


// ============================================================
// GET ALL ORDERS
// ============================================================
router.get("/", async (req, res) => {
    try {

        // Synchronize delivered shipments with order status
        await pool.query(
            "UPDATE orders SET order_status = 'DELIVERED', updated_at = CURRENT_TIMESTAMP WHERE UPPER(COALESCE(shipping_status, '')) = 'DELIVERED' AND UPPER(COALESCE(order_status, '')) <> 'DELIVERED'"
        );

        const result = await pool.query(`
            SELECT
                order_id,
                order_no,
                customer_id,
                warehouse_id,
                payment_method,
                order_date,
                order_status,
                payment_status,
                shipping_status,
                subtotal,
                discount_amount,
                tax_amount,
                shipping_charge,
                other_charge,
                total_amount,
                paid_amount,
                due_amount,
                billing_address_id,
                shipping_address_id,
                customer_note,
                admin_note,
                created_at,
                updated_at
            FROM orders
            ORDER BY order_id DESC
        `);

        res.json({
            success: true,
            count: result.rows.length,
            orders: result.rows
        });

    } catch (error) {

        console.error("Orders API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load orders",
            error: error.message
        });
    }
});


// ============================================================
// CREATE ORDER FROM CART
// ============================================================
router.post("/", async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            cart_id,
            warehouse_id,
            payment_method = "COD",
            shipping_charge = 0,
            discount_amount = 0,
            tax_amount = 0,
            other_charge = 0,
            billing_address_id = null,
            shipping_address_id = null,
            customer_note = null
        } = req.body;

        if (!cart_id || !warehouse_id) {

            return res.status(400).json({
                success: false,
                message: "cart_id and warehouse_id are required"
            });
        }
        const allowedPaymentMethods = ["COD", "BKASH", "CARD"];

        if (!allowedPaymentMethods.includes(payment_method)) {
            return res.status(400).json({
            success: false,
            message: "Invalid payment method. Use COD, BKASH, or CARD."
          });
       }
        await client.query("BEGIN");


        // Get active cart
        const cartResult = await client.query(
            `
            SELECT
                cart_id,
                customer_id
            FROM carts
            WHERE cart_id = $1
              AND status = 'ACTIVE'
            `,
            [cart_id]
        );

        if (cartResult.rows.length === 0) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Active cart not found"
            });
        }

        const cart = cartResult.rows[0];


        // Get cart items
        const itemsResult = await client.query(
            `
            SELECT
                ci.cart_item_id,
                ci.product_id,
                ci.variant_id,
                ci.quantity,
                ci.unit_price,
                p.product_name,
                p.sku
            FROM cart_items ci
            INNER JOIN products p
                ON ci.product_id = p.product_id
            WHERE ci.cart_id = $1
            ORDER BY ci.cart_item_id
            `,
            [cart_id]
        );

        if (itemsResult.rows.length === 0) {

            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Cart is empty"
            });
        }


        // Calculate subtotal
        let subtotal = 0;

        for (const item of itemsResult.rows) {

            subtotal +=
                Number(item.quantity) *
                Number(item.unit_price);
        }


        const discount = Number(discount_amount);
        const tax = Number(tax_amount);
        const shipping = Number(shipping_charge);
        const other = Number(other_charge);


        const totalAmount =
            subtotal -
            discount +
            tax +
            shipping +
            other;


        if (totalAmount < 0) {

            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message: "Total amount cannot be negative"
            });
        }


        // Generate order number
        const orderNo = `ORD-${Date.now()}`;


        // Create order
        const orderResult = await client.query(
            `
            INSERT INTO orders (
                order_no,
                customer_id,
                warehouse_id,
                order_date,
                order_status,
                payment_status,
                shipping_status,
                subtotal,
                discount_amount,
                tax_amount,
                shipping_charge,
                other_charge,
                total_amount,
                paid_amount,
                due_amount,
                billing_address_id,
                shipping_address_id,
                customer_note,
                payment_method
            )
            VALUES (
                $1,
                $2,
                $3,
                CURRENT_TIMESTAMP,
                'PENDING',
                'UNPAID',
                'PENDING',
                $4,
                $5,
                $6,
                $7,
                $8,
                $9,
                0,
                $9,
                $10,
                $11,
                $12,
                $13
            )
            RETURNING
                order_id,
                order_no,
                customer_id,
                warehouse_id,
                order_date,
                order_status,
                payment_status,
                shipping_status,
                subtotal,
                discount_amount,
                tax_amount,
                shipping_charge,
                other_charge,
                total_amount,
                paid_amount,
                due_amount,
                billing_address_id,
                shipping_address_id,
                customer_note,
                payment_method,
                created_at
            `,
            [
                orderNo,
                cart.customer_id,
                warehouse_id,
                subtotal,
                discount,
                tax,
                shipping,
                other,
                totalAmount,
                billing_address_id,
                shipping_address_id,
                customer_note,
                payment_method
            ]
        );

        const order = orderResult.rows[0];


        // Create order details
        for (const item of itemsResult.rows) {

            const lineTotal =
                Number(item.quantity) *
                Number(item.unit_price);

            await client.query(
                `
                INSERT INTO order_details (
                    order_id,
                    product_id,
                    variant_id,
                    product_name,
                    sku,
                    quantity,
                    unit_price,
                    discount_amount,
                    tax_amount,
                    line_total
                )
                VALUES (
                    $1,
                    $2,
                    $3,
                    $4,
                    $5,
                    $6,
                    $7,
                    0,
                    0,
                    $8
                )
                `,
                [
                    order.order_id,
                    item.product_id,
                    item.variant_id,
                    item.product_name,
                    item.sku,
                    item.quantity,
                    item.unit_price,
                    lineTotal
                ]
            );
        }


        // Mark cart as converted
        await client.query(
            `
            UPDATE carts
            SET
                status = 'CONVERTED',
                updated_at = CURRENT_TIMESTAMP
            WHERE cart_id = $1
            `,
            [cart_id]
        );


        await client.query("COMMIT");


        res.status(201).json({
            success: true,
            message: "Order created successfully",
            order: order
        });


    } catch (error) {

        await client.query("ROLLBACK");

        console.error("Create Order API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create order",
            error: error.message
        });

    } finally {

        client.release();
    }
});


// ============================================================
// GET SINGLE ORDER
// ============================================================
router.get("/:orderId", async (req, res) => {

    try {

        const { orderId } = req.params;


        // Synchronize this order if shipment is delivered
        await pool.query(
            "UPDATE orders SET order_status = 'DELIVERED', updated_at = CURRENT_TIMESTAMP WHERE order_id = $1 AND UPPER(COALESCE(shipping_status, '')) = 'DELIVERED' AND UPPER(COALESCE(order_status, '')) <> 'DELIVERED'",
            [orderId]
        );


        // Get order
        const orderResult = await pool.query(
            `
            SELECT
                order_id,
                order_no,
                customer_id,
                warehouse_id,
                order_date,
                order_status,
                payment_status,
                shipping_status,
                subtotal,
                discount_amount,
                tax_amount,
                shipping_charge,
                other_charge,
                total_amount,
                paid_amount,
                due_amount,
                billing_address_id,
                shipping_address_id,
                customer_note,
                admin_note,
                created_at,
                updated_at
            FROM orders
            WHERE order_id = $1
            `,
            [orderId]
        );


        if (orderResult.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }


        // Get order details
        const detailsResult = await pool.query(
            `
            SELECT
                order_detail_id,
                order_id,
                product_id,
                variant_id,
                product_name,
                sku,
                quantity,
                unit_price,
                discount_amount,
                tax_amount,
                line_total,
                created_at
            FROM order_details
            WHERE order_id = $1
            ORDER BY order_detail_id
            `,
            [orderId]
        );


        res.json({
            success: true,
            order: orderResult.rows[0],
            details: detailsResult.rows
        });


    } catch (error) {

        console.error("Order Details API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load order details",
            error: error.message
        });
    }
});

// ============================================================
// UPDATE ORDER STATUS
// ============================================================
router.put("/:orderId/status", async (req, res) => {

    try {

        const { orderId } = req.params;
        const { order_status } = req.body;

        const allowedStatuses = [
              "PENDING",
              "PACKED",
              "SHIPPED",
              "IN_TRANSIT",
              "DELIVERED",
              "CANCELLED"
         ];

        if (!order_status) {

            return res.status(400).json({
                success: false,
                message: "order_status is required"
            });
        }

        const newStatus =
            String(order_status)
                .trim()
                .toUpperCase();

        if (!allowedStatuses.includes(newStatus)) {

            return res.status(400).json({
                success: false,
                message: "Invalid order status"
            });
        }

        const result = await pool.query(
            `
            UPDATE orders
            SET
                order_status = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE order_id = $2
            RETURNING
                order_id,
                order_no,
                order_status,
                payment_status,
                shipping_status,
                total_amount,
                paid_amount,
                due_amount,
                updated_at
            `,
            [
                newStatus,
                orderId
            ]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        res.json({
            success: true,
            message: "Order status updated successfully",
            order: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Update Order Status API error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to update order status",
            error: error.message
        });
    }
});

module.exports = router;

const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// REPORT ACCESS CONTROL
// All reporting endpoints require an authenticated ADMIN.
// ============================================================
router.use(authenticateToken, requireAdmin);

// ============================================================
// COMMON HELPERS
// ============================================================

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getDateRange(req) {
    const today = new Date();

    const defaultTo = formatDate(today);
    const defaultFrom = `${today.getFullYear()}-${String(
        today.getMonth() + 1
    ).padStart(2, "0")}-01`;

    const from = req.query.from || defaultFrom;
    const to = req.query.to || defaultTo;

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (!datePattern.test(from) || !datePattern.test(to)) {
        const error = new Error("Invalid date format. Use YYYY-MM-DD.");
        error.statusCode = 400;
        throw error;
    }

    if (from > to) {
        const error = new Error("Start date cannot be after end date.");
        error.statusCode = 400;
        throw error;
    }

    return { from, to };
}

function getPagination(req) {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
        Math.max(parseInt(req.query.limit, 10) || 25, 1),
        100
    );

    return {
        page,
        limit,
        offset: (page - 1) * limit
    };
}

function handleError(res, error, message) {
    if (error.statusCode === 400) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    console.error(message, error);

    return res.status(500).json({
        success: false,
        message
    });
}

// ============================================================
// GET REPORT DASHBOARD SUMMARY
// GET /api/reports/dashboard
// ============================================================

router.get("/dashboard", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);

        const [
            salesResult,
            paymentResult,
            orderResult,
            customerResult,
            shipmentResult
        ] = await Promise.all([

            // Sales summary: cancelled orders excluded.
            pool.query(`
                SELECT
                    COUNT(*)::int AS total_orders,
                    COALESCE(SUM(total_amount), 0) AS total_sales,
                    COALESCE(SUM(paid_amount), 0) AS order_paid_amount,
                    COALESCE(SUM(due_amount), 0) AS outstanding_due
                FROM orders
                WHERE UPPER(COALESCE(order_status, '')) <> 'CANCELLED'
                  AND order_date >= $1::date
                  AND order_date < ($2::date + INTERVAL '1 day')
            `, [from, to]),

            // Actual successful payment transactions.
            pool.query(`
                SELECT
                    COUNT(*)::int AS successful_payments,
                    COALESCE(SUM(amount), 0) AS collected_amount
                FROM payments
                WHERE UPPER(COALESCE(payment_status, '')) = 'SUCCESS'
                  AND payment_date >= $1::date
                  AND payment_date < ($2::date + INTERVAL '1 day')
            `, [from, to]),

            // All order statuses, including CANCELLED.
            pool.query(`
                SELECT
                    COUNT(*)::int AS total_orders,
                    COUNT(*) FILTER (
                        WHERE UPPER(COALESCE(order_status, '')) = 'CANCELLED'
                    )::int AS cancelled_orders
                FROM orders
                WHERE order_date >= $1::date
                  AND order_date < ($2::date + INTERVAL '1 day')
            `, [from, to]),

            // Customer registrations during the selected period.
            pool.query(`
                SELECT
                    COUNT(*)::int AS new_customers,
                    COUNT(*) FILTER (
                        WHERE is_active = TRUE
                    )::int AS active_new_customers
                FROM customers
                WHERE created_at >= $1::date
                  AND created_at < ($2::date + INTERVAL '1 day')
            `, [from, to]),

            // Shipment overview based on shipment creation date.
            pool.query(`
                SELECT
                    COUNT(*)::int AS total_shipments,
                    COUNT(*) FILTER (
                        WHERE UPPER(COALESCE(shipment_status, '')) = 'DELIVERED'
                    )::int AS delivered_shipments,
                    COUNT(*) FILTER (
                        WHERE UPPER(COALESCE(shipment_status, '')) IN (
                            'PENDING', 'PACKED', 'SHIPPED',
                            'IN_TRANSIT', 'OUT_FOR_DELIVERY'
                        )
                    )::int AS active_shipments,
                    COUNT(*) FILTER (
                        WHERE UPPER(COALESCE(shipment_status, '')) IN (
                            'FAILED', 'RETURNED', 'CANCELLED'
                        )
                    )::int AS exception_shipments
                FROM shipments
                WHERE created_at >= $1::date
                  AND created_at < ($2::date + INTERVAL '1 day')
            `, [from, to])
        ]);

        return res.json({
            success: true,
            filters: { from, to },
            data: {
                sales: salesResult.rows[0],
                payments: paymentResult.rows[0],
                orders: orderResult.rows[0],
                customers: customerResult.rows[0],
                shipments: shipmentResult.rows[0]
            }
        });

    } catch (error) {
        if (error.message.includes("date")) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return handleError(res, error, "Failed to load report dashboard.");
    }
});

// ============================================================
// SALES REPORT
// GET /api/reports/sales
// ============================================================

router.get("/sales", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);
        const { page, limit, offset } = getPagination(req);
        const search = String(req.query.search || "").trim();

        const result = await pool.query(`
            SELECT
                o.order_id,
                o.order_no,
                o.order_date,
                o.order_status,
                o.payment_status,
                o.payment_method,
                o.subtotal,
                o.discount_amount,
                o.tax_amount,
                o.shipping_charge,
                o.other_charge,
                o.total_amount,
                o.paid_amount,
                o.due_amount,
                c.customer_name,
                c.customer_code
            FROM orders o
            LEFT JOIN customers c
                ON c.customer_id = o.customer_id
            WHERE UPPER(COALESCE(o.order_status, '')) <> 'CANCELLED'
              AND o.order_date >= $1::date
              AND o.order_date < ($2::date + INTERVAL '1 day')
              AND (
                    $3 = ''
                    OR o.order_no ILIKE '%' || $3 || '%'
                    OR COALESCE(c.customer_name, '') ILIKE '%' || $3 || '%'
                    OR COALESCE(c.customer_code, '') ILIKE '%' || $3 || '%'
              )
            ORDER BY o.order_date DESC, o.order_id DESC
            LIMIT $4 OFFSET $5
        `, [from, to, search, limit, offset]);

        const countResult = await pool.query(`
            SELECT COUNT(*)::int AS total_records
            FROM orders o
            LEFT JOIN customers c
                ON c.customer_id = o.customer_id
            WHERE UPPER(COALESCE(o.order_status, '')) <> 'CANCELLED'
              AND o.order_date >= $1::date
              AND o.order_date < ($2::date + INTERVAL '1 day')
              AND (
                    $3 = ''
                    OR o.order_no ILIKE '%' || $3 || '%'
                    OR COALESCE(c.customer_name, '') ILIKE '%' || $3 || '%'
                    OR COALESCE(c.customer_code, '') ILIKE '%' || $3 || '%'
              )
        `, [from, to, search]);

        return res.json({
            success: true,
            filters: { from, to, search },
            pagination: {
                page,
                limit,
                totalRecords: countResult.rows[0].total_records,
                totalPages: Math.ceil(
                    countResult.rows[0].total_records / limit
                )
            },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load sales report.");
    }
});

// ============================================================
// SALES ORDER DETAILS
// GET /api/reports/sales/:orderId/details
// ============================================================

router.get("/sales/:orderId/details", async (req, res) => {
    try {
        const orderId = Number(req.params.orderId);

        if (!Number.isSafeInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        const orderResult = await pool.query(`
            SELECT
                o.*,
                c.customer_name,
                c.customer_code,
                c.phone,
                c.email
            FROM orders o
            LEFT JOIN customers c
                ON c.customer_id = o.customer_id
            WHERE o.order_id = $1
        `, [orderId]);

        if (orderResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const detailsResult = await pool.query(`
            SELECT
                order_detail_id,
                product_id,
                variant_id,
                product_name,
                sku,
                quantity,
                unit_price,
                discount_amount,
                tax_amount,
                line_total
            FROM order_details
            WHERE order_id = $1
            ORDER BY order_detail_id
        `, [orderId]);

        return res.json({
            success: true,
            data: {
                order: orderResult.rows[0],
                details: detailsResult.rows
            }
        });

    } catch (error) {
        return handleError(res, error, "Failed to load order details.");
    }
});

// ============================================================
// SALES TREND
// GET /api/reports/sales-trends
// ============================================================

router.get("/sales-trends", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);

        const result = await pool.query(`
            SELECT
                DATE(order_date) AS report_date,
                COUNT(*)::int AS total_orders,
                COALESCE(SUM(total_amount), 0) AS total_sales,
                COALESCE(SUM(paid_amount), 0) AS order_paid_amount
            FROM orders
            WHERE UPPER(COALESCE(order_status, '')) <> 'CANCELLED'
              AND order_date >= $1::date
              AND order_date < ($2::date + INTERVAL '1 day')
            GROUP BY DATE(order_date)
            ORDER BY report_date
        `, [from, to]);

        return res.json({
            success: true,
            filters: { from, to },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load sales trends.");
    }
});

// ============================================================
// ORDER STATUS REPORT
// GET /api/reports/order-status
// ============================================================

router.get("/order-status", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);

        const result = await pool.query(`
            SELECT
                COALESCE(NULLIF(order_status, ''), 'UNKNOWN') AS order_status,
                COUNT(*)::int AS total_orders,
                COALESCE(SUM(total_amount), 0) AS total_amount
            FROM orders
            WHERE order_date >= $1::date
              AND order_date < ($2::date + INTERVAL '1 day')
            GROUP BY order_status
            ORDER BY total_orders DESC
        `, [from, to]);

        return res.json({
            success: true,
            filters: { from, to },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load order status report.");
    }
});

// ============================================================
// BEST-SELLING PRODUCTS
// GET /api/reports/top-products
// ============================================================

router.get("/top-products", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);
        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 10, 1),
            100
        );

        const result = await pool.query(`
            SELECT
                od.product_id,
                od.variant_id,
                od.product_name,
                od.sku,
                COALESCE(SUM(od.quantity), 0) AS total_quantity_sold,
                COALESCE(SUM(od.line_total), 0) AS total_sales,
                COUNT(DISTINCT o.order_id)::int AS order_count
            FROM order_details od
            INNER JOIN orders o
                ON o.order_id = od.order_id
            WHERE UPPER(COALESCE(o.order_status, '')) <> 'CANCELLED'
              AND o.order_date >= $1::date
              AND o.order_date < ($2::date + INTERVAL '1 day')
            GROUP BY
                od.product_id,
                od.variant_id,
                od.product_name,
                od.sku
            ORDER BY total_quantity_sold DESC, total_sales DESC
            LIMIT $3
        `, [from, to, limit]);

        return res.json({
            success: true,
            filters: { from, to },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load best-selling products.");
    }
});

// ============================================================
// PAYMENT COLLECTION SUMMARY
// GET /api/reports/payments
// ============================================================

router.get("/payments", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);

        const result = await pool.query(`
            SELECT
                COALESCE(payment_method, 'UNKNOWN') AS payment_method,
                COUNT(*)::int AS transaction_count,
                COALESCE(SUM(amount), 0) AS collected_amount
            FROM payments
            WHERE UPPER(COALESCE(payment_status, '')) = 'SUCCESS'
              AND payment_date >= $1::date
              AND payment_date < ($2::date + INTERVAL '1 day')
            GROUP BY payment_method
            ORDER BY collected_amount DESC
        `, [from, to]);

        return res.json({
            success: true,
            filters: { from, to },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load payment report.");
    }
});

// ============================================================
// PAYMENT TRANSACTION DETAILS
// GET /api/reports/payment-transactions
// ============================================================

router.get("/payment-transactions", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);
        const { page, limit, offset } = getPagination(req);

        const result = await pool.query(`
            SELECT
                p.payment_id,
                p.order_id,
                o.order_no,
                p.payment_no,
                p.payment_date,
                p.payment_method,
                p.payment_status,
                p.transaction_id,
                p.amount,
                p.currency,
                p.gateway_name,
                p.remarks
            FROM payments p
            LEFT JOIN orders o
                ON o.order_id = p.order_id
            WHERE p.payment_date >= $1::date
              AND p.payment_date < ($2::date + INTERVAL '1 day')
            ORDER BY p.payment_date DESC, p.payment_id DESC
            LIMIT $3 OFFSET $4
        `, [from, to, limit, offset]);

        const countResult = await pool.query(`
            SELECT COUNT(*)::int AS total_records
            FROM payments
            WHERE payment_date >= $1::date
              AND payment_date < ($2::date + INTERVAL '1 day')
        `, [from, to]);

        return res.json({
            success: true,
            filters: { from, to },
            pagination: {
                page,
                limit,
                totalRecords: countResult.rows[0].total_records,
                totalPages: Math.ceil(
                    countResult.rows[0].total_records / limit
                )
            },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load payment transactions.");
    }
});

// ============================================================
// OUTSTANDING DUE REPORT
// GET /api/reports/outstanding
// ============================================================

router.get("/outstanding", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);
        const { page, limit, offset } = getPagination(req);

        const result = await pool.query(`
            SELECT
                o.order_id,
                o.order_no,
                o.order_date,
                o.payment_status,
                o.total_amount,
                o.paid_amount,
                o.due_amount,
                c.customer_id,
                c.customer_code,
                c.customer_name,
                c.phone,
                c.mobile
            FROM orders o
            LEFT JOIN customers c
                ON c.customer_id = o.customer_id
            WHERE UPPER(COALESCE(o.order_status, '')) <> 'CANCELLED'
              AND COALESCE(o.due_amount, 0) > 0
              AND o.order_date >= $1::date
              AND o.order_date < ($2::date + INTERVAL '1 day')
            ORDER BY o.due_amount DESC, o.order_date DESC
            LIMIT $3 OFFSET $4
        `, [from, to, limit, offset]);

        const countResult = await pool.query(`
            SELECT
                COUNT(*)::int AS total_records,
                COALESCE(SUM(due_amount), 0) AS total_due
            FROM orders
            WHERE UPPER(COALESCE(order_status, '')) <> 'CANCELLED'
              AND COALESCE(due_amount, 0) > 0
              AND order_date >= $1::date
              AND order_date < ($2::date + INTERVAL '1 day')
        `, [from, to]);

        return res.json({
            success: true,
            filters: { from, to },
            summary: countResult.rows[0],
            pagination: {
                page,
                limit,
                totalRecords: countResult.rows[0].total_records,
                totalPages: Math.ceil(
                    countResult.rows[0].total_records / limit
                )
            },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load outstanding due report.");
    }
});

// ============================================================
// INVENTORY REPORT
// GET /api/reports/inventory
// Current stock snapshot; not a historical date-based report.
// ============================================================

router.get("/inventory", async (req, res) => {
    try {
        const lowStockOnly = String(req.query.lowStock || "").toLowerCase() === "true";

        const result = await pool.query(`
            SELECT
                i.inventory_id,
                i.warehouse_id,
                w.warehouse_code,
                w.warehouse_name,
                i.product_id,
                p.product_code,
                p.product_name,
                i.variant_id,
                pv.variant_name,
                COALESCE(i.quantity, 0) AS quantity,
                COALESCE(i.reserved_quantity, 0) AS reserved_quantity,
                COALESCE(i.quantity, 0)
                    - COALESCE(i.reserved_quantity, 0) AS available_quantity,
                COALESCE(i.reorder_level, 0) AS reorder_level,
                COALESCE(i.average_cost, 0) AS average_cost,
                COALESCE(i.quantity, 0)
                    * COALESCE(i.average_cost, 0) AS stock_value,
                CASE
                    WHEN COALESCE(i.quantity, 0)
                        - COALESCE(i.reserved_quantity, 0)
                        <= COALESCE(i.reorder_level, 0)
                    THEN TRUE
                    ELSE FALSE
                END AS is_low_stock
            FROM inventory i
            LEFT JOIN warehouses w
                ON w.warehouse_id = i.warehouse_id
            LEFT JOIN products p
                ON p.product_id = i.product_id
            LEFT JOIN product_variants pv
                ON pv.variant_id = i.variant_id
            WHERE (
                $1 = FALSE
                OR COALESCE(i.quantity, 0)
                    - COALESCE(i.reserved_quantity, 0)
                    <= COALESCE(i.reorder_level, 0)
            )
            ORDER BY w.warehouse_name, p.product_name, pv.variant_name
        `, [lowStockOnly]);

        const summaryResult = await pool.query(`
            SELECT
                COUNT(*)::int AS inventory_records,
                COALESCE(SUM(quantity), 0) AS total_quantity,
                COALESCE(SUM(reserved_quantity), 0) AS total_reserved,
                COALESCE(SUM(
                    COALESCE(quantity, 0) - COALESCE(reserved_quantity, 0)
                ), 0) AS total_available,
                COALESCE(SUM(
                    COALESCE(quantity, 0) * COALESCE(average_cost, 0)
                ), 0) AS total_stock_value,
                COUNT(*) FILTER (
                    WHERE COALESCE(quantity, 0)
                        - COALESCE(reserved_quantity, 0)
                        <= COALESCE(reorder_level, 0)
                )::int AS low_stock_records
            FROM inventory
        `);

        return res.json({
            success: true,
            summary: summaryResult.rows[0],
            filters: { lowStock: lowStockOnly },
            data: result.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load inventory report.");
    }
});

// ============================================================
// CUSTOMER REPORT
// GET /api/reports/customers
// ============================================================

router.get("/customers", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);

        const [summaryResult, topCustomersResult] = await Promise.all([

            pool.query(`
                SELECT
                    COUNT(*)::int AS new_customers,
                    COUNT(*) FILTER (
                        WHERE is_active = TRUE
                    )::int AS active_customers,
                    COUNT(*) FILTER (
                        WHERE is_active = FALSE
                    )::int AS inactive_customers
                FROM customers
                WHERE created_at >= $1::date
                  AND created_at < ($2::date + INTERVAL '1 day')
            `, [from, to]),

            pool.query(`
                SELECT
                    c.customer_id,
                    c.customer_code,
                    c.customer_name,
                    c.phone,
                    COUNT(o.order_id)::int AS total_orders,
                    COALESCE(SUM(o.total_amount), 0) AS total_sales
                FROM customers c
                INNER JOIN orders o
                    ON o.customer_id = c.customer_id
                WHERE UPPER(COALESCE(o.order_status, '')) <> 'CANCELLED'
                  AND o.order_date >= $1::date
                  AND o.order_date < ($2::date + INTERVAL '1 day')
                GROUP BY
                    c.customer_id,
                    c.customer_code,
                    c.customer_name,
                    c.phone
                ORDER BY total_sales DESC
                LIMIT 20
            `, [from, to])
        ]);

        return res.json({
            success: true,
            filters: { from, to },
            summary: summaryResult.rows[0],
            topCustomers: topCustomersResult.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load customer report.");
    }
});

// ============================================================
// SHIPMENT PERFORMANCE REPORT
// GET /api/reports/shipments
// ============================================================

router.get("/shipments", async (req, res) => {
    try {
        const { from, to } = getDateRange(req);

        const [summaryResult, statusResult, deliveryResult] =
            await Promise.all([

                pool.query(`
                    SELECT
                        COUNT(*)::int AS total_shipments,
                        COUNT(*) FILTER (
                            WHERE UPPER(COALESCE(shipment_status, '')) = 'DELIVERED'
                        )::int AS delivered,
                        COUNT(*) FILTER (
                            WHERE UPPER(COALESCE(shipment_status, '')) IN (
                                'PENDING', 'PACKED', 'SHIPPED',
                                'IN_TRANSIT', 'OUT_FOR_DELIVERY'
                            )
                        )::int AS in_progress,
                        COUNT(*) FILTER (
                            WHERE UPPER(COALESCE(shipment_status, '')) IN (
                                'FAILED', 'RETURNED', 'CANCELLED'
                            )
                        )::int AS exceptions
                    FROM shipments
                    WHERE created_at >= $1::date
                      AND created_at < ($2::date + INTERVAL '1 day')
                `, [from, to]),

                pool.query(`
                    SELECT
                        COALESCE(shipment_status, 'UNKNOWN') AS shipment_status,
                        COUNT(*)::int AS total_shipments
                    FROM shipments
                    WHERE created_at >= $1::date
                      AND created_at < ($2::date + INTERVAL '1 day')
                    GROUP BY shipment_status
                    ORDER BY total_shipments DESC
                `, [from, to]),

                pool.query(`
                    SELECT
                        COUNT(*) FILTER (
                            WHERE delivered_date IS NOT NULL
                        )::int AS delivered_with_date,
                        COUNT(*) FILTER (
                            WHERE delivered_date IS NOT NULL
                              AND estimated_delivery_date IS NOT NULL
                              AND delivered_date::date <= estimated_delivery_date
                        )::int AS on_time_deliveries,
                        COUNT(*) FILTER (
                            WHERE delivered_date IS NOT NULL
                              AND estimated_delivery_date IS NOT NULL
                              AND delivered_date::date > estimated_delivery_date
                        )::int AS late_deliveries,
                        ROUND(
                            AVG(
                                EXTRACT(EPOCH FROM (
                                    delivered_date - shipped_date
                                )) / 86400
                            ) FILTER (
                                WHERE delivered_date IS NOT NULL
                                  AND shipped_date IS NOT NULL
                            )::numeric,
                            2
                        ) AS average_delivery_days
                    FROM shipments
                    WHERE created_at >= $1::date
                      AND created_at < ($2::date + INTERVAL '1 day')
                `, [from, to])
            ]);

        const shipmentList = await pool.query(`
            SELECT
                s.shipment_id,
                s.order_id,
                o.order_no,
                s.tracking_number,
                s.courier_name,
                s.shipment_status,
                s.shipped_date,
                s.estimated_delivery_date,
                s.delivered_date,
                s.city,
                s.district
            FROM shipments s
            LEFT JOIN orders o
                ON o.order_id = s.order_id
            WHERE s.created_at >= $1::date
              AND s.created_at < ($2::date + INTERVAL '1 day')
            ORDER BY s.created_at DESC, s.shipment_id DESC
        `, [from, to]);

        return res.json({
            success: true,
            filters: { from, to },
            summary: summaryResult.rows[0],
            statusSummary: statusResult.rows,
            deliveryPerformance: deliveryResult.rows[0],
            data: shipmentList.rows
        });

    } catch (error) {
        return handleError(res, error, "Failed to load shipment report.");
    }
});

module.exports = router;

const express = require("express");
const router = express.Router();

const pool = require("../config/db");


// =====================================================
// GET ALL SHIPMENTS
// =====================================================

router.get("/", async (req, res) => {

    try {

        const result = await pool.query(`
            SELECT
                s.shipment_id,
                s.order_id,
                o.order_no,
                s.shipping_method_id,
                sm.method_name AS shipping_method,
                s.tracking_number,
                s.courier_name,
                s.shipment_status,
                s.shipped_date,
                s.estimated_delivery_date,
                s.delivered_date,
                s.recipient_name,
                s.recipient_phone,
                s.address_line1,
                s.address_line2,
                s.city,
                s.district,
                s.postal_code,
                s.country,
                s.delivery_note,
                s.created_at,
                s.updated_at
            FROM shipments s
            INNER JOIN orders o
                ON s.order_id = o.order_id
            LEFT JOIN shipping_methods sm
                ON s.shipping_method_id = sm.shipping_method_id
            ORDER BY s.shipment_id DESC
        `);

        res.json({
            success: true,
            count: result.rows.length,
            shipments: result.rows
        });

    } catch (error) {

        console.error(
            "Shipments API error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to load shipments",
            error: error.message
        });
    }
});



// =====================================================
// GET SHIPMENT BY ID
// =====================================================

router.get("/:shipmentId", async (req, res) => {

    try {

        const { shipmentId } = req.params;

        const result = await pool.query(
            `
            SELECT
                s.shipment_id,
                s.order_id,
                o.order_no,
                o.customer_id,
                s.shipping_method_id,
                sm.method_name AS shipping_method,
                s.tracking_number,
                s.courier_name,
                s.shipment_status,
                s.shipped_date,
                s.estimated_delivery_date,
                s.delivered_date,
                s.recipient_name,
                s.recipient_phone,
                s.address_line1,
                s.address_line2,
                s.city,
                s.district,
                s.postal_code,
                s.country,
                s.delivery_note,
                s.created_at,
                s.updated_at
            FROM shipments s
            INNER JOIN orders o
                ON s.order_id = o.order_id
            LEFT JOIN shipping_methods sm
                ON s.shipping_method_id = sm.shipping_method_id
            WHERE s.shipment_id = $1
            `,
            [shipmentId]
        );

        if (result.rows.length === 0) {

            return res.status(404).json({
                success: false,
                message: "Shipment not found"
            });
        }

        res.json({
            success: true,
            shipment: result.rows[0]
        });

    } catch (error) {

        console.error(
            "Shipment Details API error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to load shipment",
            error: error.message
        });
    }
});



// =====================================================
// CREATE SHIPMENT
// =====================================================

router.post("/", async (req, res) => {

    const client = await pool.connect();

    try {

        const {
            order_id,
            shipping_method_id = null,
            tracking_number = null,
            courier_name = null,
            estimated_delivery_date = null,
            recipient_name,
            recipient_phone,
            address_line1,
            address_line2 = null,
            city = null,
            district = null,
            postal_code = null,
            country = "Bangladesh",
            delivery_note = null
        } = req.body;


        // ---------------------------------------------
        // Validate required fields
        // ---------------------------------------------

        if (
            !order_id ||
            !recipient_name ||
            !recipient_phone ||
            !address_line1
        ) {

            return res.status(400).json({
                success: false,
                message:
                    "order_id, recipient_name, recipient_phone and address_line1 are required"
            });
        }


        await client.query("BEGIN");


        // ---------------------------------------------
        // Check Order
        // ---------------------------------------------

        const orderResult = await client.query(
            `
            SELECT
                order_id,
                order_no,
                customer_id,
                shipping_status
            FROM orders
            WHERE order_id = $1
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


        // ---------------------------------------------
        // Prevent Duplicate Shipment
        // ---------------------------------------------

        const existingShipment = await client.query(
            `
            SELECT shipment_id
            FROM shipments
            WHERE order_id = $1
            LIMIT 1
            `,
            [order_id]
        );


        if (existingShipment.rows.length > 0) {

            await client.query("ROLLBACK");

            return res.status(400).json({
                success: false,
                message:
                    "Shipment already exists for this order",
                shipment_id:
                    existingShipment.rows[0].shipment_id
            });
        }


        // ---------------------------------------------
        // Validate Shipping Method
        // ---------------------------------------------

        if (shipping_method_id) {

            const methodResult = await client.query(
                `
                SELECT
                    shipping_method_id,
                    method_name,
                    base_charge,
                    estimated_days
                FROM shipping_methods
                WHERE shipping_method_id = $1
                  AND is_active = TRUE
                `,
                [shipping_method_id]
            );


            if (methodResult.rows.length === 0) {

                await client.query("ROLLBACK");

                return res.status(400).json({
                    success: false,
                    message:
                        "Shipping method not found or inactive"
                });
            }
        }


        // ---------------------------------------------
        // Create Shipment
        // ---------------------------------------------

        const shipmentResult = await client.query(
            `
            INSERT INTO shipments (
                order_id,
                shipping_method_id,
                tracking_number,
                courier_name,
                shipment_status,
                estimated_delivery_date,
                recipient_name,
                recipient_phone,
                address_line1,
                address_line2,
                city,
                district,
                postal_code,
                country,
                delivery_note
            )
            VALUES (
                $1,
                $2,
                $3,
                $4,
                'PENDING',
                $5,
                $6,
                $7,
                $8,
                $9,
                $10,
                $11,
                $12,
                $13,
                $14
            )
            RETURNING
                shipment_id,
                order_id,
                shipping_method_id,
                tracking_number,
                courier_name,
                shipment_status,
                estimated_delivery_date,
                recipient_name,
                recipient_phone,
                address_line1,
                address_line2,
                city,
                district,
                postal_code,
                country,
                delivery_note,
                created_at
            `,
            [
                order_id,
                shipping_method_id,
                tracking_number,
                courier_name,
                estimated_delivery_date,
                recipient_name,
                recipient_phone,
                address_line1,
                address_line2,
                city,
                district,
                postal_code,
                country,
                delivery_note
            ]
        );


        // ---------------------------------------------
        // Synchronize Order Shipping Status
        // ---------------------------------------------

        await client.query(
            `
            UPDATE orders
            SET
                shipping_status = 'PENDING',
                updated_at = CURRENT_TIMESTAMP
            WHERE order_id = $1
            `,
            [order_id]
        );


        await client.query("COMMIT");


        res.status(201).json({
            success: true,
            message: "Shipment created successfully",
            shipment: shipmentResult.rows[0]
        });


    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "Create Shipment API error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to create shipment",
            error: error.message
        });


    } finally {

        client.release();
    }
});



// =====================================================
// UPDATE SHIPMENT STATUS
// =====================================================

router.put("/:shipmentId/status", async (req, res) => {

    const client = await pool.connect();

    try {

        const { shipmentId } = req.params;
      const {
    shipment_status,
    courier_name,
    tracking_number
} = req.body;

        // ---------------------------------------------
        // Allowed Shipment Statuses
        // ---------------------------------------------

        const allowedStatuses = [
            "PENDING",
            "PACKED",
            "SHIPPED",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "FAILED",
            "RETURNED",
            "CANCELLED"
        ];


        // ---------------------------------------------
        // Validate Status
        // ---------------------------------------------

        if (!shipment_status) {

            return res.status(400).json({
                success: false,
                message: "shipment_status is required"
            });
        }


        if (!allowedStatuses.includes(shipment_status)) {

            return res.status(400).json({
                success: false,
                message: "Invalid shipment status",
                allowed_statuses: allowedStatuses
            });
        }


        await client.query("BEGIN");


        // ---------------------------------------------
        // Get Shipment
        // ---------------------------------------------

        const shipmentResult = await client.query(
            `
            SELECT
                shipment_id,
                order_id,
                shipment_status,
                shipped_date
            FROM shipments
            WHERE shipment_id = $1
            FOR UPDATE
            `,
            [shipmentId]
        );


        if (shipmentResult.rows.length === 0) {

            await client.query("ROLLBACK");

            return res.status(404).json({
                success: false,
                message: "Shipment not found"
            });
        }


        const shipment =
            shipmentResult.rows[0];


        // ---------------------------------------------
        // Shipment Dates
        // ---------------------------------------------

        let shippedDate = null;
        let deliveredDate = null;


        if (
            shipment_status === "SHIPPED" &&
            !shipment.shipped_date
        ) {

            shippedDate = new Date();
        }


        if (shipment_status === "DELIVERED") {

            deliveredDate = new Date();

            if (!shipment.shipped_date) {

                shippedDate = new Date();
            }
        }


        // ---------------------------------------------
        // Update Shipment
        // ---------------------------------------------

      const result = await client.query(
    `
    UPDATE shipments
    SET
        shipment_status = $1,
        shipped_date = COALESCE($2, shipped_date),
        delivered_date = COALESCE($3, delivered_date),
        courier_name = COALESCE($4, courier_name),
        tracking_number = COALESCE($5, tracking_number),
        updated_at = CURRENT_TIMESTAMP
    WHERE shipment_id = $6
    RETURNING
        shipment_id,
        order_id,
        tracking_number,
        courier_name,
        shipment_status,
        shipped_date,
        estimated_delivery_date,
        delivered_date,
        updated_at
    `,
    [
        shipment_status,
        shippedDate,
        deliveredDate,
        courier_name?.trim() || null,
        tracking_number?.trim() || null,
        shipmentId
    ]
);

        // =================================================
        // SYNCHRONIZE ORDER SHIPPING STATUS
        // =================================================

        let orderShippingStatus = "PENDING";


        if (shipment_status === "PACKED") {

            orderShippingStatus = "PACKED";

        } else if (
            shipment_status === "SHIPPED"
        ) {

            orderShippingStatus = "SHIPPED";

        } else if (
            shipment_status === "IN_TRANSIT"
        ) {

            orderShippingStatus = "IN_TRANSIT";

        } else if (
            shipment_status === "OUT_FOR_DELIVERY"
        ) {

            orderShippingStatus =
                "OUT_FOR_DELIVERY";

        } else if (
            shipment_status === "DELIVERED"
        ) {

            orderShippingStatus =
                "DELIVERED";

        } else if (
            shipment_status === "RETURNED"
        ) {

            orderShippingStatus =
                "RETURNED";

        } else if (
            shipment_status === "CANCELLED"
        ) {

            orderShippingStatus =
                "CANCELLED";

        } else if (
            shipment_status === "FAILED"
        ) {

            orderShippingStatus =
                "PENDING";
        }


        // ---------------------------------------------
        // Update Order Shipping Status
        // ---------------------------------------------

        await client.query(
            `
            UPDATE orders
            SET
                shipping_status = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE order_id = $2
            `,
            [
                orderShippingStatus,
                shipment.order_id
            ]
        );


        // =================================================
        // SYNCHRONIZE ORDER STATUS
        // =================================================

        let orderStatus = "PENDING";


        if (shipment_status === "PACKED") {

            orderStatus = "PACKED";

        } else if (
            shipment_status === "SHIPPED"
        ) {

            orderStatus = "SHIPPED";

        } else if (
            shipment_status === "IN_TRANSIT"
        ) {

            orderStatus = "IN_TRANSIT";

        } else if (
            shipment_status === "OUT_FOR_DELIVERY"
        ) {

            orderStatus =
                "OUT_FOR_DELIVERY";

        } else if (
            shipment_status === "DELIVERED"
        ) {

            orderStatus =
                "DELIVERED";

        } else if (
            shipment_status === "RETURNED"
        ) {

            orderStatus =
                "RETURNED";

        } else if (
            shipment_status === "CANCELLED"
        ) {

            orderStatus =
                "CANCELLED";

        } else if (
            shipment_status === "FAILED"
        ) {

            orderStatus =
                "PENDING";
        }


        // ---------------------------------------------
        // Update Order Status
        // ---------------------------------------------

        await client.query(
            `
            UPDATE orders
            SET
                order_status = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE order_id = $2
            `,
            [
                orderStatus,
                shipment.order_id
            ]
        );


        // ---------------------------------------------
        // COMMIT
        // ---------------------------------------------

        await client.query("COMMIT");


        // ---------------------------------------------
        // Response
        // ---------------------------------------------

        res.json({
            success: true,
            message:
                "Shipment status updated successfully",
            shipment: result.rows[0]
        });


    } catch (error) {

        await client.query("ROLLBACK");

        console.error(
            "Update Shipment Status API error:",
            error
        );

        res.status(500).json({
            success: false,
            message:
                "Failed to update shipment status",
            error: error.message
        });


    } finally {

        client.release();
    }
});



// =====================================================
// EXPORT ROUTER
// =====================================================

module.exports = router;
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// CUSTOMER ADDRESS SQL
// Customer address comes ONLY from the customers table.
// Shipping addresses remain in customer_addresses.
// ============================================================

const CUSTOMER_ADDRESS_SQL = `
    CONCAT_WS(', ',
        NULLIF(BTRIM(c.address_line1), ''),
        NULLIF(BTRIM(c.address_line2), ''),
        NULLIF(BTRIM(c.city), ''),
        NULLIF(BTRIM(c.district), ''),
        NULLIF(BTRIM(c.postal_code), ''),
        NULLIF(BTRIM(c.country), '')
    )
`;

const CUSTOMER_FIELDS = `
    c.customer_id,
    c.customer_code,
    c.customer_name,
    c.email,
    c.phone,
    c.mobile,
    c.address_line1,
    c.address_line2,
    c.city,
    c.district,
    c.postal_code,
    c.country,
    c.gender,
    c.is_active,
    c.created_at,
    c.updated_at,
    (${CUSTOMER_ADDRESS_SQL}) AS address
`;

// ============================================================
// HELPER: CLEAN TEXT
// ============================================================

function cleanText(value) {
    if (typeof value !== "string") {
        return null;
    }

    const cleaned = value.trim();

    return cleaned || null;
}

// ============================================================
// HELPER: GET CUSTOMER ADDRESS VALUES
// Supports old frontend payload containing only "address".
// ============================================================

function getCustomerAddress(body = {}) {
    const hasStructuredAddress =
        Object.prototype.hasOwnProperty.call(body, "address_line1") ||
        Object.prototype.hasOwnProperty.call(body, "address_line2") ||
        Object.prototype.hasOwnProperty.call(body, "city") ||
        Object.prototype.hasOwnProperty.call(body, "district") ||
        Object.prototype.hasOwnProperty.call(body, "postal_code") ||
        Object.prototype.hasOwnProperty.call(body, "country");

    return {
        address_line1: hasStructuredAddress
            ? cleanText(body.address_line1)
            : cleanText(body.address),

        address_line2: cleanText(body.address_line2),
        city: cleanText(body.city),
        district: cleanText(body.district),
        postal_code: cleanText(body.postal_code),
        country: cleanText(body.country)
    };
}

// ============================================================
// GET ALL CUSTOMERS
// GET /api/customers
// ============================================================

router.get(
    "/",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        try {
            const result = await pool.query(`
                SELECT
                    ${CUSTOMER_FIELDS}
                FROM customers c
                ORDER BY c.customer_id
            `);

            res.json({
                success: true,
                customers: result.rows
            });
        } catch (error) {
            console.error("Get customers error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to load customers",
                error: error.message
            });
        }
    }
);

// ============================================================
// GET CUSTOMER DETAILS
// GET /api/customers/:customerId
//
// Customer Address:
//     customers table
//
// Shipping Addresses:
//     customer_addresses table
// ============================================================

router.get(
    "/:customerId",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        const { customerId } = req.params;

        try {
            const customerResult = await pool.query(
                `
                SELECT
                    ${CUSTOMER_FIELDS}
                FROM customers c
                WHERE c.customer_id = $1
                `,
                [customerId]
            );

            if (customerResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer not found"
                });
            }

            // These are shipping/delivery addresses only.
            const addressResult = await pool.query(
                `
                SELECT
                    address_id,
                    customer_id,
                    address_type,
                    recipient_name,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    is_default,
                    created_at
                FROM customer_addresses
                WHERE customer_id = $1
                ORDER BY
                    is_default DESC,
                    address_id
                `,
                [customerId]
            );

            res.json({
                success: true,
                customer: customerResult.rows[0],
                addresses: addressResult.rows
            });
        } catch (error) {
            console.error("Get customer details error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to load customer details",
                error: error.message
            });
        }
    }
);

// ============================================================
// CREATE CUSTOMER
// POST /api/customers
//
// Saves customer master information and Customer Address
// directly into the customers table.
//
// Does NOT create a Shipping Address.
// ============================================================

// ============================================================
// CREATE CUSTOMER
// POST /api/customers
//
// Saves Customer Master, Customer Address and
// initial Shipping Address in one transaction.
// ============================================================

router.post(
    "/",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        const {
            customer_code,
            customer_name,
            email,
            phone,
            mobile,
            gender,
            is_active,
            shipping_address
        } = req.body;

        const customerAddress = getCustomerAddress(req.body);

        if (
            !customer_code?.trim() ||
            !customer_name?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Customer code and customer name are required"
            });
        }

        // Keep compatibility with older callers that do not
        // yet send a shipping_address object.
        let shippingAddress = null;

        if (shipping_address) {
            shippingAddress = {
                address_type: "SHIPPING",
                recipient_name:
                    cleanText(shipping_address.recipient_name) ||
                    customer_name.trim(),
                phone:
                    cleanText(shipping_address.phone) ||
                    cleanText(mobile) ||
                    cleanText(phone),
                address_line1: cleanText(
                    shipping_address.address_line1
                ),
                address_line2: cleanText(
                    shipping_address.address_line2
                ),
                city: cleanText(shipping_address.city),
                district: cleanText(shipping_address.district),
                postal_code: cleanText(
                    shipping_address.postal_code
                ),
                country:
                    cleanText(shipping_address.country) ||
                    "Bangladesh",
                is_default: true
            };

            if (!shippingAddress.address_line1) {
                return res.status(400).json({
                    success: false,
                    message: "Shipping Address Line 1 is required"
                });
            }
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const result = await client.query(
                `
                INSERT INTO customers (
                    customer_code,
                    customer_name,
                    email,
                    phone,
                    mobile,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    gender,
                    is_active,
                    created_at
                )
                VALUES (
                    $1, $2, $3, $4, $5,
                    $6, $7, $8, $9, $10, $11,
                    $12, COALESCE($13, TRUE),
                    CURRENT_TIMESTAMP
                )
                RETURNING
                    customer_id,
                    customer_code,
                    customer_name,
                    email,
                    phone,
                    mobile,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    gender,
                    is_active,
                    created_at,
                    updated_at
                `,
                [
                    customer_code.trim(),
                    customer_name.trim(),
                    cleanText(email),
                    cleanText(phone),
                    cleanText(mobile),

                    customerAddress.address_line1,
                    customerAddress.address_line2,
                    customerAddress.city,
                    customerAddress.district,
                    customerAddress.postal_code,
                    customerAddress.country,

                    gender || null,
                    is_active
                ]
            );

            const customer = result.rows[0];
            let createdShippingAddress = null;

            // Create initial Shipping Address within the same
            // transaction as the customer master record.
            if (shippingAddress) {
                const addressResult = await client.query(
                    `
                    INSERT INTO customer_addresses (
                        customer_id,
                        address_type,
                        recipient_name,
                        phone,
                        address_line1,
                        address_line2,
                        city,
                        district,
                        postal_code,
                        country,
                        is_default,
                        created_at
                    )
                    VALUES (
                        $1, $2, $3, $4, $5, $6, $7, $8, $9,
                        COALESCE($10, 'Bangladesh'),
                        COALESCE($11, FALSE),
                        CURRENT_TIMESTAMP
                    )
                    RETURNING
                        address_id,
                        customer_id,
                        address_type,
                        recipient_name,
                        phone,
                        address_line1,
                        address_line2,
                        city,
                        district,
                        postal_code,
                        country,
                        is_default,
                        created_at
                    `,
                    [
                        customer.customer_id,
                        shippingAddress.address_type,
                        shippingAddress.recipient_name,
                        shippingAddress.phone,
                        shippingAddress.address_line1,
                        shippingAddress.address_line2,
                        shippingAddress.city,
                        shippingAddress.district,
                        shippingAddress.postal_code,
                        shippingAddress.country,
                        shippingAddress.is_default
                    ]
                );

                createdShippingAddress = addressResult.rows[0];
            }

            const formattedAddress = await client.query(
                `
                SELECT
                    CONCAT_WS(', ',
                        NULLIF(BTRIM(address_line1), ''),
                        NULLIF(BTRIM(address_line2), ''),
                        NULLIF(BTRIM(city), ''),
                        NULLIF(BTRIM(district), ''),
                        NULLIF(BTRIM(postal_code), ''),
                        NULLIF(BTRIM(country), '')
                    ) AS address
                FROM customers
                WHERE customer_id = $1
                `,
                [customer.customer_id]
            );

            await client.query("COMMIT");

            res.status(201).json({
                success: true,
                message: "Customer created successfully",
                customer: {
                    ...customer,
                    address:
                        formattedAddress.rows[0]?.address || null
                },
                addresses: createdShippingAddress
                    ? [createdShippingAddress]
                    : []
            });
        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Create customer error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to create customer",
                error: error.message
            });
        } finally {
            client.release();
        }
    }
);
// ============================================================
// UPDATE CUSTOMER
// PUT /api/customers/:customerId
//
// Updates Customer Address in customers ONLY.
//
// Does NOT modify customer_addresses.
// Blank address fields preserve existing values.
// ============================================================

router.put(
    "/:customerId",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        const { customerId } = req.params;

        const {
            customer_code,
            customer_name,
            email,
            phone,
            mobile,
            gender,
            is_active
        } = req.body;

        const customerAddress = getCustomerAddress(req.body);

        if (
            !customer_code?.trim() ||
            !customer_name?.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Customer code and customer name are required"
            });
        }

        const client = await pool.connect();

        try {
            await client.query("BEGIN");

            const result = await client.query(
                `
                UPDATE customers
                SET
                    customer_code = $1,
                    customer_name = $2,
                    email = $3,
                    phone = $4,
                    mobile = $5,

                    address_line1 = COALESCE($6, address_line1),
                    address_line2 = COALESCE($7, address_line2),
                    city = COALESCE($8, city),
                    district = COALESCE($9, district),
                    postal_code = COALESCE($10, postal_code),
                    country = COALESCE($11, country),

                    gender = $12,
                    is_active = COALESCE($13, is_active),
                    updated_at = CURRENT_TIMESTAMP

                WHERE customer_id = $14

                RETURNING
                    customer_id,
                    customer_code,
                    customer_name,
                    email,
                    phone,
                    mobile,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    gender,
                    is_active,
                    created_at,
                    updated_at
                `,
                [
                    customer_code.trim(),
                    customer_name.trim(),
                    cleanText(email),
                    cleanText(phone),
                    cleanText(mobile),

                    customerAddress.address_line1,
                    customerAddress.address_line2,
                    customerAddress.city,
                    customerAddress.district,
                    customerAddress.postal_code,
                    customerAddress.country,

                    gender || null,
                    is_active,
                    customerId
                ]
            );

            if (result.rows.length === 0) {
                await client.query("ROLLBACK");

                return res.status(404).json({
                    success: false,
                    message: "Customer not found"
                });
            }

            const customer = result.rows[0];

            const formattedAddress = await client.query(
                `
                SELECT
                    CONCAT_WS(', ',
                        NULLIF(BTRIM(address_line1), ''),
                        NULLIF(BTRIM(address_line2), ''),
                        NULLIF(BTRIM(city), ''),
                        NULLIF(BTRIM(district), ''),
                        NULLIF(BTRIM(postal_code), ''),
                        NULLIF(BTRIM(country), '')
                    ) AS address
                FROM customers
                WHERE customer_id = $1
                `,
                [customerId]
            );

            await client.query("COMMIT");

            res.json({
                success: true,
                message: "Customer updated successfully",
                customer: {
                    ...customer,
                    address:
                        formattedAddress.rows[0]?.address || null
                }
            });
        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Update customer error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to update customer",
                error: error.message
            });
        } finally {
            client.release();
        }
    }
);

// ============================================================
// UPDATE CUSTOMER STATUS
// PUT /api/customers/:customerId/status
// ============================================================

router.put(
    "/:customerId/status",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        const { customerId } = req.params;
        const { is_active } = req.body;

        try {
            if (typeof is_active !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "is_active must be true or false"
                });
            }

            const result = await pool.query(
                `
                UPDATE customers
                SET
                    is_active = $1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE customer_id = $2
                RETURNING
                    customer_id,
                    customer_code,
                    customer_name,
                    email,
                    phone,
                    mobile,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    gender,
                    is_active,
                    created_at,
                    updated_at
                `,
                [is_active, customerId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer not found"
                });
            }

            res.json({
                success: true,
                message: "Customer status updated successfully",
                customer: result.rows[0]
            });
        } catch (error) {
            console.error("Customer status error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to update customer status",
                error: error.message
            });
        }
    }
);

// ============================================================
// CREATE SHIPPING ADDRESS
// POST /api/customers/:customerId/addresses
//
// Shipping address management remains separate.
// ============================================================

router.post(
    "/:customerId/addresses",
    async (req, res) => {
        const { customerId } = req.params;

        const {
            address_type,
            recipient_name,
            phone,
            address_line1,
            address_line2,
            city,
            district,
            postal_code,
            country,
            is_default
        } = req.body;

        if (!address_type || !recipient_name || !address_line1) {
            return res.status(400).json({
                success: false,
                message: "Address type, recipient name and address line 1 are required"
            });
        }

        const client = await pool.connect();

        try {
            const customerResult = await client.query(
                "SELECT customer_id FROM customers WHERE customer_id = $1",
                [customerId]
            );

            if (customerResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer not found"
                });
            }

            await client.query("BEGIN");

            if (is_default === true) {
                await client.query(
                    `
                    UPDATE customer_addresses
                    SET is_default = FALSE
                    WHERE customer_id = $1
                      AND address_type = $2
                    `,
                    [customerId, address_type]
                );
            }

            const result = await client.query(
                `
                INSERT INTO customer_addresses (
                    customer_id,
                    address_type,
                    recipient_name,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    is_default,
                    created_at
                )
                VALUES (
                    $1, $2, $3, $4, $5, $6, $7, $8, $9,
                    COALESCE($10, 'Bangladesh'),
                    COALESCE($11, FALSE),
                    CURRENT_TIMESTAMP
                )
                RETURNING
                    address_id,
                    customer_id,
                    address_type,
                    recipient_name,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    is_default,
                    created_at
                `,
                [
                    customerId,
                    address_type,
                    recipient_name,
                    phone || null,
                    address_line1,
                    address_line2 || null,
                    city || null,
                    district || null,
                    postal_code || null,
                    country || null,
                    is_default
                ]
            );

            await client.query("COMMIT");

            res.status(201).json({
                success: true,
                message: "Shipping address created successfully",
                address: result.rows[0]
            });
        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Create shipping address error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to create shipping address",
                error: error.message
            });
        } finally {
            client.release();
        }
    }
);

// ============================================================
// UPDATE SHIPPING ADDRESS
// PUT /api/customers/:customerId/addresses/:addressId
// ============================================================

router.put(
    "/:customerId/addresses/:addressId",
    async (req, res) => {
        const { customerId, addressId } = req.params;

        const {
            address_type,
            recipient_name,
            phone,
            address_line1,
            address_line2,
            city,
            district,
            postal_code,
            country,
            is_default
        } = req.body;

        if (!address_type || !recipient_name || !address_line1) {
            return res.status(400).json({
                success: false,
                message: "Address type, recipient name and address line 1 are required"
            });
        }

        const client = await pool.connect();

        try {
            const addressCheck = await client.query(
                `
                SELECT address_id
                FROM customer_addresses
                WHERE address_id = $1
                  AND customer_id = $2
                `,
                [addressId, customerId]
            );

            if (addressCheck.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer address not found"
                });
            }

            await client.query("BEGIN");

            if (is_default === true) {
                await client.query(
                    `
                    UPDATE customer_addresses
                    SET is_default = FALSE
                    WHERE customer_id = $1
                      AND address_type = $2
                      AND address_id <> $3
                    `,
                    [customerId, address_type, addressId]
                );
            }

            const result = await client.query(
                `
                UPDATE customer_addresses
                SET
                    address_type = $1,
                    recipient_name = $2,
                    phone = $3,
                    address_line1 = $4,
                    address_line2 = $5,
                    city = $6,
                    district = $7,
                    postal_code = $8,
                    country = COALESCE($9, country),
                    is_default = COALESCE($10, is_default)
                WHERE address_id = $11
                  AND customer_id = $12
                RETURNING
                    address_id,
                    customer_id,
                    address_type,
                    recipient_name,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    is_default,
                    created_at
                `,
                [
                    address_type,
                    recipient_name,
                    phone || null,
                    address_line1,
                    address_line2 || null,
                    city || null,
                    district || null,
                    postal_code || null,
                    country || null,
                    is_default,
                    addressId,
                    customerId
                ]
            );

            await client.query("COMMIT");

            res.json({
                success: true,
                message: "Shipping address updated successfully",
                address: result.rows[0]
            });
        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Update shipping address error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to update shipping address",
                error: error.message
            });
        } finally {
            client.release();
        }
    }
);

// ============================================================
// DELETE SHIPPING ADDRESS
// DELETE /api/customers/:customerId/addresses/:addressId
// ============================================================

router.delete(
    "/:customerId/addresses/:addressId",
    async (req, res) => {
        const { customerId, addressId } = req.params;

        try {
            const result = await pool.query(
                `
                DELETE FROM customer_addresses
                WHERE address_id = $1
                  AND customer_id = $2
                RETURNING
                    address_id,
                    customer_id,
                    address_type,
                    recipient_name
                `,
                [addressId, customerId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer address not found"
                });
            }

            res.json({
                success: true,
                message: "Shipping address deleted successfully",
                address: result.rows[0]
            });
        } catch (error) {
            console.error("Delete shipping address error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to delete shipping address",
                error: error.message
            });
        }
    }
);

// ============================================================
// SET DEFAULT SHIPPING ADDRESS
// PUT /api/customers/:customerId/addresses/:addressId/default
// ============================================================

router.put(
    "/:customerId/addresses/:addressId/default",
    async (req, res) => {
        const { customerId, addressId } = req.params;

        const client = await pool.connect();

        try {
            const addressResult = await client.query(
                `
                SELECT address_id, address_type
                FROM customer_addresses
                WHERE address_id = $1
                  AND customer_id = $2
                `,
                [addressId, customerId]
            );

            if (addressResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Customer address not found"
                });
            }

            const addressType = addressResult.rows[0].address_type;

            await client.query("BEGIN");

            await client.query(
                `
                UPDATE customer_addresses
                SET is_default = FALSE
                WHERE customer_id = $1
                  AND address_type = $2
                `,
                [customerId, addressType]
            );

            const result = await client.query(
                `
                UPDATE customer_addresses
                SET is_default = TRUE
                WHERE address_id = $1
                  AND customer_id = $2
                RETURNING
                    address_id,
                    customer_id,
                    address_type,
                    recipient_name,
                    phone,
                    address_line1,
                    address_line2,
                    city,
                    district,
                    postal_code,
                    country,
                    is_default,
                    created_at
                `,
                [addressId, customerId]
            );

            await client.query("COMMIT");

            res.json({
                success: true,
                message: "Default shipping address updated successfully",
                address: result.rows[0]
            });
        } catch (error) {
            await client.query("ROLLBACK");

            console.error("Set default shipping address error:", error);

            res.status(500).json({
                success: false,
                message: "Unable to set default shipping address",
                error: error.message
            });
        } finally {
            client.release();
        }
    }
);

module.exports = router;
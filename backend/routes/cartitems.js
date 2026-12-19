const express = require("express");
const router = express.Router();

const pool = require("../config/db");

// GET all items in a cart
router.get("/cart/:cartId", async (req, res) => {
    try {
        const { cartId } = req.params;

        const result = await pool.query(
            `
            SELECT
                ci.cart_item_id,
                ci.cart_id,
                ci.product_id,
                p.product_code,
                p.product_name,
                ci.variant_id,
                pv.variant_name,
                ci.quantity,
                ci.unit_price,
                (ci.quantity * ci.unit_price) AS line_total,
                ci.created_at,
                ci.updated_at
            FROM cart_items ci
            INNER JOIN products p
                ON ci.product_id = p.product_id
            LEFT JOIN product_variants pv
                ON ci.variant_id = pv.variant_id
            WHERE ci.cart_id = $1
            ORDER BY ci.cart_item_id
            `,
            [cartId]
        );

        res.json({
            success: true,
            count: result.rows.length,
            items: result.rows
        });

    } catch (error) {
        console.error("Cart Items API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to load cart items",
            error: error.message
        });
    }
});


// ADD product to cart
// If same product/variant already exists,
// increase quantity instead of creating duplicate row.
router.post("/", async (req, res) => {
    try {
        const {
            cart_id,
            product_id,
            variant_id,
            quantity
        } = req.body;

        const requestedQuantity = Number(quantity);

        if (!cart_id || !product_id || !quantity) {
            return res.status(400).json({
                success: false,
                message: "cart_id, product_id and quantity are required"
            });
        }

        if (requestedQuantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be greater than 0"
            });
        }

        // Get product price
        const productResult = await pool.query(
            `
            SELECT
                sale_price
            FROM products
            WHERE product_id = $1
              AND is_active = TRUE
            `,
            [product_id]
        );

        if (productResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found or inactive"
            });
        }

        let unitPrice = Number(productResult.rows[0].sale_price);

        // Validate variant and add additional price
        if (variant_id) {
            const variantResult = await pool.query(
                `
                SELECT
                    additional_price
                FROM product_variants
                WHERE variant_id = $1
                  AND product_id = $2
                  AND is_active = TRUE
                `,
                [variant_id, product_id]
            );

            if (variantResult.rows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "Product variant not found or inactive"
                });
            }

            unitPrice += Number(
                variantResult.rows[0].additional_price || 0
            );
        }

        // Check available inventory
        const stockResult = await pool.query(
            `
            SELECT
                (quantity - reserved_quantity) AS available_quantity
            FROM inventory
            WHERE product_id = $1
              AND (
                  variant_id = $2
                  OR (variant_id IS NULL AND $2 IS NULL)
              )
            LIMIT 1
            `,
            [product_id, variant_id || null]
        );

        if (stockResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Product is not available in inventory"
            });
        }

        const availableQuantity =
            Number(stockResult.rows[0].available_quantity);

        // Check whether product already exists in this cart
        const existingItemResult = await pool.query(
            `
            SELECT
                cart_item_id,
                quantity,
                unit_price
            FROM cart_items
            WHERE cart_id = $1
              AND product_id = $2
              AND (
                  variant_id = $3
                  OR (variant_id IS NULL AND $3 IS NULL)
              )
            LIMIT 1
            `,
            [
                cart_id,
                product_id,
                variant_id || null
            ]
        );

        // --------------------------------------------------
        // EXISTING ITEM: increase quantity
        // --------------------------------------------------
        if (existingItemResult.rows.length > 0) {
            const existingItem = existingItemResult.rows[0];

            const newQuantity =
                Number(existingItem.quantity) +
                requestedQuantity;

            if (newQuantity > availableQuantity) {
                return res.status(400).json({
                    success: false,
                    message: `Only ${availableQuantity} units available. Current cart quantity is ${existingItem.quantity}.`
                });
            }

            const updateResult = await pool.query(
                `
                UPDATE cart_items
                SET
                    quantity = $1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE cart_item_id = $2
                RETURNING
                    cart_item_id,
                    cart_id,
                    product_id,
                    variant_id,
                    quantity,
                    unit_price,
                    created_at,
                    updated_at
                `,
                [
                    newQuantity,
                    existingItem.cart_item_id
                ]
            );

            return res.json({
                success: true,
                message: "Product quantity increased successfully",
                item: updateResult.rows[0]
            });
        }

        // --------------------------------------------------
        // NEW ITEM: create new cart row
        // --------------------------------------------------
        if (requestedQuantity > availableQuantity) {
            return res.status(400).json({
                success: false,
                message: `Only ${availableQuantity} units available`
            });
        }

        const result = await pool.query(
            `
            INSERT INTO cart_items (
                cart_id,
                product_id,
                variant_id,
                quantity,
                unit_price
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING
                cart_item_id,
                cart_id,
                product_id,
                variant_id,
                quantity,
                unit_price,
                created_at,
                updated_at
            `,
            [
                cart_id,
                product_id,
                variant_id || null,
                requestedQuantity,
                unitPrice
            ]
        );

        res.status(201).json({
            success: true,
            message: "Product added to cart successfully",
            item: result.rows[0]
        });

    } catch (error) {
        console.error("Add Cart Item API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to add product to cart",
            error: error.message
        });
    }
});


// UPDATE cart item quantity
router.put("/:cartItemId", async (req, res) => {
    try {
        const { cartItemId } = req.params;
        const { quantity } = req.body;

        const newQuantity = Number(quantity);

        if (!quantity || newQuantity <= 0) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be greater than 0"
            });
        }

        const itemResult = await pool.query(
            `
            SELECT
                cart_item_id,
                cart_id,
                product_id,
                variant_id
            FROM cart_items
            WHERE cart_item_id = $1
            `,
            [cartItemId]
        );

        if (itemResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        const item = itemResult.rows[0];

        const stockResult = await pool.query(
            `
            SELECT
                (quantity - reserved_quantity) AS available_quantity
            FROM inventory
            WHERE product_id = $1
              AND (
                  variant_id = $2
                  OR (variant_id IS NULL AND $2 IS NULL)
              )
            LIMIT 1
            `,
            [
                item.product_id,
                item.variant_id
            ]
        );

        if (stockResult.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Product is not available in inventory"
            });
        }

        const availableQuantity =
            Number(stockResult.rows[0].available_quantity);

        if (newQuantity > availableQuantity) {
            return res.status(400).json({
                success: false,
                message: `Only ${availableQuantity} units available`
            });
        }

        const result = await pool.query(
            `
            UPDATE cart_items
            SET
                quantity = $1,
                updated_at = CURRENT_TIMESTAMP
            WHERE cart_item_id = $2
            RETURNING
                cart_item_id,
                cart_id,
                product_id,
                variant_id,
                quantity,
                unit_price,
                created_at,
                updated_at
            `,
            [
                newQuantity,
                cartItemId
            ]
        );

        res.json({
            success: true,
            message: "Cart item updated successfully",
            item: result.rows[0]
        });

    } catch (error) {
        console.error("Update Cart Item API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to update cart item",
            error: error.message
        });
    }
});


// DELETE cart item
router.delete("/:cartItemId", async (req, res) => {
    try {
        const { cartItemId } = req.params;

        const result = await pool.query(
            `
            DELETE FROM cart_items
            WHERE cart_item_id = $1
            RETURNING cart_item_id
            `,
            [cartItemId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found"
            });
        }

        res.json({
            success: true,
            message: "Cart item deleted successfully",
            cart_item_id: result.rows[0].cart_item_id
        });

    } catch (error) {
        console.error("Delete Cart Item API error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to delete cart item",
            error: error.message
        });
    }
});


module.exports = router;
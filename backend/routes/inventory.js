const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const {
    authenticateToken,
    requireAdmin
} = require("../middleware/authMiddleware");

// ============================================================
// GET ALL INVENTORY
// ============================================================
router.get("/", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                i.inventory_id,
                i.warehouse_id,
                w.warehouse_name,
                i.product_id,
                p.product_code,
                p.product_name,
                i.variant_id,
                pv.variant_name,
                i.quantity,
                i.reserved_quantity,
                (i.quantity - i.reserved_quantity) AS available_quantity,
                i.reorder_level,
                i.average_cost,
                i.created_at,
                i.updated_at
            FROM inventory i
            INNER JOIN warehouses w
                ON i.warehouse_id = w.warehouse_id
            INNER JOIN products p
                ON i.product_id = p.product_id
            LEFT JOIN product_variants pv
                ON i.variant_id = pv.variant_id
            ORDER BY i.inventory_id
        `);

        return res.json({
            success: true,
            count: result.rows.length,
            inventory: result.rows
        });
    } catch (error) {
        console.error("Inventory API error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load inventory"
        });
    }
});

// ============================================================
// GET INVENTORY FOR A SPECIFIC PRODUCT
// ============================================================
router.get("/product/:productId", async (req, res) => {
    try {
        const productId = Number(req.params.productId);

        if (!Number.isSafeInteger(productId) || productId <= 0) {
            return res.status(400).json({
                success: false,
                message: "A valid product ID is required"
            });
        }

        const result = await pool.query(`
            SELECT
                i.inventory_id,
                i.warehouse_id,
                w.warehouse_name,
                i.product_id,
                p.product_code,
                p.product_name,
                i.variant_id,
                pv.variant_name,
                i.quantity,
                i.reserved_quantity,
                (i.quantity - i.reserved_quantity) AS available_quantity,
                i.reorder_level,
                i.average_cost,
                i.created_at,
                i.updated_at
            FROM inventory i
            INNER JOIN warehouses w
                ON i.warehouse_id = w.warehouse_id
            INNER JOIN products p
                ON i.product_id = p.product_id
            LEFT JOIN product_variants pv
                ON i.variant_id = pv.variant_id
            WHERE i.product_id = $1
            ORDER BY i.inventory_id
        `, [productId]);

        return res.json({
            success: true,
            count: result.rows.length,
            inventory: result.rows
        });
    } catch (error) {
        console.error("Product Inventory API error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to load product inventory"
        });
    }
});

// ============================================================
// ADMIN STOCK ADJUSTMENT
// POST /api/inventory/adjust
// ============================================================
router.post(
    "/adjust",
    authenticateToken,
    requireAdmin,
    async (req, res) => {
        const {
            inventory_id,
            movement_type,
            adjustment_quantity,
            reason
        } = req.body || {};

        const inventoryId = Number(inventory_id);
        const adjustment = Number(adjustment_quantity);
        const movementType = String(movement_type || "")
            .trim()
            .toUpperCase();
        const adjustmentReason =
            typeof reason === "string" ? reason.trim() : "";
        const performedBy = req.user && req.user.user_id;

        if (
            !Number.isSafeInteger(inventoryId) ||
            inventoryId <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid inventory_id is required"
            });
        }

        if (
            adjustment_quantity === undefined ||
            adjustment_quantity === null ||
            adjustment_quantity === "" ||
            !Number.isFinite(adjustment) ||
            adjustment <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Adjustment quantity must be greater than zero"
            });
        }

        if (!["INCREASE", "DECREASE"].includes(movementType)) {
            return res.status(400).json({
                success: false,
                message: "Movement type must be INCREASE or DECREASE"
            });
        }

        if (!adjustmentReason) {
            return res.status(400).json({
                success: false,
                message: "A reason for the adjustment is required"
            });
        }

        if (!performedBy) {
            return res.status(401).json({
                success: false,
                message: "Authenticated user ID is missing"
            });
        }

        const client = await pool.connect();
        let transactionStarted = false;

        try {
            await client.query("BEGIN");
            transactionStarted = true;

            // Lock the selected row to prevent concurrent adjustments.
            const inventoryResult = await client.query(`
                SELECT
                    inventory_id,
                    warehouse_id,
                    product_id,
                    variant_id,
                    quantity,
                    reserved_quantity
                FROM inventory
                WHERE inventory_id = $1
                FOR UPDATE
            `, [inventoryId]);

            if (inventoryResult.rows.length === 0) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(404).json({
                    success: false,
                    message: "Inventory record not found"
                });
            }

            const current = inventoryResult.rows[0];
            const quantityBefore = Number(current.quantity);
            const reservedQuantity = Number(current.reserved_quantity);

            const quantityAfter =
                movementType === "INCREASE"
                    ? quantityBefore + adjustment
                    : quantityBefore - adjustment;

            if (
                !Number.isFinite(quantityAfter) ||
                quantityAfter < 0
            ) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(400).json({
                    success: false,
                    message: "Adjustment would result in negative stock",
                    quantity_before: quantityBefore,
                    adjustment_quantity: adjustment
                });
            }

            if (quantityAfter < reservedQuantity) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(400).json({
                    success: false,
                    message: "Stock cannot be reduced below reserved quantity",
                    quantity_before: quantityBefore,
                    reserved_quantity: reservedQuantity,
                    available_quantity: quantityBefore - reservedQuantity,
                    adjustment_quantity: adjustment
                });
            }

            // Update inventory within the same transaction.
            const updatedResult = await client.query(`
                UPDATE inventory
                SET
                    quantity = $1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE inventory_id = $2
                RETURNING
                    inventory_id,
                    warehouse_id,
                    product_id,
                    variant_id,
                    quantity,
                    reserved_quantity,
                    (quantity - reserved_quantity) AS available_quantity,
                    reorder_level,
                    average_cost,
                    updated_at
            `, [quantityAfter, inventoryId]);

            // Record the stock movement and authenticated admin.
            const movementResult = await client.query(`
                INSERT INTO stock_movements (
                    inventory_id,
                    warehouse_id,
                    product_id,
                    variant_id,
                    movement_type,
                    adjustment_quantity,
                    quantity_before,
                    quantity_after,
                    reason,
                    performed_by
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                RETURNING *
            `, [
                current.inventory_id,
                current.warehouse_id,
                current.product_id,
                current.variant_id,
                movementType,
                adjustment,
                quantityBefore,
                quantityAfter,
                adjustmentReason,
                performedBy
            ]);

            await client.query("COMMIT");
            transactionStarted = false;

            return res.status(200).json({
                success: true,
                message: "Stock adjusted successfully",
                inventory: updatedResult.rows[0],
                movement: movementResult.rows[0]
            });
        } catch (error) {
            if (transactionStarted) {
                try {
                    await client.query("ROLLBACK");
                } catch (rollbackError) {
                    console.error(
                        "Stock adjustment rollback error:",
                        rollbackError
                    );
                }
            }

            console.error("Stock adjustment API error:", error);

            return res.status(500).json({
                success: false,
                message: "Stock adjustment failed"
            });
        } finally {
            client.release();
        }
    }
);

module.exports = router;

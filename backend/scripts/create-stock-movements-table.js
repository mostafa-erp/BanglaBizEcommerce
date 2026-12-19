const pool = require("../config/db");

async function main() {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        await client.query(`
            CREATE TABLE IF NOT EXISTS stock_movements (
                movement_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                inventory_id BIGINT NOT NULL
                    REFERENCES inventory(inventory_id),
                warehouse_id BIGINT NOT NULL
                    REFERENCES warehouses(warehouse_id),
                product_id BIGINT NOT NULL
                    REFERENCES products(product_id),
                variant_id BIGINT NULL
                    REFERENCES product_variants(variant_id),
                movement_type VARCHAR(20) NOT NULL
                    CHECK (movement_type IN ('INCREASE', 'DECREASE')),
                adjustment_quantity NUMERIC NOT NULL
                    CHECK (adjustment_quantity > 0),
                quantity_before NUMERIC NOT NULL
                    CHECK (quantity_before >= 0),
                quantity_after NUMERIC NOT NULL
                    CHECK (quantity_after >= 0),
                reason TEXT NOT NULL
                    CHECK (length(trim(reason)) > 0),
                performed_by BIGINT NOT NULL
                    REFERENCES users(user_id),
                created_at TIMESTAMP WITHOUT TIME ZONE
                    NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_stock_movements_inventory
            ON stock_movements (inventory_id, created_at DESC)
        `);

        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_stock_movements_created_at
            ON stock_movements (created_at DESC)
        `);

        await client.query("COMMIT");
        console.log("SUCCESS: stock_movements table and indexes are ready.");
        console.log("Existing inventory quantities were not changed.");
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("FAILED:", error.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

main();

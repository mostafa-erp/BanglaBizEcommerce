const pool = require("./config/db");

async function inspect() {
    try {
        const result = await pool.query(`
            SELECT
                table_name,
                column_name,
                data_type,
                is_nullable,
                column_default
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name IN (
                  'inventory',
                  'inventory_movements',
                  'stock_movements'
              )
            ORDER BY table_name, ordinal_position
        `);

        console.table(result.rows);
    } catch (error) {
        console.error("Inspection failed:", error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
}

inspect();

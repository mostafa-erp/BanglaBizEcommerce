const pool = require("./config/db");

(async () => {
    try {
        const result = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
              AND table_type = 'BASE TABLE'
            ORDER BY table_name
        `);
        console.log("\nDATABASE TABLES:");
        console.table(result.rows);

        const details = await pool.query(`
            SELECT table_name, column_name, data_type
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name IN (
                  'orders', 'order_items', 'products',
                  'inventory', 'purchases', 'purchase_items',
                  'payments', 'warehouses'
              )
            ORDER BY table_name, ordinal_position
        `);
        console.log("\nRELATED TABLE COLUMNS:");
        console.table(details.rows);
    } catch (error) {
        console.error("Inspection failed:", error.message);
    } finally {
        await pool.end();
    }
})();

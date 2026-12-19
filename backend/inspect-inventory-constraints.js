const pool = require("./config/db");

(async () => {
    try {
        const result = await pool.query(`
            SELECT
                tc.constraint_name,
                tc.constraint_type,
                kcu.column_name,
                ccu.table_name AS referenced_table,
                ccu.column_name AS referenced_column
            FROM information_schema.table_constraints tc
            LEFT JOIN information_schema.key_column_usage kcu
                ON tc.constraint_name = kcu.constraint_name
                AND tc.constraint_schema = kcu.constraint_schema
            LEFT JOIN information_schema.constraint_column_usage ccu
                ON tc.constraint_name = ccu.constraint_name
                AND tc.constraint_schema = ccu.constraint_schema
            WHERE tc.table_schema = 'public'
                AND tc.table_name = 'inventory'
            ORDER BY tc.constraint_type, tc.constraint_name
        `);

        console.table(result.rows);
    } catch (error) {
        console.error("Inspection failed:", error.message);
    } finally {
        await pool.end();
    }
})();

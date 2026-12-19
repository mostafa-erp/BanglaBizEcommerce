const pool = require("./config/db");

async function checkTables() {
    try {
        const result = await pool.query(`
            SELECT table_name
            FROM information_schema.tables
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);

        console.table(result.rows);
    } catch (error) {
        console.error("Database error:", error);
    } finally {
        await pool.end();
    }
}

checkTables();
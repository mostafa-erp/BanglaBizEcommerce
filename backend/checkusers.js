const pool = require("./config/db");

async function checkUsers() {
    try {
        const result = await pool.query(`
            SELECT
                column_name,
                data_type,
                is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'users'
            ORDER BY ordinal_position
        `);

        console.table(result.rows);
    } catch (error) {
        console.error("Database error:", error);
    } finally {
        await pool.end();
    }
}

checkUsers();
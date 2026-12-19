const pool = require("./config/db");

async function testDatabase() {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database_name, version() AS postgres_version"
        );

        console.log("Database connection successful!");
        console.log("Database:", result.rows[0].database_name);
        console.log("PostgreSQL:", result.rows[0].postgres_version);

    } catch (error) {
        console.error("Database connection failed!");
        console.error(error.message);

    } finally {
        await pool.end();
    }
}

testDatabase();
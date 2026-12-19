const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();
const categoriesRoutes = require("./routes/categories");
const productsRoutes = require("./routes/products");
const productImagesRoutes = require("./routes/productImages");
const productVariantsRoutes = require("./routes/productVariants");
const inventoryRoutes = require("./routes/inventory");
const cartsRoutes = require("./routes/carts");
const cartItemsRoutes = require("./routes/cartItems");
const ordersRoutes = require("./routes/orders");
const paymentsRoutes = require("./routes/payments");
const shipmentsRoutes = require("./routes/shipments");
const shippingMethodsRoutes = require("./routes/shippingMethods");
const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");
const customersRoutes = require("./routes/customers");
const warehousesRoutes = require("./routes/warehouses");
const reportsRouter = require("./routes/reports");
const pool = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// Test API
app.get("/", (req, res) => {
    res.json({
        message: "BanglaBizEcommerce API is running"
    });
});

// Test database through API
app.get("/api/test-db", async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT current_database() AS database_name, version() AS postgres_version"
        );

        res.json({
            success: true,
            database: result.rows[0].database_name,
            postgres: result.rows[0].postgres_version
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Database connection failed",
            error: error.message
        });
    }
});

// Categories API
app.use("/api/categories", categoriesRoutes);

// Products API
app.use("/api/products", productsRoutes);
// Product Images API
app.use("/api/product-images", productImagesRoutes);
// Product Variants API
app.use("/api/product-variants", productVariantsRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/warehouses", warehousesRoutes);
app.use("/api/carts", cartsRoutes);
app.use("/api/cart-items", cartItemsRoutes);
app.use("/api/orders", ordersRoutes);
// Customers API
app.use("/api/customers", customersRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/shipments", shipmentsRoutes);
app.use("/api/shipping-methods", shippingMethodsRoutes);
app.use("/api/reports", reportsRouter);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);


const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(
        `BanglaBizEcommerce API running at http://localhost:${PORT}`
    );
});
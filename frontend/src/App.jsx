import { useEffect, useState } from "react";
import { writeXlsx } from "hucre/xlsx";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";

const API_URL = "http://localhost:5000/api";
const WAREHOUSE_ID = 1;

function App() {
    const [authUser, setAuthUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("banglabiz_user");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch (error) {
            console.error("Saved user error:", error);
            return null;
        }
    });

    const [authToken, setAuthToken] = useState(() =>
        localStorage.getItem("banglabiz_token") || ""
    );

    const CUSTOMER_ID = authUser?.customer_id || null;

    const [loginUsername, setLoginUsername] = useState("");
    const [loginPassword, setLoginPassword] = useState("");
    const [showLoginPassword, setShowLoginPassword] = useState(false);
    const [loginLoading, setLoginLoading] = useState(false);
    const [loginError, setLoginError] = useState("");

    const [products, setProducts] = useState([]);
    const [cart, setCart] = useState(null);
    const [cartItems, setCartItems] = useState([]);
    const [orders, setOrders] = useState([]);

    const [customers, setCustomers] = useState([]);
    const [customersLoading, setCustomersLoading] = useState(false);
    const [selectedCustomer, setSelectedCustomer] = useState(null);

    const [newCustomerSaving, setNewCustomerSaving] = useState(false);
    const [newCustomerForm, setNewCustomerForm] = useState({
    customer_code: "",
    customer_name: "",
    email: "",
    phone: "",
    mobile: "",
    address_line1: "",
    address_line2: "",
    city: "",
    district: "",
    postal_code: "",
    country: "Bangladesh",
    gender: "",
    is_active: true,
});

    const [customerFormOpen, setCustomerFormOpen] = useState(false);
    const [customerEditing, setCustomerEditing] = useState(null);
    const [customerSaving, setCustomerSaving] = useState(false);
    const [customerForm, setCustomerForm] = useState({});

    const [addressFormOpen, setAddressFormOpen] = useState(false);
    const [addressEditing, setAddressEditing] = useState(null);
    const [addressSaving, setAddressSaving] = useState(false);

    const [addressType, setAddressType] = useState("SHIPPING");
    const [addressRecipientName, setAddressRecipientName] = useState("");
    const [addressPhone, setAddressPhone] = useState("");
    const [addressLine1, setAddressLine1] = useState("");
    const [addressLine2, setAddressLine2] = useState("");
    const [addressCity, setAddressCity] = useState("Dhaka");
    const [addressDistrict, setAddressDistrict] = useState("Dhaka");
    const [addressPostalCode, setAddressPostalCode] = useState("");
    const [addressCountry, setAddressCountry] = useState("Bangladesh");
    const [addressIsDefault, setAddressIsDefault] = useState(false);

    const [selectedOrder, setSelectedOrder] = useState(null);
    const [adminView, setAdminView] = useState("dashboard");

    // ============================================================
    // REPORTS MODULE STATE
    // ============================================================
    const [reportData, setReportData] = useState({
        dashboard: null,
        sales: [],
        salesTrends: [],
        orderStatus: [],
        topProducts: [],
        payments: [],
        paymentTransactions: [],
        outstanding: [],
        inventory: null,
        customers: null,
        shipments: null,
    });

    const [reportsLoading, setReportsLoading] = useState(false);
    const [reportsError, setReportsError] = useState("");

    const [reportFromDate, setReportFromDate] = useState("");
    const [reportToDate, setReportToDate] = useState("");

    const [activeReportTab, setActiveReportTab] = useState("overview");

    const [reportPage, setReportPage] = useState(1);
    const [reportSearch, setReportSearch] = useState("");
    const [reportExporting, setReportExporting] = useState(false);


    const [adminUsers, setAdminUsers] = useState([]);
    const [adminUsersLoading, setAdminUsersLoading] = useState(false);
    const [adminUserSaving, setAdminUserSaving] = useState(false);

    const [adminUserForm, setAdminUserForm] = useState({
        username: "",
        password: "",
        full_name: "",
        email: "",
        phone: "",
        role: "CUSTOMER",
    });


    const [categories, setCategories] = useState([]);
    const [showProductForm, setShowProductForm] = useState(false);
    const [editingProductId, setEditingProductId] = useState(null);

    const [productSaving, setProductSaving] = useState(false);
    const [productImage, setProductImage] = useState(null);
    const [productImagePreview, setProductImagePreview] = useState("");

    const [productForm, setProductForm] = useState({
        category_id: "",
        product_code: "",
        product_name: "",
        slug: "",
        sku: "",
        barcode: "",
        short_description: "",
        description: "",
        purchase_price: "0",
        sale_price: "0",
        discount_price: "",
        tax_rate: "0",
        weight: "",
        stock_quantity: "0",
        minimum_stock: "0",
        is_featured: false,
        is_active: true,
    });


    const [selectedShipment, setSelectedShipment] = useState(null);
    const [shippingMethods, setShippingMethods] = useState([]);
    const [shipmentCourierName, setShipmentCourierName] = useState("");
    const [shipmentTrackingNumber, setShipmentTrackingNumber] = useState("");

    const [loading, setLoading] = useState(false);
    const [detailsLoading, setDetailsLoading] = useState(false);
    const [addingProductId, setAddingProductId] = useState(null);

    const [message, setMessage] = useState("");

    const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState("COD");
    const [paymentMethod, setPaymentMethod] = useState("COD");
    const [paymentAmount, setPaymentAmount] = useState("");
    const [transactionId, setTransactionId] = useState("");
    const [paymentRemarks, setPaymentRemarks] = useState("");
    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentVerified, setPaymentVerified] = useState(false);

    const [shipmentMethodId, setShipmentMethodId] = useState("");
    const [trackingNumber, setTrackingNumber] = useState("");
    const [courierName, setCourierName] = useState("");
    const [estimatedDeliveryDate, setEstimatedDeliveryDate] = useState("");
    const [recipientName, setRecipientName] = useState("");
    const [recipientPhone, setRecipientPhone] = useState("");

    const [shipmentAddressLine1, setShipmentAddressLine1] = useState("");
    const [shipmentCity, setShipmentCity] = useState("Dhaka");
    const [shipmentDistrict, setShipmentDistrict] = useState("Dhaka");
    const [shipmentPostalCode, setShipmentPostalCode] = useState("");
    const [shipments, setShipments] = useState([]);
    const [inventory, setInventory] = useState([]);
    const [inventoryLoading, setInventoryLoading] = useState(false);


    const [stockAdjustInventoryId, setStockAdjustInventoryId] = useState("");
    const [stockAdjustMovementType, setStockAdjustMovementType] = useState("INCREASE");
    const [stockAdjustQuantity, setStockAdjustQuantity] = useState("1");
    const [stockAdjustReason, setStockAdjustReason] = useState("");
    const [stockAdjustLoading, setStockAdjustLoading] = useState(false);


    const [deliveryNote, setDeliveryNote] = useState("");

    const [shipmentLoading, setShipmentLoading] = useState(false);
    const [shipmentStatusLoading, setShipmentStatusLoading] = useState(false);
useEffect(() => {
    console.log("ADMIN VIEW CHANGED:", adminView);
    console.log("AUTH USER ROLE:", authUser?.role);
}, [adminView, authUser]);

 useEffect(() => {
    if (!authUser) {
        return;
    }

    // ============================================================
    // ADMIN LOGIN
    // ============================================================
    if (authUser.role === "ADMIN") {
    loadProducts();
    loadOrders();
    loadCustomers();
    loadShippingMethods();
    loadShipments();
    loadInventory();
    return;
}

    // ============================================================
    // CUSTOMER LOGIN
    // ============================================================
    if (!authUser.customer_id) {
        return;
    }

    loadProducts();
    loadCart();
    loadOrders();
    loadShippingMethods();
    loadCustomers();

}, [authUser]);

useEffect(() => {
    if (
        authUser?.role !== "ADMIN" ||
        adminView !== "reports"
    ) {
        return;
    }

    loadReports();

}, [
    authUser,
    adminView,
    reportFromDate,
    reportToDate,
    reportPage,
    reportSearch,
]);


    function getAuthHeaders(includeJson = false) {
        const headers = {};

        if (includeJson) {
            headers["Content-Type"] = "application/json";
        }

        if (authToken) {
            headers["Authorization"] = `Bearer ${authToken}`;
        }

        return headers;
    }

async function loadAdminUsers() {
    setAdminUsersLoading(true);

    try {
        const response = await fetch(`${API_URL}/admin/users`, {
            method: "GET",
            headers: getAuthHeaders(),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load users.");
        }

        setAdminUsers(data.users || []);
    } catch (error) {
        console.error("Load Admin Users Error:", error);
        setMessage(error.message || "Unable to load users.");
    } finally {
        setAdminUsersLoading(false);
    }
}


async function handleLogin(event) {
    event.preventDefault();

    setLoginError("");

    const username = loginUsername.trim();
    const password = loginPassword;

    if (!username || !password) {
        setLoginError("Username and password are required.");
        return;
    }

    setLoginLoading(true);

    try {
        // ====================================================
        // LOGIN
        // ====================================================
        const response = await fetch(
            `${API_URL}/auth/login`,
            {
                method: "POST",
             headers: {
                     ...getAuthHeaders(true),
                  },
                body: JSON.stringify({
                    username,
                    password,
                }),
            }
        );

        const data = await response.json();

        // ====================================================
        // LOGIN VALIDATION
        // ====================================================
        if (
            !response.ok ||
            !data.success ||
            !data.token ||
            !data.user
        ) {
            setLoginError(
                data.message ||
                "Invalid username or password."
            );
            return;
        }


// ====================================================
// ADMIN LOGIN
// ====================================================
if (data.user.role === "ADMIN") {

    console.log("ADMIN login detected.");

    // ------------------------------------------------
    // Verify Admin Access
    // ------------------------------------------------
    const adminResponse = await fetch(
        `${API_URL}/admin/test`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${data.token}`,
            },
        }
    );

    const adminData = await adminResponse.json();

    if (
        !adminResponse.ok ||
        !adminData.success
    ) {
        setLoginError(
            adminData.message ||
            "Admin access denied."
        );
        return;
    }

    console.log(
        "Admin authentication successful:",
        adminData
    );

    // ------------------------------------------------
    // SAVE ADMIN SESSION
    // ------------------------------------------------
    localStorage.setItem(
        "banglabiz_token",
        data.token
    );

    localStorage.setItem(
        "banglabiz_user",
        JSON.stringify(data.user)
    );

    // ------------------------------------------------
    // UPDATE EXISTING APP AUTH STATE
    // ------------------------------------------------
    setAuthToken(data.token);
    setAuthUser(data.user);

    // ------------------------------------------------
    // IMPORTANT:
    // STOP HERE.
    //
    // Admin must NOT continue into
    // customer/cart/order initialization.
    // ------------------------------------------------
    return;
}
        // ====================================================
        // CUSTOMER LOGIN
        // ====================================================
        if (data.user.role === "CUSTOMER") {

            if (!data.user.customer_id) {
                setLoginError(
                    "This user is not linked to a customer account."
                );
                return;
            }

            // ------------------------------------------------
            // Save Customer Authentication
            // ------------------------------------------------
            localStorage.setItem(
                "banglabiz_token",
                data.token
            );

            localStorage.setItem(
                "banglabiz_user",
                JSON.stringify(data.user)
            );

            setAuthToken(data.token);
            setAuthUser(data.user);

            setLoginPassword("");
            setLoginError("");

            return;
        }

        // ====================================================
        // UNKNOWN ROLE
        // ====================================================
        setLoginError(
            "User role is not authorized."
        );

    } catch (error) {
        console.error("Login error:", error);

        setLoginError(
            "Unable to connect to the server. Please try again."
        );
    } finally {
        setLoginLoading(false);
    }
}


    function handleLogout() {
        localStorage.removeItem("banglabiz_token");
        localStorage.removeItem("banglabiz_user");

        setAuthToken("");
        setAuthUser(null);
        setLoginUsername("");
        setLoginPassword("");
        setLoginError("");
        setSelectedOrder(null);
        setSelectedShipment(null);
        setCart(null);
        setCartItems([]);
        setOrders([]);
        setProducts([]);
        setSelectedCustomer(null);
    }

 function showMessage(text) {
    setMessage(text);

    setTimeout(() => {
        setMessage("");
    }, 15000);
}

    function formatMoney(value) {
        return Number(value || 0).toLocaleString("en-BD", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    function formatDate(value) {
        if (!value) return "-";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleString("en-BD");
    }

    function formatDateOnly(value) {
        if (!value) return "-";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleDateString("en-BD");
    }

    function getOrderStatusClass(status) {
        const value = String(status || "").toLowerCase();

        if (
            value === "delivered" ||
            value === "completed"
        ) {
            return "status delivered";
        }

        if (
            value === "cancelled" ||
            value === "canceled"
        ) {
            return "status cancelled";
        }

        if (
            value === "pending" ||
            value === "packed"
        ) {
            return "status pending";
        }

        return "status other";
    }

    function resetShipmentForm() {
        setShipmentMethodId("");
        setTrackingNumber("");
        setCourierName("");
        setEstimatedDeliveryDate("");
        setRecipientName("");
        setRecipientPhone("");
        setShipmentAddressLine1("");
        setShipmentCity("Dhaka");
        setShipmentDistrict("Dhaka");
        setShipmentPostalCode("");
        setDeliveryNote("");
    }

    function populateShipmentForm(shipment) {
        if (!shipment) {
            resetShipmentForm();
            return;
        }

        setShipmentMethodId(
            shipment.shipping_method_id
                ? String(shipment.shipping_method_id)
                : ""
        );

        setTrackingNumber(
            shipment.tracking_number || ""
        );

        setCourierName(
            shipment.courier_name || ""
        );

        setEstimatedDeliveryDate(
            shipment.estimated_delivery_date
                ? String(
                    shipment.estimated_delivery_date
                ).substring(0, 10)
                : ""
        );

        setRecipientName(
            shipment.recipient_name || ""
        );

        setRecipientPhone(
            shipment.recipient_phone || ""
        );

        setShipmentAddressLine1(
            shipment.address_line1 || ""
        );

        setShipmentCity(
            shipment.city || "Dhaka"
        );

        setShipmentDistrict(
            shipment.district || "Dhaka"
        );

        setShipmentPostalCode(
            shipment.postal_code || ""
        );

        setDeliveryNote(
            shipment.delivery_note || ""
        );
    }

async function saveAdminShipmentChanges(
    shipmentId,
    newStatus,
    courierName = shipmentCourierName,
    trackingNumber = shipmentTrackingNumber
) {
 console.log("FIRST UPDATE SHIPMENT FUNCTION ENTERED");
    try {
        console.log("Saving shipment:", {
    shipmentId,
    newStatus,
    courierName,
    trackingNumber
});
        const response = await fetch(
            `${API_URL}/shipments/${shipmentId}/status`,
            {
                method: "PUT",
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    shipment_status: newStatus,
                    courier_name: courierName,
                    tracking_number: trackingNumber
                })
            }
        );

        const data = await response.json();
        console.log("Save shipment response:", response.status, data);

        if (!response.ok || !data.success) {
            showMessage(
                data.message ||
                "Unable to update shipment."
            );
            return;
        }

        setSelectedShipment((prev) => ({
            ...prev,
            ...data.shipment
        }));

        setShipmentCourierName(
            data.shipment.courier_name || ""
        );

        setShipmentTrackingNumber(
            data.shipment.tracking_number || ""
        );

        await loadShipments();
        await loadOrders();

        showMessage(
            "Shipment updated successfully."
        );

    } catch (error) {
        console.error("Update Shipment error:", error);

        showMessage(
            "Unable to update shipment. Please check the server."
        );
    }
}

async function loadProducts() {
    try {
        const [productsResponse, inventoryResponse] =
            await Promise.all([
                fetch(`${API_URL}/products`),
                fetch(`${API_URL}/inventory`),
            ]);

        const productsData = await productsResponse.json();
        const inventoryData = await inventoryResponse.json();

        if (
            !productsResponse.ok ||
            !productsData.success
        ) {
            throw new Error(
                productsData.message || "Unable to load products."
            );
        }

        const productList = productsData.products || [];
        const inventoryList = inventoryResponse.ok &&
            inventoryData.success
                ? inventoryData.inventory || []
                : [];

        const productsWithDetails = await Promise.all(
            productList.map(async (product) => {
                const stockRecord = inventoryList.find(
                    (item) =>
                        Number(item.product_id) ===
                        Number(product.product_id)
                );

                let imageUrl = null;

                try {
                    const imageResponse = await fetch(
                        `${API_URL}/product-images/${product.product_id}`
                    );

                    if (imageResponse.ok) {
                        const imageData = await imageResponse.json();

                        const primaryImage =
                            imageData.images?.find(
                                (image) => image.is_primary
                            ) || imageData.images?.[0];

                        imageUrl = primaryImage?.image_url || null;
                    }
                } catch (imageError) {
                    console.error(
                        `Image loading error for product ${product.product_id}:`,
                        imageError
                    );
                }

                return {
                    ...product,
                    image_url: imageUrl,
                    available_quantity: stockRecord
                        ? Number(stockRecord.available_quantity)
                        : 0,
                };
            })
        );

        setProducts(productsWithDetails);
    } catch (error) {
        console.error("Products error:", error);
        showMessage("Unable to load products.");
    }
}
async function loadCategories() {
    try {
        const response = await fetch(
            `${API_URL}/categories`
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Unable to load categories."
            );
        }

        setCategories(data.categories || []);
    } catch (error) {
        console.error("Categories error:", error);
        showMessage("Unable to load product categories.");
    }
}


function startEditProduct(product) {
    setEditingProductId(product.product_id);

    setProductForm({
        category_id: String(product.category_id ?? ""),
        product_code: product.product_code ?? "",
        product_name: product.product_name ?? "",
        slug: product.slug ?? "",
        sku: product.sku ?? "",
        barcode: product.barcode ?? "",
        short_description: product.short_description ?? "",
        description: product.description ?? "",
        purchase_price: String(product.purchase_price ?? "0"),
        sale_price: String(product.sale_price ?? "0"),
        discount_price:
            product.discount_price == null
                ? ""
                : String(product.discount_price),
        tax_rate: String(product.tax_rate ?? "0"),
        weight: product.weight == null
            ? ""
            : String(product.weight),
        stock_quantity: String(product.stock_quantity ?? "0"),
        minimum_stock: String(product.minimum_stock ?? "0"),
        is_featured: Boolean(product.is_featured),
        is_active: Boolean(product.is_active),
    });

    setProductImage(null);

    setProductImagePreview(
        product.image_url
            ? `${API_URL.replace(/\/api\/?$/, "")}${product.image_url}`
            : ""
    );

    setShowProductForm(true);
    setMessage("");
}


async function saveProduct(event) {
    event.preventDefault();

    if (
        !productForm.category_id ||
        !productForm.product_code.trim() ||
        !productForm.product_name.trim()
    ) {
        showMessage(
            "Category, product code, and product name are required."
        );
        return;
    }

    setProductSaving(true);
    setMessage("");

    try {
        const isEditing = editingProductId !== null;

        const payload = {
            ...productForm,
            category_id: Number(productForm.category_id),
            purchase_price: Number(productForm.purchase_price || 0),
            sale_price: Number(productForm.sale_price || 0),
            discount_price:
                productForm.discount_price === ""
                    ? null
                    : Number(productForm.discount_price),
            tax_rate: Number(productForm.tax_rate || 0),
            weight:
                productForm.weight === ""
                    ? null
                    : Number(productForm.weight),
            minimum_stock: Number(productForm.minimum_stock || 0),
        };

        // Stock is set only when creating a new product.
        if (!isEditing) {
            payload.stock_quantity = Number(
                productForm.stock_quantity || 0
            );
            payload.warehouse_id = WAREHOUSE_ID;
        } else {
            delete payload.stock_quantity;
        }

        const response = await fetch(
            isEditing
                ? `${API_URL}/products/${editingProductId}`
                : `${API_URL}/products`,
            {
                method: isEditing ? "PUT" : "POST",
                headers: {
                    "Content-Type": "application/json",
                    ...(isEditing ? getAuthHeaders() : {}),
                },
                body: JSON.stringify(payload),
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message ||
                    (isEditing
                        ? "Unable to update product."
                        : "Unable to create product.")
            );
        }

        let imageUploadMessage = "";

        if (productImage) {
            try {
                const imageFormData = new FormData();
                imageFormData.append("image", productImage);

                const imageResponse = await fetch(
                    `${API_URL}/product-images/${data.product.product_id}`,
                    {
                        method: "POST",
                        headers: getAuthHeaders(),
                        body: imageFormData,
                    }
                );

                const imageData = await imageResponse.json();

                if (!imageResponse.ok || !imageData.success) {
                    throw new Error(
                        imageData.message || "Image upload failed."
                    );
                }
            } catch (imageError) {
                console.error(
                    "Product image upload error:",
                    imageError
                );

                imageUploadMessage =
                    ` The product details were saved, but the image could not be uploaded: ${imageError.message}`;
            }
        }

        await loadProducts();

        setProductForm({
            category_id: "",
            product_code: "",
            product_name: "",
            slug: "",
            sku: "",
            barcode: "",
            short_description: "",
            description: "",
            purchase_price: "0",
            sale_price: "0",
            discount_price: "",
            tax_rate: "0",
            weight: "",
            stock_quantity: "0",
            minimum_stock: "0",
            is_featured: false,
            is_active: true,
        });

        setEditingProductId(null);
        setProductImage(null);
        setProductImagePreview("");
        setShowProductForm(false);

        showMessage(
            `Product "${data.product.product_name}" ${
                isEditing ? "updated" : "created"
            } successfully.${imageUploadMessage}`
        );
    } catch (error) {
        console.error("Save Product error:", error);

        showMessage(
            error.message || "Unable to save product."
        );
    } finally {
        setProductSaving(false);
    }
}


    async function loadCart() {
        try {
            const response = await fetch(
                `${API_URL}/carts/customer/${CUSTOMER_ID}`
            );

            const data = await response.json();

            if (data.success && data.cart) {
                setCart(data.cart);

                const itemResponse = await fetch(
                    `${API_URL}/cart-items/cart/${data.cart.cart_id}`
                );

                const itemData =
                    await itemResponse.json();

                if (itemData.success) {
                    setCartItems(
                        itemData.items || []
                    );
                } else {
                    setCartItems([]);
                }
            } else {
                setCart(null);
                setCartItems([]);
            }
        } catch (error) {
            console.error(
                "Cart error:",
                error
            );
        }
    }

    async function createCart() {
        try {
            const response = await fetch(
                `${API_URL}/carts`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json",
                    },
                    body: JSON.stringify({
                        customer_id:
                            CUSTOMER_ID,
                    }),
                }
            );

            const data =
                await response.json();

            if (
                data.success &&
                data.cart
            ) {
                setCart(data.cart);
                setCartItems([]);

                return data.cart;
            }

            showMessage(
                data.message ||
                "Unable to create cart."
            );

            return null;
        } catch (error) {
            console.error(
                "Create cart error:",
                error
            );

            showMessage(
                "Unable to create cart."
            );

            return null;
        }
    }

    async function addToCart(product) {
        setAddingProductId(
            product.product_id
        );

        try {
            let currentCart = cart;

            if (!currentCart) {
                currentCart =
                    await createCart();

                if (!currentCart) {
                    return;
                }
            }

            const response =
                await fetch(
                    `${API_URL}/cart-items`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json",
                        },
                        body: JSON.stringify({
                            cart_id:
                                currentCart.cart_id,
                            product_id:
                                product.product_id,
                            quantity: 1,
                            unit_price:
                                product.sale_price ||
                                product.price ||
                                0,
                        }),
                    }
                );

            const data =
                await response.json();

            if (data.success) {
                showMessage(
                    `${product.product_name} added to cart.`
                );

                await loadCart();
            } else {
                showMessage(
                    data.message ||
                    "Unable to add product."
                );
            }
        } catch (error) {
            console.error(
                "Add cart error:",
                error
            );

            showMessage(
                "Unable to add product to cart."
            );
        } finally {
            setAddingProductId(null);
        }
    }

    async function updateQuantity(
        item,
        newQuantity
    ) {
        if (newQuantity < 1) {
            return;
        }

        setLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/cart-items/${item.cart_item_id}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type":
                                "application/json",
                        },
                        body: JSON.stringify({
                            quantity:
                                newQuantity,
                        }),
                    }
                );

            const data =
                await response.json();

            if (data.success) {
                await loadCart();
            } else {
                showMessage(
                    data.message ||
                    "Unable to update quantity."
                );
            }
        } catch (error) {
            console.error(
                "Update quantity error:",
                error
            );

            showMessage(
                "Unable to update quantity."
            );
        } finally {
            setLoading(false);
        }
    }

    async function removeItem(item) {
        setLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/cart-items/${item.cart_item_id}`,
                    {
                        method: "DELETE",
                    }
                );

            const data =
                await response.json();

            if (data.success) {
                showMessage(
                    "Item removed from cart."
                );

                await loadCart();
            } else {
                showMessage(
                    data.message ||
                    "Unable to remove item."
                );
            }
        } catch (error) {
            console.error(
                "Remove item error:",
                error
            );

            showMessage(
                "Unable to remove item."
            );
        } finally {
            setLoading(false);
        }
    }

    function getCartSubtotal() {
        return cartItems.reduce(
            (total, item) =>
                total +
                Number(
                    item.line_total || 0
                ),
            0
        );
    }

    async function checkout() {
        if (
            !cart ||
            cartItems.length === 0
        ) {
            showMessage("Cart is empty.");
            return;
        }

        setLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/orders`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json",
                        },
                        body: JSON.stringify({
                            cart_id:
                                cart.cart_id,
                            warehouse_id:
                                WAREHOUSE_ID,
                            payment_method:
                                checkoutPaymentMethod,
                            shipping_charge: 0,
                            discount_amount: 0,
                            tax_amount: 0,
                            other_charge: 0,
                            billing_address:
                                null,
                            shipping_address:
                                null,
                            customer_note:
                                null,
                        }),
                    }
                );

            const data =
                await response.json();

            if (data.success) {
                showMessage(
                    "Order created successfully."
                );

                await loadCart();
                await loadOrders();
            } else {
                showMessage(
                    data.message ||
                    "Unable to create order."
                );
            }
        } catch (error) {
            console.error(
                "Checkout error:",
                error
            );

            showMessage(
                "Unable to create order."
            );
        } finally {
            setLoading(false);
        }
    }

  async function loadOrders() {
    try {
        const response =
            await fetch(
                `${API_URL}/orders`
            );

        const data =
            await response.json();

        if (data.success) {

            // ====================================================
            // ADMIN â†’ LOAD ALL ORDERS
            // CUSTOMER â†’ LOAD ONLY CUSTOMER'S ORDERS
            // ====================================================
            if (authUser?.role === "ADMIN") {

                setOrders(
                    data.orders || []
                );

            } else {

                const customerOrders =
                    (
                        data.orders || []
                    ).filter(
                        (order) =>
                            Number(
                                order.customer_id
                            ) ===
                            Number(
                                CUSTOMER_ID
                            )
                    );

                setOrders(
                    customerOrders
                );
            }
        }

    } catch (error) {
        console.error(
            "Orders error:",
            error
        );
    }
}

async function loadReports() {
    setReportsLoading(true);
    setReportsError("");

    try {
        // ========================================================
        // COMMON REPORT FILTERS
        // ========================================================
        const commonParams = new URLSearchParams();

        if (reportFromDate) {
            commonParams.set("from", reportFromDate);
        }

        if (reportToDate) {
            commonParams.set("to", reportToDate);
        }

        // ========================================================
        // REPORT API REQUEST HELPER
        // ========================================================
        async function fetchReport(endpoint, extraParams = {}) {
            const params = new URLSearchParams(commonParams);

            Object.entries(extraParams).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== "") {
                    params.set(key, String(value));
                }
            });

            const queryString = params.toString();

            const url = `${API_URL}/reports/${endpoint}${
                queryString ? `?${queryString}` : ""
            }`;

            const response = await fetch(url, {
                method: "GET",
                headers: getAuthHeaders(),
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message ||
                    `Unable to load report: ${endpoint}`
                );
            }

            return result;
        }

        // ========================================================
        // LOAD ALL REPORTS
        // ========================================================
        const [
            dashboardResult,
            salesResult,
            trendsResult,
            orderStatusResult,
            productsResult,
            paymentsResult,
            transactionsResult,
            outstandingResult,
            inventoryResult,
            customersResult,
            shipmentsResult,
        ] = await Promise.all([
            fetchReport("dashboard"),

            fetchReport("sales", {
                page: reportPage,
                limit: 10,
                search: reportSearch,
            }),

            fetchReport("sales-trends"),

            fetchReport("order-status"),

            fetchReport("top-products"),

            fetchReport("payments"),

            fetchReport("payment-transactions", {
                page: reportPage,
                limit: 10,
            }),

            fetchReport("outstanding", {
                page: reportPage,
                limit: 10,
            }),

            fetchReport("inventory"),

            fetchReport("customers"),

            fetchReport("shipments"),
        ]);

        // ========================================================
        // UPDATE REPORT STATE
        // ========================================================
        setReportData({
            dashboard: dashboardResult.data || null,

            sales: salesResult.data || [],

            salesTrends: trendsResult.data || [],

            orderStatus: orderStatusResult.data || [],

            topProducts: productsResult.data || [],

            payments: paymentsResult.data || [],

            paymentTransactions: transactionsResult.data || [],

            outstanding: outstandingResult.data || [],

            inventory: inventoryResult,

            customers: customersResult,

            shipments: shipmentsResult,
        });

    } catch (error) {
        console.error("Reports loading error:", error);

        setReportsError(
            error.message || "Unable to load business reports."
        );

    } finally {
        setReportsLoading(false);
    }
}


// ============================================================
// REPORT EXPORT HELPERS
// ============================================================

async function fetchAllReportPages(endpoint, extraParams = {}) {
    const commonParams = new URLSearchParams();

    if (reportFromDate) commonParams.set("from", reportFromDate);
    if (reportToDate) commonParams.set("to", reportToDate);

    const fetchPage = async (page) => {
        const params = new URLSearchParams(commonParams);

        Object.entries({
            ...extraParams,
            page,
            limit: 100,
        }).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== "") {
                params.set(key, String(value));
            }
        });

        const response = await fetch(
            `${API_URL}/reports/${endpoint}?${params.toString()}`,
            {
                method: "GET",
                headers: getAuthHeaders(),
            }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || `Unable to export ${endpoint}`
            );
        }

        return result;
    };

    const firstResult = await fetchPage(1);
    const allRows = [...(firstResult.data || [])];
    const totalPages = firstResult.pagination?.totalPages || 1;

    for (let page = 2; page <= totalPages; page++) {
        const pageResult = await fetchPage(page);
        allRows.push(...(pageResult.data || []));
    }

    return allRows;
}


// ============================================================
// REPORT EXPORT DATA BUILDER
// ============================================================

function makeExportSheet(name, rows) {
    const safeRows = Array.isArray(rows) ? rows : [];

    if (safeRows.length === 0) {
        return {
            name,
            rows: [],
            columns: [{ header: "No records", key: "empty", width: 20 }],
        };
    }

    const keys = [
        ...new Set(
            safeRows.flatMap((row) =>
                row && typeof row === "object"
                    ? Object.keys(row)
                    : ["value"]
            )
        ),
    ];

    return {
        name,
        rows: safeRows.map((row) => {
            if (row && typeof row === "object" && !Array.isArray(row)) {
                return row;
            }

            return { value: row };
        }),
        columns: keys.map((key) => ({
            header: key
                .replace(/_/g, " ")
                .replace(/\b\w/g, (letter) => letter.toUpperCase()),
            key,
            width: Math.min(Math.max(key.length + 4, 12), 30),
        })),
    };
}


function makeSummaryRows(data, prefix = "") {
    if (!data || typeof data !== "object") return [];

    return Object.entries(data).map(([key, value]) => ({
        metric: `${prefix}${key
            .replace(/_/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase())}`,
        value:
            value !== null && typeof value === "object"
                ? JSON.stringify(value)
                : value ?? "",
    }));
}


async function getReportExportSheets() {
    const sheets = [];

    switch (activeReportTab) {
        case "overview": {
            const dashboard = reportData.dashboard || {};

            sheets.push(
                makeExportSheet(
                    "Dashboard Summary",
                    [
                        ...makeSummaryRows(dashboard.sales, "Sales - "),
                        ...makeSummaryRows(dashboard.payments, "Payments - "),
                        ...makeSummaryRows(dashboard.orders, "Orders - "),
                        ...makeSummaryRows(dashboard.customers, "Customers - "),
                        ...makeSummaryRows(dashboard.shipments, "Shipments - "),
                    ]
                ),
                makeExportSheet("Order Status", reportData.orderStatus),
                makeExportSheet("Sales Trends", reportData.salesTrends)
            );

            break;
        }

        case "sales": {
            const [sales, trends] = await Promise.all([
                fetchAllReportPages("sales", { search: reportSearch }),
                Promise.resolve(reportData.salesTrends),
            ]);

            sheets.push(
                makeExportSheet("Sales Records", sales),
                makeExportSheet("Sales Trends", trends),
                makeExportSheet("Order Status", reportData.orderStatus)
            );

            break;
        }

        case "finance": {
            const [transactions, outstanding] = await Promise.all([
                fetchAllReportPages("payment-transactions"),
                fetchAllReportPages("outstanding"),
            ]);

            sheets.push(
                makeExportSheet("Payment Collection", reportData.payments),
                makeExportSheet("Payment Transactions", transactions),
                makeExportSheet("Outstanding Dues", outstanding)
            );

            break;
        }

        case "products": {
            sheets.push(
                makeExportSheet("Top Products", reportData.topProducts)
            );

            break;
        }

        case "inventory": {
            const inventory = reportData.inventory || {};

            sheets.push(
                makeExportSheet(
                    "Inventory Summary",
                    makeSummaryRows(inventory.summary)
                ),
                makeExportSheet("Inventory Details", inventory.data)
            );

            break;
        }

        case "customers": {
            const customers = reportData.customers || {};

            sheets.push(
                makeExportSheet(
                    "Customer Summary",
                    makeSummaryRows(customers.summary)
                ),
                makeExportSheet("Top Customers", customers.topCustomers)
            );

            break;
        }

        case "shipping": {
            const shipments = reportData.shipments || {};

            sheets.push(
                makeExportSheet(
                    "Shipment Summary",
                    [
                        ...makeSummaryRows(shipments.summary),
                        ...makeSummaryRows(
                            shipments.deliveryPerformance,
                            "Delivery - "
                        ),
                    ]
                ),
                makeExportSheet("Shipment Status", shipments.statusSummary),
                makeExportSheet("Shipment Details", shipments.data)
            );

            break;
        }

        default:
            throw new Error("Please select a valid report section.");
    }

    return sheets;
}


// ============================================================
// EXPORT TO EXCEL
// ============================================================

async function exportReportsToExcel() {
    if (reportExporting) return;

    setReportExporting(true);
    setReportsError("");

    try {
        const sheets = await getReportExportSheets();

        const workbook = await writeXlsx({
            sheets: sheets.map((sheet) => ({
                name: sheet.name,
                columns: sheet.columns,
                data: sheet.rows,
            })),
        });

        const blob = new Blob([workbook], {
            type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `BanglaBizEcommerce-${activeReportTab}-${new Date()
            .toISOString()
            .slice(0, 10)}.xlsx`;

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Excel export error:", error);
        setReportsError(error.message || "Unable to export Excel report.");
    } finally {
        setReportExporting(false);
    }
}


// ============================================================
// EXPORT TO PDF
// ============================================================

async function exportReportsToPDF() {
    if (reportExporting) return;

    setReportExporting(true);
    setReportsError("");

    try {
        const sheets = await getReportExportSheets();

        const pdf = new jsPDF({
            orientation: "landscape",
            unit: "mm",
            format: "a4",
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();

        const reportTitle = activeReportTab
            .replace(/-/g, " ")
            .replace(/\b\w/g, (letter) => letter.toUpperCase());

        pdf.setFontSize(16);
        pdf.text(`BanglaBizEcommerce - ${reportTitle}`, 14, 15);

        pdf.setFontSize(9);

        const dateLabel = [
            reportFromDate ? `From: ${reportFromDate}` : "",
            reportToDate ? `To: ${reportToDate}` : "",
        ]
            .filter(Boolean)
            .join("    ");

        pdf.text(
            dateLabel || "Date range: All available dates",
            14,
            22
        );

        pdf.text("Currency: BDT", pageWidth - 14, 22, {
            align: "right",
        });

        let currentY = 30;

        sheets.forEach((sheet) => {
            if (currentY > pageHeight - 30) {
                pdf.addPage();
                currentY = 15;
            }

            pdf.setFontSize(12);
            pdf.text(sheet.name, 14, currentY);

            const headers = sheet.columns.map((column) => column.header);

            const body = sheet.rows.map((row) =>
                sheet.columns.map((column) => {
                    const value = row[column.key];

                    if (value === null || value === undefined) return "";

                    if (typeof value === "object") {
                        return JSON.stringify(value);
                    }

                    return String(value);
                })
            );

            autoTable(pdf, {
                startY: currentY + 5,
                head: [headers],
                body,
                theme: "grid",
                styles: {
                    fontSize: 7,
                    cellPadding: 2,
                    overflow: "linebreak",
                },
                headStyles: {
                    fontSize: 7,
                },
                margin: {
                    left: 14,
                    right: 14,
                },
                didDrawPage: () => {
                    const pageNumber = pdf.internal.getNumberOfPages();

                    pdf.setFontSize(8);
                    pdf.text(
                        `Page ${pageNumber}`,
                        pageWidth - 14,
                        pageHeight - 7,
                        { align: "right" }
                    );
                },
            });

            currentY = pdf.lastAutoTable.finalY + 12;
        });

        pdf.save(
            `BanglaBizEcommerce-${activeReportTab}-${new Date()
                .toISOString()
                .slice(0, 10)}.pdf`
        );
    } catch (error) {
        console.error("PDF export error:", error);
        setReportsError(error.message || "Unable to export PDF report.");
    } finally {
        setReportExporting(false);
    }
}


// ============================================================
// PRINT CURRENT REPORT
// ============================================================

function printCurrentReport() {
    window.print();
}


async function loadShipments() {
    try {
        const response = await fetch(
            `${API_URL}/shipments`
        );

        const data = await response.json();

        if (data.success) {
            setShipments(
                data.shipments || []
            );
        } else {
            showMessage(
                data.message ||
                "Unable to load shipments."
            );
        }

    } catch (error) {

        console.error(
            "Shipments error:",
            error
        );

        showMessage(
            "Unable to load shipments."
        );
    }
}


async function handleStockAdjustment(event) {
    event.preventDefault();

    if (!stockAdjustInventoryId) {
        showMessage("Please select an inventory item.");
        return;
    }

    const quantity = Number(stockAdjustQuantity);

    if (!Number.isFinite(quantity) || quantity <= 0) {
        showMessage("Adjustment quantity must be greater than zero.");
        return;
    }

    if (!stockAdjustReason.trim()) {
        showMessage("Please enter a reason for the adjustment.");
        return;
    }

    setStockAdjustLoading(true);

    try {
        const response = await fetch(`${API_URL}/inventory/adjust`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify({
                inventory_id: Number(stockAdjustInventoryId),
                movement_type: stockAdjustMovementType,
                adjustment_quantity: quantity,
                reason: stockAdjustReason.trim()
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(data.message || "Stock adjustment failed.");
            return;
        }

        showMessage(data.message || "Stock adjusted successfully.");

        setStockAdjustQuantity("1");
        setStockAdjustReason("");

        await loadInventory();
    } catch (error) {
        console.error("Stock adjustment error:", error);
        showMessage("Unable to complete stock adjustment.");
    } finally {
        setStockAdjustLoading(false);
    }
}


async function loadInventory() {
    setInventoryLoading(true);

    try {
        const response = await fetch(`${API_URL}/inventory`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(data.message || "Unable to load inventory.");
            return;
        }

        setInventory(data.inventory || data.items || []);
    } catch (error) {
        console.error("Inventory error:", error);
        showMessage("Unable to load inventory.");
    } finally {
        setInventoryLoading(false);
    }
}

    async function loadCustomers() {
        setCustomersLoading(true);

        try {
            const response =
               await fetch(
                `${API_URL}/customers`,
               {
                    headers: getAuthHeaders(),
               }
          );

            const data =
                await response.json();

            if (data.success) {
                setCustomers(
                    data.customers || []
                );
            } else {
                showMessage(
                    data.message ||
                    "Unable to load customers."
                );
            }
        } catch (error) {
            console.error(
                "Customers error:",
                error
            );

            showMessage(
                "Unable to load customers."
            );
        } finally {
            setCustomersLoading(false);
        }
    }


async function loadCustomerDetails(customerId) {
    // Immediately clear the previously selected customer's data.
    setSelectedCustomer(null);

    // Close and clear any previously opened address form.
    resetAddressForm();

    if (!customerId) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/customers/${customerId}`,
            {
                headers: getAuthHeaders(),
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(
                data.message ||
                "Unable to load customer details."
            );
            return;
        }

        // Load only the newly requested customer's details
        // and addresses returned by the API.
        setSelectedCustomer({
            ...(data.customer || {}),
            addresses: Array.isArray(data.addresses)
                ? data.addresses
                : [],
        });

    } catch (error) {
        console.error(
            "Customer details error:",
            error
        );

        showMessage(
            "Unable to load customer details."
        );
    }
}



function openEditCustomerForm(customer) {
    setCustomerEditing(customer);

    setCustomerForm({
        customer_code: customer.customer_code || "",
        customer_name: customer.customer_name || "",
        email: customer.email || "",
        phone: customer.phone || "",
        mobile: customer.mobile || "",

        address_line1: customer.address_line1 || "",
        address_line2: customer.address_line2 || "",
        city: customer.city || "",
        district: customer.district || "",
        postal_code: customer.postal_code || "",
        country: customer.country || "Bangladesh",

        gender: customer.gender || "",
        is_active: Boolean(customer.is_active),
    });

    setCustomerFormOpen(true);
}

async function saveCustomerChanges(event) {
    event.preventDefault();

    if (!customerEditing?.customer_id) {
        showMessage("Please select a customer to edit.");
        return;
    }

    if (
        !customerForm.customer_code?.trim() ||
        !customerForm.customer_name?.trim()
    ) {
        showMessage("Customer code and customer name are required.");
        return;
    }

    setCustomerSaving(true);

    try {
        const response = await fetch(
            `${API_URL}/customers/${customerEditing.customer_id}`,
            {
                method: "PUT",
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    ...customerForm,

                    customer_code: customerForm.customer_code.trim(),
                    customer_name: customerForm.customer_name.trim(),
                    email: customerForm.email.trim(),
                    phone: customerForm.phone.trim(),
                    mobile: customerForm.mobile.trim(),

                    address_line1: customerForm.address_line1.trim() || null,
                    address_line2: customerForm.address_line2.trim() || null,
                    city: customerForm.city.trim() || null,
                    district: customerForm.district.trim() || null,
                    postal_code: customerForm.postal_code.trim() || null,
                    country: customerForm.country.trim() || null,

                    gender: customerForm.gender || null,
                    is_active: customerForm.is_active,
                }),
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(data.message || "Unable to update customer.");
            return;
        }

        setCustomers((previous) =>
            previous.map((customer) =>
                Number(customer.customer_id) ===
                Number(data.customer.customer_id)
                    ? { ...customer, ...data.customer }
                    : customer
            )
        );

        setCustomerFormOpen(false);
        setCustomerEditing(null);

        await loadCustomerDetails(data.customer.customer_id);

        showMessage("Customer updated successfully.");
    } catch (error) {
        console.error("Save customer error:", error);
        showMessage("Unable to update customer.");
    } finally {
        setCustomerSaving(false);
    }
}

function openNewCustomerForm() {
    setNewCustomerForm({
        customer_code: "",
        customer_name: "",
        email: "",
        phone: "",
        mobile: "",

        address_line1: "",
        address_line2: "",
        city: "",
        district: "",
        postal_code: "",
        country: "Bangladesh",

        shipping_same_as_customer: true,
        shipping_recipient_name: "",
        shipping_phone: "",
        shipping_address_line1: "",
        shipping_address_line2: "",
        shipping_city: "",
        shipping_district: "",
        shipping_postal_code: "",
        shipping_country: "Bangladesh",

        gender: "",
        is_active: true,
    });

    setSelectedCustomer(null);
    setCustomerFormOpen(false);
    setCustomerEditing(null);
    setMessage("");
    setAdminView("customer-create");
}

async function saveNewCustomer(event) {
    event.preventDefault();

    const customerCode = newCustomerForm.customer_code.trim();
    const customerName = newCustomerForm.customer_name.trim();
    const sameAsCustomer = Boolean(
        newCustomerForm.shipping_same_as_customer
    );

    if (!customerCode || !customerName) {
        showMessage("Customer code and customer name are required.");
        return;
    }

    const customerAddress = {
        address_line1: newCustomerForm.address_line1.trim(),
        address_line2: newCustomerForm.address_line2.trim(),
        city: newCustomerForm.city.trim(),
        district: newCustomerForm.district.trim(),
        postal_code: newCustomerForm.postal_code.trim(),
        country: newCustomerForm.country.trim() || "Bangladesh",
    };

    const shippingAddress = sameAsCustomer
        ? { ...customerAddress }
        : {
            address_line1: newCustomerForm.shipping_address_line1.trim(),
            address_line2: newCustomerForm.shipping_address_line2.trim(),
            city: newCustomerForm.shipping_city.trim(),
            district: newCustomerForm.shipping_district.trim(),
            postal_code: newCustomerForm.shipping_postal_code.trim(),
            country: newCustomerForm.shipping_country.trim() || "Bangladesh",
        };

    if (!shippingAddress.address_line1) {
        showMessage(
            sameAsCustomer
                ? "Customer Address Line 1 is required when Shipping Address is the same."
                : "Shipping Address Line 1 is required."
        );
        return;
    }

    setNewCustomerSaving(true);
    setMessage("");

    try {
        const response = await fetch(`${API_URL}/customers`, {
            method: "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify({
                customer_code: customerCode,
                customer_name: customerName,

                email: newCustomerForm.email.trim() || null,
                phone: newCustomerForm.phone.trim() || null,
                mobile: newCustomerForm.mobile.trim() || null,

                ...customerAddress,

                gender: newCustomerForm.gender || null,
                is_active: Boolean(newCustomerForm.is_active),

                shipping_address: {
                    address_type: "SHIPPING",
                   recipient_name:
                    newCustomerForm.shipping_recipient_name.trim() ||
                    customerName,
                    phone:
                    newCustomerForm.shipping_phone.trim() ||
                    newCustomerForm.mobile.trim() ||
                    newCustomerForm.phone.trim() ||
                    null,
                    ...shippingAddress,
                    is_default: true,
                },
            }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to create customer.");
        }

       setNewCustomerForm({
        customer_code: "",
        customer_name: "",
        email: "",
        phone: "",
        mobile: "",

        address_line1: "",
        address_line2: "",
        city: "",
        district: "",
        postal_code: "",
        country: "Bangladesh",

        shipping_same_as_customer: true,
        shipping_recipient_name: "",
        shipping_phone: "",
        shipping_address_line1: "",
        shipping_address_line2: "",
        shipping_city: "",
        shipping_district: "",
        shipping_postal_code: "",
        shipping_country: "Bangladesh",

        gender: "",
        is_active: true,
        });
        setSelectedCustomer(null);
        setAdminView("customers");

        await loadCustomers();

        showMessage(data.message || "Customer created successfully.");
    } catch (error) {
        console.error("Create customer error:", error);
        showMessage(error.message || "Unable to create customer.");
    } finally {
        setNewCustomerSaving(false);
    }
}
    function resetAddressForm() {
        setAddressFormOpen(false);
        setAddressEditing(null);

        setAddressType("SHIPPING");
        setAddressRecipientName("");
        setAddressPhone("");
        setAddressLine1("");
        setAddressLine2("");
        setAddressCity("");
        setAddressDistrict("");
        setAddressPostalCode("");
        setAddressCountry("Bangladesh");
        setAddressIsDefault(false);
    }
    function openAddAddressForm() {
        resetAddressForm();
        setAddressFormOpen(true);
    }

    function openEditAddressForm(
        address
    ) {
        setAddressEditing(address);

        setAddressType(
            address.address_type ||
            "SHIPPING"
        );

        setAddressRecipientName(
            address.recipient_name ||
            ""
        );

        setAddressPhone(
            address.phone || ""
        );

        setAddressLine1(
            address.address_line1 ||
            ""
        );

        setAddressLine2(
            address.address_line2 ||
            ""
        );

        setAddressCity(
            address.city || ""
        );

        setAddressDistrict(
            address.district || ""
        );

        setAddressPostalCode(
            address.postal_code ||
            ""
        );

        setAddressCountry(
            address.country ||
            "Bangladesh"
        );

        setAddressIsDefault(
            Boolean(
                address.is_default
            )
        );

        setAddressFormOpen(true);
    }

    async function saveCustomerAddress() {
    if (!selectedCustomer?.customer_id) {
        showMessage("Please select a customer first.");
        return;
    }

    if (!addressRecipientName.trim()) {
        showMessage("Please enter recipient name.");
        return;
    }

    if (!addressLine1.trim()) {
        showMessage("Please enter Address Line 1.");
        return;
    }

    setAddressSaving(true);

    try {
        const addressBody = {
            address_type: addressType,
            recipient_name: addressRecipientName.trim(),
            phone: addressPhone.trim() || null,

            address_line1: addressLine1.trim(),
            address_line2: addressLine2.trim() || null,
            city: addressCity.trim() || null,
            district: addressDistrict.trim() || null,
            postal_code: addressPostalCode.trim() || null,
            country: addressCountry.trim() || "Bangladesh",

            is_default: Boolean(addressIsDefault),
        };

        const addressUrl = addressEditing
            ? `${API_URL}/customers/${selectedCustomer.customer_id}/addresses/${addressEditing.address_id}`
            : `${API_URL}/customers/${selectedCustomer.customer_id}/addresses`;

        const response = await fetch(addressUrl, {
            method: addressEditing ? "PUT" : "POST",
            headers: getAuthHeaders(true),
            body: JSON.stringify(addressBody),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(
                data.message || "Unable to save customer address."
            );
            return;
        }

        showMessage(
            addressEditing
                ? "Address updated successfully."
                : "Address added successfully."
        );

        // Reload customer and all associated addresses.
        const customerResponse = await fetch(
            `${API_URL}/customers/${selectedCustomer.customer_id}`,
            {
                headers: getAuthHeaders(),
            }
        );

        const customerData = await customerResponse.json();

        if (
            customerResponse.ok &&
            customerData.success
        ) {
            setSelectedCustomer({
                ...(customerData.customer || {}),
                addresses: customerData.addresses || [],
            });
        } else {
            showMessage(
                "Address saved, but customer details could not be refreshed."
            );
        }

        resetAddressForm();

    } catch (error) {
        console.error("Save customer address error:", error);
        showMessage("Unable to save customer address.");
    } finally {
        setAddressSaving(false);
    }
}
 async function deleteCustomerAddress(address) {
    if (!selectedCustomer?.customer_id || !address?.address_id) {
        showMessage("Invalid customer or address selection.");
        return;
    }

    if (!window.confirm("Are you sure you want to delete this address?")) {
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/customers/${selectedCustomer.customer_id}/addresses/${address.address_id}`,
            {
                method: "DELETE",
                headers: getAuthHeaders(),
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(
                data.message || "Unable to delete customer address."
            );
            return;
        }

        showMessage("Address deleted successfully.");

        // Reload customer and associated addresses.
        const customerResponse = await fetch(
            `${API_URL}/customers/${selectedCustomer.customer_id}`,
            {
                headers: getAuthHeaders(),
            }
        );

        const customerData = await customerResponse.json();

        if (
            customerResponse.ok &&
            customerData.success
        ) {
            setSelectedCustomer({
                ...(customerData.customer || {}),
                addresses: customerData.addresses || [],
            });
        } else {
            showMessage(
                "Address deleted, but customer details could not be refreshed."
            );
        }

    } catch (error) {
        console.error("Delete customer address error:", error);
        showMessage("Unable to delete customer address.");
    }
}
 async function setDefaultCustomerAddress(address) {
    if (!selectedCustomer?.customer_id || !address?.address_id) {
        showMessage("Invalid customer or address selection.");
        return;
    }

    try {
        const response = await fetch(
            `${API_URL}/customers/${selectedCustomer.customer_id}/addresses/${address.address_id}/default`,
            {
                method: "PUT",
                headers: getAuthHeaders(),
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(
                data.message || "Unable to set default address."
            );
            return;
        }

        showMessage("Default address updated successfully.");

        // Reload customer and associated addresses.
        const customerResponse = await fetch(
            `${API_URL}/customers/${selectedCustomer.customer_id}`,
            {
                headers: getAuthHeaders(),
            }
        );

        const customerData = await customerResponse.json();

        if (
            customerResponse.ok &&
            customerData.success
        ) {
            setSelectedCustomer({
                ...(customerData.customer || {}),
                addresses: customerData.addresses || [],
            });
        } else {
            showMessage(
                "Default address updated, but customer details could not be refreshed."
            );
        }

    } catch (error) {
        console.error("Set default customer address error:", error);
        showMessage("Unable to set default customer address.");
    }
}
    async function loadShippingMethods() {
        try {
            const response =
                await fetch(
                    `${API_URL}/shipping-methods`
                );

            const data =
                await response.json();

            if (data.success) {
                setShippingMethods(
                    data.shipping_methods ||
                    []
                );
            }
        } catch (error) {
            console.error(
                "Shipping methods error:",
                error
            );
        }
    }

    async function loadShipment(orderId) {
        try {
            const response =
                await fetch(
                    `${API_URL}/shipments`
                );

            const data =
                await response.json();

            if (data.success) {
                const shipment =
                    (
                        data.shipments || []
                    ).find(
                        (item) =>
                            Number(
                                item.order_id
                            ) ===
                            Number(orderId)
                    );

                setSelectedShipment(
                    shipment || null
                );

                populateShipmentForm(
                    shipment || null
                );

                return (
                    shipment || null
                );
            }

            setSelectedShipment(null);
            resetShipmentForm();

            return null;
        } catch (error) {
            console.error(
                "Shipment error:",
                error
            );

            setSelectedShipment(null);
            resetShipmentForm();

            return null;
        }
    }

async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await fetch(
            `${API_URL}/orders/${orderId}/status`,
            {
                method: "PUT",
                headers: getAuthHeaders(true),
                body: JSON.stringify({
                    order_status: newStatus
                })
            }
        );

        const data = await response.json();

        if (!data.success) {
            showMessage(
                data.message ||
                "Unable to update order status."
            );
            return;
        }

        setSelectedOrder((prev) => ({
            ...prev,
            order_status:
                data.order.order_status
        }));

        await loadOrders();

        showMessage(
            "Order status updated successfully."
        );

    } catch (error) {
        console.error(
            "Update Order Status error:",
            error
        );

        showMessage(
            "Unable to update order status."
        );
    }
}

    async function loadOrderDetails(
        orderId
    ) {
        setDetailsLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/orders/${orderId}`
                );

            const data =
                await response.json();

            if (
                !data.success ||
                !data.order
            ) {
                showMessage(
                    data.message ||
                    "Unable to load order details."
                );

                return;
            }

            setSelectedOrder({
                ...data.order,
                details:
                    data.details || [],
            });

            await loadShipment(
                orderId
            );

            await loadShippingMethods();
        } catch (error) {
            console.error(
                "Order details error:",
                error
            );

            showMessage(
                "Unable to load order details."
            );
        } finally {
            setDetailsLoading(false);
        }
    }

    async function makePayment() {
        console.log(
            "RECORD PAYMENT BUTTON CLICKED"
        );

        if (!selectedOrder) {
            showMessage(
                "No order selected."
            );

            return;
        }

        if (!paymentVerified) {
            showMessage(
                "Please confirm that payment has been received or verified."
            );
            return;
        }

        const amount =
            Number(paymentAmount);

        if (!amount || amount <= 0) {
            showMessage(
                "Please enter a valid payment amount."
            );

            return;
        }

        const totalAmount =
            Number(
                selectedOrder.total_amount ||
                0
            );

        const paidAmount =
            Number(
                selectedOrder.paid_amount ||
                0
            );

        const dueAmount =
            Number(
                selectedOrder.due_amount ??
                (
                    totalAmount -
                    paidAmount
                )
            );

        if (amount > dueAmount) {
            showMessage(
                `Payment cannot be greater than due amount ৳${formatMoney(
                    dueAmount
                )}.`
            );

            return;
        }

        setPaymentLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/payments`,
                    {
                        method: "POST",
                      headers: {
                               ...getAuthHeaders(true),
                          },
                        body: JSON.stringify({
                            order_id:
                                selectedOrder.order_id,

                            payment_method:
                                paymentMethod,
                            payment_verified:
                                paymentVerified,
                            amount:
                                amount,

                            transaction_id:
                                transactionId ||
                                null,

                            remarks:
                                paymentRemarks ||
                                null,
                        }),
                    }
                );

            const data =
                await response.json();

            console.log(
                    "PAYMENT API RESPONSE DETAILS:",
                         JSON.stringify(data, null, 2)
                );
            if (
                !response.ok ||
                !data.success
            ) {
                showMessage(
                    data.message ||
                    "Unable to record payment."
                );

                return;
            }

            showMessage(
                "Payment recorded successfully."
            );

            setPaymentAmount("");
            setTransactionId("");
            setPaymentRemarks("");

            await loadOrderDetails(
                selectedOrder.order_id
            );

            await loadOrders();
        } catch (error) {
            console.error(
                "Payment error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to record payment."
            );
        } finally {
            setPaymentLoading(false);
        }
    }

    async function createShipment() {
        if (!selectedOrder) {
            showMessage(
                "No order selected."
            );

            return;
        }

        if (!shipmentMethodId) {
            showMessage(
                "Please select a shipping method."
            );

            return;
        }

        if (!recipientName.trim()) {
            showMessage(
                "Please enter recipient name."
            );

            return;
        }

        if (!recipientPhone.trim()) {
            showMessage(
                "Please enter recipient phone."
            );

            return;
        }

        if (
            !shipmentAddressLine1.trim()
        ) {
            showMessage(
                "Please enter delivery address."
            );

            return;
        }

        if (selectedShipment) {
            await updateShipmentDetails();
            return;
        }

        setShipmentLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/shipments`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type":
                                "application/json",
                        },
                        body: JSON.stringify({
                            order_id:
                                selectedOrder.order_id,

                            shipping_method_id:
                                Number(
                                    shipmentMethodId
                                ),

                            tracking_number:
                                trackingNumber ||
                                null,

                            courier_name:
                                courierName ||
                                null,

                            estimated_delivery_date:
                                estimatedDeliveryDate ||
                                null,

                            recipient_name:
                                recipientName,

                            recipient_phone:
                                recipientPhone,

                            address_line1:
                                shipmentAddressLine1,

                            city:
                                shipmentCity ||
                                "Dhaka",

                            district:
                                shipmentDistrict ||
                                "Dhaka",

                            postal_code:
                                shipmentPostalCode ||
                                null,

                            country:
                                "Bangladesh",

                            delivery_note:
                                deliveryNote ||
                                null,
                        }),
                    }
                );

            const data =
                await response.json();

            console.log(
                "Create Shipment API response:",
                data
            );

            if (
                !response.ok ||
                !data.success
            ) {
                showMessage(
                    data.message ||
                    "Unable to create shipment."
                );

                return;
            }

            showMessage(
                "Shipment created successfully."
            );

            await loadOrderDetails(
                selectedOrder.order_id
            );

            await loadOrders();
        } catch (error) {
            console.error(
                "Create shipment error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to create shipment."
            );
        } finally {
            setShipmentLoading(false);
        }
    }

    async function updateShipmentDetails() {
        if (!selectedShipment) {
            showMessage(
                "No shipment selected."
            );

            return;
        }

        if (!selectedOrder) {
            showMessage(
                "No order selected."
            );

            return;
        }

        if (!shipmentMethodId) {
            showMessage(
                "Please select a shipping method."
            );

            return;
        }

        if (!recipientName.trim()) {
            showMessage(
                "Please enter recipient name."
            );

            return;
        }

        if (!recipientPhone.trim()) {
            showMessage(
                "Please enter recipient phone."
            );

            return;
        }

        if (
            !shipmentAddressLine1.trim()
        ) {
            showMessage(
                "Please enter delivery address."
            );

            return;
        }

        setShipmentLoading(true);

        try {
            const response =
                await fetch(
                    `${API_URL}/shipments/${selectedShipment.shipment_id}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type":
                                "application/json",
                        },
                        body: JSON.stringify({
                            shipping_method_id:
                                Number(
                                    shipmentMethodId
                                ),

                            tracking_number:
                                trackingNumber ||
                                null,

                            courier_name:
                                courierName ||
                                null,

                            estimated_delivery_date:
                                estimatedDeliveryDate ||
                                null,

                            recipient_name:
                                recipientName,

                            recipient_phone:
                                recipientPhone,

                            address_line1:
                                shipmentAddressLine1,

                            city:
                                shipmentCity ||
                                "Dhaka",

                            district:
                                shipmentDistrict ||
                                "Dhaka",

                            postal_code:
                                shipmentPostalCode ||
                                null,

                            country:
                                "Bangladesh",

                            delivery_note:
                                deliveryNote ||
                                null,
                        }),
                    }
                );

            const data =
                await response.json();

            console.log(
                "Update Shipment API response:",
                data
            );

            if (
                !response.ok ||
                !data.success
            ) {
                showMessage(
                    data.message ||
                    "Unable to update shipment."
                );

                return;
            }

            showMessage(
                "Shipment updated successfully."
            );

            await loadOrderDetails(
                selectedOrder.order_id
            );

            await loadOrders();
        } catch (error) {
            console.error(
                "Update shipment error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to update shipment."
            );
        } finally {
            setShipmentLoading(false);
        }
    }

    async function updateShipmentStatus(
        newStatus
    ) {
        if (!selectedShipment) {
            showMessage(
                "No shipment selected."
            );

            return;
        }

        if (!selectedOrder) {
            showMessage(
                "No order selected."
            );

            return;
        }

        const statusToSend =
            String(newStatus || "")
                .trim()
                .toUpperCase();

        const allowedStatuses = [
            "PENDING",
            "PACKED",
            "SHIPPED",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "CANCELLED",
        ];

        if (
            !allowedStatuses.includes(
                statusToSend
            )
        ) {
            showMessage(
                "Invalid shipment status."
            );

            return;
        }

        const currentStatus =
            String(
                selectedShipment.shipment_status ||
                "PENDING"
            )
                .trim()
                .toUpperCase();

        if (
            currentStatus ===
            statusToSend
        ) {
            return;
        }

        setShipmentStatusLoading(
            true
        );

        try {
            console.log(
                "Updating shipment:",
                selectedShipment.shipment_id
            );

            console.log(
                "Current Status:",
                currentStatus
            );

            console.log(
                "New Status:",
                statusToSend
            );

            const response =
                await fetch(
                    `${API_URL}/shipments/${selectedShipment.shipment_id}/status`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type":
                                "application/json",
                        },
                        body: JSON.stringify({
                            shipment_status:
                                statusToSend,
                        }),
                    }
                );

            const data =
                await response.json();

            console.log(
                "Shipment Status API Response:",
                data
            );

            if (
                !response.ok ||
                !data.success
            ) {
                showMessage(
                    data.message ||
                    "Unable to update shipment status."
                );

                return;
            }

            const updatedShipment =
                data.shipment ||
                data.data ||
                null;

            if (updatedShipment) {
                setSelectedShipment(
                    updatedShipment
                );
            } else {
                setSelectedShipment({
                    ...selectedShipment,
                    shipment_status:
                        statusToSend,
                });
            }

            showMessage(
                `Shipment status changed to ${statusToSend}.`
            );

            await loadOrderDetails(
                selectedOrder.order_id
            );

            await loadOrders();
        } catch (error) {
            console.error(
                "Shipment status update error:",
                error
            );

            showMessage(
                error.message ||
                "Unable to update shipment status."
            );
        } finally {
            setShipmentStatusLoading(
                false
            );
        }
    }

    if (!authUser) {
        return (
            <div className="login-page">
                <style>{`
                    * {
                        box-sizing: border-box;
                    }

                    body {
                        margin: 0;
                        font-family: Arial, Helvetica, sans-serif;
                    }

                    input {
                        width: 100%;
                        padding: 11px 12px;
                        border: 1px solid #ced4da;
                        border-radius: 7px;
                        background: white;
                        color: #111827;
                        font-family: inherit;
                        font-size: 14px;
                    }

                    input:focus {
                        outline: none;
                        border-color: #2563eb;
                        box-shadow: 0 0 0 2px rgba(37,99,235,0.12);
                    }

                    button {
                        font-family: inherit;
                    }

                    .login-page {
                        min-height: 100vh;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        padding: 25px;
                        background: linear-gradient(135deg, #eef2ff, #f4f6f8);
                    }

                    .login-card {
                        width: 100%;
                        max-width: 430px;
                        background: white;
                        border-radius: 16px;
                        padding: 34px;
                        box-shadow: 0 10px 35px rgba(0,0,0,0.12);
                    }

                    .login-brand {
                        text-align: center;
                        margin-bottom: 28px;
                    }

                    .login-brand h1 {
                        margin: 0 0 8px;
                        color: #1f2937;
                        font-size: 29px;
                    }

                    .login-brand p {
                        margin: 0;
                        color: #6b7280;
                        font-size: 14px;
                    }

                    .login-form {
                        display: flex;
                        flex-direction: column;
                        gap: 16px;
                    }

                    .login-field {
                        display: flex;
                        flex-direction: column;
                        gap: 7px;
                    }

                    .login-field label {
                        font-size: 13px;
                        font-weight: 700;
                        color: #374151;
                    }

                    .login-password-wrap {
                        position: relative;
                    }

                    .login-password-wrap input {
                        padding-right: 78px;
                    }

                    .login-show-password {
                        position: absolute;
                        right: 8px;
                        top: 50%;
                        transform: translateY(-50%);
                        border: none;
                        background: transparent;
                        color: #2563eb;
                        cursor: pointer;
                        font-size: 12px;
                        font-weight: 700;
                    }

                    .login-error {
                        background: #fef2f2;
                        border: 1px solid #fecaca;
                        color: #b91c1c;
                        border-radius: 8px;
                        padding: 11px 13px;
                        font-size: 13px;
                    }

                    .login-button {
                        width: 100%;
                        border: none;
                        border-radius: 8px;
                        padding: 12px 16px;
                        background: #2563eb;
                        color: white;
                        font-size: 15px;
                        font-weight: 700;
                        cursor: pointer;
                        margin-top: 4px;
                    }

                    .login-button:hover {
                        background: #1d4ed8;
                    }

                    .login-button:disabled {
                        opacity: 0.6;
                        cursor: not-allowed;
                    }

                    .login-footer {
                        text-align: center;
                        margin-top: 20px;
                        color: #6b7280;
                        font-size: 12px;
                    }
                `}</style>

                <div className="login-card">
                    <div className="login-brand">
                        <h1>BanglaBiz E-Commerce</h1>
                        <p>Customer Login</p>
                    </div>

                    <form
                        className="login-form"
                        onSubmit={handleLogin}
                    >
                        <div className="login-field">
                            <label htmlFor="login-username">
                                Username
                            </label>

                            <input
                                id="login-username"
                                type="text"
                                value={loginUsername}
                                onChange={(event) =>
                                    setLoginUsername(
                                        event.target.value
                                    )
                                }
                                placeholder="Enter username"
                                autoComplete="username"
                                autoFocus
                                disabled={loginLoading}
                            />
                        </div>

                        <div className="login-field">
                            <label htmlFor="login-password">
                                Password
                            </label>

                            <div className="login-password-wrap">
                                <input
                                    id="login-password"
                                    type={
                                        showLoginPassword
                                            ? "text"
                                            : "password"
                                    }
                                    value={loginPassword}
                                    onChange={(event) =>
                                        setLoginPassword(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Enter password"
                                    autoComplete="current-password"
                                    disabled={loginLoading}
                                />

                                <button
                                    type="button"
                                    className="login-show-password"
                                    onClick={() =>
                                        setShowLoginPassword(
                                            !showLoginPassword
                                        )
                                    }
                                    disabled={loginLoading}
                                >
                                    {
                                        showLoginPassword
                                            ? "HIDE"
                                            : "SHOW"
                                    }
                                </button>
                            </div>
                        </div>

                        {loginError && (
                            <div className="login-error">
                                {loginError}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="login-button"
                            disabled={loginLoading}
                        >
                            {
                                loginLoading
                                    ? "Signing In..."
                                    : "Sign In"
                            }
                        </button>
                    </form>

                    <div className="login-footer">
                        Secure customer access
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="app">

            <style>{`
                .login-page {
                    min-height: 100vh;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    padding: 25px;
                    background: linear-gradient(135deg, #eef2ff, #f4f6f8);
                }

                .login-card {
                    width: 100%;
                    max-width: 430px;
                    background: white;
                    border-radius: 16px;
                    padding: 34px;
                    box-shadow: 0 10px 35px rgba(0,0,0,0.12);
                }

                .login-brand {
                    text-align: center;
                    margin-bottom: 28px;
                }

                .login-brand h1 {
                    margin: 0 0 8px;
                    color: #1f2937;
                    font-size: 29px;
                }

                .login-brand p {
                    margin: 0;
                    color: #6b7280;
                    font-size: 14px;
                }

                .login-form {
                    display: flex;
                    flex-direction: column;
                    gap: 16px;
                }

                .login-field {
                    display: flex;
                    flex-direction: column;
                    gap: 7px;
                }

                .login-field label {
                    font-size: 13px;
                    font-weight: 700;
                    color: #374151;
                }

                .login-password-wrap {
                    position: relative;
                }

                .login-password-wrap input {
                    padding-right: 78px;
                }

                .login-show-password {
                    position: absolute;
                    right: 8px;
                    top: 50%;
                    transform: translateY(-50%);
                    border: none;
                    background: transparent;
                    color: #2563eb;
                    cursor: pointer;
                    font-size: 12px;
                    font-weight: 700;
                }

                .login-error {
                    background: #fef2f2;
                    border: 1px solid #fecaca;
                    color: #b91c1c;
                    border-radius: 8px;
                    padding: 11px 13px;
                    font-size: 13px;
                }

                .login-button {
                    width: 100%;
                    border: none;
                    border-radius: 8px;
                    padding: 12px 16px;
                    background: #2563eb;
                    color: white;
                    font-size: 15px;
                    font-weight: 700;
                    cursor: pointer;
                    margin-top: 4px;
                }

                .login-button:hover {
                    background: #1d4ed8;
                }

                .login-button:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .login-footer {
                    text-align: center;
                    margin-top: 20px;
                    color: #6b7280;
                    font-size: 12px;
                }

                * {
                    box-sizing: border-box;
                }

                body {
                    margin: 0;
                    font-family: Arial, Helvetica, sans-serif;
                    background: #f4f6f8;
                    color: #222;
                }

                button,
                input,
                select,
                textarea {
                    font-family: inherit;
                }

                .app {
                    min-height: 100vh;
                }

                .header {
                    background: #1f2937;
                    color: white;
                    padding: 18px 28px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    flex-wrap: wrap;
                    gap: 10px;
                }

                .header h1 {
                    margin: 0;
                    font-size: 25px;
                }

                .header-right {
                    font-size: 14px;
                    opacity: 0.9;
                }

                .message {
                    max-width: 1500px;
                    margin: 15px auto 0;
                    padding: 12px 16px;
                    background: #e8f5e9;
                    border: 1px solid #b7dfba;
                    border-radius: 8px;
                    color: #256029;
                }


                .container {
                   width: 100%;
                   max-width: none;
                   margin: 20px 0;
                   padding: 0 20px 50px;
                   box-sizing: border-box;
                }


                .section-title {
                    margin: 25px 0 15px;
                    color: #1f2937;
                    font-size: 22px;
                }

                .shop-layout {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 20px;
                    align-items: start;
                }

                .products-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 16px;
                }

                .product-card {
                    background: white;
                    border-radius: 10px;
                    padding: 18px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                }

                .product-card h3 {
                    margin: 0 0 10px;
                    font-size: 18px;
                }

                .product-code {
                    color: #777;
                    font-size: 13px;
                    margin-bottom: 12px;
                }

                .price {
                    font-size: 21px;
                    font-weight: bold;
                    margin: 10px 0 15px;
                }

                .btn {
                    border: none;
                    border-radius: 6px;
                    padding: 9px 14px;
                    cursor: pointer;
                    font-weight: 600;
                }

                .btn-primary {
                    background: #2563eb;
                    color: white;
                }

                .btn-success {
                    background: #198754;
                    color: white;
                }

                .btn-danger {
                    background: #dc3545;
                    color: white;
                }

                .btn-secondary {
                    background: #6c757d;
                    color: white;
                }

                .btn:disabled {
                    opacity: 0.55;
                    cursor: not-allowed;
                }

                .cart {
                    background: white;
                    border-radius: 10px;
                    padding: 18px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                    position: sticky;
                    top: 15px;
                }

                .cart h2 {
                    margin-top: 0;
                }

                .cart-item {
                    border-bottom: 1px solid #eee;
                    padding: 12px 0;
                }

                .cart-item:last-child {
                    border-bottom: none;
                }

                .cart-item-name {
                    font-weight: 600;
                }

                .cart-controls {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin-top: 8px;
                    flex-wrap: wrap;
                }

                .quantity-btn {
                    width: 30px;
                    height: 30px;
                    border: 1px solid #ccc;
                    background: white;
                    border-radius: 5px;
                    cursor: pointer;
                }

                .cart-total {
                    border-top: 2px solid #ddd;
                    margin-top: 12px;
                    padding-top: 12px;
                    font-size: 18px;
                    font-weight: bold;
                }

                .orders-table-wrapper {
                    background: white;
                    border-radius: 10px;
                    overflow-x: auto;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                }

                th,
                td {
                    padding: 12px;
                    border-bottom: 1px solid #eee;
                    text-align: left;
                    white-space: nowrap;
                }

                th {
                    background: #f1f3f5;
                    font-size: 14px;
                }

                .status {
                    display: inline-block;
                    padding: 5px 9px;
                    border-radius: 20px;
                    font-size: 12px;
                    font-weight: bold;
                    text-transform: uppercase;
                }

                .status.pending {
                    background: #fff3cd;
                    color: #856404;
                }

                .status.delivered {
                    background: #d1e7dd;
                    color: #0f5132;
                }

                .status.cancelled {
                    background: #f8d7da;
                    color: #842029;
                }

                .status.other {
                    background: #e2e3e5;
                    color: #41464b;
                }

                .details-panel {
                    background: white;
                    border-radius: 12px;
                    padding: 22px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.08);
                    margin-top: 15px;
                }

                .details-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 15px;
                    flex-wrap: wrap;
                    margin-bottom: 20px;
                }

                .details-header h2 {
                    margin: 0;
                }

                .info-row {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    border: 1px solid #e5e7eb;
                    border-bottom: none;
                }

                .info-row.four {
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                }

                .info-row:last-child {
                    border-bottom: 1px solid #e5e7eb;
                }

                .info-cell {
                    min-height: 78px;
                    padding: 13px 15px;
                    border-right: 1px solid #e5e7eb;
                }

                .info-cell:last-child {
                    border-right: none;
                }

                .info-label {
                    display: block;
                    color: #6b7280;
                    font-size: 12px;
                    font-weight: 700;
                    text-transform: uppercase;
                    margin-bottom: 7px;
                }

                .info-value {
                    font-size: 15px;
                    font-weight: 600;
                }

                .payment-box,
                .shipment-box,
                .items-box,
                .totals-box {
                    margin-top: 22px;
                    border: 1px solid #e5e7eb;
                    border-radius: 8px;
                    padding: 18px;
                }

                .box-title {
                    font-size: 18px;
                    font-weight: bold;
                    margin-bottom: 15px;
                    color: #1f2937;
                }

                .form-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 12px;
                }

                .form-group {
                    display: flex;
                    flex-direction: column;
                    gap: 6px;
                }

                .form-group.full {
                    grid-column: 1 / -1;
                }

                label {
                    font-size: 13px;
                    font-weight: 600;
                    color: #4b5563;
                }

                input,
                select,
                textarea {
                    width: 100%;
                    padding: 9px 10px;
                    border: 1px solid #ced4da;
                    border-radius: 6px;
                    background: white;
                    color: #111827;
                }

                textarea {
                    min-height: 70px;
                    resize: vertical;
                }

                .form-actions {
                    margin-top: 14px;
                    display: flex;
                    gap: 10px;
                    flex-wrap: wrap;
                }

                .shipment-existing {
                    background: #dff1ff !important;
                    color: #111827 !important;
                    border: 1px solid #7dbbe8 !important;
                    border-radius: 8px;
                    padding: 15px;
                    margin-bottom: 18px;
                }

                .shipment-existing-grid {
                    display: grid;
                    grid-template-columns: repeat(4, minmax(0, 1fr));
                    gap: 12px;
                }

                .shipment-existing-item {
                    color: #111827 !important;
                    font-size: 15px;
                }

                .shipment-existing-item strong {
                    display: block;
                    font-size: 12px;
                    color: #075985 !important;
                    margin-bottom: 5px;
                    text-transform: uppercase;
                }

                .shipment-existing-item span {
                    color: #111827 !important;
                }

                .shipment-existing .status.pending {
                    background: #fff3cd !important;
                    color: #856404 !important;
                }

                .shipment-existing .status.delivered {
                    background: #d1e7dd !important;
                    color: #0f5132 !important;
                }

                .shipment-existing .status.cancelled {
                    background: #f8d7da !important;
                    color: #842029 !important;
                }

                .shipment-existing .status.other {
                    background: #e2e3e5 !important;
                    color: #41464b !important;
                }

                .shipment-status-update {
                    display: grid;
                    grid-template-columns: 240px minmax(220px, 420px);
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 18px;
                    padding: 12px 14px;
                    background: #f8fafc;
                    border: 1px solid #e5e7eb;
                    border-radius: 8px;
                }

                .shipment-status-update label {
                    font-weight: 700;
                    color: #1f2937;
                }

                .shipment-detail-row {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 12px;
                    margin-bottom: 12px;
                }

                .shipment-detail-row.one {
                    grid-template-columns: 1fr;
                }

                .shipment-details-form {
                    background: #e3f2fd !important;
                    color: #111827 !important;
                    border: 1px solid #90caf9 !important;
                    border-radius: 8px;
                    padding: 16px;
                    margin-top: 8px;
                }

                .shipment-details-form .form-group {
                    color: #111827 !important;
                }

                .shipment-details-form label {
                    color: #075985 !important;
                    font-weight: 700;
                }

                .shipment-details-form input,
                .shipment-details-form select,
                .shipment-details-form textarea {
                    background: #ffffff !important;
                    color: #111827 !important;
                    border: 1px solid #7dbbe8 !important;
                }

                .shipment-details-form input:focus,
                .shipment-details-form select:focus,
                .shipment-details-form textarea:focus {
                    outline: none;
                    border-color: #1976d2 !important;
                    box-shadow: 0 0 0 2px rgba(25,118,210,0.15);
                }

                .shipment-details-form input::placeholder,
                .shipment-details-form textarea::placeholder {
                    color: #6b7280 !important;
                    opacity: 1 !important;
                }

                .shipment-details-form .form-actions {
                    border-top: 1px solid #90caf9;
                    padding-top: 14px;
                }

                .items-table {
                    overflow-x: auto;
                }

                .totals {
                    max-width: 420px;
                    margin-left: auto;
                }

                .total-line {
                    display: flex;
                    justify-content: space-between;
                    padding: 7px 0;
                }

                .total-line.grand {
                    border-top: 2px solid #ddd;
                    margin-top: 6px;
                    padding-top: 12px;
                    font-size: 19px;
                    font-weight: bold;
                }

                .warehouse-box {
                    background: white;
                    padding: 18px;
                    border-radius: 10px;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.08);
                    margin-top: 20px;
                }

                .empty {
                    padding: 20px;
                    text-align: center;
                    color: #777;
                }

                @media (max-width: 1100px) {
                    .shop-layout {
                        grid-template-columns: 1fr;
                    }

                    .cart {
                        position: static;
                    }

                    .products-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .shipment-existing-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }
                }

                @media (max-width: 800px) {
                    .shipment-status-update {
                        grid-template-columns: 1fr;
                    }

                    .shipment-detail-row {
                        grid-template-columns: 1fr;
                    }

                    .products-grid {
                        grid-template-columns: 1fr;
                    }

                    .info-row,
                    .info-row.four,
                    .form-grid {
                        grid-template-columns: 1fr;
                    }

                    .info-cell {
                        border-right: none;
                        border-bottom: 1px solid #e5e7eb;
                    }

                    .info-cell:last-child {
                        border-bottom: none;
                    }

                    .shipment-existing-grid {
                        grid-template-columns: 1fr;
                    }
                }
            `}</style>

            <header className="header">
                <h1>
                    BanglaBiz E-Commerce
                </h1>

                <div
                    className="header-right"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        flexWrap: "wrap",
                    }}
                >
                    <span>
 Welcome, {authUser.full_name} |
{authUser.role === "ADMIN"
    ? " Role: ADMIN"
    : ` Customer ID: ${authUser.customer_id}`}
                    </span>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                </div>
            </header>

            {message && (
                <div className="message">
                    {message}
                </div>
            )}

 {authUser.role === "ADMIN" && adminView !== "shipments" && adminView !== "inventory" ? (

  adminView === "users" ? (
    <main className="container">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "24px",
        }}
      >
        <h2 className="section-title">User Management</h2>

        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setAdminView("dashboard");
            setMessage("");
          }}
        >
          Back to Dashboard
        </button>
      </div>

      {message && (
        <p style={{ padding: "10px", background: "#fff3cd", borderRadius: "6px" }}>
          {message}
        </p>
      )}

      <div
        style={{
          background: "#ffffff",
          padding: "20px",
          borderRadius: "8px",
          marginBottom: "24px",
        }}
      >
        <h3>Add New User</h3>

        <form
          onSubmit={async (event) => {
            event.preventDefault();
            setAdminUserSaving(true);
            setMessage("");

            try {
              const response = await fetch(`${API_URL}/admin/users`, {
                method: "POST",
                headers: getAuthHeaders(true),
                body: JSON.stringify(adminUserForm),
              });

              const data = await response.json();

              if (!response.ok || !data.success) {
                throw new Error(data.message || "Unable to create user.");
              }

              setMessage("User created successfully.");

              setAdminUserForm({
                username: "",
                password: "",
                full_name: "",
                email: "",
                phone: "",
                role: "CUSTOMER",
              });

              await loadAdminUsers();
            } catch (error) {
              setMessage(error.message || "Unable to create user.");
            } finally {
              setAdminUserSaving(false);
            }
          }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "14px",
          }}
        >
          <input
            className="form-control"
            placeholder="Username *"
            value={adminUserForm.username}
            required
            onChange={(event) =>
              setAdminUserForm({
                ...adminUserForm,
                username: event.target.value,
              })
            }
          />

          <input
            className="form-control"
            placeholder="Full Name *"
            value={adminUserForm.full_name}
            required
            onChange={(event) =>
              setAdminUserForm({
                ...adminUserForm,
                full_name: event.target.value,
              })
            }
          />

          <input
            className="form-control"
            type="email"
            placeholder="Email"
            value={adminUserForm.email}
            onChange={(event) =>
              setAdminUserForm({
                ...adminUserForm,
                email: event.target.value,
              })
            }
          />

          <input
            className="form-control"
            placeholder="Phone"
            value={adminUserForm.phone}
            onChange={(event) =>
              setAdminUserForm({
                ...adminUserForm,
                phone: event.target.value,
              })
            }
          />

          <input
            className="form-control"
            type="password"
            placeholder="Password (minimum 8 characters) *"
            value={adminUserForm.password}
            minLength={8}
            required
            autoComplete="new-password"
            onChange={(event) =>
              setAdminUserForm({
                ...adminUserForm,
                password: event.target.value,
              })
            }
          />

          <select
            className="form-control"
            value={adminUserForm.role}
            onChange={(event) =>
              setAdminUserForm({
                ...adminUserForm,
                role: event.target.value,
              })
            }
          >
            <option value="CUSTOMER">Customer</option>
            <option value="ADMIN">Admin</option>
          </select>

          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={adminUserSaving}
            >
              {adminUserSaving ? "Saving..." : "Add User"}
            </button>
          </div>
        </form>
      </div>

      <div
        style={{
          background: "#ffffff",
          padding: "20px",
          borderRadius: "8px",
          overflowX: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "16px",
          }}
        >
          <h3>Registered Users ({adminUsers.length})</h3>

          <button
            type="button"
            className="btn btn-secondary"
            disabled={adminUsersLoading}
            onClick={loadAdminUsers}
          >
            {adminUsersLoading ? "Loading..." : "Refresh Users"}
          </button>
        </div>

        {adminUsersLoading ? (
          <p>Loading users...</p>
        ) : adminUsers.length === 0 ? (
          <p>No users found.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                {[
                  "User ID",
                  "Username",
                  "Full Name",
                  "Email",
                  "Phone",
                  "Role",
                  "Status",
                ].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "12px",
                      borderBottom: "1px solid #ddd",
                      textAlign: "left",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {adminUsers.map((user) => (
                <tr key={user.user_id}>
                  <td style={{ padding: "12px" }}>{user.user_id}</td>
                  <td style={{ padding: "12px" }}>{user.username}</td>
                  <td style={{ padding: "12px" }}>{user.full_name}</td>
                  <td style={{ padding: "12px" }}>{user.email || "-"}</td>
                  <td style={{ padding: "12px" }}>{user.phone || "-"}</td>
                  <td style={{ padding: "12px" }}>{user.role}</td>
                  <td style={{ padding: "12px" }}>
                    {user.is_active ? "Active" : "Inactive"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </main>

) : adminView === "reports" ? (
    <main className="container">

        <style>
            {`
                @media print {
                    body * {
                        visibility: hidden !important;
                    }

                    .reports-print-area,
                    .reports-print-area * {
                        visibility: visible !important;
                    }

                    .reports-print-area {
                        position: absolute !important;
                        left: 0 !important;
                        top: 0 !important;
                        width: 100% !important;
                        max-width: 100% !important;
                        margin: 0 !important;
                        padding: 10px !important;
                    }

                    .reports-no-print {
                        display: none !important;
                    }

                    .reports-print-area button,
                    .reports-print-area input,
                    .reports-print-area select {
                        display: none !important;
                    }

                    .reports-print-area table {
                        width: 100% !important;
                        border-collapse: collapse !important;
                    }

                    .reports-print-area tr {
                        break-inside: avoid;
                    }

                    .reports-print-area .card {
                        box-shadow: none !important;
                        break-inside: avoid;
                    }

                    @page {
                        size: landscape;
                        margin: 10mm;
                    }
                }
            `}
        </style>

        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "15px",
                marginBottom: "24px",
            }}
          >
            <div
                style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "stretch",
                    gap: "14px",
                    marginBottom: "24px",
                }}
            >
              <h1
                style={{
                    fontSize: "32px",
                    fontWeight: "700",
                    textAlign: "center",
                    width: "100%",
                    margin: "0 0 8px 0",
                    color: "#1e293b",
                }}
            >
                Business Reports
            </h1>

                <div
                    className="reports-no-print"
                    style={{
                        display: "flex",
                        gap: "8px",
                        flexWrap: "wrap",
                        alignItems: "center",
                    }}
                >
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => {
                            loadOrders();
                            loadCustomers();
                            loadShipments();
                            loadInventory();
                            loadReports();
                        }}
                        disabled={reportsLoading || reportExporting}
                    >
                        Refresh Reports
                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={printCurrentReport}
                    >
                        Print
                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={exportReportsToExcel}
                        disabled={reportExporting || reportsLoading}
                    >
                        {reportExporting ? "Exporting..." : "Export Excel"}
                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={exportReportsToPDF}
                        disabled={reportExporting || reportsLoading}
                    >
                        {reportExporting ? "Exporting..." : "Export PDF"}
                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setAdminView("dashboard")}
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>


            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                    type="button"
                    onClick={loadReports}
                    disabled={reportsLoading}
                    className="btn btn-primary"
                >
                    {reportsLoading ? "Loading..." : "Refresh Reports"}
                </button>

                <button
                    type="button"
                    onClick={() => setAdminView("dashboard")}
                    className="btn btn-secondary"
                >
                    Back to Dashboard
                </button>
            </div>
        </div>

        {/* DATE FILTERS */}
        <section
            style={{
                background: "#ffffff",
                padding: "18px",
                borderRadius: "10px",
                marginBottom: "22px",
                display: "flex",
                gap: "15px",
                flexWrap: "wrap",
                alignItems: "end",
                border: "1px solid #e2e8f0",
            }}
        >
            <div>
                <label style={{ display: "block", marginBottom: "6px" }}>
                    From Date
                </label>
                <input
                    type="date"
                    value={reportFromDate}
                    onChange={(e) => {
                        setReportPage(1);
                        setReportFromDate(e.target.value);
                    }}
                    style={{ padding: "9px", borderRadius: "6px" }}
                />
            </div>

            <div>
                <label style={{ display: "block", marginBottom: "6px" }}>
                    To Date
                </label>
                <input
                    type="date"
                    value={reportToDate}
                    min={reportFromDate || undefined}
                    onChange={(e) => {
                        setReportPage(1);
                        setReportToDate(e.target.value);
                    }}
                    style={{ padding: "9px", borderRadius: "6px" }}
                />
            </div>

            <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                    setReportFromDate("");
                    setReportToDate("");
                    setReportPage(1);
                }}
            >
                Clear Dates
            </button>

            <div style={{ color: "#64748b", fontSize: "13px" }}>
                Inventory figures represent current stock.
            </div>
        </section>

        {reportsError && (
            <div
                style={{
                    padding: "14px",
                    marginBottom: "20px",
                    background: "#fee2e2",
                    color: "#991b1b",
                    borderRadius: "8px",
                }}
            >
                Reports Error: {reportsError}
            </div>
        )}

        {reportsLoading && (
            <div style={{ padding: "15px", color: "#2563eb" }}>
                Loading business reports...
            </div>
        )}

        {/* REPORT NAVIGATION */}
        <div
            style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
                marginBottom: "22px",
            }}
        >
            {[
                ["overview", "Overview"],
                ["sales", "Sales & Orders"],
                ["finance", "Payments & Finance"],
                ["products", "Products"],
                ["inventory", "Inventory"],
                ["customers", "Customers"],
                ["shipping", "Shipping"],
            ].map(([value, label]) => (
                <button
                    key={value}
                    type="button"
                    onClick={() => setActiveReportTab(value)}
                    style={{
                        padding: "10px 16px",
                        borderRadius: "7px",
                        border: "1px solid #cbd5e1",
                        cursor: "pointer",
                        background:
                            activeReportTab === value ? "#2563eb" : "#ffffff",
                        color:
                            activeReportTab === value ? "#ffffff" : "#334155",
                        fontWeight: "600",
                    }}
                >
                    {label}
                </button>
            ))}
        </div>

        {/* OVERVIEW */}
        {activeReportTab === "overview" && (
            <>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                        gap: "16px",
                        marginBottom: "25px",
                    }}
                >
                    {[
                        {
                            title: "Total Sales",
                            value: reportData.dashboard?.sales?.total_sales,
                            prefix: "৳",
                        },
                        {
                            title: "Payment Collection",
                            value: reportData.dashboard?.payments?.collected_amount,
                            prefix: "৳",
                        },
                        {
                            title: "Outstanding Due",
                            value: reportData.dashboard?.sales?.outstanding_due,
                            prefix: "৳",
                        },
                        {
                            title: "Total Orders",
                            value: reportData.dashboard?.sales?.total_orders,
                        },
                        {
                            title: "New Customers",
                            value: reportData.dashboard?.customers?.new_customers,
                        },
                        {
                            title: "Total Shipments",
                            value: reportData.dashboard?.shipments?.total_shipments,
                        },
                    ].map((item, index) => (
                        <div
                            key={index}
                            style={{
                                background: "#ffffff",
                                padding: "20px",
                                borderRadius: "10px",
                                border: "1px solid #e2e8f0",
                                boxShadow: "0 2px 5px rgba(0,0,0,0.04)",
                            }}
                        >
                            <div style={{ color: "#64748b", fontSize: "14px" }}>
                                {item.title}
                            </div>
                            <div
                                style={{
                                    fontSize: "25px",
                                    fontWeight: "700",
                                    marginTop: "10px",
                                    color: "#0f172a",
                                    overflowWrap: "anywhere",
                                }}
                            >
                                {item.prefix || ""}
                                {(Number(item.value) || 0).toLocaleString("en-BD", {
                                    maximumFractionDigits: 2,
                                })}
                            </div>
                        </div>
                    ))}
                </div>

                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "20px",
                    }}
                >
                    <section className="card" style={{ padding: "20px" }}>
                        <h3>Order Status Summary</h3>

                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Status</th>
                                    <th>Orders</th>
                                    <th>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.orderStatus.map((item, index) => (
                                    <tr key={index}>
                                        <td>{item.order_status}</td>
                                        <td>{item.total_orders}</td>
                                        <td>
                                            ৳{Number(item.total_amount || 0).toLocaleString("en-BD")}
                                        </td>
                                    </tr>
                                ))}
                                {reportData.orderStatus.length === 0 && (
                                    <tr>
                                        <td colSpan="3">No order data available.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </section>

                    <section className="card" style={{ padding: "20px" }}>
                        <h3>Shipment Performance</h3>

                        <p>
                            Total Shipments:{" "}
                            {reportData.shipments?.summary?.total_shipments || 0}
                        </p>
                        <p>
                            Delivered:{" "}
                            {reportData.shipments?.summary?.delivered || 0}
                        </p>
                        <p>
                            In Progress:{" "}
                            {reportData.shipments?.summary?.in_progress || 0}
                        </p>
                        <p>
                            Exceptions:{" "}
                            {reportData.shipments?.summary?.exceptions || 0}
                        </p>
                        <p>
                            On-time Deliveries:{" "}
                            {reportData.shipments?.deliveryPerformance?.on_time_deliveries || 0}
                        </p>
                        <p>
                            Late Deliveries:{" "}
                            {reportData.shipments?.deliveryPerformance?.late_deliveries || 0}
                        </p>
                    </section>
                </div>

                <section
                    className="card"
                    style={{ padding: "20px", marginTop: "20px" }}
                >
                    <h3>Sales Trend</h3>

                    {reportData.salesTrends.length === 0 ? (
                        <p>No sales trend data available.</p>
                    ) : (
                        <div style={{ display: "grid", gap: "12px" }}>
                            {reportData.salesTrends.map((item, index) => {
                                const maxSales = Math.max(
                                    reportData.salesTrends.map(
                                        (row) => Number(row.total_sales) || 0
                                    ),
                                    1
                                );

                                const amount = Number(item.total_sales) || 0;

                                return (
                                    <div key={index}>
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                gap: "10px",
                                                marginBottom: "5px",
                                                fontSize: "13px",
                                            }}
                                        >
                                            <span>{String(item.report_date).slice(0, 10)}</span>
                                            <strong>
                                                ৳{amount.toLocaleString("en-BD")}
                                            </strong>
                                        </div>
                                        <div
                                            style={{
                                                height: "12px",
                                                background: "#e2e8f0",
                                                borderRadius: "10px",
                                                overflow: "hidden",
                                            }}
                                        >
                                            <div
                                                style={{
                                                    height: "100%",
                                                    width: `${(amount / maxSales) * 100}%`,
                                                    background: "#2563eb",
                                                    borderRadius: "10px",
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </>
        )}

        {/* SALES & ORDERS */}
        {activeReportTab === "sales" && (
            <>
                <section className="card" style={{ padding: "20px", marginBottom: "20px" }}>
                    <h3>Sales Records</h3>

                    <input
                        type="search"
                        placeholder="Search sales..."
                        value={reportSearch}
                        onChange={(e) => {
                            setReportPage(1);
                            setReportSearch(e.target.value);
                        }}
                        style={{
                            padding: "10px",
                            width: "100%",
                            maxWidth: "350px",
                            marginBottom: "15px",
                        }}
                    />

                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Order No.</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Status</th>
                                    <th>Total</th>
                                    <th>Paid</th>
                                    <th>Due</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.sales.map((item) => (
                                    <tr key={item.order_id}>
                                        <td>{item.order_no}</td>
                                        <td>{String(item.order_date || "").slice(0, 10)}</td>
                                        <td>{item.customer_name || "-"}</td>
                                        <td>{item.order_status}</td>
                                        <td>৳{Number(item.total_amount || 0).toLocaleString("en-BD")}</td>
                                        <td>৳{Number(item.paid_amount || 0).toLocaleString("en-BD")}</td>
                                        <td>৳{Number(item.due_amount || 0).toLocaleString("en-BD")}</td>
                                    </tr>
                                ))}
                                {reportData.sales.length === 0 && (
                                    <tr>
                                        <td colSpan="7">No sales records found.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="card" style={{ padding: "20px", marginBottom: "20px" }}>
                    <h3>Sales Trends</h3>
                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Orders</th>
                                    <th>Sales</th>
                                    <th>Order Paid Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.salesTrends.map((item, index) => (
                                    <tr key={index}>
                                        <td>{String(item.report_date).slice(0, 10)}</td>
                                        <td>{item.total_orders}</td>
                                        <td>৳{Number(item.total_sales || 0).toLocaleString("en-BD")}</td>
                                        <td>৳{Number(item.order_paid_amount || 0).toLocaleString("en-BD")}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="card" style={{ padding: "20px" }}>
                    <h3>Order Status</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Status</th>
                                <th>Orders</th>
                                <th>Total Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reportData.orderStatus.map((item, index) => (
                                <tr key={index}>
                                    <td>{item.order_status}</td>
                                    <td>{item.total_orders}</td>
                                    <td>৳{Number(item.total_amount || 0).toLocaleString("en-BD")}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>
            </>
        )}

        {/* PAYMENTS & FINANCE */}
        {activeReportTab === "finance" && (
            <>
                <section className="card" style={{ padding: "20px", marginBottom: "20px" }}>
                    <h3>Payment Collection by Method</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Payment Method</th>
                                <th>Transactions</th>
                                <th>Collected Amount</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reportData.payments.map((item, index) => (
                                <tr key={index}>
                                    <td>{item.payment_method}</td>
                                    <td>{item.transaction_count}</td>
                                    <td>৳{Number(item.collected_amount || 0).toLocaleString("en-BD")}</td>
                                </tr>
                            ))}
                            {reportData.payments.length === 0 && (
                                <tr><td colSpan="3">No payment data available.</td></tr>
                            )}
                        </tbody>
                    </table>
                </section>

                <section className="card" style={{ padding: "20px", marginBottom: "20px" }}>
                    <h3>Payment Transactions</h3>
                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Payment No.</th>
                                    <th>Order No.</th>
                                    <th>Date</th>
                                    <th>Method</th>
                                    <th>Status</th>
                                    <th>Transaction ID</th>
                                    <th>Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.paymentTransactions.map((item) => (
                                    <tr key={item.payment_id}>
                                        <td>{item.payment_no}</td>
                                        <td>{item.order_no}</td>
                                        <td>{String(item.payment_date || "").slice(0, 10)}</td>
                                        <td>{item.payment_method}</td>
                                        <td>{item.payment_status}</td>
                                        <td>{item.transaction_id || "-"}</td>
                                        <td>৳{Number(item.amount || 0).toLocaleString("en-BD")}</td>
                                    </tr>
                                ))}
                                {reportData.paymentTransactions.length === 0 && (
                                    <tr><td colSpan="7">No payment transactions found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="card" style={{ padding: "20px" }}>
                    <h3>Outstanding Customer Dues</h3>
                    <p>
                        Total Outstanding: ৳
                        {Number(reportData.outstanding?.summary?.total_due || 0).toLocaleString("en-BD")}
                    </p>
                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Order No.</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Payment Status</th>
                                    <th>Total</th>
                                    <th>Paid</th>
                                    <th>Due</th>
                                </tr>
                            </thead>
                            <tbody>
                                {reportData.outstanding.map((item) => (
                                    <tr key={item.order_id}>
                                        <td>{item.order_no}</td>
                                        <td>{String(item.order_date || "").slice(0, 10)}</td>
                                        <td>{item.customer_name}</td>
                                        <td>{item.payment_status}</td>
                                        <td>৳{Number(item.total_amount || 0).toLocaleString("en-BD")}</td>
                                        <td>৳{Number(item.paid_amount || 0).toLocaleString("en-BD")}</td>
                                        <td>৳{Number(item.due_amount || 0).toLocaleString("en-BD")}</td>
                                    </tr>
                                ))}
                                {reportData.outstanding.length === 0 && (
                                    <tr><td colSpan="7">No outstanding dues found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </>
        )}

        {/* PRODUCTS */}
        {activeReportTab === "products" && (
            <section className="card" style={{ padding: "20px" }}>
                <h3>Best-Selling Products</h3>
                <div style={{ overflowX: "auto" }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>SKU</th>
                                <th>Quantity Sold</th>
                                <th>Orders</th>
                                <th>Total Sales</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reportData.topProducts.map((item, index) => (
                                <tr key={`${item.product_id}-${item.variant_id || "0"}`}>
                                    <td>{item.product_name}</td>
                                    <td>{item.sku || "-"}</td>
                                    <td>{item.total_quantity_sold}</td>
                                    <td>{item.order_count}</td>
                                    <td>৳{Number(item.total_sales || 0).toLocaleString("en-BD")}</td>
                                </tr>
                            ))}
                            {reportData.topProducts.length === 0 && (
                                <tr><td colSpan="5">No product sales found.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        )}

        {/* INVENTORY */}
        {activeReportTab === "inventory" && (
            <>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "15px",
                        marginBottom: "20px",
                    }}
                >
                    {[
                        ["Inventory Records", reportData.inventory?.summary?.inventory_records],
                        ["Total Quantity", reportData.inventory?.summary?.total_quantity],
                        ["Reserved Quantity", reportData.inventory?.summary?.total_reserved],
                        ["Available Quantity", reportData.inventory?.summary?.total_available],
                        ["Low Stock Items", reportData.inventory?.summary?.low_stock_records],
                    ].map(([title, value], index) => (
                        <div
                            key={index}
                            className="card"
                            style={{ padding: "18px" }}
                        >
                            <div style={{ color: "#64748b" }}>{title}</div>
                            <h3>{Number(value || 0).toLocaleString("en-BD")}</h3>
                        </div>
                    ))}
                </div>

                <section className="card" style={{ padding: "20px" }}>
                    <h3>Inventory Valuation</h3>
                    <h2>
                        ৳{Number(reportData.inventory?.summary?.total_stock_value || 0).toLocaleString("en-BD")}
                    </h2>

                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th>Warehouse</th>
                                    <th>Quantity</th>
                                    <th>Reserved</th>
                                    <th>Available</th>
                                    <th>Reorder Level</th>
                                    <th>Average Cost</th>
                                    <th>Stock Value</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(reportData.inventory?.data || []).map((item) => (
                                    <tr key={item.inventory_id}>
                                        <td>{item.product_name}</td>
                                        <td>{item.warehouse_name}</td>
                                        <td>{item.quantity}</td>
                                        <td>{item.reserved_quantity}</td>
                                        <td>{item.available_quantity}</td>
                                        <td>{item.reorder_level}</td>
                                        <td>৳{Number(item.average_cost || 0).toLocaleString("en-BD")}</td>
                                        <td>৳{Number(item.stock_value || 0).toLocaleString("en-BD")}</td>
                                        <td>
                                            {item.is_low_stock ? (
                                                <span style={{ color: "#dc2626", fontWeight: "600" }}>
                                                    Low Stock
                                                </span>
                                            ) : (
                                                <span style={{ color: "#15803d" }}>
                                                    Normal
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {(reportData.inventory?.data || []).length === 0 && (
                                    <tr><td colSpan="9">No inventory records found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </>
        )}

        {/* CUSTOMERS */}
        {activeReportTab === "customers" && (
            <>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "15px",
                        marginBottom: "20px",
                    }}
                >
                    {[
                        ["New Customers", reportData.customers?.summary?.new_customers],
                        ["Active Customers", reportData.customers?.summary?.active_customers],
                        ["Inactive Customers", reportData.customers?.summary?.inactive_customers],
                    ].map(([title, value], index) => (
                        <div key={index} className="card" style={{ padding: "18px" }}>
                            <div style={{ color: "#64748b" }}>{title}</div>
                            <h3>{Number(value || 0).toLocaleString("en-BD")}</h3>
                        </div>
                    ))}
                </div>

                <section className="card" style={{ padding: "20px" }}>
                    <h3>Top Customers</h3>
                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Customer Code</th>
                                    <th>Customer Name</th>
                                    <th>Phone</th>
                                    <th>Total Orders</th>
                                    <th>Total Sales</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(reportData.customers?.topCustomers || []).map((item) => (
                                    <tr key={item.customer_id}>
                                        <td>{item.customer_code}</td>
                                        <td>{item.customer_name}</td>
                                        <td>{item.phone || "-"}</td>
                                        <td>{item.total_orders}</td>
                                        <td>৳{Number(item.total_sales || 0).toLocaleString("en-BD")}</td>
                                    </tr>
                                ))}
                                {(reportData.customers?.topCustomers || []).length === 0 && (
                                    <tr><td colSpan="5">No customer data available.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </>
        )}

        {/* SHIPPING */}
        {activeReportTab === "shipping" && (
            <>
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "15px",
                        marginBottom: "20px",
                    }}
                >
                    {[
                        ["Total Shipments", reportData.shipments?.summary?.total_shipments],
                        ["Delivered", reportData.shipments?.summary?.delivered],
                        ["In Progress", reportData.shipments?.summary?.in_progress],
                        ["Exceptions", reportData.shipments?.summary?.exceptions],
                        ["On-Time Deliveries", reportData.shipments?.deliveryPerformance?.on_time_deliveries],
                        ["Late Deliveries", reportData.shipments?.deliveryPerformance?.late_deliveries],
                    ].map(([title, value], index) => (
                        <div key={index} className="card" style={{ padding: "18px" }}>
                            <div style={{ color: "#64748b" }}>{title}</div>
                            <h3>{Number(value || 0).toLocaleString("en-BD")}</h3>
                        </div>
                    ))}
                </div>

                <section className="card" style={{ padding: "20px", marginBottom: "20px" }}>
                    <h3>Shipment Status Summary</h3>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Status</th>
                                <th>Total Shipments</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(reportData.shipments?.statusSummary || []).map((item, index) => (
                                <tr key={index}>
                                    <td>{item.shipment_status}</td>
                                    <td>{item.total_shipments}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                <section className="card" style={{ padding: "20px" }}>
                    <h3>Shipment Details</h3>
                    <div style={{ overflowX: "auto" }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Order No.</th>
                                    <th>Courier</th>
                                    <th>Tracking Number</th>
                                    <th>Status</th>
                                    <th>Shipped Date</th>
                                    <th>Estimated Delivery</th>
                                    <th>Delivered Date</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(reportData.shipments?.data || []).map((item) => (
                                    <tr key={item.shipment_id}>
                                        <td>{item.order_no}</td>
                                        <td>{item.courier_name || "-"}</td>
                                        <td>{item.tracking_number || "-"}</td>
                                        <td>{item.shipment_status}</td>
                                        <td>{String(item.shipped_date || "").slice(0, 10)}</td>
                                        <td>{String(item.estimated_delivery_date || "").slice(0, 10)}</td>
                                        <td>{String(item.delivered_date || "").slice(0, 10)}</td>
                                    </tr>
                                ))}
                                {(reportData.shipments?.data || []).length === 0 && (
                                    <tr><td colSpan="7">No shipment records found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </>
        )}
    </main>
  ) : adminView === "customers" ? (

    <main className="container">
        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "24px",
            }}
        >
            <h2 className="section-title">
                Customer Management
            </h2>

            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={openNewCustomerForm}
                >
                    + Add New Customer
                </button>

                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                        setAdminView("dashboard");
                        setSelectedCustomer(null);
                        setMessage("");
                    }}
                >
                    Back to Dashboard
                </button>
            </div>
        </div>

        <div
            style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: "8px",
                overflowX: "auto",
            }}
        >
            {customersLoading ? (
                <p>Loading customers...</p>
            ) : customers.length === 0 ? (
                <p>No customers found.</p>
            ) : (
                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                    }}
                >
                    <thead>
                        <tr>
                            {[
                                "Customer ID",
                                "Customer Code",
                                "Customer Name",
                                "Email",
                                "Phone",
                                "Address",
                                "Status",
                                "Action",
                            ].map((heading) => (
                                <th
                                    key={heading}
                                    style={{
                                        padding: "12px",
                                        borderBottom: "1px solid #ddd",
                                        textAlign: "left",
                                    }}
                                >
                                    {heading}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody>
                        {customers.map((customer) => (
                            <tr key={customer.customer_id}>
                                <td style={{ padding: "12px" }}>
                                    {customer.customer_id}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {customer.customer_code || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {customer.customer_name || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {customer.email || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {customer.mobile || customer.phone || "-"}
                                </td>
                                <td style={{ padding: "12px", minWidth: "180px" }}>
                                    {customer.address || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {customer.is_active ? "Active" : "Inactive"}
                                </td>

                                <td style={{ padding: "12px" }}>
                        <button
                                type="button"
                                 className="btn btn-primary"

                               onClick={async () => {
                                 await loadCustomerDetails(customer.customer_id);
                                   setAdminView("customer-details");
                                }}

                         >
                             View Details
                         </button>
                        </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>

    </main>
   ) : adminView === "customer-create" ? (
        <main className="container">
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "24px",
                }}
            >
                <h2 className="section-title">Add New Customer</h2>

                <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={newCustomerSaving}
                    onClick={() => {
                        setAdminView("customers");
                        setMessage("");
                    }}
                >
                    Back to Customers
                </button>
            </div>

            <div className="card" style={{ padding: "24px" }}>
                <form onSubmit={saveNewCustomer}>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                            gap: "16px",
                        }}
                    >
                        <label>
                            Customer Code *
                            <input
                                type="text"
                                className="form-control"
                                value={newCustomerForm.customer_code}
                                onChange={(e) =>
                                    setNewCustomerForm((previous) => ({
                                        ...previous,
                                        customer_code: e.target.value,
                                    }))
                                }
                                required
                                autoFocus
                            />
                        </label>

                        <label>
                            Customer Name *
                            <input
                                type="text"
                                className="form-control"
                                value={newCustomerForm.customer_name}
                                onChange={(e) =>
                                    setNewCustomerForm((previous) => ({
                                        ...previous,
                                        customer_name: e.target.value,
                                    }))
                                }
                                required
                            />
                        </label>

                        <label>
                            Email
                            <input
                                type="email"
                                className="form-control"
                                value={newCustomerForm.email}
                                onChange={(e) =>
                                    setNewCustomerForm((previous) => ({
                                        ...previous,
                                        email: e.target.value,
                                    }))
                                }
                            />
                        </label>

                        <label>
                            Phone
                            <input
                                type="tel"
                                className="form-control"
                                value={newCustomerForm.phone}
                                onChange={(e) =>
                                    setNewCustomerForm((previous) => ({
                                        ...previous,
                                        phone: e.target.value,
                                    }))
                                }
                            />
                        </label>

                        <label>
                            Mobile
                            <input
                                type="tel"
                                className="form-control"
                                value={newCustomerForm.mobile}
                                onChange={(e) =>
                                    setNewCustomerForm((previous) => ({
                                        ...previous,
                                        mobile: e.target.value,
                                    }))
                                }
                            />
                        </label>

 <label style={{ gridColumn: "1 / -1" }}>
    Address Line 1
    <input
        type="text"
        className="form-control"
        value={newCustomerForm.address_line1}
        onChange={(e) =>
            setNewCustomerForm((previous) => ({
                ...previous,
                address_line1: e.target.value,
            }))
        }
        placeholder="House, Road, Building"
    />
</label>

<label style={{ gridColumn: "1 / -1" }}>
    Address Line 2
    <input
        type="text"
        className="form-control"
        value={newCustomerForm.address_line2}
        onChange={(e) =>
            setNewCustomerForm((previous) => ({
                ...previous,
                address_line2: e.target.value,
            }))
        }
        placeholder="Area, Apartment, Landmark"
    />
</label>

<label>
    City
    <input
        type="text"
        className="form-control"
        value={newCustomerForm.city}
        onChange={(e) =>
            setNewCustomerForm((previous) => ({
                ...previous,
                city: e.target.value,
            }))
        }
        placeholder="City"
    />
</label>

<label>
    District
    <input
        type="text"
        className="form-control"
        value={newCustomerForm.district}
        onChange={(e) =>
            setNewCustomerForm((previous) => ({
                ...previous,
                district: e.target.value,
            }))
        }
        placeholder="District"
    />
</label>

<label>
    ZIP / Postal Code
    <input
        type="text"
        className="form-control"
        value={newCustomerForm.postal_code}
        onChange={(e) =>
            setNewCustomerForm((previous) => ({
                ...previous,
                postal_code: e.target.value,
            }))
        }
        placeholder="Postal code"
    />
</label>

<label>
    Country
    <input
        type="text"
        className="form-control"
        value={newCustomerForm.country}
        onChange={(e) =>
            setNewCustomerForm((previous) => ({
                ...previous,
                country: e.target.value,
            }))
        }
        placeholder="Country"
    />
</label>
                        <div
                            style={{
                                gridColumn: "1 / -1",
                                marginTop: "12px",
                                padding: "16px",
                                border: "1px solid #d1d5db",
                                borderRadius: "8px",
                            }}
                        >
                            <h3 style={{ marginTop: 0, marginBottom: "14px" }}>
                                Shipping Information
                            </h3>


                        <div style={{
                            display: "flex",
                            justifyContent: "flex-start",
                            alignItems: "left",
                            width: "100%",
                            marginBottom: "16px",
                        }}>
                            <label style={{
                                display: "inline-flex",
                                alignItems: "left",
                                justifyContent: "flex-start",
                                gap: "9px",
                                margin: 0,
                                padding: 0,
                                width: "fit-content",
                                cursor: "pointer",
                                color: "#1e293b",
                                fontWeight: "500",
                                textAlign: "left",
                            }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(
                                        newCustomerForm.shipping_same_as_customer
                                    )}
                                    onChange={(e) =>
                                        setNewCustomerForm((previous) => ({
                                            ...previous,
                                            shipping_same_as_customer: e.target.checked,
                                        }))
                                    }
                                    style={{
                                        margin: 0,
                                        flexShrink: 0,
                                    }}
                                />
                                <span>Shipping address is same as Customer Address</span>
                            </label>
                        </div>


                            {!newCustomerForm.shipping_same_as_customer && (
                                <div
                                    style={{
                                        display: "grid",
                                        gridTemplateColumns:
                                            "repeat(auto-fit, minmax(220px, 1fr))",
                                        gap: "16px",
                                    }}
                                >
                                    <label>
                                        Recipient Name
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_recipient_name}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_recipient_name: e.target.value,
                                                }))
                                            }
                                            placeholder={newCustomerForm.customer_name || "Recipient name"}
                                        />
                                    </label>

                                    <label>
                                        Shipping Phone
                                        <input
                                            type="tel"
                                            className="form-control"
                                            value={newCustomerForm.shipping_phone}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_phone: e.target.value,
                                                }))
                                            }
                                            placeholder={newCustomerForm.mobile || newCustomerForm.phone || "Phone"}
                                        />
                                    </label>

                                    <label style={{ gridColumn: "1 / -1" }}>
                                        Shipping Address Line 1 *
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_address_line1}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_address_line1: e.target.value,
                                                }))
                                            }
                                            placeholder="House, Road, Building"
                                        />
                                    </label>

                                    <label style={{ gridColumn: "1 / -1" }}>
                                        Shipping Address Line 2
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_address_line2}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_address_line2: e.target.value,
                                                }))
                                            }
                                            placeholder="Area, Apartment, Landmark"
                                        />
                                    </label>

                                    <label>
                                        Shipping City
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_city}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_city: e.target.value,
                                                }))
                                            }
                                        />
                                    </label>

                                    <label>
                                        Shipping District
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_district}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_district: e.target.value,
                                                }))
                                            }
                                        />
                                    </label>

                                    <label>
                                        Shipping ZIP / Postal Code
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_postal_code}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_postal_code: e.target.value,
                                                }))
                                            }
                                        />
                                    </label>

                                    <label>
                                        Shipping Country
                                        <input
                                            type="text"
                                            className="form-control"
                                            value={newCustomerForm.shipping_country}
                                            onChange={(e) =>
                                                setNewCustomerForm((previous) => ({
                                                    ...previous,
                                                    shipping_country: e.target.value,
                                                }))
                                            }
                                        />
                                    </label>
                                </div>
                            )}
                        </div>
                        <label>
                            Gender
                            <select
                                className="form-control"
                                value={newCustomerForm.gender}
                                onChange={(e) =>
                                    setNewCustomerForm((previous) => ({
                                        ...previous,
                                        gender: e.target.value,
                                    }))
                                }
                            >
                                <option value="">Select Gender</option>
                                <option value="MALE">Male</option>
                                <option value="FEMALE">Female</option>
                                <option value="OTHER">Other</option>
                            </select>
                        </label>


                            <label style={{
                                display: "inline-flex",
                                alignItems: "left",
                                justifyContent: "flex-start",
                                gap: "9px",
                                margin: 0,
                                padding: 0,
                                width: "fit-content",
                                cursor: "pointer",
                                color: "#1e293b",
                                fontWeight: "500",
                                textAlign: "left",
                            }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(newCustomerForm.is_active)}
                                    onChange={(e) =>
                                        setNewCustomerForm((previous) => ({
                                            ...previous,
                                            is_active: e.target.checked,
                                        }))
                                    }
                                    style={{
                                        margin: 0,
                                        flexShrink: 0,
                                    }}
                                />
                                <span>Active Customer</span>
                            </label>

                    </div>
                    <div
                        style={{
                            display: "flex",
                            gap: "10px",
                            marginTop: "24px",
                            flexWrap: "wrap",
                        }}
                    >
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={newCustomerSaving}
                        >
                            {newCustomerSaving ? "Saving..." : "Save Customer"}
                        </button>

                        <button
                            type="button"
                            className="btn btn-secondary"
                            disabled={newCustomerSaving}
                            onClick={() => {
                                setAdminView("customers");
                                setMessage("");
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </main>
   ) : adminView === "customer-details" ? (

<main className="container" style={{ paddingBottom: "40px" }}>

    {/* PAGE HEADER */}
    <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "16px",
        marginBottom: "24px",
    }}>
        <div>
            <h2 className="section-title" style={{ marginBottom: "5px" }}>
                Customer Details
            </h2>
            <p style={{ margin: 0, color: "#64748b", fontSize: "13px" }}>
                View and manage customer information and delivery addresses
            </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
                type="button"
                className="btn btn-primary"
                onClick={() => openEditCustomerForm(selectedCustomer)}
                disabled={!selectedCustomer}
            >
                Edit Customer
            </button>

            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                    setAdminView("customers");
                    setSelectedCustomer(null);
                    setMessage("");
                }}
            >
                Back to Customers
            </button>
        </div>
    </div>

    {!selectedCustomer ? (
        <div className="card" style={{
            padding: "35px",
            textAlign: "center",
            color: "#64748b",
        }}>
            Loading customer details...
        </div>
    ) : customerFormOpen ? (

        /* ==================================
           EDIT CUSTOMER FORM
        ================================== */
        <div className="card" style={{ padding: "26px" }}>
            <h3 style={{ marginTop: 0, marginBottom: "22px" }}>
                Edit Customer Information
            </h3>

            <form onSubmit={saveCustomerChanges}>
                <div style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "18px",
                }}>
                    <label>
                        Customer Code *
                        <input
                            className="form-control"
                            value={customerForm.customer_code || ""}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                customer_code: e.target.value,
                            })}
                            required
                        />
                    </label>

                    <label>
                        Customer Name *
                        <input
                            className="form-control"
                            value={customerForm.customer_name || ""}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                customer_name: e.target.value,
                            })}
                            required
                        />
                    </label>

                    <label>
                        Email
                        <input
                            type="email"
                            className="form-control"
                            value={customerForm.email || ""}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                email: e.target.value,
                            })}
                        />
                    </label>

                    <label>
                        Phone
                        <input
                            className="form-control"
                            value={customerForm.phone || ""}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                phone: e.target.value,
                            })}
                        />
                    </label>

                    <label>
                        Mobile
                        <input
                            className="form-control"
                            value={customerForm.mobile || ""}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                mobile: e.target.value,
                            })}
                        />
                    </label>

                    <label>
                        Gender
                        <select
                            className="form-control"
                            value={customerForm.gender || ""}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                gender: e.target.value,
                            })}
                        >
                            <option value="">Select Gender</option>
                            <option value="MALE">Male</option>
                            <option value="FEMALE">Female</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </label>

                    <label style={{ gridColumn: "1 / -1" }}>
                        Address Line 1
                        <input
                            type="text"
                            className="form-control"
                            value={customerForm.address_line1 || ""}
                            onChange={(e) => setCustomerForm(previous => ({
                                ...previous,
                                address_line1: e.target.value,
                            }))}
                            placeholder="House, Road, Building"
                        />
                    </label>

                    <label style={{ gridColumn: "1 / -1" }}>
                        Address Line 2
                        <input
                            type="text"
                            className="form-control"
                            value={customerForm.address_line2 || ""}
                            onChange={(e) => setCustomerForm(previous => ({
                                ...previous,
                                address_line2: e.target.value,
                            }))}
                            placeholder="Area, Apartment, Landmark"
                        />
                    </label>

                    <label>
                        City
                        <input
                            type="text"
                            className="form-control"
                            value={customerForm.city || ""}
                            onChange={(e) => setCustomerForm(previous => ({
                                ...previous,
                                city: e.target.value,
                            }))}
                        />
                    </label>

                    <label>
                        District
                        <input
                            type="text"
                            className="form-control"
                            value={customerForm.district || ""}
                            onChange={(e) => setCustomerForm(previous => ({
                                ...previous,
                                district: e.target.value,
                            }))}
                        />
                    </label>

                    <label>
                        ZIP / Postal Code
                        <input
                            type="text"
                            className="form-control"
                            value={customerForm.postal_code || ""}
                            onChange={(e) => setCustomerForm(previous => ({
                                ...previous,
                                postal_code: e.target.value,
                            }))}
                        />
                    </label>

                    <label>
                        Country
                        <input
                            type="text"
                            className="form-control"
                            value={customerForm.country || ""}
                            onChange={(e) => setCustomerForm(previous => ({
                                ...previous,
                                country: e.target.value,
                            }))}
                        />
                    </label>
                </div>


                <div style={{
                    display: "flex",
                    justifyContent: "flex-start",
                    alignItems: "center",
                    width: "100%",
                    marginTop: "22px",
                }}>
                    <label style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "flex-start",
                        gap: "9px",
                        margin: 0,
                        padding: 0,
                        width: "fit-content",
                        cursor: "pointer",
                        color: "#1e293b",
                        fontWeight: "500",
                        textAlign: "left",
                    }}>
                        <input
                            type="checkbox"
                            checked={Boolean(customerForm.is_active)}
                            onChange={(e) => setCustomerForm({
                                ...customerForm,
                                is_active: e.target.checked,
                            })}
                            style={{
                                margin: 0,
                                flexShrink: 0,
                            }}
                        />
                        <span>Active Customer</span>
                    </label>
                </div>


                <div style={{
                    display: "flex",
                    gap: "10px",
                    marginTop: "25px",
                    flexWrap: "wrap",
                }}>
                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={customerSaving}
                    >
                        {customerSaving ? "Saving..." : "Save Changes"}
                    </button>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={customerSaving}
                        onClick={() => {
                            setCustomerFormOpen(false);
                            setCustomerEditing(null);
                        }}
                    >
                        Cancel
                    </button>
                </div>
            </form>
        </div>

    ) : (

        /* ==================================
           CUSTOMER PROFILE
        ================================== */
        <>
            {/* CUSTOMER PROFILE HEADER */}
            <div className="card" style={{
                padding: "25px",
                marginBottom: "20px",
                borderLeft: "4px solid #2563eb",
            }}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "15px",
                }}>
                    <div style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "16px",
                    }}>
                        <div style={{
                            width: "55px",
                            height: "55px",
                            borderRadius: "12px",
                            background: "#eaf2ff",
                            color: "#2563eb",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "25px",
                            fontWeight: "bold",
                        }}>
                            {(selectedCustomer.customer_name || "C")
                                .charAt(0).toUpperCase()}
                        </div>

                        <div>
                           <h2 style={{
                                margin: "0 0 7px",
                                fontSize: "22px",
                                color: "#1e293b",
                                fontWeight: "700",
                            }}>
                                {selectedCustomer.customer_name || "-"}
                            </h2>

                            <div style={{
                                color: "#64748b",
                                fontSize: "13px",
                            }}>
                                {selectedCustomer.customer_code || "-"}
                                {" · "}
                                Customer ID: {selectedCustomer.customer_id || "-"}
                            </div>
                        </div>
                    </div>

                    <span style={{
                        padding: "7px 15px",
                        borderRadius: "20px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        background: selectedCustomer.is_active
                            ? "#dcfce7"
                            : "#fee2e2",
                        color: selectedCustomer.is_active
                            ? "#166534"
                            : "#991b1b",
                    }}>
                        {selectedCustomer.is_active ? "ACTIVE" : "INACTIVE"}
                    </span>
                </div>
            </div>

            {/* CUSTOMER INFORMATION AND ADDRESS */}
            <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "20px",
                marginBottom: "24px",
            }}>

                {/* CONTACT INFORMATION */}
                <div className="card" style={{ padding: "22px" }}>
                    <h3 style={{
                        marginTop: 0,
                        paddingBottom: "13px",
                        borderBottom: "1px solid #e5e7eb",
                    }}>
                        Contact Information
                    </h3>

                    <div style={{ marginBottom: "17px" }}>
                        <div style={{ color: "#64748b", fontSize: "12px" }}>
                            Email Address
                        </div>
                        <div style={{ marginTop: "5px", fontWeight: "500" }}>
                            {selectedCustomer.email || "-"}
                        </div>
                    </div>

                    <div style={{ marginBottom: "17px" }}>
                        <div style={{ color: "#64748b", fontSize: "12px" }}>
                            Mobile Number
                        </div>
                        <div style={{ marginTop: "5px", fontWeight: "500" }}>
                            {selectedCustomer.mobile || "-"}
                        </div>
                    </div>

                    <div>
                        <div style={{ color: "#64748b", fontSize: "12px" }}>
                            Phone Number
                        </div>
                        <div style={{ marginTop: "5px", fontWeight: "500" }}>
                            {selectedCustomer.phone || "-"}
                        </div>
                    </div>
                </div>

                {/* CUSTOMER ADDRESS */}
                <div className="card" style={{ padding: "22px" }}>
                    <h3 style={{
                        marginTop: 0,
                        paddingBottom: "13px",
                        borderBottom: "1px solid #e5e7eb",
                    }}>
                        Customer Address
                    </h3>

                    <div style={{ lineHeight: "1.8", fontSize: "14px" }}>
                        <div>
                            {selectedCustomer.address_line1 || "-"}
                        </div>

                        {selectedCustomer.address_line2 && (
                            <div>{selectedCustomer.address_line2}</div>
                        )}

                        <div>
                            {[selectedCustomer.city, selectedCustomer.district]
                                .filter(Boolean).join(", ") || "-"}
                        </div>

                        <div>
                            {[selectedCustomer.postal_code, selectedCustomer.country]
                                .filter(Boolean).join(", ") || "-"}
                        </div>
                    </div>
                </div>
            </div>

            {/* SHIPPING ADDRESS SECTION */}
            <div className="card" style={{ padding: "24px" }}>
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                    marginBottom: "20px",
                }}>
                    <div>
                        <h3 style={{ margin: "0 0 5px" }}>
                            Shipping Addresses
                        </h3>
                        <p style={{
                            margin: 0,
                            color: "#64748b",
                            fontSize: "13px",
                        }}>
                            Manage customer delivery addresses
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={openAddAddressForm}
                        disabled={addressSaving}
                    >
                        + Add Shipping Address
                    </button>
                </div>

                {/* ADD / EDIT SHIPPING ADDRESS FORM */}
                {addressFormOpen && (
                    <div style={{
                        background: "#f8fafc",
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px",
                        padding: "22px",
                        marginBottom: "22px",
                    }}>
                        <h3 style={{ marginTop: 0, marginBottom: "20px" }}>
                            {addressEditing
                                ? "Edit Shipping Address"
                                : "Add Shipping Address"}
                        </h3>

                        <form onSubmit={(e) => {
                            e.preventDefault();
                            saveCustomerAddress();
                        }}>
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                                gap: "16px",
                            }}>
                                <div className="form-group">
                                    <label>Address Type</label>
                                    <select
                                        className="form-control"
                                        value={addressType}
                                        onChange={(e) => setAddressType(e.target.value)}
                                        disabled={addressSaving}
                                    >
                                        <option value="SHIPPING">Shipping</option>
                                        <option value="BILLING">Billing</option>
                                    </select>
                                </div>

                                <div className="form-group">
                                    <label>Recipient Name *</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressRecipientName}
                                        onChange={(e) => setAddressRecipientName(e.target.value)}
                                        placeholder="Recipient name"
                                        required
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Phone</label>
                                    <input
                                        type="tel"
                                        className="form-control"
                                        value={addressPhone}
                                        onChange={(e) => setAddressPhone(e.target.value)}
                                        placeholder="Contact phone"
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Address Line 1 *</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressLine1}
                                        onChange={(e) => setAddressLine1(e.target.value)}
                                        placeholder="House, road, area"
                                        required
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Address Line 2</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressLine2}
                                        onChange={(e) => setAddressLine2(e.target.value)}
                                        placeholder="Additional address details"
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>City</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressCity}
                                        onChange={(e) => setAddressCity(e.target.value)}
                                        placeholder="City"
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>District</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressDistrict}
                                        onChange={(e) => setAddressDistrict(e.target.value)}
                                        placeholder="District"
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Postal Code</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressPostalCode}
                                        onChange={(e) => setAddressPostalCode(e.target.value)}
                                        placeholder="Postal code"
                                        disabled={addressSaving}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Country</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={addressCountry}
                                        onChange={(e) => setAddressCountry(e.target.value)}
                                        placeholder="Country"
                                        disabled={addressSaving}
                                    />
                                </div>
                            </div>

                          <div style={{
                                display: "flex",
                                justifyContent: "flex-start",
                                alignItems: "left",
                                width: "100%",
                                margin: "18px 0",
                            }}>
                                <label style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "flex-start",
                                    gap: "9px",
                                    margin: 0,
                                    padding: 0,
                                    width: "fit-content",
                                    cursor: "pointer",
                                    color: "#1e293b",
                                    fontWeight: "500",
                                    textAlign: "left",
                                }}>
                                    <input
                                        type="checkbox"
                                        checked={addressIsDefault}
                                        onChange={(e) => setAddressIsDefault(e.target.checked)}
                                        disabled={addressSaving}
                                        style={{
                                            margin: 0,
                                            flexShrink: 0,
                                        }}
                                    />
                                    <span>Set as Default Address</span>
                                </label>
                            </div>

                            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                                <button
                                    type="submit"
                                    className="btn btn-primary"
                                    disabled={addressSaving}
                                >
                                    {addressSaving
                                        ? "Saving..."
                                        : addressEditing
                                            ? "Update Address"
                                            : "Save Address"}
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    disabled={addressSaving}
                                    onClick={resetAddressForm}
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* SHIPPING ADDRESS CARDS */}
                {selectedCustomer.addresses?.length ? (
                    <div style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                        gap: "16px",
                    }}>
                        {selectedCustomer.addresses.map((address) => (
                            <div
                                key={address.address_id}
                                style={{
                                    border: address.is_default
                                        ? "1px solid #86b7fe"
                                        : "1px solid #e2e8f0",
                                    borderRadius: "10px",
                                    padding: "20px",
                                    background: address.is_default
                                        ? "#f5f9ff"
                                        : "#fff",
                                }}
                            >
                                <div style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    flexWrap: "wrap",
                                    gap: "8px",
                                    marginBottom: "15px",
                                }}>
                                    <strong>
                                        {address.address_type || "SHIPPING"} Address
                                    </strong>

                                    {address.is_default && (
                                        <span style={{
                                            background: "#dcfce7",
                                            color: "#166534",
                                            padding: "5px 10px",
                                            borderRadius: "20px",
                                            fontSize: "11px",
                                            fontWeight: "bold",
                                        }}>
                                            DEFAULT
                                        </span>
                                    )}
                                </div>

                                <div style={{
                                    fontSize: "13px",
                                    lineHeight: "1.9",
                                    color: "#475569",
                                    marginBottom: "16px",
                                }}>
                                    <div>
                                        <strong>Recipient:</strong>{" "}
                                        {address.recipient_name || "-"}
                                    </div>

                                    <div>
                                        <strong>Phone:</strong>{" "}
                                        {address.phone || "-"}
                                    </div>

                                    <div style={{ marginTop: "8px", color: "#1e293b" }}>
                                        {address.address_line1 || "-"}
                                    </div>

                                    {address.address_line2 && (
                                        <div>{address.address_line2}</div>
                                    )}

                                    <div>
                                        {[address.city, address.district]
                                            .filter(Boolean).join(", ") || "-"}
                                    </div>

                                    <div>
                                        {[address.postal_code, address.country]
                                            .filter(Boolean).join(", ") || "-"}
                                    </div>
                                </div>

                                <div style={{
                                    display: "flex",
                                    gap: "8px",
                                    flexWrap: "wrap",
                                    borderTop: "1px solid #e2e8f0",
                                    paddingTop: "14px",
                                }}>
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        disabled={addressSaving}
                                        onClick={() => openEditAddressForm(address)}
                                    >
                                        Edit
                                    </button>

                                    {!address.is_default && (
                                        <button
                                            type="button"
                                            className="btn btn-secondary"
                                            disabled={addressSaving}
                                            onClick={() => setDefaultCustomerAddress(address)}
                                        >
                                            Set Default
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        className="btn btn-danger"
                                        disabled={addressSaving}
                                        onClick={() => deleteCustomerAddress(address)}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{
                        padding: "30px 15px",
                        border: "1px dashed #cbd5e1",
                        borderRadius: "10px",
                        color: "#64748b",
                        textAlign: "center",
                        background: "#f8fafc",
                    }}>
                        <div style={{ fontSize: "15px", fontWeight: "500" }}>
                            No shipping addresses found
                        </div>
                        <p style={{ fontSize: "13px", marginBottom: 0 }}>
                            Click Add Shipping Address to add a delivery address.
                        </p>
                    </div>
                )}
            </div>
        </>
    )}
</main>
   ) : adminView === "orders" ? (

       <main className="container">

            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "24px",
                    flexWrap: "wrap",
                    gap: "10px",
                }}
            >
                <h2 className="section-title">
                    All Orders
                </h2>

                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                        setAdminView("dashboard");
                        setSelectedOrder(null);
                        setMessage("");
                    }}
                >
                    Back to Dashboard
                </button>
            </div>

            {orders.length === 0 ? (

                <div className="empty">
                    No orders available.
                </div>

            ) : (

                <div
                    style={{
                        overflowX: "auto",
                    }}
                >

                    <table
                        style={{
                            width: "100%",
                            borderCollapse: "collapse",
                        }}
                    >

                        <thead>
                            <tr>
                                <th>Order No</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Payment</th>
                                <th>Shipping</th>
                                <th>Total</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>

                            {orders.map(
                                (order) => (

                                    <tr
                                        key={
                                            order.order_id
                                        }
                                    >

                                        <td>
                                            {
                                                order.order_no ||
                                                "-"
                                            }
                                        </td>

                                        <td>
                                            {formatDate(
                                                order.order_date
                                            )}
                                        </td>

                                        <td>
                                            <span
                                                className={getOrderStatusClass(
                                                    order.order_status
                                                )}
                                            >
                                                {
                                                    order.order_status ||
                                                    "-"
                                                }
                                            </span>
                                        </td>

                                        <td>
                                            {
                                                order.payment_status ||
                                                "Pending"
                                            }
                                        </td>

                                        <td>
                                            {
                                                order.shipping_status ||
                                                "Pending"
                                            }
                                        </td>

                                        <td>
                                            ৳
                                            {formatMoney(
                                                order.total_amount ||
                                                0
                                            )}
                                        </td>


                                        <td>
                                            <button
                                                type="button"
                                                className="btn btn-primary"
                                                onClick={() => {
                                                loadOrderDetails(order.order_id);
                                                }}
                                            >
                                                View Details
                                            </button>
                                        </td>



                                    </tr>

                                )
                            )}

                        </tbody>

                    </table>

                </div>

            )}
{selectedOrder && (
    <div
        style={{
            marginTop: "30px",
            padding: "24px",
            border: "1px solid #ddd",
            borderRadius: "8px",
            background: "#fff",
        }}
    >
        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px",
                flexWrap: "wrap",
                gap: "10px",
            }}
        >
            <h2 className="section-title">
                Order Details
            </h2>

            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSelectedOrder(null)}
            >
                Close Details
            </button>
        </div>

        <p>
            <strong>Order No:</strong>{" "}
            {selectedOrder.order_no || "-"}
        </p>

        <p>
            <strong>Order Date:</strong>{" "}
            {formatDate(selectedOrder.order_date)}
        </p>

       <div>
 <div>
    <strong>Order Status:</strong>{" "}

  <select
    value={
        selectedOrder.order_status || "PENDING"
    }
    onChange={(e) => {
        setSelectedOrder({
            ...selectedOrder,
            order_status: e.target.value
        });
    }}
    style={{
        marginLeft: "8px",
        padding: "6px 10px",
        borderRadius: "5px",
        border: "1px solid #ccc"
    }}
>
    <option value="PENDING">
        PENDING
    </option>

    <option value="PACKED">
        PACKED
    </option>

    <option value="SHIPPED">
        SHIPPED
    </option>

    <option value="IN_TRANSIT">
        IN_TRANSIT
    </option>

    <option value="DELIVERED">
        DELIVERED
    </option>

    <option value="CANCELLED">
        CANCELLED
    </option>
</select>
</div>
<button
    type="button"
    className="btn btn-primary"
    onClick={() => {
        updateOrderStatus(
            selectedOrder.order_id,
            selectedOrder.order_status
        );
    }}
    style={{
        marginTop: "10px"
    }}
>
    Update Status
</button>
      </div>

        <p>
            <strong>Payment Status:</strong>{" "}
            {selectedOrder.payment_status || "-"}
        </p>

        <p>
            <strong>Shipping Status:</strong>{" "}
            {selectedOrder.shipping_status || "-"}
        </p>

        <p>
            <strong>Total Amount:</strong>{" "}
            ৳{formatMoney(selectedOrder.total_amount || 0)}
        </p>
{(() => {
    const orderCustomer =
        customers.find(
            (customer) =>
                Number(customer.customer_id) ===
                Number(selectedOrder.customer_id)
        );

    return (
        <>
            <h3 style={{ marginTop: "25px" }}>
                Customer Information
            </h3>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns:
                        "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "12px",
                    marginTop: "12px",
                }}
            >
                <div>
                    <strong>Customer:</strong>{" "}
                    {orderCustomer?.customer_name || "-"}
                </div>

                <div>
                    <strong>Customer ID:</strong>{" "}
                    {selectedOrder.customer_id || "-"}
                </div>

                <div>
                    <strong>Customer Code:</strong>{" "}
                    {orderCustomer?.customer_code || "-"}
                </div>
            </div>
        </>
    );
})()}
<h3 style={{ marginTop: "25px" }}>
    Payment Information
</h3>

<div
    style={{
        display: "grid",
        gridTemplateColumns:
            "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "12px",
        marginTop: "12px",
    }}
>
    <div>
        <strong>Payment Status:</strong>{" "}
        {selectedOrder.payment_status || "-"}
    </div>

    <div>
        <strong>Paid Amount:</strong>{" "}
        ৳
        {formatMoney(
            selectedOrder.paid_amount ||
            selectedOrder.amount_paid ||
            0
        )}
    </div>

    <div>
        <strong>Due Amount:</strong>{" "}
        ৳
        {formatMoney(
            selectedOrder.due_amount ||
            selectedOrder.amount_due ||
            0
        )}
    </div>
</div>
{selectedShipment && (
    <>
        <h3 style={{ marginTop: "25px" }}>
            Shipping Information
        </h3>

        <div
            style={{
                display: "grid",
                gridTemplateColumns:
                    "repeat(auto-fit, minmax(220px, 1fr))",
                gap: "12px",
                marginTop: "12px",
            }}
        >
            <div>
                <strong>Shipping Method:</strong>{" "}
                {selectedShipment.shipping_method || "-"}
            </div>

          <div style={{ marginBottom: "15px" }}>
          <label>Courier Name</label>
          <input
              type="text"
              value={shipmentCourierName}
           onChange={(e) =>
                   setShipmentCourierName(e.target.value)
            }
              placeholder="Enter courier name"
          />
         </div>

<div style={{ marginBottom: "15px" }}>
    <label>Tracking Number</label>
    <input
        type="text"
        value={shipmentTrackingNumber}
        onChange={(e) =>
            setShipmentTrackingNumber(e.target.value)
        }
        placeholder="Enter tracking number"
    />
</div>

<div style={{ marginBottom: "15px" }}>
    <label>Shipment Status</label>
    <select
        value={selectedShipment.shipment_status || "PENDING"}
        onChange={(e) =>
            setSelectedShipment((prev) => ({
                ...prev,
                shipment_status: e.target.value
            }))
        }
    >
        {[
            "PENDING",
            "PACKED",
            "SHIPPED",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "FAILED",
            "RETURNED",
            "CANCELLED"
        ].map((status) => (
            <option key={status} value={status}>
                {status.replaceAll("_", " ")}
            </option>
        ))}
    </select>
</div>

<button
    type="button"
    className="btn btn-primary"
    onClick={() => {
        console.log("SAVE BUTTON CLICKED");

        console.log("VALUES TO SAVE:", {
            shipmentId: selectedShipment.shipment_id,
            status: selectedShipment.shipment_status,
            courierName: shipmentCourierName,
            trackingNumber: shipmentTrackingNumber
        });

        updateShipmentStatus(
            selectedShipment.shipment_id,
            selectedShipment.shipment_status,
            shipmentCourierName,
            shipmentTrackingNumber
        );
    }}
>
    Save Changes
</button>

            <div>
                <strong>Recipient:</strong>{" "}
                {selectedShipment.recipient_name || "-"}
            </div>

 <div>
    <strong>Delivery Address:</strong>{" "}
    {[
        selectedShipment.address_line1,
        selectedShipment.address_line2,
        selectedShipment.city,
        selectedShipment.district,
        selectedShipment.postal_code,
        selectedShipment.country,
    ]
        .filter(Boolean)
        .join(", ") || "-"}
</div>
        </div>
    </>
)}

        {/* ADMIN PAYMENT RECORDING */}

        <div
            className="payment-box"
            style={{ marginTop: "25px" }}
        >
            <h3>Record Customer Payment</h3>

            <div className="form-grid">
                <div className="form-group">
                    <label>Payment Method</label>
                    <select
                        value={paymentMethod}
                        onChange={(e) =>
                            setPaymentMethod(e.target.value)
                        }
                    >
                        <option value="COD">Cash on Delivery</option>
                        <option value="BKASH">bKash</option>
                        <option value="NAGAD">Nagad</option>
                        <option value="CARD">Card</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                        <option value="OTHER">Other</option>
                    </select>
                </div>

                <div className="form-group">
                    <label>Payment Amount</label>
                    <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={paymentAmount}
                        onChange={(e) =>
                            setPaymentAmount(e.target.value)
                        }
                        placeholder="Enter amount received"
                    />
                </div>

                <div className="form-group">
                    <label>Transaction ID</label>
                    <input
                        value={transactionId}
                        onChange={(e) =>
                            setTransactionId(e.target.value)
                        }
                        placeholder="Optional"
                    />
                </div>

                <div className="form-group full">
                    <label>Payment Remarks</label>
                    <textarea
                        value={paymentRemarks}
                        onChange={(e) =>
                            setPaymentRemarks(e.target.value)
                        }
                        placeholder="Payment reference or remarks"
                    />
                </div>
            </div>

            <div className="form-group full">
                <label>
                    <input
                        type="checkbox"
                        checked={paymentVerified}
                        onChange={(e) =>
                            setPaymentVerified(e.target.checked)
                        }
                    />
                    {" "}I confirm this payment has actually been received or verified.
                </label>
            </div>

            <div className="form-actions">
                <button
                    type="button"
                    className="btn btn-success"
                    disabled={paymentLoading}
                    onClick={makePayment}
                >
                    {paymentLoading
                        ? "Processing..."
                        : "Record Payment"}
                </button>
            </div>
        </div>

<h3 style={{ marginTop: "25px" }}>
    Payment / Order Summary
</h3>
<div style={{
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "12px",
    marginTop: "12px",
    padding: "16px",
    border: "1px solid #ddd",
    borderRadius: "8px",
    background: "#fafafa",
}}>
    <div><strong>Subtotal:</strong> ৳{formatMoney(selectedOrder.subtotal ?? 0)}</div>
    <div><strong>Discount:</strong> ৳{formatMoney(selectedOrder.discount_amount ?? 0)}</div>
    <div><strong>Tax:</strong> ৳{formatMoney(selectedOrder.tax_amount ?? 0)}</div>
    <div><strong>Shipping:</strong> ৳{formatMoney(selectedOrder.shipping_charge ?? 0)}</div>
    <div><strong>Grand Total:</strong> ৳{formatMoney(selectedOrder.total_amount ?? 0)}</div>
    <div><strong>Paid:</strong> ৳{formatMoney(selectedOrder.paid_amount ?? selectedOrder.amount_paid ?? 0)}</div>
    <div><strong>Due:</strong> ৳{formatMoney(
        selectedOrder.due_amount ??
        selectedOrder.amount_due ??
        (Number(selectedOrder.total_amount || 0) -
         Number(selectedOrder.paid_amount ?? selectedOrder.amount_paid ?? 0))
    )}</div>
    <div><strong>Payment Status:</strong> {selectedOrder.payment_status || "UNPAID"}</div>
</div>
        <h3 style={{ marginTop: "25px" }}>
            Order Items
        </h3>

        {selectedOrder.details &&
        selectedOrder.details.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                    }}
                >
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Quantity</th>
                            <th>Unit Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>

                    <tbody>
                        {selectedOrder.details.map(
                            (item, index) => (
                                <tr
                                    key={
                                        item.order_detail_id ||
                                        index
                                    }
                                >
                                    <td>
                                        {item.product_name ||
                                            item.product ||
                                            "-"}
                                    </td>

                                    <td>
                                        {item.quantity || 0}
                                    </td>

                                    <td>
                                        ৳
                                        {formatMoney(
                                            item.unit_price || 0
                                        )}
                                    </td>

                                    <td>
                                        ৳
                                        {formatMoney(
                                            item.line_total ||
                                                item.total_amount ||
                                                0
                                        )}
                                    </td>
                                </tr>
                            )
                        )}
                    </tbody>
                </table>
            </div>
        ) : (
            <p>No order items found.</p>
        )}
    </div>
)}
        </main>

  ) : adminView === "products" ? (

    <main className="container">
        <div
            style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "24px",
            }}
        >
            <h2 className="section-title">
                Product Management
            </h2>

            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                    setAdminView("dashboard");
                    setShowProductForm(false);
                    setMessage("");
                }}
            >
                Back to Dashboard
            </button>
        </div>

        <div className="product-card">
            <h3>Manage Products</h3>
            <p>Total Products: {products.length}</p>

            <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                    setProductForm((previous) => ({
                        ...previous,
                        category_id:
                            previous.category_id ||
                            (categories[0]
                                ? String(categories[0].category_id)
                                : ""),
                    }));
                    setShowProductForm((previous) => !previous);
                    setMessage("");
                }}
            >
                {showProductForm ? "Cancel Add Product" : "Add Product"}
            </button>
        </div>

        {showProductForm && (
            <div
                className="product-card"
                style={{ marginTop: "20px" }}
            >
               <h3>
                   {editingProductId
                      ? "Edit Product Details"
                      : "New Product Details"}
                </h3>

                <form onSubmit={saveProduct}>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(220px, 1fr))",
                            gap: "16px",
                        }}
                    >
                        <label>
                            Category *
                            <select
                                required
                                value={productForm.category_id}
                                onChange={(event) =>
                                    setProductForm({
                                        ...productForm,
                                        category_id: event.target.value,
                                    })
                                }
                                style={{
                                    display: "block",
                                    width: "100%",
                                    padding: "10px",
                                    marginTop: "6px",
                                }}
                            >
                                <option value="">Select Category</option>
                                {categories.map((category) => (
                                    <option
                                        key={category.category_id}
                                        value={category.category_id}
                                    >
                                        {category.category_name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        {[
                            ["product_code", "Product Code *"],
                            ["product_name", "Product Name *"],
                            ["slug", "Slug (optional)"],
                            ["sku", "SKU"],
                            ["barcode", "Barcode"],
                            ["purchase_price", "Purchase Price"],
                            ["sale_price", "Sale Price"],
                            ["discount_price", "Discount Price"],
                            ["tax_rate", "Tax Rate (%)"],
                            ["weight", "Weight"],
                            ["stock_quantity", "Initial Stock"],
                            ["minimum_stock", "Minimum Stock"],
                            ["short_description", "Short Description"],
                        ].map(([field, label]) => (
                            <label key={field}>
                                {label}
                                <input
                                    type={
                                        [
                                            "purchase_price",
                                            "sale_price",
                                            "discount_price",
                                            "tax_rate",
                                            "weight",
                                            "stock_quantity",
                                            "minimum_stock",
                                        ].includes(field)
                                            ? "number"
                                            : "text"
                                    }
                                    step={
                                        [
                                            "purchase_price",
                                            "sale_price",
                                            "discount_price",
                                            "tax_rate",
                                            "weight",
                                            "stock_quantity",
                                            "minimum_stock",
                                        ].includes(field)
                                            ? "any"
                                            : undefined
                                    }
                                    min={
                                        [
                                            "purchase_price",
                                            "sale_price",
                                            "discount_price",
                                            "tax_rate",
                                            "weight",
                                            "stock_quantity",
                                            "minimum_stock",
                                        ].includes(field)
                                            ? "0"
                                            : undefined
                                    }
                                    required={[
                                        "product_code",
                                        "product_name",
                                    ].includes(field)}
                                    value={productForm[field]}
                                    onChange={(event) =>
                                        setProductForm({
                                            ...productForm,
                                            [field]: event.target.value,
                                        })
                                    }
                                    style={{
                                        display: "block",
                                        width: "100%",
                                        padding: "10px",
                                        marginTop: "6px",
                                        boxSizing: "border-box",
                                    }}
                                />
                            </label>
                        ))}
                    </div>

<label
    style={{
        display: "block",
        marginTop: "16px",
    }}
>
    Product Image
    <input
        type="file"
        accept="image/*"
        onChange={(event) => {
            const file = event.target.files?.[0] || null;
            setProductImage(file);

            if (file) {
                setProductImagePreview(URL.createObjectURL(file));
            } else {
                setProductImagePreview("");
            }
        }}
        style={{
            display: "block",
            width: "100%",
            padding: "10px",
            marginTop: "6px",
            boxSizing: "border-box",
        }}
    />

    {productImagePreview && (
        <img
            src={productImagePreview}
            alt="Product preview"
            style={{
                display: "block",
                maxWidth: "220px",
                maxHeight: "220px",
                objectFit: "contain",
                marginTop: "12px",
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "6px",
            }}
        />
    )}
</label>

                    <label
                        style={{
                            display: "block",
                            marginTop: "16px",
                        }}
                    >
                        Full Description
                        <textarea
                            value={productForm.description}
                            onChange={(event) =>
                                setProductForm({
                                    ...productForm,
                                    description: event.target.value,
                                })
                            }
                            rows={4}
                            style={{
                                display: "block",
                                width: "100%",
                                padding: "10px",
                                marginTop: "6px",
                                boxSizing: "border-box",
                            }}
                        />
                    </label>

                    <div style={{ marginTop: "16px" }}>
                        <label>
                            <input
                                type="checkbox"
                                checked={productForm.is_featured}
                                onChange={(event) =>
                                    setProductForm({
                                        ...productForm,
                                        is_featured: event.target.checked,
                                    })
                                }
                            />
                            {" "}Featured Product
                        </label>
                    </div>

                    <div style={{ marginTop: "10px" }}>
                        <label>
                            <input
                                type="checkbox"
                                checked={productForm.is_active}
                                onChange={(event) =>
                                    setProductForm({
                                        ...productForm,
                                        is_active: event.target.checked,
                                    })
                                }
                            />
                            {" "}Active Product
                        </label>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={productSaving}
                        style={{ marginTop: "20px" }}
                    >
                       {productSaving
                          ? "Saving..."
                          : editingProductId
                          ? "Update Product"
                          : "Save Product"}
                    </button>
                </form>
            </div>
        )}

        <h3 style={{ marginTop: "28px" }}>Product List</h3>

        <div style={{ overflowX: "auto" }}>
            <table
                style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    marginTop: "12px",
                }}
            >

<thead>
    <tr>
        <th style={{ padding: "10px", textAlign: "center" }}>
            Picture
        </th>
        <th style={{ padding: "10px", textAlign: "left" }}>
            Code
        </th>
        <th style={{ padding: "10px", textAlign: "left" }}>
            Product
        </th>
        <th style={{ padding: "10px", textAlign: "left" }}>
            Category
        </th>
        <th style={{ padding: "10px", textAlign: "right" }}>
            Sale Price
        </th>
        <th style={{ padding: "10px", textAlign: "right" }}>
            Stock Qty
        </th>
        <th style={{ padding: "10px", textAlign: "right" }}>
           Stock Value
        </th>
        <th style={{ padding: "10px", textAlign: "center" }}>
           Action
        </th>
    </tr>
</thead>


                <tbody>
                    {products.map((product) => (
                        <tr key={product.product_id}>

<td style={{ padding: "8px", textAlign: "center" }}>
    {product.image_url ? (
        <img
            src={`${API_URL.replace(/\/api\/?$/, "")}${product.image_url}`}
            alt={product.product_name}
            style={{
                width: "60px",
                height: "60px",
                objectFit: "contain",
                borderRadius: "6px",
                border: "1px solid #ddd",
            }}
        />
    ) : (
        <span style={{ color: "#888", fontSize: "12px" }}>
            No image
        </span>
    )}
</td>

                            <td style={{ padding: "10px" }}>
                                {product.product_code}
                            </td>
                            <td style={{ padding: "10px" }}>
                                {product.product_name}
                            </td>
                            <td style={{ padding: "10px" }}>
                                {product.category_name || "-"}
                            </td>
                            <td
                                style={{
                                    padding: "10px",
                                    textAlign: "right",
                                }}
                            >
                                {formatMoney(product.sale_price || 0)}
                            </td>
                            <td
                                style={{
                                    padding: "10px",
                                    textAlign: "right",
                                }}
                            >
                                {product.stock_quantity ?? 0}
                            </td>

<td
    style={{
        padding: "10px",
        textAlign: "right",
        whiteSpace: "nowrap",
    }}
>
    {formatMoney(
        Number(product.stock_quantity || 0) *
        Number(product.purchase_price || 0)
    )}
</td>
<td style={{ padding: "10px", textAlign: "center" }}>
    <button
        type="button"
        onClick={() => startEditProduct(product)}
        style={{
            padding: "6px 14px",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
        }}
    >
        Edit
    </button>
</td>
                        </tr>
                    ))}

                    {products.length === 0 && (
                        <tr>
                            <td colSpan={8} style={{ padding: "16px" }}>
                                No products found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </main>
) : (

        <main className="container">

            <h2 className="section-title">
                Admin Dashboard
            </h2>

            <p
                style={{
                    marginBottom: "24px",
                }}
            >
                Welcome to BanglaBiz E-Commerce Admin Dashboard.
            </p>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns:
                        "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: "20px",
                    marginBottom: "30px",
                }}
            >

                {/* TOTAL PRODUCTS */}
                <div className="product-card">
                    <h3>Total Products</h3>

                    <div className="price">
                        {products.length}
                    </div>
                </div>

                {/* TOTAL CUSTOMERS */}
                <div className="product-card">
                    <h3>Total Customers</h3>

                    <div className="price">
                        {customers.length}
                    </div>
                </div>

                {/* TOTAL ORDERS */}
                <div className="product-card">
                    <h3>Total Orders</h3>

                    <div className="price">
                        {orders.length}
                    </div>
                </div>

                {/* PENDING ORDERS */}
                <div className="product-card">
                    <h3>Pending Orders</h3>

                    <div className="price">
                        {
                            orders.filter(
                                (order) =>
                                    String(
                                        order.order_status ||
                                        ""
                                    ).toUpperCase() ===
                                    "PENDING"
                            ).length
                        }
                    </div>
                </div>

                {/* DELIVERED ORDERS */}
                <div className="product-card">
                    <h3>Delivered Orders</h3>

                    <div className="price">
                        {
                            orders.filter(
                                (order) =>
                                    String(
                                        order.order_status ||
                                        ""
                                    ).toUpperCase() ===
                                    "DELIVERED"
                            ).length
                        }
                    </div>
                </div>

                {/* TOTAL SALES */}
                <div className="product-card">
                    <h3>Total Sales</h3>

                    <div className="price">
                        ৳
                        {formatMoney(
                            orders.reduce(
                                (total, order) =>
                                    total +
                                    Number(
                                        order.total_amount ||
                                        order.total ||
                                        0
                                    ),
                                0
                            )
                        )}
                    </div>
                </div>

            </div>

            {/* ADMIN MODULES */}

            <h2 className="section-title">
                Administration
            </h2>

            <div className="shop-layout">


<div
    className="product-card"
    style={{ cursor: "pointer" }}
    onClick={() => {
        setAdminView("products");
        setShowProductForm(false);
        setMessage("");
        loadProducts();
        loadCategories();
    }}
>
    <h3>Products</h3>

    <p>
        Manage products and product information.
    </p>

    <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: "10px" }}
        onClick={(event) => {
            event.stopPropagation();
            setAdminView("products");
            setShowProductForm(false);
            setMessage("");
            loadProducts();
            loadCategories();
        }}
    >
        Manage Products
    </button>
</div>



<div
    className="product-card"
    style={{ cursor: "pointer" }}
    onClick={() => {
        setAdminView("customers");
        setSelectedCustomer(null);
        setMessage("");
    }}
>
    <h3>Customers</h3>

    <p>
        Manage customer accounts and information.
    </p>

    <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: "10px" }}
        onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();

            setAdminView("customers");
            setSelectedCustomer(null);
            setMessage("");
        }}
    >
        Manage Customers
    </button>
</div>

{/* USER MANAGEMENT */}
<div
    className="product-card"
    style={{ cursor: "pointer" }}
    onClick={() => {
        setAdminView("users");
        setMessage("");
        loadAdminUsers();
    }}
>
    <h3>User Management</h3>

    <p>
        View users and create Admin or Customer accounts.
    </p>

    <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: "10px" }}
        onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();

            setAdminView("users");
            setMessage("");
            loadAdminUsers();
        }}
    >
        Manage Users
    </button>
</div>


                {/* ORDERS */}

                <div
                    className="product-card"
                    style={{
                        cursor: "pointer",
                    }}
                    onClick={() => {
                        setAdminView("orders");
                        setSelectedOrder(null);
                        setMessage("");
                    }}
                >

                    <h3>Orders</h3>

                    <p>
                        View and Manage all customer orders.
                    </p>

                    <button
                        type="button"
                        className="btn btn-primary"
                        style={{
                            marginTop: "10px",
                        }}
                        onClick={(event) => {
                            event.stopPropagation();

                            setAdminView("orders");
                            setSelectedOrder(null);
                            setMessage("");
                        }}
                    >
                        View All Orders
                    </button>

                </div>

                <div
                    className="product-card"
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                        setAdminView("inventory");
                        setSelectedOrder(null);
                        setMessage("");
                        loadInventory();
                    }}
                >
                    <h3>Inventory</h3>
                    <p>Monitor warehouse stock and inventory.</p>
                    <button
                        type="button"
                        className="btn btn-primary"
                        style={{ marginTop: "10px" }}
                        onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            setAdminView("inventory");
                            setSelectedOrder(null);
                            setMessage("");
                            loadInventory();
                        }}
                    >
                        View Inventory
                    </button>
                </div>

<div
    className="product-card"
    style={{
        cursor: "pointer",
    }}
    onClick={() => {
        setAdminView("shipments");
        setSelectedOrder(null);
        setMessage("");
        loadShipments();
    }}
>
    <h3>Shipments</h3>

    <p>
        Manage shipping and delivery status.
    </p>

    <button
        type="button"
        className="btn btn-primary"
        style={{
            marginTop: "10px",
        }}
 onClick={(event) => {
    event.preventDefault();
    event.stopPropagation();

    console.log("BEFORE SET:", adminView);

    setAdminView("shipments");
    setSelectedOrder(null);
    setMessage("");

    console.log("AFTER SET REQUESTED: shipments");

    loadShipments();
}}
    >
        View Shipments
    </button>
</div>


<div
    className="product-card"
    onClick={() => {
        setAdminView("reports");
        setMessage("");
    }}
    style={{ cursor: "pointer" }}
>
    <h3>Reports</h3>
    <p>
        View sales, order and business reports.
    </p>
    <button
        type="button"
        className="btn btn-primary"
        onClick={(event) => {
            event.stopPropagation();
            setAdminView("reports");
            setMessage("");
        }}
    >
        Open Reports
    </button>
</div>

            </div>

        </main>

 )

) : adminView === "shipments" ? (

    <main className="container">

        <h2 className="section-title">
            Shipments
        </h2>

        <div
            style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: "8px",
                marginTop: "20px",
            }}
        >
            <h3>Shipment Management</h3>

            <p>
                Shipments loaded: {shipments.length}
            </p>

            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                    setAdminView("dashboard");
                    setSelectedShipment(null);
                    setMessage("");
                }}
            >
                â† Back to Dashboard
            </button>
        </div>

        {shipments.length === 0 ? (

            <div
                style={{
                    padding: "30px",
                    textAlign: "center",
                    background: "#f8f9fa",
                    borderRadius: "8px",
                    marginTop: "20px",
                }}
            >
                <p>No shipments found.</p>
            </div>

        ) : (

            <div style={{ overflowX: "auto", marginTop: "20px" }}>

                <table
                    style={{
                        width: "100%",
                        borderCollapse: "collapse",
                        background: "#ffffff",
                    }}
                >
                    <thead>
                        <tr>
                            {[
                                "Shipment ID",
                                "Order No",
                                "Customer",
                                "Shipping Method",
                                "Courier",
                                "Tracking Number",
                                "Status",
                                "Action",
                            ].map((heading) => (
                                <th
                                    key={heading}
                                    style={{
                                        padding: "12px",
                                        borderBottom: "1px solid #ddd",
                                        textAlign: "left",
                                    }}
                                >
                                    {heading}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody>
                        {shipments.map((shipment) => (
                            <tr key={shipment.shipment_id}>
                                <td style={{ padding: "12px" }}>
                                    {shipment.shipment_id}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {shipment.order_no || shipment.order_id || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                               {shipment.customer_name || shipment.full_name || shipment.recipient_name || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {shipment.shipping_method || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {shipment.courier_name || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {shipment.tracking_number || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    {shipment.shipment_status || "-"}
                                </td>
                                <td style={{ padding: "12px" }}>
                                    <button
                                        type="button"
                                        className="btn btn-primary"
                                        onClick={() => {
                                         setSelectedShipment(shipment);
                                         setShipmentCourierName(shipment.courier_name || "");
                                         setShipmentTrackingNumber(shipment.tracking_number || "");
                                        }}
                                    >
                                        View Shipment
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

            </div>
        )}

        {selectedShipment && (
            <div
                style={{
                    marginTop: "25px",
                    padding: "20px",
                    background: "#ffffff",
                    border: "1px solid #ddd",
                    borderRadius: "8px",
                }}
            >
                <h3>Shipment Details</h3>

                <p>
                    <strong>Shipment ID:</strong>{" "}
                    {selectedShipment.shipment_id}
                </p>
                <p>
                    <strong>Order No:</strong>{" "}
                    {selectedShipment.order_no || selectedShipment.order_id || "-"}
                </p>
                <p>
                    <strong>Customer:</strong>{" "}
                {selectedShipment.customer_name || selectedShipment.full_name || selectedShipment.recipient_name || "-"}
                </p>
                <p>
                    <strong>Shipping Method:</strong>{" "}
                    {selectedShipment.shipping_method || "-"}
                </p>

<div style={{ marginBottom: "15px" }}>
    <label>Courier Name</label>
    <input
        type="text"
        value={shipmentCourierName}
        onChange={(e) => setShipmentCourierName(e.target.value)}
        placeholder="Enter courier name"
        style={{
            display: "block",
            width: "100%",
            padding: "8px",
            marginTop: "5px"
        }}
    />
</div>

<div style={{ marginBottom: "15px" }}>
    <label>Tracking Number</label>
    <input
        type="text"
        value={shipmentTrackingNumber}
        onChange={(e) => setShipmentTrackingNumber(e.target.value)}
        placeholder="Enter tracking number"
        style={{
            display: "block",
            width: "100%",
            padding: "8px",
            marginTop: "5px"
        }}
    />
</div>

<div style={{ marginBottom: "15px" }}>
    <label>Shipment Status</label>
    <select
        value={selectedShipment.shipment_status || "PENDING"}
        onChange={(e) =>
            setSelectedShipment((prev) => ({
                ...prev,
                shipment_status: e.target.value
            }))
        }
        style={{
            display: "block",
            width: "100%",
            padding: "8px",
            marginTop: "5px"
        }}
    >
        {[
            "PENDING",
            "PACKED",
            "SHIPPED",
            "IN_TRANSIT",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "FAILED",
            "RETURNED",
            "CANCELLED"
        ].map((status) => (
            <option key={status} value={status}>
                {status.replaceAll("_", " ")}
            </option>
        ))}
    </select>
</div>
<button
    type="button"
    className="btn btn-primary"
    onClick={() => {
        console.log("SECOND SAVE BUTTON CLICKED");
        console.log("FUNCTION REFERENCE:", typeof updateShipmentStatus);

        console.log("SHIPMENT VALUES:", {
            shipmentId: selectedShipment?.shipment_id,
            status: selectedShipment?.shipment_status,
            courierName: shipmentCourierName,
            trackingNumber: shipmentTrackingNumber
        });

       saveAdminShipmentChanges(
            selectedShipment.shipment_id,
            selectedShipment.shipment_status,
            shipmentCourierName,
            shipmentTrackingNumber
        );
    }}
>
    Save Changes
</button>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setSelectedShipment(null)}
                >
                    Close
                </button>
            </div>
        )}

    </main>

) : adminView === "inventory" ? (
    <main className="container">
            <h1
                style={{
                    fontSize: "32px",
                    fontWeight: "700",
                    textAlign: "center",
                    width: "100%",
                    margin: "0 0 8px 0",
                    color: "#1e293b",
                }}
            >
                Inventory &amp; Stock Management
            </h1>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "20px" }}>
           <h2 className="section-title">Inventory &amp; Stock Management</h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setAdminView("dashboard"); setMessage(""); }}>
                    Back to Dashboard
                </button>
                <button type="button" className="btn btn-primary" onClick={loadInventory} disabled={inventoryLoading}>
                    {inventoryLoading ? "Refreshing..." : "Refresh Inventory"}
                </button>
            </div>
        </div>
        {inventoryLoading && inventory.length === 0 ? (
            <p>Loading inventory...</p>
        ) : inventory.length === 0 ? (
            <div className="empty">No inventory records were returned by the API.</div>
        ) : (
            <>

<div style={{ display: "flex", flexWrap: "wrap", gap: "12px", margin: "16px 0" }}>
    <div style={{ flex: "1 1 160px", padding: "16px", border: "1px solid #ddd", borderRadius: "8px" }}>
        <p>Total Inventory Records</p>
        <h3>{inventory.length}</h3>
    </div>
    <div style={{ flex: "1 1 160px", padding: "16px", border: "1px solid #fecaca", borderRadius: "8px" }}>
        <p>Low-Stock Items</p>
        <h3 style={{ color: "#b91c1c" }}>
            {inventory.filter((item) => {
                const quantity = Number(item.quantity || 0);
                const reserved = Number(item.reserved_quantity || 0);
                const available = item.available_quantity == null
                    ? quantity - reserved
                    : Number(item.available_quantity);
                return available <= Number(item.reorder_level || 0);
            }).length}
        </h3>
    </div>
    <div style={{ flex: "1 1 160px", padding: "16px", border: "1px solid #bbf7d0", borderRadius: "8px" }}>
        <p>Items In Stock</p>
        <h3 style={{ color: "#166534" }}>
            {inventory.filter((item) => {
                const quantity = Number(item.quantity || 0);
                const reserved = Number(item.reserved_quantity || 0);
                const available = item.available_quantity == null
                    ? quantity - reserved
                    : Number(item.available_quantity);
                return available > Number(item.reorder_level || 0);
            }).length}
        </h3>
    </div>
</div>


<div
    style={{
        marginTop: "20px",
        padding: "18px",
        border: "1px solid #ddd",
        borderRadius: "8px"
    }}
>
    <h3 style={{ marginTop: 0 }}>Adjust Stock</h3>
    <p>Select an inventory item and record the reason for the adjustment.</p>

    <form
        onSubmit={handleStockAdjustment}
        style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "12px",
            alignItems: "end"
        }}
    >
        <div>
            <label htmlFor="stockAdjustInventoryId">Inventory Item</label>
            <select
                id="stockAdjustInventoryId"
                value={stockAdjustInventoryId}
                onChange={(event) => setStockAdjustInventoryId(event.target.value)}
                required
                style={{ width: "100%", padding: "10px", marginTop: "6px" }}
            >
                <option value="">Select inventory item</option>
                {inventory.map((item) => (
                    <option key={item.inventory_id} value={item.inventory_id}>
                        {item.product_code || "Product"} — {item.product_name || item.variant_name || "Item"} (Stock: {item.quantity})
                    </option>
                ))}
            </select>
        </div>

        <div>
            <label htmlFor="stockAdjustMovementType">Adjustment Type</label>
            <select
                id="stockAdjustMovementType"
                value={stockAdjustMovementType}
                onChange={(event) => setStockAdjustMovementType(event.target.value)}
                required
                style={{ width: "100%", padding: "10px", marginTop: "6px" }}
            >
                <option value="INCREASE">Increase Stock</option>
                <option value="DECREASE">Decrease Stock</option>
            </select>
        </div>

        <div>
            <label htmlFor="stockAdjustQuantity">Quantity</label>
            <input
                id="stockAdjustQuantity"
                type="number"
                min="0.001"
                step="any"
                value={stockAdjustQuantity}
                onChange={(event) => setStockAdjustQuantity(event.target.value)}
                required
                style={{ width: "100%", padding: "10px", marginTop: "6px", boxSizing: "border-box" }}
            />
        </div>

        <div>
            <label htmlFor="stockAdjustReason">Reason</label>
            <input
                id="stockAdjustReason"
                type="text"
                value={stockAdjustReason}
                onChange={(event) => setStockAdjustReason(event.target.value)}
                placeholder="e.g. Physical stock count"
                required
                style={{ width: "100%", padding: "10px", marginTop: "6px", boxSizing: "border-box" }}
            />
        </div>

        <div>
            <button
                type="submit"
                className="btn btn-primary"
                disabled={stockAdjustLoading || inventoryLoading || inventory.length === 0}
            >
                {stockAdjustLoading ? "Adjusting..." : "Submit Adjustment"}
            </button>
        </div>
    </form>
</div>

                <div style={{ overflowX: "auto", marginTop: "16px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "850px" }}>
                        <thead>
                            <tr>
                                {["Warehouse", "Product Code", "Product", "Quantity", "Reserved", "Available", "Reorder Level", "Average Cost", "Stock Status"].map((heading) => (
                                    <th key={heading} style={{ textAlign: "left", padding: "10px", borderBottom: "1px solid #ccc", whiteSpace: "nowrap" }}>{heading}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {inventory.map((item) => {
                                const quantity = Number(item.quantity || 0);
                                const reserved = Number(item.reserved_quantity || 0);
                                const available = item.available_quantity == null ? quantity - reserved : Number(item.available_quantity);
                                const reorderLevel = Number(item.reorder_level || 0);
                                const lowStock = available <= reorderLevel;
                                return (
                                    <tr key={item.inventory_id}>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.warehouse_name || "-"}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.product_code || "-"}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{item.product_name || item.variant_name || "-"}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{quantity}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{reserved}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{available}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>{reorderLevel}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>৳{Number(item.average_cost || 0).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                        <td style={{ padding: "10px", borderBottom: "1px solid #ddd" }}>
                                            <span style={{ fontWeight: "bold", color: lowStock ? "#b91c1c" : "#166534" }}>
                                                {lowStock ? "LOW STOCK" : "In Stock"}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <p style={{ marginTop: "14px", color: "#666" }}>This screen is read-only. Stock quantities are not changed here.</p>
            </>
        )}
    </main>

) : (
        <main className="container">

        {/* PRODUCTS */}

                <h2 className="section-title">
                    Products
                </h2>

                <div className="shop-layout">

                    <div className="products-grid">

                        {products.length === 0 ? (
                            <div className="empty">
                                No products available.
                            </div>
                        ) : (
                            products.map(
                                (product) => (
                                    <div
                                        className="product-card"
                                        key={
                                            product.product_id
                                        }
                                    >
                                     {product.image_url && (
                                    <img
                                         src={`${API_URL.replace("/api", "")}${product.image_url}`}
                                         alt={product.product_name}
                                         className="product-image"
                                         onError={(event) => {
                                         event.currentTarget.style.display = "none";
                                          }}
                                      />
                                     )}

                                      <h3>
                                           {product.product_name}
                                      </h3>

                                        <div className="product-code">
                                            Product Code:{" "}
                                            {
                                                product.product_code ||
                                                "-"
                                            }
                                        </div>

                                        <div className="product-code">
                                            SKU:{" "}
                                            {
                                                product.sku ||
                                                "-"
                                            }
                                        </div>

                                        <div className="product-code">
                                                Available Qty:{" "}
                                                {Number(product.available_quantity || 0)}
                                        </div>

                                        <div className="price">
                                            ৳
                                            {formatMoney(
                                                product.sale_price ||
                                                product.price ||
                                                0
                                            )}
                                        </div>

                                        <button
                                            className="btn btn-primary"
                                            disabled={
                                                addingProductId ===
                                                product.product_id
                                            }
                                            onClick={() =>
                                                addToCart(
                                                    product
                                                )
                                            }
                                        >
                                            {
                                                addingProductId ===
                                                product.product_id
                                                    ? "Adding..."
                                                    : "Add to Cart"
                                            }
                                        </button>
                                    </div>
                                )
                            )
                        )}

                    </div>

                    {/* CART */}

                    <aside className="cart">

                        <h2>
                            Shopping Cart
                        </h2>

                        {cartItems.length === 0 ? (
                            <div className="empty">
                                Cart is empty.
                            </div>
                        ) : (
                            <>
                                {cartItems.map(
                                    (item) => (
                                        <div
                                            className="cart-item"
                                            key={
                                                item.cart_item_id
                                            }
                                        >
                                            <div className="cart-item-name">
                                                {
                                                    item.product_name ||
                                                    item
                                                        .product
                                                        ?.product_name ||
                                                    "Product"
                                                }
                                            </div>

                                            <div>
                                                ৳
                                                {formatMoney(
                                                    item.unit_price
                                                )}{" "}
                                                Ã—{" "}
                                                {
                                                    item.quantity
                                                }
                                            </div>

                                            <div className="cart-controls">

                                                <button
                                                    className="quantity-btn"
                                                    disabled={
                                                        loading
                                                    }
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item,
                                                            Number(
                                                                item.quantity
                                                            ) -
                                                            1
                                                        )
                                                    }
                                                    style={{
                                                            color: "#000",
                                                            backgroundColor: "#fff",
                                                            border: "1px solid #999",
                                                            fontWeight: "bold",
                                                            cursor: "pointer"
                                                        }}
                                                >
                                                    -
                                                </button>

                                                <strong>
                                                    {
                                                        item.quantity
                                                    }
                                                </strong>

                                                <button
                                                    className="quantity-btn"
                                                    disabled={
                                                        loading
                                                    }
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item,
                                                            Number(
                                                                item.quantity
                                                            ) +
                                                            1
                                                        )
                                                    }
                                                    style={{
                                                        color: "#000",
                                                        backgroundColor: "#fff",
                                                        border: "1px solid #999",
                                                        fontWeight: "bold",
                                                        cursor: "pointer"
                                                    }}
                                                >
                                                    +
                                                </button>

                                                <button
                                                    className="btn btn-danger"
                                                    disabled={
                                                        loading
                                                    }
                                                    onClick={() =>
                                                        removeItem(
                                                            item
                                                        )
                                                    }
                                                >
                                                    Remove
                                                </button>

                                            </div>

                                            <div
                                                style={{
                                                    marginTop:
                                                        "8px",
                                                }}
                                            >
                                                Line Total: ৳
                                                {formatMoney(
                                                    item.line_total
                                                )}
                                            </div>

                                        </div>
                                    )
                                )}

                                <div className="cart-total">
                                    Subtotal: ৳
                                    {formatMoney(
                                        getCartSubtotal()
                                    )}
                                </div>

                                <button
                                    className="btn btn-success"
                                    style={{
                                        width:
                                            "100%",
                                        marginTop:
                                            "15px",
                                    }}
                                    disabled={
                                        loading
                                    }
                                    onClick={
                                        checkout
                                    }
                                >
                                    {loading
                                        ? "Processing..."
                                        : "Checkout / Place Order"}
                                </button>
                            </>
                        )}

                    </aside>

                </div>

                {/* ORDERS */}

                <h2 className="section-title">
                    My Orders
                </h2>

                <div className="orders-table-wrapper">

                    {orders.length === 0 ? (
                        <div className="empty">
                            No orders found.
                        </div>
                    ) : (
                        <table>

                            <thead>
                                <tr>
                                    <th>
                                        Order No
                                    </th>

                                    <th>
                                        Date
                                    </th>

                                    <th>
                                        Order Status
                                    </th>

                                    <th>
                                        Payment
                                    </th>

                                    <th>
                                        Shipping
                                    </th>

                                    <th>
                                        Total
                                    </th>

                                    <th>
                                        Details
                                    </th>
                                </tr>
                            </thead>
{authUser.role === "ADMIN" && orders.length > 0 && (
    <pre
        style={{
            background: "#f5f5f5",
            padding: "10px",
            overflowX: "auto",
            fontSize: "12px",
        }}
    >
        {JSON.stringify(orders[0], null, 2)}
    </pre>
)}
                            <tbody>

                                {orders.map(
                                    (order) => (
                                        <tr
                                            key={
                                                order.order_id
                                            }
                                        >
                                            <td>
                                                {
                                                    order.order_no
                                                }
                                            </td>

                                            <td>
                                                {formatDate(
                                                    order.order_date
                                                )}
                                            </td>

                                            <td>
                                                <span
                                                    className={getOrderStatusClass(
                                                        order.order_status
                                                    )}
                                                >
                                                    {
                                                        order.order_status ||
                                                        "-"
                                                    }
                                                </span>
                                            </td>

                                            <td>
                                                {
                                                    order.payment_status ||
                                                    "Pending"
                                                }
                                            </td>

                                            <td>
                                                {
                                                    order.shipping_status ||
                                                    "Pending"
                                                }
                                            </td>

                                            <td>
                                                ৳
                                                {formatMoney(
                                                    order.total_amount
                                                )}
                                            </td>

                                            <td>
                                                <button
                                                    className="btn btn-primary"
                                                    onClick={() =>
                                                        loadOrderDetails(
                                                            order.order_id
                                                        )
                                                    }
                                                >
                                                    View Details
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                )}

                            </tbody>

                        </table>
                    )}

                </div>

                {detailsLoading && (
                    <div className="details-panel">
                        Loading order details...
                    </div>
                )}

                {/* ORDER DETAILS */}

                {selectedOrder &&
                    !detailsLoading && (
                        <>
                            <h2 className="section-title">
                                Order Details
                            </h2>

                            <div className="details-panel">

                                <div className="details-header">

                                    <h2>
                                        {
                                            selectedOrder.order_no ||
                                            `Order #${selectedOrder.order_id}`
                                        }
                                    </h2>

                                    <button
                                        className="btn btn-secondary"
                                        onClick={() => {
                                            setSelectedOrder(
                                                null
                                            );

                                            setSelectedShipment(
                                                null
                                            );

                                            resetShipmentForm();
                                        }}
                                    >
                                        Close Details
                                    </button>

                                </div>

                                {/* ROW 1 */}

                                <div className="info-row">

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Order No
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedOrder.order_no ||
                                                "-"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Order Date
                                        </span>

                                        <div className="info-value">
                                            {formatDate(
                                                selectedOrder.order_date
                                            )}
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Order Status
                                        </span>

                                        <div className="info-value">
                                            <span
                                                className={getOrderStatusClass(
                                                    selectedOrder.order_status
                                                )}
                                            >
                                                {
                                                    selectedOrder.order_status ||
                                                    "-"
                                                }
                                            </span>
                                        </div>
                                    </div>

                                </div>

                                {/* ROW 2 */}

                                <div className="info-row four">

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Payment Status
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedOrder.payment_status ||
                                                "Pending"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Paid Amount & Due Info
                                        </span>

                                        <div className="info-value">
                                            Paid: ৳
                                            {formatMoney(
                                                selectedOrder.paid_amount
                                            )}

                                            <br />

                                            Due: ৳
                                            {formatMoney(
                                                selectedOrder.due_amount ??
                                                Number(
                                                    selectedOrder.total_amount ||
                                                    0
                                                ) -
                                                Number(
                                                    selectedOrder.paid_amount ||
                                                    0
                                                )
                                            )}
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Shipping Status
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.shipment_status ||
                                                selectedOrder.shipping_status ||
                                                "Pending"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Warehouse No
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedOrder.warehouse_code ||
                                                selectedOrder.warehouse_no ||
                                                `WH-${String(
                                                    selectedOrder.warehouse_id ||
                                                    WAREHOUSE_ID
                                                ).padStart(
                                                    3,
                                                    "0"
                                                )}`
                                            }
                                        </div>
                                    </div>

                                </div>

                                {/* ROW 3 */}

                                <div className="info-row four">

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Shipping Method
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.shipping_method ||
                                                selectedShipment?.shipping_method_name ||
                                                selectedShipment?.method_name ||
                                                "-"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Shipped By
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.courier_name ||
                                                "-"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Tracking No
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.tracking_number ||
                                                "-"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Shipment Status
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.shipment_status ||
                                                "Pending"
                                            }
                                        </div>
                                    </div>

                                </div>

                                {/* ROW 4 */}

                                <div className="info-row">

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Shipping Status
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.shipment_status ||
                                                selectedOrder.shipping_status ||
                                                "Pending"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Estimated Delivery
                                        </span>

                                        <div className="info-value">
                                            {formatDateOnly(
                                                selectedShipment?.estimated_delivery_date
                                            )}
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Shipping Date
                                        </span>

                                        <div className="info-value">
                                            {formatDate(
                                                selectedShipment?.shipped_date
                                            )}
                                        </div>
                                    </div>

                                </div>

                                {/* ROW 5 */}

                                <div className="info-row">

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Delivery Date
                                        </span>

                                        <div className="info-value">
                                            {formatDate(
                                                selectedShipment?.delivered_date
                                            )}
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Address
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.address_line1 ||
                                                selectedOrder.shipping_address ||
                                                "-"
                                            }
                                        </div>
                                    </div>

                                    <div className="info-cell">
                                        <span className="info-label">
                                            Note
                                        </span>

                                        <div className="info-value">
                                            {
                                                selectedShipment?.delivery_note ||
                                                selectedOrder.customer_note ||
                                                "-"
                                            }
                                        </div>
                                    </div>

                                </div>

                                {/* SHIPMENT */}

                                <div className="shipment-box">

                                    <div className="box-title">
                                        Shipment Information
                                    </div>

                                    {selectedShipment ? (
                                        <>
                                            <div className="shipment-existing">

                                                <div className="shipment-existing-grid">

                                                    <div className="shipment-existing-item">
                                                        <strong>
                                                            Shipment No
                                                        </strong>

                                                        <span>
                                                            {
                                                                selectedShipment.shipment_id ||
                                                                "-"
                                                            }
                                                        </span>
                                                    </div>

                                                    <div className="shipment-existing-item">
                                                        <strong>
                                                            Tracking No
                                                        </strong>

                                                        <span>
                                                            {
                                                                selectedShipment.tracking_number ||
                                                                "-"
                                                            }
                                                        </span>
                                                    </div>

                                                    <div className="shipment-existing-item">
                                                        <strong>
                                                            Courier
                                                        </strong>

                                                        <span>
                                                            {
                                                                selectedShipment.courier_name ||
                                                                "-"
                                                            }
                                                        </span>
                                                    </div>

                                                    <div className="shipment-existing-item">
                                                        <strong>
                                                            Current Status
                                                        </strong>

                                                        <span
                                                            className={getOrderStatusClass(
                                                                selectedShipment.shipment_status
                                                            )}
                                                        >
                                                            {
                                                                selectedShipment.shipment_status ||
                                                                "Pending"
                                                            }
                                                        </span>
                                                    </div>

                                                </div>

                                            </div>

                                            {/* STATUS UPDATE */}

                                            <div className="shipment-status-update">

                                                <label>
                                                    Update Shipment Status
                                                </label>

                                                <select
                                                    value={
                                                        String(
                                                            selectedShipment.shipment_status ||
                                                            "PENDING"
                                                        )
                                                            .trim()
                                                            .toUpperCase()
                                                    }
                                                    disabled={
                                                        shipmentStatusLoading
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        updateShipmentStatus(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                >
                                                    <option value="PENDING">
                                                        Pending
                                                    </option>

                                                    <option value="PACKED">
                                                        Packed
                                                    </option>

                                                    <option value="SHIPPED">
                                                        Shipped
                                                    </option>

                                                    <option value="IN_TRANSIT">
                                                        In Transit
                                                    </option>

                                                    <option value="OUT_FOR_DELIVERY">
                                                        Out for Delivery
                                                    </option>

                                                    <option value="DELIVERED">
                                                        Delivered
                                                    </option>

                                                    <option value="CANCELLED">
                                                        Cancelled
                                                    </option>
                                                </select>

                                            </div>
                                        </>
                                    ) : (
                                        <div
                                            style={{
                                                marginBottom:
                                                    "18px",
                                                color:
                                                    "#666",
                                            }}
                                        >
                                            No shipment has been created for this order yet.
                                        </div>
                                    )}

                                    <div className="box-title">
                                        {
                                            selectedShipment
                                                ? "Shipment Details"
                                                : "Create Shipment"
                                        }
                                    </div>

                                    <div className="shipment-details-form">

                                        {/* LINE 1 */}

                                        <div className="shipment-detail-row">

                                            <div className="form-group">

                                                <label>
                                                    Shipping Method
                                                </label>

                                                <select
                                                    value={
                                                        shipmentMethodId
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setShipmentMethodId(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                >
                                                    <option value="">
                                                        Select Method
                                                    </option>

                                                    {shippingMethods.map(
                                                        (
                                                            method
                                                        ) => (
                                                            <option
                                                                key={
                                                                    method.shipping_method_id
                                                                }
                                                                value={
                                                                    method.shipping_method_id
                                                                }
                                                            >
                                                                {
                                                                    method.method_name ||
                                                                    method.name ||
                                                                    method.code
                                                                }
                                                            </option>
                                                        )
                                                    )}
                                                </select>

                                            </div>

                                            <div className="form-group">

                                                <label>
                                                    Tracking No
                                                </label>

                                                <input
                                                    value={
                                                        trackingNumber
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setTrackingNumber(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                    placeholder="Tracking number"
                                                />

                                            </div>

                                            <div className="form-group">

                                                <label>
                                                    Courier / Shipped By
                                                </label>

                                                <input
                                                    value={
                                                        courierName
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setCourierName(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                    placeholder="Courier name"
                                                />

                                            </div>

                                        </div>

                                        {/* LINE 2 */}

                                        <div className="shipment-detail-row">

                                            <div className="form-group">

                                                <label>
                                                    Estimated Delivery Date
                                                </label>

                                                <input
                                                    type="date"
                                                    value={
                                                        estimatedDeliveryDate
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setEstimatedDeliveryDate(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                />

                                            </div>

                                            <div className="form-group">

                                                <label>
                                                    Recipient Name
                                                </label>

                                                <input
                                                    value={
                                                        recipientName
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setRecipientName(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                    placeholder="Recipient name"
                                                />

                                            </div>

                                            <div className="form-group">

                                                <label>
                                                    Recipient Phone
                                                </label>

                                                <input
                                                    value={
                                                        recipientPhone
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setRecipientPhone(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                    placeholder="01XXXXXXXXX"
                                                />

                                            </div>

                                        </div>

                                        {/* LINE 3 */}

                                        <div className="shipment-detail-row one">

                                            <div className="form-group">

                                                <label>
                                                    Delivery Address
                                                </label>

                                                <input
                                                    value={
                                                        shipmentAddressLine1
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setShipmentAddressLine1(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                    placeholder="Delivery address"
                                                />

                                            </div>

                                        </div>

                                        {/* LINE 4 */}

                                        <div className="shipment-detail-row">

                                            <div className="form-group">

                                                <label>
                                                    City
                                                </label>

                                                <input
                                                    value={
                                                        shipmentCity
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setShipmentCity(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                />

                                            </div>

                                            <div className="form-group">

                                                <label>
                                                    District
                                                </label>

                                                <input
                                                    value={
                                                        shipmentDistrict
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setShipmentDistrict(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                />

                                            </div>

                                            <div className="form-group">

                                                <label>
                                                    Postal Code
                                                </label>

                                                <input
                                                    value={
                                                        shipmentPostalCode
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setShipmentPostalCode(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                />

                                            </div>

                                        </div>

                                        {/* LINE 5 */}

                                        <div className="shipment-detail-row one">

                                            <div className="form-group">

                                                <label>
                                                    Delivery Note
                                                </label>

                                                <textarea
                                                    value={
                                                        deliveryNote
                                                    }
                                                    onChange={(
                                                        e
                                                    ) =>
                                                        setDeliveryNote(
                                                            e
                                                                .target
                                                                .value
                                                        )
                                                    }
                                                    placeholder="Delivery note"
                                                />

                                            </div>

                                        </div>

                                        <div className="form-actions">

                                            <button
                                                className="btn btn-success"
                                                disabled={
                                                    shipmentLoading
                                                }
                                                onClick={
                                                    createShipment
                                                }
                                            >
                                                {
                                                    shipmentLoading
                                                        ? "Saving..."
                                                        : selectedShipment
                                                        ? "Update Shipment"
                                                        : "Create Shipment"
                                                }
                                            </button>

                                        </div>

                                    </div>

                                </div>

                                {/* DELIVERY ITEMS */}

                                <div className="items-box">

                                    <div className="box-title">
                                        Delivery Items
                                    </div>

                                    {selectedOrder.details &&
                                    selectedOrder.details.length >
                                        0 ? (
                                        <div className="items-table">

                                            <table>

                                                <thead>
                                                    <tr>
                                                        <th>
                                                            Product
                                                        </th>

                                                        <th>
                                                            SKU
                                                        </th>

                                                        <th>
                                                            Qty
                                                        </th>

                                                        <th>
                                                            Unit Price
                                                        </th>

                                                        <th>
                                                            Line Total
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody>

                                                    {selectedOrder.details.map(
                                                        (
                                                            item,
                                                            index
                                                        ) => (
                                                            <tr
                                                                key={
                                                                    item.order_detail_id ||
                                                                    index
                                                                }
                                                            >
                                                                <td>
                                                                    {
                                                                        item.product_name ||
                                                                        "-"
                                                                    }
                                                                </td>

                                                                <td>
                                                                    {
                                                                        item.sku ||
                                                                        "-"
                                                                    }
                                                                </td>

                                                                <td>
                                                                    {
                                                                        item.quantity ||
                                                                        0
                                                                    }
                                                                </td>

                                                                <td>
                                                                    ৳
                                                                    {formatMoney(
                                                                        item.unit_price
                                                                    )}
                                                                </td>

                                                                <td>
                                                                    ৳
                                                                    {formatMoney(
                                                                        item.line_total
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}

                                                </tbody>

                                            </table>

                                        </div>
                                    ) : (
                                        <div className="empty">
                                            No order items found.
                                        </div>
                                    )}

                                </div>

                                {/* PAYMENT DETAILS */}

                                <div className="payment-box">

                                    <div className="box-title">
                                        Payment Details
                                    </div>

                                    <div className="form-grid">

                                        <div className="form-group">

                                            <label>
                                                Payment Method
                                            </label>

                                            <select
                                                value={
                                                    paymentMethod
                                                }
                                                onChange={(
                                                    e
                                                ) =>
                                                    setPaymentMethod(
                                                        e
                                                            .target
                                                            .value
                                                    )
                                                }
                                            >
                                                <option value="COD">
                                                    Cash on Delivery
                                                </option>

                                                <option value="BKASH">
                                                    bKash
                                                </option>

                                                <option value="NAGAD">
                                                    Nagad
                                                </option>

                                                <option value="CARD">
                                                    Card
                                                </option>

                                                <option value="BANK_TRANSFER">
                                                    Bank Transfer
                                                </option>

                                                <option value="OTHER">
                                                    Other
                                                </option>
                                            </select>

                                        </div>

                                        <div className="form-group">

                                            <label>
                                                Payment Amount
                                            </label>

                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={
                                                    paymentAmount
                                                }
                                                onChange={(
                                                    e
                                                ) =>
                                                    setPaymentAmount(
                                                        e
                                                            .target
                                                            .value
                                                    )
                                                }
                                                placeholder="Enter amount"
                                            />

                                        </div>

                                        <div className="form-group">

                                            <label>
                                                Transaction ID
                                            </label>

                                            <input
                                                value={
                                                    transactionId
                                                }
                                                onChange={(
                                                    e
                                                ) =>
                                                    setTransactionId(
                                                        e
                                                            .target
                                                            .value
                                                    )
                                                }
                                                placeholder="Optional"
                                            />

                                        </div>

                                        <div className="form-group full">

                                            <label>
                                                Remarks
                                            </label>

                                            <textarea
                                                value={
                                                    paymentRemarks
                                                }
                                                onChange={(
                                                    e
                                                ) =>
                                                    setPaymentRemarks(
                                                        e
                                                            .target
                                                            .value
                                                    )
                                                }
                                                placeholder="Payment remarks"
                                            />

                                        </div>

                                    </div>

                                    <div className="form-group full">
                                        <label>
                                            <input
                                                type="checkbox"
                                                checked={paymentVerified}
                                                onChange={(e) =>
                                                    setPaymentVerified(e.target.checked)
                                                }
                                            />
                                            {" "}I confirm this payment has been received or verified.
                                        </label>
                                    </div>

                                    <div className="form-actions">

                                        <button
                                            className="btn btn-success"
                                            disabled={
                                                paymentLoading
                                            }
                                            onClick={
                                                makePayment
                                            }
                                        >
                                            {
                                                paymentLoading
                                                    ? "Processing..."
                                                    : "Record Payment"
                                            }
                                        </button>

                                    </div>

                                </div>

                                {/* TOTALS */}

                                <div className="totals-box">

                                    <div className="box-title">
                                        Payment / Order Summary
                                    </div>

                                    <div className="totals">

                                        <div className="total-line">
                                            <span>
                                                Subtotal
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.subtotal
                                                )}
                                            </strong>
                                        </div>

                                        <div className="total-line">
                                            <span>
                                                Discount
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.discount_amount
                                                )}
                                            </strong>
                                        </div>

                                        <div className="total-line">
                                            <span>
                                                Tax
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.tax_amount
                                                )}
                                            </strong>
                                        </div>

                                        <div className="total-line">
                                            <span>
                                                Shipping
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.shipping_charge
                                                )}
                                            </strong>
                                        </div>

                                        <div className="total-line grand">
                                            <span>
                                                Grand Total
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.total_amount
                                                )}
                                            </strong>
                                        </div>

                                        <div className="total-line">
                                            <span>
                                                Paid
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.paid_amount
                                                )}
                                            </strong>
                                        </div>

                                        <div className="total-line">
                                            <span>
                                                Due
                                            </span>

                                            <strong>
                                                ৳
                                                {formatMoney(
                                                    selectedOrder.due_amount ??
                                                    Number(
                                                        selectedOrder.total_amount ||
                                                        0
                                                    ) -
                                                    Number(
                                                        selectedOrder.paid_amount ||
                                                        0
                                                    )
                                                )}
                                            </strong>
                                        </div>

                                    </div>

                                </div>

                                {/* WAREHOUSE INFORMATION */}

                                <div className="warehouse-box">

                                    <div className="box-title">
                                        Warehouse Information
                                    </div>

                                    <div className="info-row four">

                                        <div className="info-cell">
                                            <span className="info-label">
                                                Warehouse No
                                            </span>

                                            <div className="info-value">
                                                {
                                                    selectedOrder.warehouse_code ||
                                                    selectedOrder.warehouse_no ||
                                                    `WH-${String(
                                                        selectedOrder.warehouse_id ||
                                                        WAREHOUSE_ID
                                                    ).padStart(
                                                        3,
                                                        "0"
                                                    )}`
                                                }
                                            </div>
                                        </div>

                                        <div className="info-cell">
                                            <span className="info-label">
                                                Warehouse ID
                                            </span>

                                            <div className="info-value">
                                                {
                                                    selectedOrder.warehouse_id ||
                                                    WAREHOUSE_ID
                                                }
                                            </div>
                                        </div>

                                        <div className="info-cell">
                                            <span className="info-label">
                                                Warehouse Name
                                            </span>

                                            <div className="info-value">
                                                {
                                                    selectedOrder.warehouse_name ||
                                                    "Main Warehouse"
                                                }
                                            </div>
                                        </div>

                                        <div className="info-cell">
                                            <span className="info-label">
                                                Location
                                            </span>

                                            <div className="info-value">
                                                {
                                                    selectedOrder.warehouse_city ||
                                                    selectedOrder.warehouse_location ||
                                                    "Dhaka"
                                                }
                                            </div>
                                        </div>

                                    </div>

                                    <div
                                        style={{
                                            marginTop:
                                                "12px",
                                        }}
                                    >
                                        <strong>
                                            Address:
                                        </strong>{" "}
                                        {
                                            selectedOrder.warehouse_address ||
                                            "Main Warehouse, Dhaka"
                                        }
                                    </div>

                                </div>

                            </div>
                        </>
                    )}

             </main>
        )}
        </div>
    );
}
export default App;

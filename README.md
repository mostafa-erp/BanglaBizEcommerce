# BanglaBiz Ecommerce

A full-stack e-commerce management application developed using React, Node.js, Express.js, and PostgreSQL.

## Project Overview

BanglaBiz Ecommerce is designed to support online retail operations through a centralized platform for product management, inventory, customer management, shopping carts, orders, payments, shipments, and reporting.

## Technology Stack

### Frontend
- React 19
- Vite
- JavaScript
- CSS
- jsPDF

### Backend
- Node.js
- Express.js 5
- REST API
- JSON Web Token (JWT)
- bcryptjs
- Multer

### Database
- PostgreSQL
- node-postgres (pg)

## Main Modules

- User Authentication and Authorization
- Admin Management
- Product and Category Management
- Product Images and Variants
- Inventory and Warehouse Management
- Shopping Cart Management
- Customer Management
- Order Management
- Payment Management
- Shipping Methods and Shipment Management
- Business Reports

## Project Structure

    BanglaBizEcommerce/
    ├── backend/
    │   ├── config/
    │   ├── middleware/
    │   ├── routes/
    │   ├── scripts/
    │   ├── uploads/
    │   ├── .env.example
    │   ├── package.json
    │   └── server.js
    │
    ├── frontend/
    │   ├── public/
    │   ├── src/
    │   ├── package.json
    │   └── vite.config.js
    │
    ├── .gitignore
    └── README.md

## Installation and Setup

### 1. Clone the Repository

    git clone YOUR_GITHUB_REPOSITORY_URL
    cd BanglaBizEcommerce

### 2. Configure the Backend

    cd backend
    npm install

Copy `.env.example` to `.env` and configure your PostgreSQL database credentials.

Required environment variables:

    DB_HOST=localhost
    DB_PORT=5432
    DB_NAME=your_database_name
    DB_USER=your_database_user
    DB_PASSWORD=your_database_password
    PORT=5000

### 3. Start the Backend

    npm start

The API runs on:

    http://localhost:5000

### 4. Start the Frontend

Open another terminal:

    cd frontend
    npm install
    npm run dev

Vite will display the local frontend URL in the terminal.

## API

The backend provides REST API endpoints for authentication, products, categories, inventory, customers, carts, orders, payments, shipments, warehouses, and reports.

## Developer

**Mostafa Liaquat Ali**

ERP Systems | Business Applications | Full-Stack Development

Technical Skills:
- ERP and Business Process Management
- React and JavaScript
- Node.js and Express.js
- PostgreSQL and SQL
- Microsoft Excel and Business Analysis

## Project Status

Portfolio project — ongoing development.

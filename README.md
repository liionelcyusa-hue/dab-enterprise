# DAB Enterprise Business Management System

A full-stack enterprise business management platform for DAB Enterprise Ltd, built with React, Node.js, Express, and MySQL.

---

## Technology Stack

**Frontend:** React 18 + Vite, Tailwind CSS, Recharts, Framer Motion, React Router DOM, Axios, React Hot Toast, React Icons

**Backend:** Node.js, Express.js, MySQL2, bcryptjs, express-session, json2csv, moment

**Database:** MySQL

---

## Project Structure

```
dab-enterprise/
  backend/
    config/
      database.js       - MySQL connection pool
      schema.sql        - Database schema + seed data
    controllers/
      authController.js
      dashboardController.js
      productController.js
      customerController.js
      supplierController.js
      salesController.js
      stockController.js
      reportController.js
    middleware/
      auth.js           - Session auth + role guards
    routes/
      index.js          - All API routes
    reports/            - Generated CSV files saved here
    server.js           - Express entry point
    .env.example        - Environment variable template
  frontend/
    src/
      api/axios.js      - Axios instance with interceptors
      context/AuthContext.jsx
      pages/            - LoginPage, DashboardPage, ProductsPage, ...
      components/
        common/         - Layout, Sidebar, Navbar, Modal, DataTable, ...
    index.html
    tailwind.config.js
    vite.config.js
```

---

## Setup Instructions

### 1. Database Setup

1. Start your MySQL server (XAMPP, WAMP, or native MySQL)
2. Open MySQL client (MySQL Workbench, phpMyAdmin, or CLI)
3. Run the schema file:

```sql
source /path/to/dab-enterprise/backend/config/schema.sql
```

Or copy-paste the contents of `backend/config/schema.sql` into your MySQL client and execute.

This creates:
- The `dab_enterprise` database
- All required tables
- A default admin user: **username: admin / password: admin123**
- Sample supplier data

---

### 2. Backend Setup

```bash
cd backend

# Copy environment file
cp .env.example .env

# Edit .env with your database credentials
# DB_HOST=localhost
# DB_USER=root
# DB_PASSWORD=your_mysql_password
# DB_NAME=dab_enterprise

# Install dependencies
npm install

# Start development server
npm run dev

# Or production
npm start
```

Backend runs on: **http://localhost:5000**

---

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on: **http://localhost:5173**

---

## Default Login Credentials

| Role        | Username | Password  |
|-------------|----------|-----------|
| Admin       | admin    | admin123  |

Use the User Management page (Admin only) to create additional users.

---

## Modules

| Module            | Description                                                    |
|-------------------|----------------------------------------------------------------|
| Dashboard         | KPI cards, revenue chart, stock movement chart, alerts        |
| Products          | CRUD, category filter, low-stock warnings, VAT display        |
| Customers         | CRUD with search, district tracking                           |
| Suppliers         | CRUD with search                                              |
| Sales Orders      | Create orders, auto VAT, stock deduction, invoice print       |
| Stock Management  | Stock In (manual), Stock Out (auto via sales), summaries      |
| Reports           | 7 CSV report types with month/year filtering                  |
| User Management   | Create users with role-based access (Admin only)              |

---

## Role Permissions

| Feature              | Admin | Manager | Sales Staff |
|----------------------|-------|---------|-------------|
| View all modules     | Yes   | Yes     | Yes         |
| Create/Edit records  | Yes   | Yes     | Limited     |
| Delete records       | Yes   | No      | No          |
| Manage users         | Yes   | No      | No          |
| Access reports       | Yes   | Yes     | No          |
| Update order status  | Yes   | Yes     | No          |

---

## VAT Rules

| Category         | VAT Rate |
|------------------|----------|
| Electronics      | 18%      |
| Household Goods  | 18%      |
| Office Supplies  | 18%      |
| Food & Beverages | 0%       |

VAT is automatically calculated when creating sales orders.

---

## API Endpoints

All endpoints are prefixed with `/api`

```
POST   /auth/login
POST   /auth/logout
GET    /auth/me
GET    /auth/users         (Admin)
POST   /auth/users         (Admin)

GET    /dashboard

GET    /products
POST   /products           (Admin/Manager)
PUT    /products/:id       (Admin/Manager)
DELETE /products/:id       (Admin)

GET    /customers
POST   /customers
PUT    /customers/:id
DELETE /customers/:id      (Admin/Manager)

GET    /suppliers
POST   /suppliers          (Admin/Manager)
PUT    /suppliers/:id      (Admin/Manager)
DELETE /suppliers/:id      (Admin)

GET    /sales
POST   /sales
PUT    /sales/:id/status   (Admin/Manager)
DELETE /sales/:id          (Admin)

GET    /stock/in
POST   /stock/in           (Admin/Manager)
GET    /stock/out
GET    /stock/summary

GET    /reports/sales      (Admin/Manager)
GET    /reports/revenue    (Admin/Manager)
GET    /reports/inventory  (Admin/Manager)
GET    /reports/stock-in   (Admin/Manager)
GET    /reports/stock-out  (Admin/Manager)
GET    /reports/customers  (Admin/Manager)
GET    /reports/suppliers  (Admin/Manager)
```

---

## ERD Summary

```
Supplier (1) ----< Product (M)
Supplier (1) ----< StockIn (M)
Customer (1) ----< SalesOrder (M)
SalesOrder (1) --< OrderItem (M)
Product (1) ----< OrderItem (M)
Product (1) ----< StockIn (M)
Product (1) ----< StockOut (M)
SalesOrder (1) --< StockOut (M)
```

---

## Notes

- Session cookies expire after 8 hours
- Stock cannot go negative - orders are rejected if stock is insufficient
- Deleting a sales order restores stock quantities automatically
- Generated CSV reports are saved in `backend/reports/` folder
- Low stock threshold is 10 units or fewer

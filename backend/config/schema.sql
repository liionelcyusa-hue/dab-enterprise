-- DAB Enterprise Business Management System
-- Database Schema

CREATE DATABASE IF NOT EXISTS dab_enterprise;
USE dab_enterprise;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  userID INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('Admin', 'Manager', 'Sales Staff') NOT NULL DEFAULT 'Sales Staff',
  fullName VARCHAR(200) NOT NULL,
  email VARCHAR(150),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  supplierID INT AUTO_INCREMENT PRIMARY KEY,
  supplierName VARCHAR(200) NOT NULL,
  contactPerson VARCHAR(200),
  telephone VARCHAR(20),
  email VARCHAR(150),
  district VARCHAR(100),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
  productID INT AUTO_INCREMENT PRIMARY KEY,
  productName VARCHAR(200) NOT NULL,
  category ENUM('Electronics', 'Household Goods', 'Office Supplies', 'Food & Beverages') NOT NULL,
  unitPrice DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  stockQuantity INT NOT NULL DEFAULT 0,
  supplierID INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (supplierID) REFERENCES suppliers(supplierID) ON DELETE SET NULL
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
  customerID INT AUTO_INCREMENT PRIMARY KEY,
  firstName VARCHAR(100) NOT NULL,
  lastName VARCHAR(100) NOT NULL,
  telephone VARCHAR(20),
  email VARCHAR(150),
  address TEXT,
  district VARCHAR(100),
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Sales Orders table
CREATE TABLE IF NOT EXISTS sales_orders (
  orderID INT AUTO_INCREMENT PRIMARY KEY,
  orderDate DATE NOT NULL,
  totalAmount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  vatAmount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  status ENUM('Pending', 'Confirmed', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'Pending',
  customerID INT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customerID) REFERENCES customers(customerID) ON DELETE SET NULL
);

-- Order Items table
CREATE TABLE IF NOT EXISTS order_items (
  itemID INT AUTO_INCREMENT PRIMARY KEY,
  orderID INT NOT NULL,
  productID INT,
  quantity INT NOT NULL DEFAULT 1,
  unitPrice DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  vatRate DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
  subtotal DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  FOREIGN KEY (orderID) REFERENCES sales_orders(orderID) ON DELETE CASCADE,
  FOREIGN KEY (productID) REFERENCES products(productID) ON DELETE SET NULL
);

-- Stock In table
CREATE TABLE IF NOT EXISTS stock_in (
  stockInID INT AUTO_INCREMENT PRIMARY KEY,
  productID INT,
  quantityAdded INT NOT NULL DEFAULT 0,
  supplierID INT,
  dateReceived DATE NOT NULL,
  receivedBy VARCHAR(200),
  notes TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (productID) REFERENCES products(productID) ON DELETE SET NULL,
  FOREIGN KEY (supplierID) REFERENCES suppliers(supplierID) ON DELETE SET NULL
);

-- Stock Out table
CREATE TABLE IF NOT EXISTS stock_out (
  stockOutID INT AUTO_INCREMENT PRIMARY KEY,
  productID INT,
  quantityRemoved INT NOT NULL DEFAULT 0,
  salesOrderID INT,
  dateRemoved DATE NOT NULL,
  removedBy VARCHAR(200),
  notes TEXT,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (productID) REFERENCES products(productID) ON DELETE SET NULL,
  FOREIGN KEY (salesOrderID) REFERENCES sales_orders(orderID) ON DELETE SET NULL
);

-- Default Admin User (password: admin123)
INSERT INTO users (username, password, role, fullName, email)
VALUES ('admin', '$2a$10$rX8PzsUFJ6WqZcl3tAM1YO2smOFn4jWjV7lzP8G9K0gQmZxJHKT4u', 'Admin', 'System Administrator', 'admin@dabenterprise.com')
ON DUPLICATE KEY UPDATE username = username;

-- Sample Suppliers
INSERT INTO suppliers (supplierName, contactPerson, telephone, email, district) VALUES
('TechSource Ltd', 'John Mugisha', '+250788123456', 'john@techsource.rw', 'Kigali'),
('HomeGoods Rwanda', 'Marie Uwase', '+250788234567', 'marie@homegoods.rw', 'Huye'),
('OfficeMax Rwanda', 'Peter Nkurunziza', '+250788345678', 'peter@officemax.rw', 'Musanze'),
('FoodDistrib Co', 'Alice Mukamana', '+250788456789', 'alice@fooddistrib.rw', 'Rubavu')
ON DUPLICATE KEY UPDATE supplierName = supplierName;

const { pool } = require('../config/database');
const { Parser } = require('json2csv');
const path = require('path');
const fs = require('fs');
const moment = require('moment');

const ensureReportsDir = () => {
  const dir = path.join(__dirname, '..', 'reports');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
};

const generateCSV = (data, fields, filename, res) => {
  try {
    const parser = new Parser({ fields });
    const csv = parser.parse(data);
    const dir = ensureReportsDir();
    const filePath = path.join(dir, filename);
    fs.writeFileSync(filePath, csv);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (error) {
    console.error('CSV generation error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate report.' });
  }
};

const getMonthlySalesReport = async (req, res) => {
  const { month, year } = req.query;
  const period = month && year ? `${year}-${month.padStart(2, '0')}` : moment().format('YYYY-MM');

  try {
    const [data] = await pool.execute(
      `SELECT so.orderID, so.orderDate, so.totalAmount, so.vatAmount, so.status,
              c.firstName, c.lastName, c.telephone,
              GROUP_CONCAT(p.productName SEPARATOR ', ') as products,
              SUM(oi.quantity) as totalQuantity
       FROM sales_orders so
       LEFT JOIN customers c ON so.customerID = c.customerID
       LEFT JOIN order_items oi ON so.orderID = oi.orderID
       LEFT JOIN products p ON oi.productID = p.productID
       WHERE DATE_FORMAT(so.orderDate, '%Y-%m') = ?
       GROUP BY so.orderID
       ORDER BY so.orderDate ASC`,
      [period]
    );

    const fields = [
      { label: 'Order ID', value: 'orderID' },
      { label: 'Order Date', value: 'orderDate' },
      { label: 'Customer', value: row => `${row.firstName || ''} ${row.lastName || ''}`.trim() },
      { label: 'Telephone', value: 'telephone' },
      { label: 'Products', value: 'products' },
      { label: 'Total Quantity', value: 'totalQuantity' },
      { label: 'VAT Amount (RWF)', value: 'vatAmount' },
      { label: 'Total Amount (RWF)', value: 'totalAmount' },
      { label: 'Status', value: 'status' },
    ];

    generateCSV(data, fields, `sales_report_${period}.csv`, res);
  } catch (error) {
    console.error('Sales report error:', error);
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getMonthlyRevenueReport = async (req, res) => {
  const { month, year } = req.query;
  const period = month && year ? `${year}-${month.padStart(2, '0')}` : moment().format('YYYY-MM');

  try {
    const [data] = await pool.execute(
      `SELECT DATE_FORMAT(orderDate, '%Y-%m-%d') as date,
              COUNT(*) as orderCount,
              SUM(vatAmount) as totalVAT,
              SUM(totalAmount) as totalRevenue
       FROM sales_orders
       WHERE DATE_FORMAT(orderDate, '%Y-%m') = ? AND status != 'Cancelled'
       GROUP BY DATE_FORMAT(orderDate, '%Y-%m-%d')
       ORDER BY date ASC`,
      [period]
    );

    const fields = [
      { label: 'Date', value: 'date' },
      { label: 'Orders Count', value: 'orderCount' },
      { label: 'Total VAT (RWF)', value: 'totalVAT' },
      { label: 'Total Revenue (RWF)', value: 'totalRevenue' },
    ];

    generateCSV(data, fields, `revenue_report_${period}.csv`, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getInventoryReport = async (req, res) => {
  try {
    const [data] = await pool.execute(
      `SELECT p.productID, p.productName, p.category, p.unitPrice, p.stockQuantity,
              s.supplierName,
              COALESCE(SUM(si.quantityAdded), 0) as totalStockIn,
              COALESCE(SUM(so.quantityRemoved), 0) as totalStockOut
       FROM products p
       LEFT JOIN suppliers s ON p.supplierID = s.supplierID
       LEFT JOIN stock_in si ON p.productID = si.productID
       LEFT JOIN stock_out so ON p.productID = so.productID
       GROUP BY p.productID
       ORDER BY p.productName ASC`
    );

    const fields = [
      { label: 'Product ID', value: 'productID' },
      { label: 'Product Name', value: 'productName' },
      { label: 'Category', value: 'category' },
      { label: 'Unit Price (RWF)', value: 'unitPrice' },
      { label: 'Current Stock', value: 'stockQuantity' },
      { label: 'Supplier', value: 'supplierName' },
      { label: 'Total Stock In', value: 'totalStockIn' },
      { label: 'Total Stock Out', value: 'totalStockOut' },
    ];

    generateCSV(data, fields, `inventory_report_${moment().format('YYYY-MM')}.csv`, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getStockInReport = async (req, res) => {
  const { month, year } = req.query;
  const period = month && year ? `${year}-${month.padStart(2, '0')}` : moment().format('YYYY-MM');

  try {
    const [data] = await pool.execute(
      `SELECT si.stockInID, si.dateReceived, p.productName, p.category,
              si.quantityAdded, s.supplierName, si.receivedBy, si.notes
       FROM stock_in si
       LEFT JOIN products p ON si.productID = p.productID
       LEFT JOIN suppliers s ON si.supplierID = s.supplierID
       WHERE DATE_FORMAT(si.dateReceived, '%Y-%m') = ?
       ORDER BY si.dateReceived ASC`,
      [period]
    );

    const fields = [
      { label: 'Stock In ID', value: 'stockInID' },
      { label: 'Date Received', value: 'dateReceived' },
      { label: 'Product', value: 'productName' },
      { label: 'Category', value: 'category' },
      { label: 'Quantity Added', value: 'quantityAdded' },
      { label: 'Supplier', value: 'supplierName' },
      { label: 'Received By', value: 'receivedBy' },
      { label: 'Notes', value: 'notes' },
    ];

    generateCSV(data, fields, `stock_in_report_${period}.csv`, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getStockOutReport = async (req, res) => {
  const { month, year } = req.query;
  const period = month && year ? `${year}-${month.padStart(2, '0')}` : moment().format('YYYY-MM');

  try {
    const [data] = await pool.execute(
      `SELECT so.stockOutID, so.dateRemoved, p.productName, p.category,
              so.quantityRemoved, so.salesOrderID, so.removedBy, so.notes
       FROM stock_out so
       LEFT JOIN products p ON so.productID = p.productID
       WHERE DATE_FORMAT(so.dateRemoved, '%Y-%m') = ?
       ORDER BY so.dateRemoved ASC`,
      [period]
    );

    const fields = [
      { label: 'Stock Out ID', value: 'stockOutID' },
      { label: 'Date Removed', value: 'dateRemoved' },
      { label: 'Product', value: 'productName' },
      { label: 'Category', value: 'category' },
      { label: 'Quantity Removed', value: 'quantityRemoved' },
      { label: 'Sales Order ID', value: 'salesOrderID' },
      { label: 'Removed By', value: 'removedBy' },
      { label: 'Notes', value: 'notes' },
    ];

    generateCSV(data, fields, `stock_out_report_${period}.csv`, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getCustomerPurchaseReport = async (req, res) => {
  const { month, year } = req.query;
  const period = month && year ? `${year}-${month.padStart(2, '0')}` : moment().format('YYYY-MM');

  try {
    const [data] = await pool.execute(
      `SELECT c.customerID, c.firstName, c.lastName, c.telephone, c.district,
              COUNT(so.orderID) as totalOrders,
              COALESCE(SUM(so.totalAmount), 0) as totalSpent
       FROM customers c
       LEFT JOIN sales_orders so ON c.customerID = so.customerID
         AND DATE_FORMAT(so.orderDate, '%Y-%m') = ?
         AND so.status != 'Cancelled'
       GROUP BY c.customerID
       ORDER BY totalSpent DESC`,
      [period]
    );

    const fields = [
      { label: 'Customer ID', value: 'customerID' },
      { label: 'First Name', value: 'firstName' },
      { label: 'Last Name', value: 'lastName' },
      { label: 'Telephone', value: 'telephone' },
      { label: 'District', value: 'district' },
      { label: 'Total Orders', value: 'totalOrders' },
      { label: 'Total Spent (RWF)', value: 'totalSpent' },
    ];

    generateCSV(data, fields, `customer_purchase_report_${period}.csv`, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

const getSupplierDeliveryReport = async (req, res) => {
  const { month, year } = req.query;
  const period = month && year ? `${year}-${month.padStart(2, '0')}` : moment().format('YYYY-MM');

  try {
    const [data] = await pool.execute(
      `SELECT s.supplierID, s.supplierName, s.contactPerson, s.telephone,
              COUNT(si.stockInID) as deliveries,
              COALESCE(SUM(si.quantityAdded), 0) as totalQuantityDelivered
       FROM suppliers s
       LEFT JOIN stock_in si ON s.supplierID = si.supplierID
         AND DATE_FORMAT(si.dateReceived, '%Y-%m') = ?
       GROUP BY s.supplierID
       ORDER BY totalQuantityDelivered DESC`,
      [period]
    );

    const fields = [
      { label: 'Supplier ID', value: 'supplierID' },
      { label: 'Supplier Name', value: 'supplierName' },
      { label: 'Contact Person', value: 'contactPerson' },
      { label: 'Telephone', value: 'telephone' },
      { label: 'Deliveries Count', value: 'deliveries' },
      { label: 'Total Quantity Delivered', value: 'totalQuantityDelivered' },
    ];

    generateCSV(data, fields, `supplier_delivery_report_${period}.csv`, res);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

module.exports = {
  getMonthlySalesReport,
  getMonthlyRevenueReport,
  getInventoryReport,
  getStockInReport,
  getStockOutReport,
  getCustomerPurchaseReport,
  getSupplierDeliveryReport,
};

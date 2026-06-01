import React, { useState, useEffect, useCallback } from 'react';
import { MdAdd, MdDelete, MdVisibility, MdPrint, MdClose } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import SearchBar from '../components/common/SearchBar';
import Pagination from '../components/common/Pagination';

const VAT_RATES = { 'Electronics': 0.18, 'Household Goods': 0.18, 'Office Supplies': 0.18, 'Food & Beverages': 0.00 };

const formatCurrency = (v) => `RWF ${Number(v || 0).toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const SalesPage = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orderForm, setOrderForm] = useState({ customerID: '', orderDate: new Date().toISOString().split('T')[0], status: 'Pending', items: [] });
  const [submitting, setSubmitting] = useState(false);

  const canManage = ['Admin', 'Manager'].includes(user?.role);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/sales', { params: { search, status, page, limit: 15 } });
      setOrders(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  }, [search, status, page]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  useEffect(() => {
    api.get('/customers', { params: { limit: 200 } }).then(r => setCustomers(r.data.data || [])).catch(() => {});
    api.get('/products', { params: { limit: 500 } }).then(r => setProducts(r.data.data || [])).catch(() => {});
  }, []);

  const addItem = () => {
    setOrderForm(f => ({ ...f, items: [...f.items, { productID: '', quantity: 1, productName: '', unitPrice: 0, category: '', vatRate: 0, subtotal: 0 }] }));
  };

  const removeItem = (i) => {
    setOrderForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  };

  const updateItem = (i, field, value) => {
    setOrderForm(f => {
      const items = [...f.items];
      items[i] = { ...items[i], [field]: value };
      if (field === 'productID') {
        const prod = products.find(p => p.productID === parseInt(value));
        if (prod) {
          const vatRate = VAT_RATES[prod.category] || 0;
          const base = prod.unitPrice * items[i].quantity;
          items[i] = { ...items[i], productName: prod.productName, unitPrice: prod.unitPrice, category: prod.category, vatRate, subtotal: base + base * vatRate };
        }
      }
      if (field === 'quantity') {
        const q = parseInt(value) || 1;
        const base = items[i].unitPrice * q;
        items[i] = { ...items[i], quantity: q, subtotal: base + base * items[i].vatRate };
      }
      return { ...f, items };
    });
  };

  const totals = orderForm.items.reduce((acc, item) => {
    const base = item.unitPrice * item.quantity;
    const vat = base * item.vatRate;
    return { subtotal: acc.subtotal + base, vat: acc.vat + vat, total: acc.total + base + vat };
  }, { subtotal: 0, vat: 0, total: 0 });

  const handleCreate = async (e) => {
    e.preventDefault();
    if (orderForm.items.length === 0) { toast.error('Add at least one item'); return; }
    setSubmitting(true);
    try {
      await api.post('/sales', { customerID: orderForm.customerID || null, orderDate: orderForm.orderDate, status: orderForm.status, items: orderForm.items.map(i => ({ productID: i.productID, quantity: i.quantity })) });
      toast.success('Sales order created');
      setShowCreateModal(false);
      setOrderForm({ customerID: '', orderDate: new Date().toISOString().split('T')[0], status: 'Pending', items: [] });
      fetchOrders();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create order'); }
    finally { setSubmitting(false); }
  };

  const handleView = async (id) => {
    try {
      const res = await api.get(`/sales/${id}`);
      setSelectedOrder(res.data.data);
      setShowViewModal(true);
    } catch { toast.error('Failed to load order details'); }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await api.put(`/sales/${id}/status`, { status: newStatus });
      toast.success('Status updated');
      fetchOrders();
      if (selectedOrder?.orderID === id) {
        setSelectedOrder(o => ({ ...o, status: newStatus }));
      }
    } catch (err) { toast.error(err.response?.data?.message || 'Update failed'); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this order and restore stock?')) return;
    try {
      await api.delete(`/sales/${id}`);
      toast.success('Order deleted and stock restored');
      fetchOrders();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const handlePrint = () => {
    if (!selectedOrder) return;
    const win = window.open('', '_blank');
    win.document.write(`
      <html><head><title>Invoice #${selectedOrder.orderID}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 40px; color: #111; }
        h1 { color: #0EA5E9; margin-bottom: 4px; }
        .subtitle { color: #888; font-size: 14px; margin-bottom: 30px; }
        .meta { display: flex; justify-content: space-between; margin-bottom: 24px; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th { background: #f1f5f9; padding: 10px; text-align: left; font-size: 13px; border-bottom: 2px solid #e2e8f0; }
        td { padding: 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
        .totals { text-align: right; margin-top: 10px; }
        .totals p { margin: 4px 0; font-size: 14px; }
        .total-final { font-size: 18px; font-weight: bold; color: #0EA5E9; margin-top: 8px; }
        .footer { margin-top: 40px; text-align: center; color: #aaa; font-size: 12px; border-top: 1px solid #eee; padding-top: 16px; }
        .status { display: inline-block; padding: 4px 10px; border-radius: 20px; font-size: 12px; font-weight: bold; background: #e0f2fe; color: #0369a1; }
      </style>
      </head><body>
      <h1>DAB Enterprise Ltd</h1>
      <div class="subtitle">Tax Invoice / Receipt</div>
      <div class="meta">
        <div>
          <p><strong>Invoice No:</strong> INV-${String(selectedOrder.orderID).padStart(5,'0')}</p>
          <p><strong>Date:</strong> ${selectedOrder.orderDate}</p>
          <p><strong>Status:</strong> <span class="status">${selectedOrder.status}</span></p>
        </div>
        <div>
          <p><strong>Bill To:</strong></p>
          <p>${selectedOrder.firstName || ''} ${selectedOrder.lastName || ''}</p>
          <p>${selectedOrder.telephone || ''}</p>
          <p>${selectedOrder.address || ''}</p>
          <p>${selectedOrder.district || ''}</p>
        </div>
      </div>
      <table>
        <thead><tr><th>#</th><th>Product</th><th>Category</th><th>Unit Price</th><th>Qty</th><th>VAT%</th><th>Subtotal</th></tr></thead>
        <tbody>
          ${(selectedOrder.items || []).map((item, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${item.productName}</td>
              <td>${item.category}</td>
              <td>RWF ${Number(item.unitPrice).toLocaleString()}</td>
              <td>${item.quantity}</td>
              <td>${(item.vatRate * 100).toFixed(0)}%</td>
              <td>RWF ${Number(item.subtotal).toLocaleString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="totals">
        <p>VAT Amount: RWF ${Number(selectedOrder.vatAmount).toLocaleString()}</p>
        <p class="total-final">TOTAL: RWF ${Number(selectedOrder.totalAmount).toLocaleString()}</p>
      </div>
      <div class="footer">Thank you for your business - DAB Enterprise Ltd</div>
      </body></html>
    `);
    win.document.close();
    win.print();
  };

  const statusColors = { Pending: 'bg-amber-500/20 text-amber-400 border-amber-500/30', Confirmed: 'bg-accent/20 text-accent border-accent/30', Delivered: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30', Cancelled: 'bg-red-500/20 text-red-400 border-red-500/30' };

  const columns = [
    { key: 'orderID', header: 'Order ID', render: r => <span className="font-mono text-xs text-accent">ORD-{String(r.orderID).padStart(4, '0')}</span> },
    { key: 'customer', header: 'Customer', render: r => <span className="text-[#F8FAFC] font-medium">{r.firstName ? `${r.firstName} ${r.lastName}` : 'Walk-in'}</span> },
    { key: 'orderDate', header: 'Date', render: r => <span className="text-[#94A3B8] text-xs">{r.orderDate}</span> },
    { key: 'totalAmount', header: 'Total Amount', render: r => <span className="font-mono font-semibold text-[#F8FAFC]">{formatCurrency(r.totalAmount)}</span> },
    { key: 'vatAmount', header: 'VAT', render: r => <span className="font-mono text-xs text-[#64748B]">{formatCurrency(r.vatAmount)}</span> },
    { key: 'status', header: 'Status', render: r => <span className={`status-badge border ${statusColors[r.status]}`}>{r.status}</span> },
    {
      key: 'actions', header: 'Actions', render: r => (
        <div className="flex gap-2">
          <button onClick={() => handleView(r.orderID)} className="p-1.5 text-accent hover:bg-accent/10 rounded-lg transition-colors"><MdVisibility size={16} /></button>
          {user?.role === 'Admin' && <button onClick={() => handleDelete(r.orderID)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><MdDelete size={16} /></button>}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Sales Orders</h1>
          <p className="text-[#64748B] text-sm mt-1">Create and manage sales transactions</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary"><MdAdd size={18} /> New Order</button>
      </div>

      <div className="glass-card">
        <div className="p-4 border-b border-[#334155]">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Search orders or customers...">
            <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} className="input-field w-auto min-w-[160px]">
              <option value="">All Statuses</option>
              {['Pending', 'Confirmed', 'Delivered', 'Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </SearchBar>
        </div>
        <DataTable columns={columns} data={orders} loading={loading} emptyMessage="No sales orders found." />
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {/* Create Order Modal */}
      <Modal isOpen={showCreateModal} onClose={() => setShowCreateModal(false)} title="Create Sales Order" size="xl">
        <form onSubmit={handleCreate} className="p-6 space-y-5">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Customer</label>
              <select value={orderForm.customerID} onChange={e => setOrderForm(f => ({ ...f, customerID: e.target.value }))} className="input-field">
                <option value="">Walk-in Customer</option>
                {customers.map(c => <option key={c.customerID} value={c.customerID}>{c.firstName} {c.lastName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Order Date</label>
              <input type="date" value={orderForm.orderDate} onChange={e => setOrderForm(f => ({ ...f, orderDate: e.target.value }))} required className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Status</label>
              <select value={orderForm.status} onChange={e => setOrderForm(f => ({ ...f, status: e.target.value }))} className="input-field">
                {['Pending', 'Confirmed', 'Delivered'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider">Order Items</label>
              <button type="button" onClick={addItem} className="btn-secondary text-xs px-3 py-1.5"><MdAdd size={14} /> Add Item</button>
            </div>

            {orderForm.items.length === 0 ? (
              <div className="border-2 border-dashed border-[#334155] rounded-xl p-8 text-center text-[#64748B] text-sm">
                Click "Add Item" to add products to this order
              </div>
            ) : (
              <div className="space-y-2">
                {orderForm.items.map((item, i) => (
                  <div key={i} className="bg-[#0F172A] border border-[#334155] rounded-xl p-4 grid grid-cols-12 gap-3 items-end">
                    <div className="col-span-4">
                      {i === 0 && <label className="block text-xs text-[#64748B] mb-1">Product</label>}
                      <select value={item.productID} onChange={e => updateItem(i, 'productID', e.target.value)} required className="input-field text-xs">
                        <option value="">Select product</option>
                        {products.map(p => <option key={p.productID} value={p.productID}>{p.productName} (Stock: {p.stockQuantity})</option>)}
                      </select>
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-[#64748B] mb-1">Qty</label>}
                      <input type="number" min="1" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} required className="input-field text-xs" />
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-[#64748B] mb-1">Unit Price</label>}
                      <input type="text" value={item.unitPrice ? `RWF ${Number(item.unitPrice).toLocaleString()}` : '-'} disabled className="input-field text-xs opacity-60" />
                    </div>
                    <div className="col-span-1">
                      {i === 0 && <label className="block text-xs text-[#64748B] mb-1">VAT</label>}
                      <input type="text" value={`${(item.vatRate * 100).toFixed(0)}%`} disabled className="input-field text-xs opacity-60" />
                    </div>
                    <div className="col-span-2">
                      {i === 0 && <label className="block text-xs text-[#64748B] mb-1">Subtotal</label>}
                      <input type="text" value={item.subtotal ? `RWF ${Number(item.subtotal).toLocaleString()}` : '-'} disabled className="input-field text-xs opacity-60" />
                    </div>
                    <div className="col-span-1 flex justify-center">
                      <button type="button" onClick={() => removeItem(i)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                        <MdClose size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {orderForm.items.length > 0 && (
            <div className="bg-[#0F172A] border border-[#334155] rounded-xl p-4 text-right space-y-1">
              <div className="text-[#94A3B8] text-sm">Subtotal: <span className="text-[#F8FAFC] font-mono">{formatCurrency(totals.subtotal)}</span></div>
              <div className="text-[#94A3B8] text-sm">VAT: <span className="text-[#F8FAFC] font-mono">{formatCurrency(totals.vat)}</span></div>
              <div className="text-lg font-bold text-accent">Total: <span className="font-mono">{formatCurrency(totals.total)}</span></div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
              {submitting ? 'Creating...' : 'Create Order'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Order Modal */}
      <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title={`Order #${selectedOrder?.orderID}`} size="lg">
        {selectedOrder && (
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#0F172A] rounded-xl p-4 space-y-2">
                <div className="text-xs text-[#64748B] uppercase tracking-wider font-semibold mb-3">Order Info</div>
                <div className="flex justify-between text-sm"><span className="text-[#94A3B8]">Order ID</span><span className="text-[#F8FAFC] font-mono">ORD-{String(selectedOrder.orderID).padStart(4,'0')}</span></div>
                <div className="flex justify-between text-sm"><span className="text-[#94A3B8]">Date</span><span className="text-[#F8FAFC]">{selectedOrder.orderDate}</span></div>
                <div className="flex justify-between text-sm items-center"><span className="text-[#94A3B8]">Status</span>
                  {canManage ? (
                    <select value={selectedOrder.status} onChange={e => handleStatusChange(selectedOrder.orderID, e.target.value)} className="input-field text-xs w-auto py-1">
                      {['Pending', 'Confirmed', 'Delivered', 'Cancelled'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  ) : <span className={`status-badge border ${statusColors[selectedOrder.status]}`}>{selectedOrder.status}</span>}
                </div>
              </div>
              <div className="bg-[#0F172A] rounded-xl p-4 space-y-2">
                <div className="text-xs text-[#64748B] uppercase tracking-wider font-semibold mb-3">Customer</div>
                <div className="text-sm text-[#F8FAFC] font-medium">{selectedOrder.firstName} {selectedOrder.lastName}</div>
                <div className="text-xs text-[#94A3B8]">{selectedOrder.telephone}</div>
                <div className="text-xs text-[#94A3B8]">{selectedOrder.address}</div>
                <div className="text-xs text-[#94A3B8]">{selectedOrder.district}</div>
              </div>
            </div>

            <div>
              <div className="text-xs text-[#64748B] uppercase tracking-wider font-semibold mb-3">Items</div>
              <div className="border border-[#334155] rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-[#253447] border-b border-[#334155]">
                      {['Product', 'Category', 'Unit Price', 'Qty', 'VAT', 'Subtotal'].map(h => (
                        <th key={h} className="table-header">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedOrder.items || []).map((item, i) => (
                      <tr key={i} className="border-b border-[#334155]/50">
                        <td className="table-cell font-medium">{item.productName}</td>
                        <td className="table-cell text-[#94A3B8] text-xs">{item.category}</td>
                        <td className="table-cell font-mono text-xs">{formatCurrency(item.unitPrice)}</td>
                        <td className="table-cell">{item.quantity}</td>
                        <td className="table-cell text-[#94A3B8] text-xs">{(item.vatRate * 100).toFixed(0)}%</td>
                        <td className="table-cell font-mono font-semibold">{formatCurrency(item.subtotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-[#0F172A] rounded-xl p-4 text-right space-y-1">
              <div className="text-[#94A3B8] text-sm">VAT: <span className="text-[#F8FAFC] font-mono">{formatCurrency(selectedOrder.vatAmount)}</span></div>
              <div className="text-xl font-bold text-accent">Total: <span className="font-mono">{formatCurrency(selectedOrder.totalAmount)}</span></div>
            </div>

            <button onClick={handlePrint} className="btn-primary w-full justify-center">
              <MdPrint size={18} /> Print Invoice
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SalesPage;

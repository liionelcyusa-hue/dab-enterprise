import React, { useState, useEffect, useCallback } from 'react';
import { MdAdd, MdMoveToInbox, MdOutbox, MdWarning } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import Pagination from '../components/common/Pagination';
import StatCard from '../components/common/StatCard';

const StockPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('in');
  const [stockIn, setStockIn] = useState([]);
  const [stockOut, setStockOut] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paginationIn, setPaginationIn] = useState({});
  const [paginationOut, setPaginationOut] = useState({});
  const [pageIn, setPageIn] = useState(1);
  const [pageOut, setPageOut] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [form, setForm] = useState({ productID: '', quantityAdded: '', supplierID: '', dateReceived: new Date().toISOString().split('T')[0], notes: '' });
  const [submitting, setSubmitting] = useState(false);

  const canManage = ['Admin', 'Manager'].includes(user?.role);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [inRes, outRes, sumRes] = await Promise.all([
        api.get('/stock/in', { params: { page: pageIn, limit: 15 } }),
        api.get('/stock/out', { params: { page: pageOut, limit: 15 } }),
        api.get('/stock/summary'),
      ]);
      setStockIn(inRes.data.data);
      setPaginationIn(inRes.data.pagination);
      setStockOut(outRes.data.data);
      setPaginationOut(outRes.data.pagination);
      setSummary(sumRes.data.data);
    } catch { toast.error('Failed to load stock data'); }
    finally { setLoading(false); }
  }, [pageIn, pageOut]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    api.get('/products', { params: { limit: 500 } }).then(r => setProducts(r.data.data || [])).catch(() => {});
    api.get('/suppliers', { params: { limit: 100 } }).then(r => setSuppliers(r.data.data || [])).catch(() => {});
  }, []);

  const handleAddStock = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/stock/in', form);
      toast.success('Stock added successfully');
      setShowModal(false);
      setForm({ productID: '', quantityAdded: '', supplierID: '', dateReceived: new Date().toISOString().split('T')[0], notes: '' });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add stock'); }
    finally { setSubmitting(false); }
  };

  const stockInColumns = [
    { key: 'stockInID', header: 'ID', render: r => <span className="font-mono text-xs text-accent">#{r.stockInID}</span> },
    { key: 'productName', header: 'Product', render: r => <div><div className="font-medium text-[#F8FAFC]">{r.productName}</div><div className="text-xs text-[#64748B]">{r.category}</div></div> },
    { key: 'quantityAdded', header: 'Qty Added', render: r => <span className="text-emerald-400 font-bold">+{r.quantityAdded}</span> },
    { key: 'supplierName', header: 'Supplier', render: r => <span className="text-[#94A3B8] text-xs">{r.supplierName || '-'}</span> },
    { key: 'dateReceived', header: 'Date', render: r => <span className="text-[#94A3B8] text-xs">{r.dateReceived}</span> },
    { key: 'receivedBy', header: 'Received By', render: r => <span className="text-[#94A3B8] text-xs">{r.receivedBy || '-'}</span> },
  ];

  const stockOutColumns = [
    { key: 'stockOutID', header: 'ID', render: r => <span className="font-mono text-xs text-accent">#{r.stockOutID}</span> },
    { key: 'productName', header: 'Product', render: r => <div><div className="font-medium text-[#F8FAFC]">{r.productName}</div><div className="text-xs text-[#64748B]">{r.category}</div></div> },
    { key: 'quantityRemoved', header: 'Qty Removed', render: r => <span className="text-red-400 font-bold">-{r.quantityRemoved}</span> },
    { key: 'salesOrderID', header: 'Sales Order', render: r => r.salesOrderID ? <span className="font-mono text-xs text-accent">ORD-{String(r.salesOrderID).padStart(4,'0')}</span> : <span className="text-[#64748B]">-</span> },
    { key: 'dateRemoved', header: 'Date', render: r => <span className="text-[#94A3B8] text-xs">{r.dateRemoved}</span> },
    { key: 'removedBy', header: 'Removed By', render: r => <span className="text-[#94A3B8] text-xs">{r.removedBy || '-'}</span> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Stock Management</h1>
          <p className="text-[#64748B] text-sm mt-1">Track inventory movements</p>
        </div>
        {canManage && (
          <button onClick={() => setShowModal(true)} className="btn-primary">
            <MdAdd size={18} /> Add Stock In
          </button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard title="Total Stock In" value={summary?.totalStockIn || 0} icon={MdMoveToInbox} color="green" subtitle={`${summary?.stockInTransactions || 0} transactions`} />
        <StatCard title="Total Stock Out" value={summary?.totalStockOut || 0} icon={MdOutbox} color="amber" subtitle="Via sales orders" />
        <StatCard title="Low Stock Items" value={summary?.lowStockProducts?.length || 0} icon={MdWarning} color="red" subtitle="10 units or fewer" />
      </div>

      {/* Low Stock Warning */}
      {summary?.lowStockProducts?.length > 0 && (
        <div className="glass-card border-amber-500/30 bg-amber-500/5">
          <div className="flex items-center gap-2 px-5 py-3 border-b border-amber-500/20">
            <MdWarning className="text-amber-400" size={18} />
            <span className="text-amber-400 font-semibold text-sm">Low Stock Alert</span>
          </div>
          <div className="p-4 flex flex-wrap gap-2">
            {summary.lowStockProducts.map(p => (
              <div key={p.productID} className="bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2 text-xs">
                <span className="text-[#F8FAFC] font-medium">{p.productName}</span>
                <span className={`ml-2 font-bold ${p.stockQuantity === 0 ? 'text-red-400' : 'text-amber-400'}`}>{p.stockQuantity} left</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="glass-card">
        <div className="flex border-b border-[#334155]">
          {[{ id: 'in', label: 'Stock In', icon: MdMoveToInbox }, { id: 'out', label: 'Stock Out', icon: MdOutbox }].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-all border-b-2 -mb-px ${
                activeTab === tab.id
                  ? 'text-accent border-accent'
                  : 'text-[#64748B] border-transparent hover:text-[#94A3B8]'
              }`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
        </div>
        {activeTab === 'in' ? (
          <>
            <DataTable columns={stockInColumns} data={stockIn} loading={loading} emptyMessage="No stock-in records found." />
            <Pagination pagination={paginationIn} onPageChange={setPageIn} />
          </>
        ) : (
          <>
            <DataTable columns={stockOutColumns} data={stockOut} loading={loading} emptyMessage="No stock-out records found." />
            <Pagination pagination={paginationOut} onPageChange={setPageOut} />
          </>
        )}
      </div>

      {/* Add Stock Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Stock In">
        <form onSubmit={handleAddStock} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Product</label>
            <select value={form.productID} onChange={e => setForm({...form, productID: e.target.value})} required className="input-field">
              <option value="">Select product</option>
              {products.map(p => <option key={p.productID} value={p.productID}>{p.productName} (Current stock: {p.stockQuantity})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Quantity to Add</label>
              <input type="number" min="1" value={form.quantityAdded} onChange={e => setForm({...form, quantityAdded: e.target.value})} required className="input-field" placeholder="0" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Date Received</label>
              <input type="date" value={form.dateReceived} onChange={e => setForm({...form, dateReceived: e.target.value})} required className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Supplier</label>
            <select value={form.supplierID} onChange={e => setForm({...form, supplierID: e.target.value})} className="input-field">
              <option value="">Select supplier (optional)</option>
              {suppliers.map(s => <option key={s.supplierID} value={s.supplierID}>{s.supplierName}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Notes</label>
            <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} className="input-field h-20 resize-none" placeholder="Optional notes..." />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
              {submitting ? 'Adding...' : 'Add Stock'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StockPage;

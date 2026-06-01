import React, { useState, useEffect, useCallback } from 'react';
import { MdAdd, MdEdit, MdDelete, MdWarning } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import SearchBar from '../components/common/SearchBar';
import Pagination from '../components/common/Pagination';

const CATEGORIES = ['Electronics', 'Household Goods', 'Office Supplies', 'Food & Beverages'];
const VAT = { 'Electronics': 18, 'Household Goods': 18, 'Office Supplies': 18, 'Food & Beverages': 0 };

const emptyForm = { productName: '', category: 'Electronics', unitPrice: '', stockQuantity: '', supplierID: '' };

const ProductsPage = () => {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const canEdit = ['Admin', 'Manager'].includes(user?.role);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/products', { params: { search, category, page, limit: 15 } });
      setProducts(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  }, [search, category, page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    api.get('/suppliers', { params: { limit: 100 } }).then(r => setSuppliers(r.data.data || [])).catch(() => {});
  }, []);

  const openAdd = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (item) => { setEditItem(item); setForm({ ...item, unitPrice: item.unitPrice, stockQuantity: item.stockQuantity }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        await api.put(`/products/${editItem.productID}`, form);
        toast.success('Product updated');
      } else {
        await api.post('/products', form);
        toast.success('Product created');
      }
      setShowModal(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const columns = [
    { key: 'productID', header: 'ID', render: r => <span className="font-mono text-xs text-accent">#{r.productID}</span> },
    { key: 'productName', header: 'Product Name', render: r => (
      <div>
        <div className="font-medium text-[#F8FAFC]">{r.productName}</div>
        <div className="text-xs text-[#64748B]">VAT: {VAT[r.category]}%</div>
      </div>
    )},
    { key: 'category', header: 'Category', render: r => (
      <span className="px-2 py-1 bg-accent/10 text-accent text-xs rounded-md border border-accent/20">{r.category}</span>
    )},
    { key: 'unitPrice', header: 'Unit Price', render: r => (
      <span className="font-mono text-sm text-[#F8FAFC]">RWF {Number(r.unitPrice).toLocaleString()}</span>
    )},
    { key: 'stockQuantity', header: 'Stock', render: r => (
      <div className="flex items-center gap-1.5">
        {r.stockQuantity <= 10 && <MdWarning size={14} className="text-amber-400 flex-shrink-0" />}
        <span className={`font-semibold ${r.stockQuantity === 0 ? 'text-red-400' : r.stockQuantity <= 10 ? 'text-amber-400' : 'text-emerald-400'}`}>
          {r.stockQuantity}
        </span>
      </div>
    )},
    { key: 'supplierName', header: 'Supplier', render: r => <span className="text-[#94A3B8] text-xs">{r.supplierName || '-'}</span> },
    ...(canEdit ? [{
      key: 'actions', header: 'Actions', render: r => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="p-1.5 text-accent hover:bg-accent/10 rounded-lg transition-colors">
            <MdEdit size={16} />
          </button>
          {user?.role === 'Admin' && (
            <button onClick={() => handleDelete(r.productID)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
              <MdDelete size={16} />
            </button>
          )}
        </div>
      )
    }] : [])
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="text-[#64748B] text-sm mt-1">Manage your product inventory</p>
        </div>
        {canEdit && (
          <button onClick={openAdd} className="btn-primary">
            <MdAdd size={18} /> Add Product
          </button>
        )}
      </div>

      <div className="glass-card">
        <div className="p-4 border-b border-[#334155]">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Search products...">
            <select
              value={category}
              onChange={e => { setCategory(e.target.value); setPage(1); }}
              className="input-field w-auto min-w-[180px]"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </SearchBar>
        </div>
        <DataTable columns={columns} data={products} loading={loading} emptyMessage="No products found." />
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Product' : 'Add Product'}>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Product Name</label>
            <input type="text" value={form.productName} onChange={e => setForm({...form, productName: e.target.value})} required className="input-field" placeholder="Enter product name" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Category</label>
              <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="input-field">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">VAT Rate</label>
              <input type="text" value={`${VAT[form.category]}%`} disabled className="input-field opacity-60 cursor-not-allowed" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Unit Price (RWF)</label>
              <input type="number" step="0.01" min="0" value={form.unitPrice} onChange={e => setForm({...form, unitPrice: e.target.value})} required className="input-field" placeholder="0.00" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Stock Quantity</label>
              <input type="number" min="0" value={form.stockQuantity} onChange={e => setForm({...form, stockQuantity: e.target.value})} className="input-field" placeholder="0" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Supplier</label>
            <select value={form.supplierID} onChange={e => setForm({...form, supplierID: e.target.value})} className="input-field">
              <option value="">Select supplier (optional)</option>
              {suppliers.map(s => <option key={s.supplierID} value={s.supplierID}>{s.supplierName}</option>)}
            </select>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
              {submitting ? 'Saving...' : editItem ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ProductsPage;

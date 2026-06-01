import React, { useState, useEffect, useCallback } from 'react';
import { MdAdd, MdEdit, MdDelete } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import SearchBar from '../components/common/SearchBar';
import Pagination from '../components/common/Pagination';

const emptyForm = { firstName: '', lastName: '', telephone: '', email: '', address: '', district: '' };

const CustomersPage = () => {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const canDelete = ['Admin', 'Manager'].includes(user?.role);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/customers', { params: { search, page, limit: 15 } });
      setItems(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load customers'); }
    finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const openAdd = () => { setEditItem(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (item) => { setEditItem(item); setForm(item); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        await api.put(`/customers/${editItem.customerID}`, form);
        toast.success('Customer updated');
      } else {
        await api.post('/customers', form);
        toast.success('Customer added');
      }
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Operation failed'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return;
    try {
      await api.delete(`/customers/${id}`);
      toast.success('Customer deleted');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const columns = [
    { key: 'customerID', header: 'ID', render: r => <span className="font-mono text-xs text-accent">#{r.customerID}</span> },
    { key: 'name', header: 'Name', render: r => <span className="font-medium text-[#F8FAFC]">{r.firstName} {r.lastName}</span> },
    { key: 'telephone', header: 'Phone', render: r => <span className="text-[#94A3B8]">{r.telephone || '-'}</span> },
    { key: 'email', header: 'Email', render: r => <span className="text-[#94A3B8] text-xs">{r.email || '-'}</span> },
    { key: 'district', header: 'District', render: r => <span className="text-[#94A3B8]">{r.district || '-'}</span> },
    {
      key: 'actions', header: 'Actions', render: r => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="p-1.5 text-accent hover:bg-accent/10 rounded-lg transition-colors"><MdEdit size={16} /></button>
          {canDelete && <button onClick={() => handleDelete(r.customerID)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><MdDelete size={16} /></button>}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Customers</h1>
          <p className="text-[#64748B] text-sm mt-1">Manage your customer records</p>
        </div>
        <button onClick={openAdd} className="btn-primary"><MdAdd size={18} /> Add Customer</button>
      </div>

      <div className="glass-card">
        <div className="p-4 border-b border-[#334155]">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Search customers..." />
        </div>
        <DataTable columns={columns} data={items} loading={loading} emptyMessage="No customers found." />
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Customer' : 'Add Customer'}>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">First Name</label>
              <input type="text" value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} required className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Last Name</label>
              <input type="text" value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} required className="input-field" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Phone</label>
              <input type="tel" value={form.telephone} onChange={e => setForm({...form, telephone: e.target.value})} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Email</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="input-field" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Address</label>
            <textarea value={form.address} onChange={e => setForm({...form, address: e.target.value})} className="input-field h-20 resize-none" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">District</label>
            <input type="text" value={form.district} onChange={e => setForm({...form, district: e.target.value})} className="input-field" />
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

export default CustomersPage;

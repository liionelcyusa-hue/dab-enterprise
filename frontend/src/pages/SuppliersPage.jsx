import React, { useState, useEffect, useCallback } from 'react';
import { MdAdd, MdEdit, MdDelete } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import SearchBar from '../components/common/SearchBar';
import Pagination from '../components/common/Pagination';

const emptyForm = { supplierName: '', contactPerson: '', telephone: '', email: '', district: '' };

const SuppliersPage = () => {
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

  const canEdit = ['Admin', 'Manager'].includes(user?.role);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/suppliers', { params: { search, page, limit: 15 } });
      setItems(res.data.data);
      setPagination(res.data.pagination);
    } catch { toast.error('Failed to load suppliers'); }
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
        await api.put(`/suppliers/${editItem.supplierID}`, form);
        toast.success('Supplier updated');
      } else {
        await api.post('/suppliers', form);
        toast.success('Supplier added');
      }
      setShowModal(false);
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Operation failed'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this supplier?')) return;
    try {
      await api.delete(`/suppliers/${id}`);
      toast.success('Supplier deleted');
      fetch();
    } catch (err) { toast.error(err.response?.data?.message || 'Delete failed'); }
  };

  const columns = [
    { key: 'supplierID', header: 'ID', render: r => <span className="font-mono text-xs text-accent">#{r.supplierID}</span> },
    { key: 'supplierName', header: 'Supplier Name', render: r => <span className="font-medium text-[#F8FAFC]">{r.supplierName}</span> },
    { key: 'contactPerson', header: 'Contact', render: r => <span className="text-[#94A3B8]">{r.contactPerson || '-'}</span> },
    { key: 'telephone', header: 'Phone', render: r => <span className="text-[#94A3B8]">{r.telephone || '-'}</span> },
    { key: 'email', header: 'Email', render: r => <span className="text-[#94A3B8] text-xs">{r.email || '-'}</span> },
    { key: 'district', header: 'District', render: r => <span className="text-[#94A3B8]">{r.district || '-'}</span> },
    ...(canEdit ? [{
      key: 'actions', header: 'Actions', render: r => (
        <div className="flex gap-2">
          <button onClick={() => openEdit(r)} className="p-1.5 text-accent hover:bg-accent/10 rounded-lg transition-colors"><MdEdit size={16} /></button>
          {user?.role === 'Admin' && <button onClick={() => handleDelete(r.supplierID)} className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"><MdDelete size={16} /></button>}
        </div>
      )
    }] : [])
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Suppliers</h1>
          <p className="text-[#64748B] text-sm mt-1">Manage your supplier network</p>
        </div>
        {canEdit && <button onClick={openAdd} className="btn-primary"><MdAdd size={18} /> Add Supplier</button>}
      </div>

      <div className="glass-card">
        <div className="p-4 border-b border-[#334155]">
          <SearchBar value={search} onChange={v => { setSearch(v); setPage(1); }} placeholder="Search suppliers..." />
        </div>
        <DataTable columns={columns} data={items} loading={loading} emptyMessage="No suppliers found." />
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editItem ? 'Edit Supplier' : 'Add Supplier'}>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Supplier Name</label>
            <input type="text" value={form.supplierName} onChange={e => setForm({...form, supplierName: e.target.value})} required className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Contact Person</label>
            <input type="text" value={form.contactPerson} onChange={e => setForm({...form, contactPerson: e.target.value})} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Telephone</label>
              <input type="tel" value={form.telephone} onChange={e => setForm({...form, telephone: e.target.value})} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Email</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="input-field" />
            </div>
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

export default SuppliersPage;

import React, { useState, useEffect } from 'react';
import { MdAdd, MdSupervisorAccount } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';

const emptyForm = { username: '', password: '', role: 'Sales Staff', fullName: '', email: '' };

const ROLES = ['Admin', 'Manager', 'Sales Staff'];

const roleColors = {
  Admin: 'bg-red-500/20 text-red-400 border-red-500/30',
  Manager: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Sales Staff': 'bg-accent/20 text-accent border-accent/30',
};

const UsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data.data);
    } catch { toast.error('Failed to load users'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/auth/users', form);
      toast.success('User created successfully');
      setShowModal(false);
      setForm(emptyForm);
      fetchUsers();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to create user'); }
    finally { setSubmitting(false); }
  };

  const columns = [
    { key: 'userID', header: 'ID', render: r => <span className="font-mono text-xs text-accent">#{r.userID}</span> },
    { key: 'fullName', header: 'Full Name', render: r => <span className="font-medium text-[#F8FAFC]">{r.fullName}</span> },
    { key: 'username', header: 'Username', render: r => <span className="font-mono text-xs text-[#94A3B8]">{r.username}</span> },
    { key: 'email', header: 'Email', render: r => <span className="text-[#94A3B8] text-xs">{r.email || '-'}</span> },
    { key: 'role', header: 'Role', render: r => <span className={`status-badge border ${roleColors[r.role]}`}>{r.role}</span> },
    { key: 'createdAt', header: 'Created', render: r => <span className="text-[#64748B] text-xs">{new Date(r.createdAt).toLocaleDateString()}</span> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="text-[#64748B] text-sm mt-1">Manage system users and access roles</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary"><MdAdd size={18} /> Add User</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {ROLES.map(role => (
          <div key={role} className="glass-card p-4 flex items-center gap-4">
            <div className={`p-3 rounded-xl border ${roleColors[role]} bg-current/10`}>
              <MdSupervisorAccount size={20} className={roleColors[role].split(' ')[1]} />
            </div>
            <div>
              <div className="text-[#F8FAFC] font-semibold text-sm">{role}</div>
              <div className="text-[#64748B] text-xs">{users.filter(u => u.role === role).length} users</div>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <DataTable columns={columns} data={users} loading={loading} emptyMessage="No users found." />
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create New User">
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Full Name</label>
            <input type="text" value={form.fullName} onChange={e => setForm({...form, fullName: e.target.value})} required className="input-field" placeholder="Enter full name" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Username</label>
              <input type="text" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required className="input-field" placeholder="username" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Role</label>
              <select value={form.role} onChange={e => setForm({...form, role: e.target.value})} className="input-field">
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Email</label>
            <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="input-field" placeholder="email@example.com" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Password</label>
            <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required minLength={6} className="input-field" placeholder="Min 6 characters" />
          </div>

          <div className="bg-[#0F172A] border border-[#334155] rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-[#64748B] uppercase tracking-wider mb-3">Role Permissions</div>
            {[
              { role: 'Admin', perms: 'Full access - all modules including user management and deletion' },
              { role: 'Manager', perms: 'Create/edit products, customers, suppliers, stock, sales, and reports' },
              { role: 'Sales Staff', perms: 'Create sales orders, view customers, products, and stock data' },
            ].map(({ role, perms }) => (
              <div key={role} className={`flex items-start gap-2 text-xs ${form.role === role ? 'opacity-100' : 'opacity-40'}`}>
                <span className={`status-badge border ${roleColors[role]} flex-shrink-0 mt-0.5`}>{role}</span>
                <span className="text-[#94A3B8]">{perms}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default UsersPage;

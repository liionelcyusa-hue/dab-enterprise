import React, { useEffect, useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  MdInventory, MdPeople, MdLocalShipping, MdShoppingCart,
  MdTrendingUp, MdMoveToInbox, MdOutbox, MdWarning,
} from 'react-icons/md';
import api from '../api/axios';
import StatCard from '../components/common/StatCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-RW', { style: 'currency', currency: 'RWF', maximumFractionDigits: 0 }).format(value);

const formatMonth = (m) => {
  if (!m) return '';
  const [y, mo] = m.split('-');
  return new Date(y, mo - 1).toLocaleString('en', { month: 'short', year: '2-digit' });
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1E293B] border border-[#334155] rounded-lg p-3 shadow-xl text-xs">
        <p className="text-[#94A3B8] mb-2 font-medium">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-semibold">
            {p.name}: {p.name === 'Revenue' ? formatCurrency(p.value) : p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const DashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard');
        setStats(res.data.data);
      } catch {
        // handled silently
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner />;

  const monthlyChartData = stats?.monthlyData?.map(m => ({
    month: formatMonth(m.month),
    Revenue: parseFloat(m.revenue || 0),
    Orders: parseInt(m.orderCount || 0),
  })) || [];

  const months = [...new Set([
    ...(stats?.stockInMonthly?.map(m => m.month) || []),
    ...(stats?.stockOutMonthly?.map(m => m.month) || []),
  ])].sort();

  const stockChartData = months.map(m => ({
    month: formatMonth(m),
    'Stock In': stats?.stockInMonthly?.find(s => s.month === m)?.total || 0,
    'Stock Out': stats?.stockOutMonthly?.find(s => s.month === m)?.total || 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="text-[#64748B] text-sm mt-1">Business overview and analytics</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Products"
          value={stats?.totalProducts || 0}
          icon={MdInventory}
          color="accent"
        />
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers || 0}
          icon={MdPeople}
          color="green"
        />
        <StatCard
          title="Total Suppliers"
          value={stats?.totalSuppliers || 0}
          icon={MdLocalShipping}
          color="purple"
        />
        <StatCard
          title="Total Orders"
          value={stats?.totalOrders || 0}
          icon={MdShoppingCart}
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <StatCard
          title="Monthly Revenue"
          value={formatCurrency(stats?.monthlyRevenue || 0)}
          icon={MdTrendingUp}
          color="green"
          subtitle="Current month"
        />
        <StatCard
          title="Stock In (Month)"
          value={stats?.monthlyStockIn || 0}
          icon={MdMoveToInbox}
          color="accent"
          subtitle="Units received"
        />
        <StatCard
          title="Stock Out (Month)"
          value={stats?.monthlyStockOut || 0}
          icon={MdOutbox}
          color="amber"
          subtitle="Units dispatched"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h3 className="text-[#F8FAFC] font-semibold text-sm mb-4">Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={monthlyChartData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" stroke="#64748B" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748B" tick={{ fontSize: 11 }} tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="Revenue" stroke="#38BDF8" fill="url(#revGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="glass-card p-5">
          <h3 className="text-[#F8FAFC] font-semibold text-sm mb-4">Stock Movement</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={stockChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="month" stroke="#64748B" tick={{ fontSize: 11 }} />
              <YAxis stroke="#64748B" tick={{ fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '11px', color: '#94A3B8' }} />
              <Bar dataKey="Stock In" fill="#38BDF8" radius={[3, 3, 0, 0]} />
              <Bar dataKey="Stock Out" fill="#0EA5E9" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Low Stock Alerts & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-[#334155]">
            <MdWarning className="text-amber-400" size={18} />
            <h3 className="text-[#F8FAFC] font-semibold text-sm">Low Stock Alerts</h3>
            {stats?.lowStockAlerts?.length > 0 && (
              <span className="ml-auto bg-amber-500/20 text-amber-400 text-xs px-2 py-0.5 rounded-full border border-amber-500/30">
                {stats.lowStockAlerts.length} items
              </span>
            )}
          </div>
          <div className="p-4 space-y-2 max-h-64 overflow-y-auto">
            {stats?.lowStockAlerts?.length === 0 ? (
              <p className="text-[#64748B] text-sm text-center py-6">No low stock alerts</p>
            ) : (
              stats?.lowStockAlerts?.map(p => (
                <div key={p.productID} className="flex items-center justify-between py-2 border-b border-[#334155]/50">
                  <div>
                    <div className="text-[#F8FAFC] text-sm font-medium">{p.productName}</div>
                    <div className="text-[#64748B] text-xs">{p.category}</div>
                  </div>
                  <span className={`status-badge ${p.stockQuantity === 0 ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                    {p.stockQuantity} left
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="glass-card">
          <div className="px-5 py-4 border-b border-[#334155]">
            <h3 className="text-[#F8FAFC] font-semibold text-sm">Recent Orders</h3>
          </div>
          <div className="p-4 space-y-2 max-h-64 overflow-y-auto">
            {stats?.recentOrders?.length === 0 ? (
              <p className="text-[#64748B] text-sm text-center py-6">No recent orders</p>
            ) : (
              stats?.recentOrders?.map(o => (
                <div key={o.orderID} className="flex items-center justify-between py-2 border-b border-[#334155]/50">
                  <div>
                    <div className="text-[#F8FAFC] text-sm font-medium">
                      Order #{o.orderID} - {o.firstName} {o.lastName}
                    </div>
                    <div className="text-[#64748B] text-xs">{o.orderDate}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-accent text-xs font-semibold">{formatCurrency(o.totalAmount)}</div>
                    <span className={`status-badge text-xs ${
                      o.status === 'Delivered' ? 'bg-emerald-500/20 text-emerald-400' :
                      o.status === 'Confirmed' ? 'bg-accent/20 text-accent' :
                      o.status === 'Cancelled' ? 'bg-red-500/20 text-red-400' :
                      'bg-amber-500/20 text-amber-400'
                    }`}>{o.status}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

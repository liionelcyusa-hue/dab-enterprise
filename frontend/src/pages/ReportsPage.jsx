import React, { useState } from 'react';
import { MdDownload, MdAssessment } from 'react-icons/md';
import toast from 'react-hot-toast';
import api from '../api/axios';

const REPORTS = [
  { key: 'sales', label: 'Monthly Sales Report', description: 'All sales orders with customer details and totals', endpoint: '/reports/sales' },
  { key: 'revenue', label: 'Monthly Revenue Report', description: 'Daily revenue breakdown with VAT summaries', endpoint: '/reports/revenue' },
  { key: 'inventory', label: 'Inventory Summary Report', description: 'Complete product inventory with stock levels', endpoint: '/reports/inventory' },
  { key: 'stock-in', label: 'Stock In Report', description: 'All stock received from suppliers', endpoint: '/reports/stock-in' },
  { key: 'stock-out', label: 'Stock Out Report', description: 'All stock dispatched via sales orders', endpoint: '/reports/stock-out' },
  { key: 'customers', label: 'Customer Purchase Report', description: 'Customer purchase history and spending', endpoint: '/reports/customers' },
  { key: 'suppliers', label: 'Supplier Delivery Report', description: 'Supplier delivery records and quantities', endpoint: '/reports/suppliers' },
];

const months = [
  { value: '01', label: 'January' }, { value: '02', label: 'February' },
  { value: '03', label: 'March' }, { value: '04', label: 'April' },
  { value: '05', label: 'May' }, { value: '06', label: 'June' },
  { value: '07', label: 'July' }, { value: '08', label: 'August' },
  { value: '09', label: 'September' }, { value: '10', label: 'October' },
  { value: '11', label: 'November' }, { value: '12', label: 'December' },
];

const ReportsPage = () => {
  const currentDate = new Date();
  const [month, setMonth] = useState(String(currentDate.getMonth() + 1).padStart(2, '0'));
  const [year, setYear] = useState(String(currentDate.getFullYear()));
  const [downloading, setDownloading] = useState({});

  const years = Array.from({ length: 5 }, (_, i) => String(currentDate.getFullYear() - i));

  const downloadReport = async (report) => {
    setDownloading(d => ({ ...d, [report.key]: true }));
    try {
      const params = report.key !== 'inventory' ? { month, year } : {};
      const res = await api.get(report.endpoint, { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      const periodStr = report.key !== 'inventory' ? `_${year}-${month}` : `_${year}-${month}`;
      link.setAttribute('download', `${report.key}_report${periodStr}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`${report.label} downloaded`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Download failed');
    } finally {
      setDownloading(d => ({ ...d, [report.key]: false }));
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Reports</h1>
        <p className="text-[#64748B] text-sm mt-1">Generate and download monthly CSV reports</p>
      </div>

      {/* Period Selector */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <MdAssessment className="text-accent" size={18} />
          <h3 className="text-[#F8FAFC] font-semibold text-sm">Report Period</h3>
        </div>
        <div className="flex gap-4 flex-wrap">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Month</label>
            <select value={month} onChange={e => setMonth(e.target.value)} className="input-field w-48">
              {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] uppercase tracking-wider mb-2">Year</label>
            <select value={year} onChange={e => setYear(e.target.value)} className="input-field w-32">
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Report Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORTS.map(report => (
          <div key={report.key} className="glass-card p-5 hover:border-accent/30 transition-all duration-200 group">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-[#F8FAFC] font-semibold text-sm mb-1 group-hover:text-accent transition-colors">
                  {report.label}
                </h3>
                <p className="text-[#64748B] text-xs leading-relaxed">{report.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs bg-accent/10 text-accent border border-accent/20 px-2 py-0.5 rounded-md">CSV</span>
                  <span className="text-xs text-[#475569]">
                    {report.key !== 'inventory' ? `${months.find(m => m.value === month)?.label} ${year}` : 'All Time'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => downloadReport(report)}
                disabled={downloading[report.key]}
                className="flex items-center gap-2 bg-accent/10 hover:bg-accent/20 text-accent border border-accent/20 px-4 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex-shrink-0"
              >
                {downloading[report.key] ? (
                  <div className="w-4 h-4 border-2 border-accent/30 border-t-accent rounded-full animate-spin"></div>
                ) : (
                  <MdDownload size={16} />
                )}
                {downloading[report.key] ? 'Generating...' : 'Download'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card p-5 bg-accent/5 border-accent/20">
        <div className="flex gap-3">
          <MdAssessment className="text-accent flex-shrink-0 mt-0.5" size={18} />
          <div>
            <h4 className="text-[#F8FAFC] font-semibold text-sm mb-1">About CSV Reports</h4>
            <p className="text-[#64748B] text-xs leading-relaxed">
              All reports are generated dynamically from the live database and saved to the server reports folder.
              CSV files can be opened in Microsoft Excel, Google Sheets, or any spreadsheet application.
              The inventory report includes all-time data while other reports are filtered by the selected month and year.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;

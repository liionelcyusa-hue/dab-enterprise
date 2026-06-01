import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  MdDashboard, MdInventory, MdPeople, MdLocalShipping,
  MdShoppingCart, MdWarehouse, MdAssessment, MdSupervisorAccount,
  MdChevronLeft, MdChevronRight,
} from 'react-icons/md';

const navItems = [
  { path: '/', label: 'Dashboard', icon: MdDashboard, exact: true },
  { path: '/products', label: 'Products', icon: MdInventory },
  { path: '/customers', label: 'Customers', icon: MdPeople },
  { path: '/suppliers', label: 'Suppliers', icon: MdLocalShipping },
  { path: '/sales', label: 'Sales Orders', icon: MdShoppingCart },
  { path: '/stock', label: 'Stock Management', icon: MdWarehouse },
  { path: '/reports', label: 'Reports', icon: MdAssessment, roles: ['Admin', 'Manager'] },
  { path: '/users', label: 'User Management', icon: MdSupervisorAccount, roles: ['Admin'] },
];

const Sidebar = ({ isOpen, onToggle }) => {
  const { user } = useAuth();
  const location = useLocation();

  const filteredNav = navItems.filter(item =>
    !item.roles || item.roles.includes(user?.role)
  );

  const isActive = (path, exact) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
  };

  return (
    <div
      className={`flex flex-col bg-[#1E293B] border-r border-[#334155] transition-all duration-300 ease-in-out flex-shrink-0 ${
        isOpen ? 'w-64' : 'w-16'
      }`}
    >
      {/* Logo */}
      <div className="flex items-center h-16 px-4 border-b border-[#334155] gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center flex-shrink-0">
          <span className="text-[#0F172A] font-black text-xs">DAB</span>
        </div>
        {isOpen && (
          <div className="overflow-hidden">
            <div className="text-[#F8FAFC] font-bold text-sm leading-tight whitespace-nowrap">DAB Enterprise</div>
            <div className="text-[#64748B] text-xs whitespace-nowrap">Business System</div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto overflow-x-hidden">
        {isOpen && (
          <div className="section-label">Main Navigation</div>
        )}
        {filteredNav.map(({ path, label, icon: Icon, exact }) => (
          <NavLink
            key={path}
            to={path}
            className={
              isActive(path, exact)
                ? `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-accent/20 text-accent ${isOpen ? 'border-l-2 border-accent' : 'justify-center'}`
                : `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#253447] transition-all duration-200 ${!isOpen && 'justify-center'}`
            }
            title={!isOpen ? label : ''}
          >
            <Icon size={20} className="flex-shrink-0" />
            {isOpen && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      {isOpen && (
        <div className="p-4 border-t border-[#334155]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center flex-shrink-0">
              <span className="text-accent text-xs font-bold">
                {user?.fullName?.charAt(0) || 'U'}
              </span>
            </div>
            <div className="overflow-hidden">
              <div className="text-[#F8FAFC] text-xs font-semibold truncate">{user?.fullName}</div>
              <div className="text-[#64748B] text-xs truncate">{user?.role}</div>
            </div>
          </div>
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="flex items-center justify-center h-10 border-t border-[#334155] text-[#64748B] hover:text-accent hover:bg-[#253447] transition-all duration-200"
      >
        {isOpen ? <MdChevronLeft size={20} /> : <MdChevronRight size={20} />}
      </button>
    </div>
  );
};

export default Sidebar;

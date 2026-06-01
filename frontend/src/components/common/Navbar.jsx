import React from 'react';
import { MdMenu, MdNotifications, MdLogout, MdPerson } from 'react-icons/md';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const Navbar = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'Admin': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'Manager': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      default: return 'bg-accent/20 text-accent border-accent/30';
    }
  };

  return (
    <header className="h-16 bg-[#1E293B] border-b border-[#334155] flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="text-[#94A3B8] hover:text-[#F8FAFC] transition-colors p-1 rounded-lg hover:bg-[#253447]"
        >
          <MdMenu size={22} />
        </button>
        <div>
          <div className="text-[#F8FAFC] font-semibold text-sm">DAB Enterprise Ltd</div>
          <div className="text-[#64748B] text-xs">Business Management System</div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="relative text-[#94A3B8] hover:text-[#F8FAFC] transition-colors p-2 rounded-lg hover:bg-[#253447]">
          <MdNotifications size={20} />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full"></span>
        </button>

        <div className="flex items-center gap-3 pl-3 border-l border-[#334155]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-accent/20 border border-accent/30 flex items-center justify-center">
              <MdPerson size={18} className="text-accent" />
            </div>
            <div className="hidden sm:block">
              <div className="text-[#F8FAFC] text-xs font-medium">{user?.fullName}</div>
              <span className={`text-xs px-2 py-0.5 rounded-full border ${getRoleBadgeColor(user?.role)}`}>
                {user?.role}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-[#94A3B8] hover:text-red-400 transition-colors px-3 py-2 rounded-lg hover:bg-red-500/10 text-sm font-medium"
          >
            <MdLogout size={18} />
            <span className="hidden sm:block">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

import React from 'react';

const StatCard = ({ title, value, icon: Icon, color = 'accent', trend, subtitle }) => {
  const colors = {
    accent: 'from-accent/20 to-accent/5 border-accent/20 text-accent',
    green: 'from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-400',
    amber: 'from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-400',
    red: 'from-red-500/20 to-red-500/5 border-red-500/20 text-red-400',
    purple: 'from-purple-500/20 to-purple-500/5 border-purple-500/20 text-purple-400',
  };

  return (
    <div className={`glass-card p-5 bg-gradient-to-br ${colors[color]} hover:scale-[1.02] transition-all duration-200 cursor-default`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="text-[#94A3B8] text-xs font-semibold uppercase tracking-wider mb-2">{title}</div>
          <div className="text-[#F8FAFC] text-2xl font-bold tracking-tight mb-1">{value}</div>
          {subtitle && <div className="text-[#64748B] text-xs">{subtitle}</div>}
          {trend !== undefined && (
            <div className={`text-xs font-medium mt-1 ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {trend >= 0 ? '+' : ''}{trend}% from last month
            </div>
          )}
        </div>
        {Icon && (
          <div className={`p-3 rounded-xl bg-gradient-to-br ${colors[color]} border`}>
            <Icon size={22} />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;

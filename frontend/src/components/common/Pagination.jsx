import React from 'react';
import { MdChevronLeft, MdChevronRight } from 'react-icons/md';

const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.totalPages <= 1) return null;

  const { page, totalPages, total, limit } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-[#334155]">
      <div className="text-sm text-[#64748B]">
        Showing <span className="text-[#F8FAFC] font-medium">{start}</span> to{' '}
        <span className="text-[#F8FAFC] font-medium">{end}</span> of{' '}
        <span className="text-[#F8FAFC] font-medium">{total}</span> results
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#253447] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <MdChevronLeft size={18} />
        </button>
        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
          let pageNum;
          if (totalPages <= 5) {
            pageNum = i + 1;
          } else if (page <= 3) {
            pageNum = i + 1;
          } else if (page >= totalPages - 2) {
            pageNum = totalPages - 4 + i;
          } else {
            pageNum = page - 2 + i;
          }
          return (
            <button
              key={pageNum}
              onClick={() => onPageChange(pageNum)}
              className={`w-8 h-8 rounded-lg text-sm font-medium transition-all ${
                pageNum === page
                  ? 'bg-accent text-[#0F172A]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#253447]'
              }`}
            >
              {pageNum}
            </button>
          );
        })}
        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#F8FAFC] hover:bg-[#253447] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <MdChevronRight size={18} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;

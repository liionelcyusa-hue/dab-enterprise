import React from 'react';
import LoadingSpinner from './LoadingSpinner';

const DataTable = ({ columns, data, loading, emptyMessage = 'No data found.' }) => {
  if (loading) return <LoadingSpinner />;

  return (
    <div className="overflow-x-auto rounded-xl border border-[#334155]">
      <table className="w-full">
        <thead>
          <tr className="bg-[#253447] border-b border-[#334155]">
            {columns.map((col) => (
              <th key={col.key} className="table-header whitespace-nowrap">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="text-center py-12 text-[#64748B] text-sm"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row, i) => (
              <tr
                key={row.id || i}
                className="border-b border-[#334155]/50 hover:bg-[#253447]/50 transition-colors duration-150"
              >
                {columns.map((col) => (
                  <td key={col.key} className="table-cell">
                    {col.render ? col.render(row) : row[col.key] ?? '-'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};

export default DataTable;

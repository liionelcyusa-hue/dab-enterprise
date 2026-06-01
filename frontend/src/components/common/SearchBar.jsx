import React from 'react';
import { MdSearch } from 'react-icons/md';

const SearchBar = ({ value, onChange, placeholder = 'Search...', children }) => {
  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" size={18} />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="input-field pl-9"
        />
      </div>
      {children}
    </div>
  );
};

export default SearchBar;

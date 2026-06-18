import { Search } from 'lucide-react';
import type { ReactNode } from 'react';

interface FilterBarProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
}

export const FilterBar = ({
  search,
  onSearchChange,
  searchPlaceholder = 'Search...',
  children,
}: FilterBarProps) => (
  <div className="flex flex-wrap items-center gap-3">
    {onSearchChange !== undefined && (
      <div className="relative min-w-[220px] flex-1">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="input-field pl-10"
        />
      </div>
    )}
    {children}
  </div>
);

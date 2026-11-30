import { ArrowUpDown, Loader2, Search, Star, X } from 'lucide-react';

export interface FilterTabOption {
  value: string;
  label: string;
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface ExtraFilterSelectConfig {
  ariaLabel: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
}

export interface PublicFilterToolbarProps {
  tabsAriaLabel: string;
  tabs: FilterTabOption[];
  activeTab: string;
  onTabChange: (value: string) => void;
  featuredToggle?: {
    active: boolean;
    onToggle: () => void;
    label?: string;
  };
  searchValue: string;
  searchPlaceholder: string;
  searchAriaLabel: string;
  clearSearchAriaLabel?: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  isSearching?: boolean;
  extraSelects?: ExtraFilterSelectConfig[];
  sort?: {
    ariaLabel: string;
    value: string;
    options: SelectOption[];
    onChange: (value: string) => void;
  };
  showReset?: boolean;
  onReset?: () => void;
  className?: string;
}

/**
 * Shared public filter, featured toggle, search, and sort toolbar used uniformly
 * across Videos, Gallery, Blogs, Study Resources, Testimonials, and Upcoming Batches.
 */
export function PublicFilterToolbar({
  tabsAriaLabel,
  tabs,
  activeTab,
  onTabChange,
  featuredToggle,
  searchValue,
  searchPlaceholder,
  searchAriaLabel,
  clearSearchAriaLabel = 'Clear search query',
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  isSearching = false,
  extraSelects = [],
  sort,
  showReset = false,
  onReset,
  className = '',
}: PublicFilterToolbarProps) {
  return (
    <div
      className={`rounded-[22px] border border-black/8 dark:border-white/10 bg-[#F5F5F5] dark:bg-[#2C2C2D] p-4 sm:p-5 ${className}`}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label={tabsAriaLabel} className="contents">
            {tabs.map((tab) => {
              const isSelected =
                activeTab.trim().toLowerCase() === tab.value.trim().toLowerCase();
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onTabChange(tab.value)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#5E67E6] dark:bg-[#D0FF71] text-white dark:text-[#1A1A1B] shadow-sm'
                      : 'bg-white dark:bg-[#1E1E20] text-[#303030] dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {featuredToggle && (
            <button
              type="button"
              onClick={featuredToggle.onToggle}
              aria-pressed={featuredToggle.active}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-all cursor-pointer ${
                featuredToggle.active
                  ? 'bg-[#5E67E6] dark:bg-[#D0FF71] text-white dark:text-[#1A1A1B] shadow-sm'
                  : 'bg-white dark:bg-[#1E1E20] text-[#303030] dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/10'
              }`}
            >
              <Star
                className={`h-3.5 w-3.5 ${
                  featuredToggle.active ? 'fill-current' : ''
                }`}
                aria-hidden="true"
              />
              <span>{featuredToggle.label ?? 'Featured'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[210px] flex-1 sm:flex-initial sm:w-64">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C5C5C] dark:text-white/50"
              aria-hidden="true"
            />
            <input
              type="text"
              maxLength={120}
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onSearchSubmit();
                }
              }}
              placeholder={searchPlaceholder}
              aria-label={searchAriaLabel}
              className="w-full rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#1E1E20] py-2 pl-9 pr-12 text-[13.5px] text-[#303030] dark:text-white placeholder:text-[#5C5C5C]/70 dark:placeholder:text-white/45 focus:outline-none focus:ring-2 focus:ring-[#5E67E6] dark:focus:ring-[#D0FF71]"
            />
            <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
              {isSearching && (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-[#5E67E6] dark:text-[#D0FF71]"
                  aria-hidden="true"
                />
              )}
              {searchValue && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  aria-label={clearSearchAriaLabel}
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[#5C5C5C] hover:text-[#303030] dark:text-white/60 dark:hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {extraSelects.map((selectCfg) => (
            <select
              key={selectCfg.ariaLabel}
              aria-label={selectCfg.ariaLabel}
              value={selectCfg.value}
              onChange={(e) => selectCfg.onChange(e.target.value)}
              className="rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#1E1E20] px-3.5 py-2 text-[13px] font-medium text-[#303030] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5E67E6] dark:focus:ring-[#D0FF71] cursor-pointer"
            >
              {selectCfg.options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ))}

          {sort && (
            <div className="relative flex items-center">
              <ArrowUpDown
                className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#5C5C5C] dark:text-white/50"
                aria-hidden="true"
              />
              <select
                aria-label={sort.ariaLabel}
                value={sort.value}
                onChange={(e) => sort.onChange(e.target.value)}
                className="rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#1E1E20] py-2 pl-8 pr-3.5 text-[13px] font-medium text-[#303030] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#5E67E6] dark:focus:ring-[#D0FF71] cursor-pointer"
              >
                {sort.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {showReset && onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-full border border-black/12 dark:border-white/15 bg-white/80 dark:bg-[#1E1E20]/80 px-3.5 py-2 text-[12.5px] font-semibold text-[#5C5C5C] dark:text-white/80 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

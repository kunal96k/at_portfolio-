import { Star } from 'lucide-react';

export interface FeaturedBadgeProps {
  label?: string;
  className?: string;
}

/**
 * Unified Featured badge rendered identically across all cards, detail headers,
 * and modals (Videos, Gallery, Blogs, Testimonials, Upcoming Batches).
 */
export function FeaturedBadge({
  label = 'Featured',
  className = '',
}: FeaturedBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-[#5E67E6] dark:bg-[#D0FF71] px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-white dark:text-[#1A1A1B] shadow-sm ${className}`}
    >
      <Star className="h-3 w-3 shrink-0 fill-current" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

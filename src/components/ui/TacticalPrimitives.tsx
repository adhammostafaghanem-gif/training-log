import React from 'react';
import { LucideIcon } from 'lucide-react';

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-5 border-b border-[#2A332A]">
    <div className="min-w-0">
      <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#E5E8DF] text-balance">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm text-[#858D80] leading-relaxed max-w-2xl">{subtitle}</p>
      )}
    </div>
    {action && <div className="flex items-center gap-2.5 shrink-0">{action}</div>}
  </div>
);

export const TacticalCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <section
    className={`bg-[#202920] border border-[#2D382D] rounded-lg p-4 sm:p-5 ${className}`}
  >
    {children}
  </section>
);

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  detail?: string;
  tone?: 'default' | 'success' | 'warning' | 'danger' | 'sand';
  icon?: LucideIcon;
}> = ({ label, value, detail, tone = 'default', icon: Icon }) => {
  const valueColor =
    tone === 'success'
      ? 'text-[#8CA477]'
      : tone === 'warning'
        ? 'text-[#C2A36B]'
        : tone === 'danger'
          ? 'text-[#B96D63]'
          : tone === 'sand'
            ? 'text-[#C2B28A]'
            : 'text-[#E5E8DF]';

  return (
    <div className="bg-[#202920] border border-[#2D382D] rounded-lg p-4 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#858D80] tracking-wide">{label}</span>
        {Icon && <Icon className="w-4 h-4 text-[#A3B18A] shrink-0" aria-hidden="true" />}
      </div>
      <div className={`font-mono-tabular text-2xl sm:text-3xl font-semibold ${valueColor}`}>
        {value}
      </div>
      {detail && <div className="text-xs text-[#858D80] truncate">{detail}</div>}
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="bg-[#1B211C] border border-dashed border-[#344034] rounded-lg p-8 text-center flex flex-col items-center justify-center gap-3">
    <div className="w-11 h-11 rounded-lg bg-[#202920] border border-[#2D382D] flex items-center justify-center text-[#A3B18A]">
      <Icon className="w-5 h-5" aria-hidden="true" />
    </div>
    <div className="max-w-md">
      <h3 className="text-sm font-semibold text-[#E5E8DF]">{title}</h3>
      <p className="mt-1 text-xs sm:text-sm text-[#858D80] leading-relaxed">{description}</p>
    </div>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 min-h-[44px] px-4 py-2 rounded-md bg-[#687653] hover:bg-[#778760] text-[#E5E8DF] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const PrimaryButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }
> = ({ variant = 'primary', className = '', children, ...props }) => {
  const styles =
    variant === 'danger'
      ? 'bg-[#B96D63]/20 hover:bg-[#B96D63]/30 text-[#E5E8DF] border border-[#B96D63]/60'
      : variant === 'secondary'
        ? 'bg-[#1B211C] hover:bg-[#263026] text-[#E5E8DF] border border-[#344034]'
        : 'bg-[#687653] hover:bg-[#778760] text-[#E5E8DF] border border-[#7E8E66]';

  return (
    <button
      {...props}
      className={`min-h-[40px] sm:min-h-[40px] px-4 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A3B18A] ${styles} ${className}`}
    >
      {children}
    </button>
  );
};

export const FieldLabel: React.FC<{ htmlFor?: string; children: React.ReactNode }> = ({
  htmlFor,
  children,
}) => (
  <label
    htmlFor={htmlFor}
    className="block text-xs font-medium text-[#A3B18A] mb-1.5 tracking-wide"
  >
    {children}
  </label>
);

export const inputClassName =
  'w-full min-h-[42px] px-3 py-2 rounded-md bg-[#111512] border border-[#2F3A2F] text-sm text-[#E5E8DF] placeholder-[#858D80]/70 focus:outline-none focus:border-[#A3B18A] transition-colors';

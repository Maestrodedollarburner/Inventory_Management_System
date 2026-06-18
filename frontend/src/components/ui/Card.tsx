import clsx from 'clsx';
import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: boolean;
}

export const Card = ({ children, className, hover, padding = true }: CardProps) => (
  <motion.div
    whileHover={hover ? { y: -3, transition: { duration: 0.2 } } : undefined}
    className={clsx('glass-card', padding && 'p-6', className)}
  >
    {children}
  </motion.div>
);

const statGradients = {
  primary: 'from-violet-500 to-indigo-600 shadow-violet-500/25',
  green: 'from-emerald-500 to-teal-600 shadow-emerald-500/25',
  amber: 'from-amber-500 to-orange-500 shadow-amber-500/25',
  red: 'from-rose-500 to-red-600 shadow-red-500/25',
  blue: 'from-blue-500 to-cyan-500 shadow-blue-500/25',
};

const statAccents = {
  primary: 'text-violet-600 dark:text-violet-400',
  green: 'text-emerald-600 dark:text-emerald-400',
  amber: 'text-amber-600 dark:text-amber-400',
  red: 'text-rose-600 dark:text-rose-400',
  blue: 'text-blue-600 dark:text-blue-400',
};

export const StatCard = ({
  title,
  value,
  icon,
  trend,
  color = 'primary',
}: {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  color?: 'primary' | 'green' | 'amber' | 'red' | 'blue';
}) => (
  <Card hover className="relative overflow-hidden">
    <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-gradient-to-br opacity-[0.07] from-violet-500 to-indigo-600" />
    <div className="relative flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <p className={clsx('mt-2 text-3xl font-bold tracking-tight', statAccents[color])}>{value}</p>
        {trend && <p className="mt-1.5 text-xs text-slate-400">{trend}</p>}
      </div>
      <div
        className={clsx(
          'flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg',
          statGradients[color]
        )}
      >
        {icon}
      </div>
    </div>
  </Card>
);

export const Skeleton = ({ className }: { className?: string }) => (
  <div className={clsx('animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-700/50', className)} />
);

export const Badge = ({
  children,
  variant = 'default',
}: {
  children: ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
}) => {
  const variants = {
    default: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200/60 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
    success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60 dark:bg-emerald-950/50 dark:text-emerald-400 dark:ring-emerald-800',
    warning: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/60 dark:bg-amber-950/50 dark:text-amber-400 dark:ring-amber-800',
    danger: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/60 dark:bg-rose-950/50 dark:text-rose-400 dark:ring-rose-800',
    info: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/60 dark:bg-blue-950/50 dark:text-blue-400 dark:ring-blue-800',
  };

  return (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', variants[variant])}>
      {children}
    </span>
  );
};

export const EmptyState = ({ icon, title, description }: { icon: ReactNode; title: string; description?: string }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/10 to-indigo-500/10 text-violet-500">
      {icon}
    </div>
    <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
    {description && <p className="mt-2 max-w-sm text-sm text-slate-500">{description}</p>}
  </div>
);

export const SectionTitle = ({ icon, title, subtitle }: { icon?: ReactNode; title: string; subtitle?: string }) => (
  <div className="mb-5 flex items-center gap-3">
    {icon && (
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
        {icon}
      </div>
    )}
    <div>
      <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>
      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    </div>
  </div>
);

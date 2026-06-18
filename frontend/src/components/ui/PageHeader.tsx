import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  badge?: string;
}

export const PageHeader = ({ title, subtitle, action, badge }: PageHeaderProps) => (
  <motion.div
    initial={{ opacity: 0, y: -12 }}
    animate={{ opacity: 1, y: 0 }}
    className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
  >
    <div>
      {badge && (
        <span className="mb-2 inline-block rounded-full bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-600 dark:text-violet-400">
          {badge}
        </span>
      )}
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 sm:text-base">{subtitle}</p>
      )}
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </motion.div>
);

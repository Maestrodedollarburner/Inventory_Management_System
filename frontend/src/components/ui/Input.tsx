import clsx from 'clsx';
import type { InputHTMLAttributes } from 'react';

const fieldClass =
  'input-field w-full text-sm text-slate-900 dark:text-slate-100';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = ({ label, error, className, id, ...props }: InputProps) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
    )}
    <input
      id={id}
      className={clsx(fieldClass, error && 'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20', className)}
      {...props}
    />
    {error && <p className="text-xs text-rose-500">{error}</p>}
  </div>
);

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

export const Textarea = ({ label, error, className, id, ...props }: TextareaProps) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
    )}
    <textarea
      id={id}
      className={clsx(fieldClass, 'resize-none', error && 'border-rose-500', className)}
      {...props}
    />
    {error && <p className="text-xs text-rose-500">{error}</p>}
  </div>
);

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
}

export const Select = ({ label, options, className, id, ...props }: SelectProps) => (
  <div className="space-y-1.5">
    {label && (
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
    )}
    <select id={id} className={clsx(fieldClass, className)} {...props}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </div>
);

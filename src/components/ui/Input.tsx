import React, { useId } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export function Input({ label, error, hint, leftIcon, rightElement, className, id, name, ...props }: InputProps) {
  const autoId = useId();
  const inputId = id ?? (label ? `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${autoId}` : autoId);
  const inputName = name ?? inputId;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-text-secondary">
          {label}
          {props.required && <span className="text-risk-high ml-1">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="absolute left-3 text-text-muted pointer-events-none">{leftIcon}</span>
        )}
        <input
          id={inputId}
          name={inputName}
          className={cn(
            'w-full rounded-lg bg-surface border border-border-glass text-text-primary placeholder:text-text-muted',
            'text-sm h-10 px-3',
            'focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/25',
            'transition-colors duration-150',
            leftIcon && 'pl-9',
            rightElement && 'pr-10',
            error && 'border-risk-high/50 focus:border-risk-high/70 focus:ring-risk-high/20',
            className
          )}
          {...props}
        />
        {rightElement && (
          <span className="absolute right-3 flex items-center">{rightElement}</span>
        )}
      </div>
      {error && <p className="text-xs text-risk-high">{error}</p>}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({ label, error, hint, className, id, name, ...props }: TextareaProps) {
  const autoId = useId();
  const inputId = id ?? (label ? `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${autoId}` : autoId);
  const inputName = name ?? inputId;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-text-secondary">
          {label}
          {props.required && <span className="text-risk-high ml-1">*</span>}
        </label>
      )}
      <textarea
        id={inputId}
        name={inputName}
        className={cn(
          'w-full rounded-lg bg-surface border border-border-glass text-text-primary placeholder:text-text-muted',
          'text-sm px-3 py-2.5',
          'focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/25',
          'transition-colors duration-150 resize-y',
          error && 'border-risk-high/50',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-risk-high">{error}</p>}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export function Select({ label, error, options, className, id, name, ...props }: SelectProps) {
  const autoId = useId();
  const inputId = id ?? (label ? `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${autoId}` : autoId);
  const inputName = name ?? inputId;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-text-secondary">
          {label}
        </label>
      )}
      <select
        id={inputId}
        name={inputName}
        className={cn(
          'w-full rounded-lg bg-surface border border-border-glass text-text-primary',
          'text-sm h-10 px-3',
          'focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/25',
          'transition-colors duration-150',
          error && 'border-risk-high/50',
          className
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-surface">
            {opt.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-risk-high">{error}</p>}
    </div>
  );
}


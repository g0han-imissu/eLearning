import { cloneElement, isValidElement, useId } from 'react';

const cx = (...parts) => parts.filter(Boolean).join(' ');

export default function FormField({ label, error, hint, htmlFor, children }) {
  const autoId = useId();
  const id = htmlFor || autoId;

  const child = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id || id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? id + '-error' : children.props['aria-describedby'],
      })
    : children;

  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-2 block text-sm font-medium text-[color:var(--ink-2)]">
          {label}
        </label>
      )}
      {child}
      {hint && !error && <p className="mt-1.5 text-xs text-[color:var(--ink-3)]">{hint}</p>}
      {error && (
        <p id={id + '-error'} className="mt-1.5 text-xs font-medium text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ className = '', ...props }) {
  return <input className={cx('field', className)} {...props} />;
}

export function Select({ children, className = '', ...props }) {
  return (
    <select className={cx('field', className)} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...props }) {
  return <textarea rows={3} className={cx('field resize-none', className)} {...props} />;
}

export function Button({ children, variant = 'primary', size = 'md', className = '', ...props }) {
  const sizes = {
    sm: 'px-3.5 py-2 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  const variants = {
    primary: 'btn-primary',
    danger: 'btn-danger',
    outline: 'btn-outline',
    ghost: 'btn-ghost',
  };
  return (
    <button className={cx('btn', variants[variant] || variants.primary, sizes[size] || sizes.md, className)} {...props}>
      {children}
    </button>
  );
}

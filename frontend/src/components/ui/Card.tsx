import { HTMLAttributes } from 'react';

export function Card({ className = '', children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-panel border border-border rounded-2xl shadow-card p-5 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

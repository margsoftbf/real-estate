import React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'white' | 'gray' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
  className?: string;
  ref?: React.Ref<HTMLButtonElement>;
}

const Button = ({
  className,
  variant = 'primary',
  size = 'md',
  children,
  ref,
  ...props
}: ButtonProps) => {
  const baseClasses =
    'inline-flex items-center justify-center rounded-md transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-violet focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants = {
    primary:
      'bg-primary-violet-dark text-white border-2 border-primary-violet-dark hover:brightness-120',
    outline:
      'bg-transparent text-primary-violet-dark border-1 border-purple-300 hover:border-primary-violet hover:bg-primary-violet/10',
    white:
      'bg-white text-primary-violet-dark border-1 border-purple-300 hover:border-primary-violet-dark hover:bg-primary-violet-dark/10',
    gray: 'bg-purple-50 text-primary-violet-dark border-1 border-purple-300 hover:bg-primary-violet-dark/10',
    secondary:
      'bg-secondary-violet text-white border-1 hover:border-secondary-violet hover:text-secondary-violet hover:bg-secondary-violet/10',
  };

  const sizes = {
    sm: 'px-4 py-1.5 text-body-sm-bold',
    md: 'px-4 py-2 text-body-sm-bold',
    lg: 'px-6 py-3 text-body-md-bold',
  };

  return (
    <button
      className={cn(baseClasses, variants[variant], sizes[size], className)}
      ref={ref}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;

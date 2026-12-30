import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  children: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#111110] text-white border border-[#111110] hover:bg-[#2a2a28] active:scale-[0.99]',
  secondary:
    'bg-[#F5F5F3] text-[#111110] border border-transparent hover:bg-[#EAEAE6] active:scale-[0.99]',
  ghost:
    'bg-transparent text-[#5E5D58] border border-transparent hover:text-[#111110] hover:bg-[#F5F5F3]',
  accent:
    'bg-[#C2410C] text-white border border-[#C2410C] hover:bg-[#9A3412] active:scale-[0.99]',
};

const SIZE_CLASSES = {
  sm: 'min-h-[36px] px-3.5 py-1.5 text-xs',
  md: 'min-h-[42px] px-5 py-2.5 text-xs',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111110] ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}

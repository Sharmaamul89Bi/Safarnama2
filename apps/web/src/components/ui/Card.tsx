import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  surface?: 'paper' | 'limestone' | 'white' | 'subtle';
  className?: string;
}

export function Card({ children, surface = 'white', className = '' }: CardProps) {
  const isSubtle = surface === 'limestone' || surface === 'subtle';
  const style = isSubtle
    ? 'bg-[#F5F5F3] border border-transparent'
    : 'bg-white border border-[#EAEAE6] shadow-[0_1px_2px_rgba(17,17,16,0.03)]';

  return (
    <div className={`rounded-2xl p-6 ${style} ${className}`.trim()}>
      {children}
    </div>
  );
}

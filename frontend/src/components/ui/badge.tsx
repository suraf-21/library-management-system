import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#0F2342]/10 text-[#0F2342]',
        success: 'bg-[#DCFCE7] text-[#166534]',
        warning: 'bg-[#FEF3C7] text-[#92400E]',
        danger: 'bg-[#FEE2E2] text-[#991B1B]',
        info: 'bg-[#DBEAFE] text-[#1E40AF]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
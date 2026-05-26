'use client';

import * as React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, ButtonProps } from '@/components/ui/button';

export interface LoadingButtonProps extends ButtonProps {
  isLoading?: boolean;
}

export const LoadingButton = React.forwardRef<HTMLButtonElement, LoadingButtonProps>(
  ({ children, className, isLoading, disabled, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        disabled={isLoading || disabled}
        className={cn('relative transition-all', className)}
        {...props}
      >
        {isLoading && (
          <Loader2 className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-5 w-5 animate-spin" />
        )}
        <span className={cn('flex items-center gap-2', isLoading ? 'opacity-0' : 'opacity-100')}>
          {children}
        </span>
      </Button>
    );
  }
);
LoadingButton.displayName = 'LoadingButton';

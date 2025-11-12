import * as React from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const GlassInput = React.forwardRef<
  React.ElementRef<typeof Input>,
  React.ComponentPropsWithoutRef<typeof Input>
>(({ className, ...props }, ref) => {
  return (
    <Input
      ref={ref}
      className={cn(
        'theme-glass glass-effect rounded-glass border-0 focus:outline-none focus:ring-2 focus:ring-[hsl(var(--glass-ring))] transition-all duration-200',
        className
      )}
      {...props}
    />
  );
});
GlassInput.displayName = 'GlassInput';

export { GlassInput };
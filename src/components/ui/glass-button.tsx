import * as React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const GlassButton = React.forwardRef<
  React.ElementRef<typeof Button>,
  React.ComponentPropsWithoutRef<typeof Button>
>(({ className, ...props }, ref) => {
  return (
    <Button
      ref={ref}
      className={cn(
        'theme-glass glass-effect rounded-glass glass-hover transition-all duration-200 ease-in-out',
        className
      )}
      {...props}
    />
  );
});
GlassButton.displayName = 'GlassButton';

export { GlassButton };
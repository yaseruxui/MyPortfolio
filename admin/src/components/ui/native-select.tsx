import { cn } from '@/lib/utils';
import { ChevronDown } from 'lucide-react';
import * as React from 'react';

/** A styled native <select>: own chevron with room for it on the end side (RTL-safe). */
export const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(({ className, children, ...props }, ref) => (
    <div className={cn('relative inline-flex', className)}>
        <select
            ref={ref}
            className="border-input bg-card focus-visible:ring-ring h-10 w-full cursor-pointer appearance-none rounded-md border ps-3 pe-9 text-sm focus-visible:ring-2 focus-visible:outline-hidden"
            {...props}
        >
            {children}
        </select>
        <ChevronDown className="text-muted-foreground pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2" />
    </div>
));
NativeSelect.displayName = 'NativeSelect';

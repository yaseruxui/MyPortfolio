import { cn } from '@/lib/utils';

export function PageHeader({
    title,
    description,
    actions,
    className,
}: {
    title: React.ReactNode;
    description?: React.ReactNode;
    actions?: React.ReactNode;
    className?: string;
}) {
    return (
        <div className={cn('flex flex-wrap items-end justify-between gap-4', className)}>
            <div className="min-w-0">
                <h1 className="text-2xl font-bold">{title}</h1>
                {description && <p className="text-muted-foreground mt-1.5">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

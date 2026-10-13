type Shape = 'card' | 'row' | 'chart' | 'table';

export function SkeletonLoader({ shape = 'card', count = 1 }: { shape?: Shape; count?: number }) {
  const items = Array.from({ length: count });

  if (shape === 'row') {
    return (
      <div className="flex flex-col gap-2">
        {items.map((_, i) => (
          <div key={i} className="h-14 w-full animate-pulse rounded-xl bg-border/50" />
        ))}
      </div>
    );
  }
  if (shape === 'chart') {
    return <div className="h-64 w-full animate-pulse rounded-2xl bg-border/50" />;
  }
  if (shape === 'table') {
    return (
      <div className="flex flex-col gap-1.5">
        {items.map((_, i) => (
          <div key={i} className="h-10 w-full animate-pulse rounded-lg bg-border/50" />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((_, i) => (
        <div key={i} className="h-32 animate-pulse rounded-2xl bg-border/50" />
      ))}
    </div>
  );
}

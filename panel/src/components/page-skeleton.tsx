export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="h-9 w-64 rounded-full bg-white" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-44 rounded-card bg-white" />
        <div className="h-44 rounded-card bg-white" />
        <div className="h-44 rounded-card bg-white" />
      </div>
      <div className="h-72 rounded-card bg-white" />
    </div>
  );
}

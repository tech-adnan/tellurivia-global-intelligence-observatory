import type { ReactNode } from "react";

export function ErrorState({ title = "Something went wrong", detail, onRetry }: { title?: string; detail?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-line p-6 text-sm">
      <p className="font-medium text-ink">{title}</p>
      {detail && <p className="mt-1 text-ink-3">{detail}</p>}
      {onRetry && (
        <button className="btn btn-secondary btn-sm mt-4" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong p-6 text-sm">
      <p className="font-medium text-ink">{title}</p>
      {children && <div className="mt-2 leading-relaxed text-ink-3">{children}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Loading", className = "h-64" }: { label?: string; className?: string }) {
  return <div className={`skeleton w-full ${className}`} role="status" aria-label={label} />;
}

const STATUS_LABEL: Record<string, string> = {
  observed: "Observed",
  estimated: "Estimated",
  modelled: "Modelled",
  projected: "Projected",
  demonstration: "Demonstration",
  missing: "Missing",
};

export function StatusBadge({ status }: { status: string }) {
  const tone = status === "observed" ? "text-teal border-teal/40" : status === "projected" || status === "demonstration" ? "text-amber border-amber/50" : "text-ink-2 border-line-strong";
  return <span className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${tone}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export function Notice({ tone = "info", children }: { tone?: "info" | "caution"; children: ReactNode }) {
  return (
    <div className={`flex gap-3 rounded-md border px-4 py-3 text-sm leading-relaxed ${tone === "caution" ? "border-amber/40 bg-amber/5 text-ink-2" : "border-blue/30 bg-blue/5 text-ink-2"}`}>
      <span aria-hidden="true" className={tone === "caution" ? "text-amber" : "text-blue"}>
        {tone === "caution" ? "▲" : "●"}
      </span>
      <div>{children}</div>
    </div>
  );
}

interface WordmarkProps {
  className?: string;
}

/**
 * KIVO brand block: logo wordmark + "PERSONAL PRODUCTIVITY HUB".
 *
 * The logo artwork is white on a transparent background, so it sits on a
 * fixed dark plate — identical in the light and dark themes (same chip as
 * the sidebar brand block).
 */
export function Wordmark({ className = "" }: WordmarkProps) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <div>
        <span className="brand-plate inline-flex items-center rounded-control px-3 py-1.5">
          <img
            src="/logos/KIVO-Wordmark-Horizontal-Transparent.png"
            alt="KIVO"
            className="h-[24px] w-auto"
          />
        </span>
        <div className="mt-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          Personal Productivity Hub
        </div>
      </div>
    </div>
  );
}

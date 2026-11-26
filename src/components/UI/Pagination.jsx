import { ArrowLeft, ArrowRight } from "../icons";

/**
 * Prev · numbered pages · Next.
 *
 * Styling matches the circular arrow buttons the home ANNOUNCEMENTS /
 * BULLETIN sections already use, so the control reads as part of the same
 * design system rather than a bolt-on.
 *
 * Renders nothing when there is only one page, which is why the small
 * bulletins tabs (News 9, Career 18 at 15/page) show no pager clutter.
 *
 * Page windowing: first and last page are always reachable, with a window
 * around the current page and "…" for the gaps — necessary because the
 * Result tab is 38 pages at 15 per page.
 */

function pageWindow(current, last, span = 2) {
  const pages = new Set([1, last]);
  for (let p = current - span; p <= current + span; p++) {
    if (p >= 1 && p <= last) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);

  // Insert null markers where numbers were skipped.
  const out = [];
  let previous = 0;
  for (const p of sorted) {
    if (previous && p - previous > 1) out.push(null);
    out.push(p);
    previous = p;
  }
  return out;
}

export default function Pagination({
  page,
  lastPage,
  onChange,
  className = "",
  ariaLabel = "Pagination",
}) {
  const current = Number(page) || 1;
  const last = Number(lastPage) || 1;

  if (last <= 1) return null;

  const go = (p) => {
    const next = Math.min(Math.max(1, p), last);
    if (next !== current) onChange(next);
  };

  const btn =
    "min-w-9 h-9 px-2 rounded-full border text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <nav
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center justify-center gap-2 pt-8 ${className}`}
    >
      <button
        type="button"
        onClick={() => go(current - 1)}
        disabled={current <= 1}
        aria-label="Previous page"
        className="rounded-full border border-gray-400 p-2 hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ArrowLeft size={18} />
      </button>

      {pageWindow(current, last).map((p, i) =>
        p === null ? (
          <span
            key={`gap-${i}`}
            aria-hidden="true"
            className="px-1 text-sm text-gray-500 select-none"
          >
            &hellip;
          </span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => go(p)}
            aria-current={p === current ? "page" : undefined}
            aria-label={`Page ${p}`}
            className={`${btn} ${
              p === current
                ? "bg-[#91288D] text-white border-[#91288D] font-semibold"
                : "border-gray-400 text-gray-600 hover:bg-gray-100"
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        type="button"
        onClick={() => go(current + 1)}
        disabled={current >= last}
        aria-label="Next page"
        className="rounded-full border border-gray-500 p-2 hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ArrowRight size={18} />
      </button>
    </nav>
  );
}

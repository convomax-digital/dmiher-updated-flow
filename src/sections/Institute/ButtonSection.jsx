
import React from "react";
import { Link } from "react-router-dom";
import { Download } from "lucide-react";

const FLEX_ALIGN_MAP = {
  left: "justify-start",
  center: "justify-center",
  right: "justify-end",
};

// Grid containers need `justify-items-*` (each cell's contents) rather than
// `justify-*` (whole track), so we map separately.
const GRID_ITEM_ALIGN_MAP = {
  left: "justify-items-start",
  center: "justify-items-center",
  right: "justify-items-end",
};

// A `max-w-fit` grid track is only as wide as its buttons, so the CMS
// alignment must place the container itself: left keeps it flush, right
// pushes it over, center splits the margins.
const GRID_CONTAINER_ALIGN_MAP = {
  left: "mr-auto",
  center: "mx-auto",
  right: "ml-auto",
};

const COL_MAP = {
  1: "md:grid-cols-1",
  2: "md:grid-cols-2",
  3: "md:grid-cols-3",
  4: "md:grid-cols-4",
};

export default function CTAButtons({ data, pageSlug, college }) {
  const buttons = data?.buttons || [];
  const layout = data?.layout || {};

  // Institute main pages reach micro-page CTAs at `/{slug}/{cta_key}`.
  const baseSlug = pageSlug || college || "";

  const alignment = layout.alignment || "center";
  const columns = Number(layout.columns) || 2;
  const colClass = COL_MAP[columns] || "";

  const useGrid = columns > 0;

  // Split into full rows + a trailing partial row so any leftover buttons
  // (e.g. 5 items in 2 cols → 1 extra, 7 items in 3 cols → 1 extra,
  // 8 items in 3 cols → 2 extras) render as a centered flex row below
  // the grid instead of getting stuck in a single grid cell off to one side.
  const extras = useGrid ? buttons.length % columns : 0;
  const mainButtons = extras === 0 ? buttons : buttons.slice(0, -extras);
  const tailButtons = extras === 0 ? [] : buttons.slice(-extras);

  // With 2+ buttons in a grid, stretch each button to fill its column so they
  // render uniform full-width (matches the production/server design). A lone
  // button stays content-width and centered.
  const gridFullWidth = useGrid && mainButtons.length > 1;

  const gridClass = useGrid
    ? `grid grid-cols-1 ${colClass} gap-6 ${
        gridFullWidth
          ? "w-full max-w-4xl mx-auto"
          : `max-w-fit ${GRID_CONTAINER_ALIGN_MAP[alignment] || "mx-auto"} ${
              GRID_ITEM_ALIGN_MAP[alignment] || "justify-items-center"
            }`
      }`
    : `flex flex-col md:flex-row flex-wrap ${FLEX_ALIGN_MAP[alignment] || "justify-center"} gap-10`;

  const renderButton = (btn, index, fullWidth = false) => {
    // Micro-page CTA shape: the target lives in btn.cta[0] = { cta_key,
    // has_micro_page }. When it's a micro page, link to `/{slug}/{cta_key}`.
    const cta = Array.isArray(btn.cta) ? btn.cta[0] : btn.cta || null;
    const microPath =
      cta?.has_micro_page && cta?.cta_key
        ? baseSlug
          ? `/${baseSlug}/${cta.cta_key}`
          : `/${cta.cta_key}`
        : null;

    // Link can arrive as `link`, `url`, or `pdf` (CMS uses all three).
    const rawLink = btn.link || btn.url || btn.pdf || "";

    // "Custom Url" in the CMS accepts BOTH shapes:
    //   https://example.com  -> another site, opens in a new tab
    //   /alumni              -> a path on THIS site, so it must stay an
    //                           in-app route (same tab, no page reload)
    //
    // So decide from the link itself, not from tab_type. Keying off
    // `tab_type === "url"` made every custom link external, which turned
    // "/alumni" into a new-tab full page load instead of a router navigation.
    const isAbsoluteUrl =
      typeof rawLink === "string" &&
      /^(https?:\/\/|\/\/|mailto:|tel:)/i.test(rawLink);

    const isExternal = btn.tab_type === "downloaded" || isAbsoluteUrl;

    const path =
      rawLink && rawLink !== "#"
        ? rawLink
        : btn.page_slug
          ? `/${btn.page_slug}`
          : microPath || "#";

    const isDownload =
      btn.tab_type === "pdf" ||
      btn.tab_type === "downloaded" ||
      /\.pdf($|\?)/i.test(rawLink) ||
      /download|brochure/i.test(btn.label || "");

    const wrapClass = `inst-cta-link-wrap${fullWidth ? " w-full" : ""}`;
    const btnClass = `inst-cta-btn${fullWidth ? " w-full" : ""}`;

    const buttonEl = (
      <button className={btnClass}>
        {btn.label}
        {isDownload && <Download className="w-5 h-5 shrink-0" />}
      </button>
    );

    if (isExternal) {
      return (
        <a
          key={index}
          href={path}
          target="_blank"
          rel="noopener noreferrer"
          className={wrapClass}
        >
          {buttonEl}
        </a>
      );
    }

    return (
      <Link key={index} to={path} className={wrapClass}>
        {buttonEl}
      </Link>
    );
  };

  return (
    <div className="inst-cta-wrap py-6 px-4 sm:px-6">
      {/* Same container as the surrounding micro-page sections so a
          left/right-aligned button lines up with the text column instead of
          the viewport edge. */}
      <div className="micropage-container">
        <div className={gridClass}>
          {mainButtons.map((btn, i) => renderButton(btn, i, gridFullWidth))}
        </div>

        {tailButtons.length > 0 && (
          <div
            className={`inst-cta-tail${
              gridFullWidth ? " w-full max-w-md mx-auto" : ""
            }`}
          >
            {tailButtons.map((btn, i) =>
              renderButton(btn, mainButtons.length + i, gridFullWidth),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
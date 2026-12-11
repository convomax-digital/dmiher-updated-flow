import React from "react";
import resolveImage from "../../../utils/resolveImage";

/**
 * International Collaborations (admissions page).
 *
 * Layout mirrors the live site: a horizontal axis line with the `top` stats
 * spread evenly above it and the `bottom` stats sitting below it, every stat
 * closed by a vertical divider on its right that runs to the axis. The bottom
 * row is intentionally narrower/offset so its dividers land between the top
 * columns rather than lining up with them.
 */
export default function InternationalCollaborations({ data }) {
  const { basic = {}, stats = [] } = data || {};

  const top = stats.filter((s) => s.position !== "bottom");
  const bottom = stats.filter((s) => s.position === "bottom");

  const renderStat = (item, idx) => (
    <div key={idx} className="intl-collab-stat">
      <div className="intl-collab-number" style={{ color: item.color }}>
        {item.number}
      </div>
      <div className="intl-collab-label">{item.label}</div>
    </div>
  );

  return (
    <section
      className="intl-collab-section"
      style={{
        backgroundImage: `url(${resolveImage(basic?.background_image)})`,
      }}
    >
      <div className="intl-collab-inner">
        {/* Heading */}
        <h2 className="intl-collab-heading">
          <hr className="intl-collab-heading-line" />
          {basic?.title}
        </h2>

        {/* Desktop / tablet */}
        <div className="intl-collab-desktop">
          <div
            className="intl-collab-row intl-collab-row-top"
            style={{ gridTemplateColumns: `repeat(${top.length || 1}, minmax(0, 1fr))` }}
          >
            {top.map(renderStat)}
          </div>

          <div className="intl-collab-axis" />

          <div
            className="intl-collab-row intl-collab-row-bottom"
            style={{ "--intl-bottom-count": bottom.length || 1 }}
          >
            {bottom.map(renderStat)}
          </div>
        </div>

        {/* Mobile */}
        <div className="intl-collab-mobile">
          {stats.map((item, idx) => (
            <div key={idx} className="intl-collab-mobile-item">
              <div className="intl-collab-mobile-num" style={{ color: item.color }}>
                {item.number}
              </div>
              <div className="intl-collab-mobile-label">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

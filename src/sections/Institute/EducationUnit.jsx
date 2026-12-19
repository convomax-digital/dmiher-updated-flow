
import React from "react";
import { Link } from "react-router-dom";
import RichTextRenderer from "../../components/RichTextRenderer";
import NpfWidgetButton from "../../components/NpfWidgetButton";
// import "../../styles/education-unit.css";

function EducationUnit({ data, college }) {
  if (!data) return null;

  // Support both legacy shape (header/paragraphs/cta) and new `slides[]` shape
  const slide = Array.isArray(data?.slides) ? data.slides[0] : null;

  const bgImage = slide?.bg_image || data?.header?.background_image || "";
  // Slides carry their own heading inside the rich-text description, so the
  // separate `heading` field is only used by the legacy header/paragraphs shape.
  const heading = slide ? "" : data?.header?.heading || "";

  // Collect description paragraphs from either shape
  const paragraphsHtml = slide?.description
    ? [slide.description]
    : Array.isArray(data?.paragraphs)
      ? data.paragraphs.map((p) => p?.description).filter(Boolean)
      : [];

  // Normalize CTAs to array form
  const ctaRaw = slide?.cta ?? data?.cta;
  const ctaList = Array.isArray(ctaRaw)
    ? ctaRaw
    : ctaRaw
      ? [ctaRaw]
      : [];

  // content_align: position the content block left / center / right.
  const align = (slide?.content_align || data?.content_align || "left").toLowerCase();
  const blockClass =
    align === "right"
      ? "education-block education-block-right"
      : align === "center"
        ? "education-block education-block-center"
        : "education-block education-block-left";
  const lineClass =
    align === "center" ? "mx-auto" : "";

  const buildCtaHref = (item) => {
    if (item?.link || item?.cta_url) return item.link || item.cta_url;
    if (item?.has_micro_page && item?.cta_key) {
      return college ? `/${college}/${item.cta_key}` : `/${item.cta_key}`;
    }
    if (item?.cta_key) return `/${item.cta_key}`;
    return "";
  };

  return (
    <section
      className="education-section"
      style={{ "--edu-bg": `url(${bgImage})` }}
    >
      <div className="education-overlay" />

      <div className="education-content container">
        <div className={blockClass}>
          {heading && (
            <h2 className="education-heading">
              <hr className={`education-heading-line ${lineClass}`} />
              {heading}
            </h2>
          )}

          {paragraphsHtml.map((html, index) => (
            <div key={index} className="education-paragraph">
              <RichTextRenderer html={html} />
            </div>
          ))}

          {ctaList.map((item, idx) => {
            const label = item?.label || item?.cta_label;
            if (!label) return null;

            // NPF widget — same `.cta` visual, click opens the modal.
            if (item?.type === "npf_widget") {
              return (
                <NpfWidgetButton
                  key={idx}
                  widgetId={item.widget_id}
                  modalTitle={item.modal_title || "Admission Enquiry"}
                  width={item.data_width || 500}
                  height={item.data_height || 600}
                  renderTrigger={({ onClick }) => (
                    <button
                      type="button"
                      onClick={onClick}
                      className="cta"
                    >
                      {label}
                    </button>
                  )}
                />
              );
            }

            const href = buildCtaHref(item);
            if (!href) return null;
            const isExternal =
              item?.tab_type === "url" ||
              (typeof href === "string" && href.startsWith("http"));
            return isExternal ? (
              <a
                key={idx}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="cta"
              >
                {label}
              </a>
            ) : (
              <Link key={idx} to={href} className="cta">
                {label}
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default EducationUnit;

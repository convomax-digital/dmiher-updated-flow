import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "../../../components/icons";
import useNotices from "../../../hooks/useNotices";

// Server-side paged: this teaser shows one 4-item page of one tab and the
// arrows step through pages at the API, instead of fetching the whole
// /bulletins payload to slice 4 items out of it client-side.
//
// The request sends no `sort`, so the API keeps the admin's display_order —
// the order this section has always rendered.
const PER_PAGE = 4; // mirrors the API's items_per_page

function HomeBulletin() {
  // null = "whatever the API says is the first tab"; set once the visitor
  // picks a tab, so their choice sticks across re-renders.
  const [pickedTab, setPickedTab] = useState(null);
  const [page, setPage] = useState(1);

  const { data, items, tabs, activeCategory, pagination } = useNotices({
    type: "bulletins",
    category: pickedTab ?? undefined,
    page,
    limit: PER_PAGE,
  });

  if (!data) return null;

  const { title } = data;
  const current = pagination?.page ?? 1;
  const lastPage = pagination?.last_page ?? 1;

  const selectTab = (tab) => {
    setPickedTab(tab);
    setPage(1);
  };

  return (
    // Markup mirrors the live-site THE BULLETIN section (fonts / UI / spacing).
    <div className="py-10 px-5 bg-gray-200 text-gray-500">
      <div className="container">
        <h2
          className="text-2xl font-[500] sm:text-3xl lg:text-4xl"
          style={{ fontFamily: "Oswald, sans-serif" }}
        >
          <span className="inline-block w-12 h-1 bg-red-500 mb-2" />
          <br />
          {title}
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-6 gap-4">
          {/* Tabs */}
          <div className="flex-1 flex md:ml-20 justify-center">
            <div className="flex space-x-4 flex-wrap justify-center max-w-full overflow-x-auto">
              {tabs.map((tab, index) => (
                <button
                  key={tab}
                  onClick={() => selectTab(tab)}
                  className={`text-base md:text-xl whitespace-nowrap ${
                    activeCategory === tab ? "underline" : "hover:text-gray-400"
                  } ${
                    index < tabs.length - 1
                      ? "border-r-2 border-gray-500 pr-4"
                      : ""
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Slider arrows + VIEW ALL */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={current <= 1}
              aria-label="Previous"
              className="rounded-full border border-gray-400 p-2 hover:bg-gray-100 transition-colors disabled:opacity-40"
            >
              <ArrowLeft size={20} />
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={current >= lastPage}
              aria-label="Next"
              className="rounded-full border border-gray-500 p-2 hover:bg-gray-100 transition-colors disabled:opacity-40"
            >
              <ArrowRight size={20} />
            </button>
            <Link
              to={`/bulletin?tab=${encodeURIComponent(activeCategory ?? "")}`}
              className="text-[#91288D] font-semibold text-sm ml-1 cursor-pointer hover:underline whitespace-nowrap"
            >
              VIEW ALL
            </Link>
          </div>
        </div>

        {/* Content */}
        <div className="pt-6 sm:pt-8 max-w-full grid lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((item, index) => (
            <div
              key={`${current}-${index}`}
              className="border-0 md:border-r md:pr-3 last:border-0"
            >
              {item.url ? (
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-base md:text-xl cursor-pointer text-[#555555] leading-tight hover:underline block"
                  style={{
                    fontFamily: '"Helvetica LT Std", "Condensed", sans-serif',
                  }}
                >
                  {item.title}
                </a>
              ) : (
                <h3
                  className="text-base md:text-xl cursor-pointer hover:underline text-[#555555] leading-tight"
                  style={{
                    fontFamily: '"Helvetica LT Std", "Condensed", sans-serif',
                  }}
                >
                  {item.title}
                </h3>
              )}

              {item.college && (
                <p className="text-base text-gray-600 italic">{item.college}</p>
              )}

              {item.date && (
                <p className="text-base text-[#269BFF]">{item.date}</p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HomeBulletin;

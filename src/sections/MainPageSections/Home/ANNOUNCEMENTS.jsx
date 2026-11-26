import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "../../../components/icons";
import useNotices from "../../../hooks/useNotices";

// Server-side paged: this teaser shows one 4-item page of one category and
// the arrows step through pages at the API. It used to fetch the whole
// /announcements payload (~390 KB, 906 items) just to slice 4 items out of
// it client-side.
//
// The request sends no `sort`, so the API keeps the admin's display_order —
// the order this section has always rendered.
const PER_PAGE = 4; // mirrors the API's items_per_page

function HomeANNOUNCEMENTS() {
  // null = "whatever the API says is the first tab"; set once the visitor
  // picks a tab, so their choice sticks across re-renders.
  const [pickedCategory, setPickedCategory] = useState(null);
  const [page, setPage] = useState(1);

  const {
    data,
    items,
    tabs: categories,
    activeCategory,
    pagination,
  } = useNotices({
    type: "announcements",
    category: pickedCategory ?? undefined,
    page,
    limit: PER_PAGE,
  });

  if (!data) return null;

  const { title } = data;
  const current = pagination?.page ?? 1;
  const lastPage = pagination?.last_page ?? 1;

  const selectCategory = (cat) => {
    setPickedCategory(cat);
    setPage(1);
  };

  return (
    // Markup mirrors the live-site IMPORTANT ANNOUNCEMENTS section.
    <div className="py-8 pb-10 bg-white text-gray-500">
      <div className="container pb-10">
        <h2
          className="text-2xl sm:text-3xl lg:text-4xl font-medium"
          style={{ fontFamily: "Oswald, sans-serif" }}
        >
          <span className="inline-block w-12 h-1 bg-red-500 mb-2" />
          <br />
          {title}
        </h2>

        <div className="flex flex-col sm:flex-row items-center justify-between mt-6 text-sm text-gray-600 gap-4">
          {/* Tabs */}
          <div className="flex flex-wrap justify-center sm:ml-auto sm:mr-auto space-x-2">
            {categories.map((cat, index) => (
              <span
                key={cat}
                onClick={() => selectCategory(cat)}
                className={`cursor-pointer text-base sm:text-lg transition-colors px-2 ${
                  activeCategory === cat
                    ? "underline text-gray-800 font-semibold"
                    : "hover:text-gray-500"
                } ${
                  index < categories.length - 1
                    ? "border-r border-gray-400"
                    : ""
                }`}
              >
                {cat}
              </span>
            ))}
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
              to={`/announcements?tab=${encodeURIComponent(activeCategory ?? "")}`}
              className="text-[#91288D] font-semibold text-sm ml-1 cursor-pointer hover:underline whitespace-nowrap"
            >
              VIEW ALL
            </Link>
          </div>
        </div>

        {/* Content — 4-up on desktop so a full page fills every column. */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-4 pt-6 sm:pt-8">
          {items.map((item, index) => (
            <ul
              key={`${current}-${index}`}
              className="text-[#555555] max-lg:border-b max-lg:pb-2 lg:border-r max-lg:border-gray-200 border-gray-300 last:border-b-0 sm:last:border-r-0 pr-6 pl-6 pb-4 sm:pb-0"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-lg sm:text-sm leading-relaxed hover:text-gray-900 hover:underline transition-colors cursor-pointer block"
              >
                {item.title}
              </a>

              {item.college &&
                (Array.isArray(item.college) ? (
                  <ul className="mt-2 list-none text-xs text-gray-500 space-y-1">
                    {item.college.map((name, i) => (
                      <li key={i}>{name}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs mt-1 text-gray-500">{item.college}</p>
                ))}
            </ul>
          ))}
        </div>
      </div>
    </div>
  );
}

export default HomeANNOUNCEMENTS;

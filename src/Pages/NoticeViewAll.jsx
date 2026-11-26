import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Seo from "../components/Seo";
import Pagination from "../components/UI/Pagination";
import useNotices from "../hooks/useNotices";

/* VIEW ALL page for the home BULLETIN / IMPORTANT ANNOUNCEMENTS sections.
   Mirrors the live-site TheBulletinFilterd layout: heading + date filter +
   category tabs + institute tabs + vertical list + pagination.

   Server-side paging (15 per page). The date filter and sort used to run on
   the client over the WHOLE category — which silently became "filter within
   the current page" the moment paging arrived — so they are now API params
   (sort / from / to) and the server does the work against the real `date`
   column. The <select>, its four options and the date inputs are unchanged.

   Tab, institute and page all live in the URL, so deep links, the browser
   back button and a shared link all behave. The server echoes back
   active_category / active_institute, so a bogus ?tab= or ?institute=
   resolves to a real tab in one request rather than erroring. */

const PER_PAGE = 15;

const CONFIG = {
  bulletins: {
    heading: "THE BULLETIN",
    bg: "bg-gray-200",
    seoTitle: "The Bulletin | DMIHER",
  },
  announcements: {
    heading: "IMPORTANT ANNOUNCEMENTS",
    bg: "bg-gray-100",
    seoTitle: "Important Announcements | DMIHER",
  },
};

export default function NoticeViewAll({ type }) {
  const cfg = CONFIG[type] || CONFIG.bulletins;
  const [searchParams, setSearchParams] = useSearchParams();

  const [filterType, setFilterType] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const urlTab = searchParams.get("tab") || undefined;
  const urlInstitute = searchParams.get("institute") || undefined;
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);

  // A custom range only applies once BOTH ends are set, matching the old
  // client-side branch.
  const rangeReady = filterType === "custom" && fromDate && toDate;

  const {
    data,
    items,
    tabs,
    institutes,
    activeCategory,
    activeInstitute,
    pagination,
  } = useNotices({
    type,
    category: urlTab,
    institute: urlInstitute,
    page,
    limit: PER_PAGE,
    sort: filterType,
    from: rangeReady ? fromDate : undefined,
    to: rangeReady ? toDate : undefined,
  });

  /* ---- URL writers: every one of them resets paging to page 1 ---- */

  const writeParams = (next) => {
    const params = {};
    const tab = next.tab ?? activeCategory;
    if (tab) params.tab = tab;
    const inst = next.institute ?? activeInstitute;
    if (inst && inst !== "All") params.institute = inst;
    if (next.page && next.page > 1) params.page = String(next.page);
    setSearchParams(params);
  };

  const changeTab = (tab) => writeParams({ tab, institute: "All", page: 1 });
  const changeInstitute = (institute) => writeParams({ institute, page: 1 });
  const changePage = (next) => writeParams({ page: next });

  // A filter change can shrink the result set below the current page, so
  // always go back to page 1 — same reason tab changes do.
  const resetToFirstPage = () => {
    if (page !== 1) writeParams({ page: 1 });
  };
  const changeFilterType = (value) => {
    setFilterType(value);
    resetToFirstPage();
  };
  const changeFromDate = (value) => {
    setFromDate(value);
    resetToFirstPage();
  };
  const changeToDate = (value) => {
    setToDate(value);
    resetToFirstPage();
  };

  if (!data) return <div className="min-h-[60vh]" />;

  return (
    <div className={`py-10 px-5 ${cfg.bg} text-gray-500 min-h-[60vh]`}>
      {/* Per-page head tags so this page never inherits another page's meta. */}
      <Seo title={cfg.seoTitle} />
      <div className="container">
        {/* Header + filter */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-medium"
            style={{ fontFamily: "Oswald, sans-serif" }}
          >
            <span className="inline-block w-12 h-1 bg-red-500 mb-2" />
            <br />
            {cfg.heading}
          </h2>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={filterType}
              onChange={(e) => changeFilterType(e.target.value)}
              className="border border-gray-400 rounded px-3 py-1 text-sm bg-white"
            >
              <option value="all">All</option>
              <option value="latest">Latest First</option>
              <option value="recent">Recent (30 days)</option>
              <option value="custom">Custom Date</option>
            </select>

            {filterType === "custom" && (
              <>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => changeFromDate(e.target.value)}
                  className="border border-gray-400 rounded px-2 py-1 text-sm"
                />
                <span className="text-sm text-gray-600">to</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => changeToDate(e.target.value)}
                  className="border border-gray-400 rounded px-2 py-1 text-sm"
                />
              </>
            )}
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex justify-center mt-6 gap-4 flex-wrap">
          {tabs.map((tab, index) => (
            <button
              key={tab}
              onClick={() => changeTab(tab)}
              className={`text-base md:text-xl whitespace-nowrap ${
                activeCategory === tab
                  ? "underline text-gray-800 font-semibold"
                  : "hover:text-gray-400"
              } ${index < tabs.length - 1 ? "border-r-2 border-gray-500 pr-4" : ""}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Institute tabs — API-driven, so only institutes that actually have
            records in the active category appear, and nothing is hardcoded
            here. Absent entirely for categories with no institute data. */}
        {institutes.length > 0 && (
          <div className="flex flex-wrap justify-center gap-3 mt-6">
            {institutes.map((inst) => (
              <button
                key={inst.code}
                onClick={() => changeInstitute(inst.code)}
                title={`${inst.label} (${inst.count})`}
                className={`px-4 py-2 border text-sm transition-colors ${
                  activeInstitute === inst.code
                    ? "bg-[#91288D] text-white border-[#91288D]"
                    : "bg-white text-gray-600 border-gray-400 hover:bg-gray-50"
                }`}
              >
                {inst.label}
                <span
                  className={
                    activeInstitute === inst.code
                      ? "ml-1 opacity-80"
                      : "ml-1 text-gray-400"
                  }
                >
                  ({inst.count})
                </span>
              </button>
            ))}
          </div>
        )}

        {/* List */}
        {items.length === 0 ? (
          <div className="text-center py-12 text-lg text-gray-500">
            No {activeCategory} available
          </div>
        ) : (
          <div className="flex flex-col gap-3 pt-8">
            {items.map((item, index) => (
              <div
                key={`${page}-${index}`}
                className="relative pb-3 pr-3 last:after:hidden after:content-[''] after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-full after:bg-gray-400"
              >
                {item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block text-base md:text-xl hover:underline"
                  >
                    {item.title}
                  </a>
                ) : (
                  <h3 className="text-base md:text-xl">{item.title}</h3>
                )}
                {item.college &&
                  (Array.isArray(item.college) ? (
                    <ul className="list-none italic text-gray-600 space-y-0.5">
                      {item.college.map((name, i) => (
                        <li key={i}>{name}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="italic text-gray-600">{item.college}</p>
                  ))}
                {item.date && (
                  <p className="text-[#269BFF] text-sm mt-1">{item.date}</p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination — hides itself when there is only one page. */}
        {pagination && (
          <Pagination
            page={pagination.page}
            lastPage={pagination.last_page}
            onChange={changePage}
            ariaLabel={`${cfg.heading} pagination`}
          />
        )}
      </div>
    </div>
  );
}

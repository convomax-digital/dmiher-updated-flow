import { useQuery, keepPreviousData } from "@tanstack/react-query";
import api from "../config/api";

/**
 * Announcements / Bulletins data hook.
 *
 * The backend serves these two endpoints in two modes:
 *
 *   - LEGACY   : no query params (or ?all=1) returns EVERY active row.
 *                That payload is ~390 KB / 906 items for announcements,
 *                which is why it is no longer used here.
 *   - PAGINATED: any of category/institute/page/limit/sort/from/to returns
 *                one page of one category plus the tab metadata needed to
 *                drive the UI (categories, institutes, counts, pagination).
 *
 * Passing `category` is what switches the API into paginated mode, so the
 * first render deliberately sends it as undefined only when the caller has
 * nothing yet — the API then answers with the first tab and the full tab
 * list, which is enough to render the bar and resolve a deep link in ONE
 * request instead of two.
 *
 * `keepPreviousData` keeps the previous page on screen while the next one
 * loads, so the list and the pager don't blank out between clicks.
 */

const ENDPOINT = {
  announcements: "/announcements",
  bulletins: "/bulletins",
};

export const NOTICE_SECTION_ID = {
  announcements: "home_ANNOUNCEMENTS_section",
  bulletins: "home_BULLETIN_section",
};

/**
 * Pull the section payload out of either response shape: the endpoints
 * return the section object directly, but an array of sections has been
 * seen too, so keep tolerating both.
 */
export function unwrapNotice(responseData, type) {
  const sectionId = NOTICE_SECTION_ID[type];
  const section = Array.isArray(responseData)
    ? responseData.find((s) => s.section_id === sectionId)
    : responseData;
  return section?.data;
}

/** bulletins -> {tabs, content}; announcements -> {categories, announcements} */
export function noticeTabs(data) {
  return data?.tabs || data?.categories || [];
}

export function noticeItems(data, category) {
  const bucket = data?.content || data?.announcements || {};
  return bucket[category] || [];
}

export function useNotices({
  type = "announcements",
  category,
  institute,
  page = 1,
  limit,
  sort,
  from,
  to,
  enabled = true,
} = {}) {
  // Only send params that are actually set, so the query key stays stable
  // and the server's own defaults apply.
  const params = { page };
  if (category) params.category = category;
  if (institute && institute !== "All") params.institute = institute;
  if (limit) params.limit = limit;
  if (sort && sort !== "default") params.sort = sort;
  if (from) params.from = from;
  if (to) params.to = to;

  const query = useQuery({
    queryKey: ["notices", type, params],
    queryFn: async () => {
      const { data } = await api.get(ENDPOINT[type] || ENDPOINT.announcements, {
        params,
      });
      return data;
    },
    enabled,
    placeholderData: keepPreviousData,
  });

  const data = unwrapNotice(query.data, type);

  return {
    ...query,
    data,
    tabs: noticeTabs(data),
    activeCategory: data?.active_category ?? null,
    categoryCounts: data?.category_counts ?? {},
    institutes: data?.institutes ?? [],
    activeInstitute: data?.active_institute ?? "All",
    pagination: data?.pagination ?? null,
    items: data?.active_category
      ? noticeItems(data, data.active_category)
      : [],
  };
}

export default useNotices;

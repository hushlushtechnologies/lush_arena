/**
 * Filters, sorting and pages live in the address, so a view can be bookmarked and shared.
 * The browser's own history is used because it changes at once: two quick clicks never overwrite each other,
 * and the server is not asked for the page again. Next.js passes the change on to useSearchParams.
 */
export const readAddress = () => new URLSearchParams(location.search);
export const writeAddress = (p: URLSearchParams) => history.replaceState(null, "", `${location.pathname}${p.size ? `?${p}` : ""}`);

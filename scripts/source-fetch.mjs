export function fetchSource(url, options = {}, fetchImpl = fetch) {
  return fetchImpl(url, { ...options, redirect: "error" });
}

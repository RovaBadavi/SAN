export function navigate(path: string) {
  const target = path.startsWith("#") ? path : `#${path.startsWith("/") ? path : `/${path}`}`;
  if (window.location.hash === target) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else window.location.hash = target;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function getHashPath() {
  return window.location.hash.replace(/^#/, "") || "/dashboard";
}

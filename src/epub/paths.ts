import type { Target } from "../model";

const control = /[\u0000-\u001f\u007f]/;

export function resolveReference(base: string, reference: string): Target | undefined {
  const href = reference.trim();
  if (base.includes("://") || href.length > 4096 || control.test(href) || href.includes("\\") ||
      href.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(href)) return;

  const hash = href.indexOf("#");
  const beforeFragment = hash < 0 ? href : href.slice(0, hash);
  const query = beforeFragment.indexOf("?");
  const pathname = query < 0 ? beforeFragment : beforeFragment.slice(0, query);
  const parts = pathname.startsWith("/") ? [] : base.split("/").slice(0, -1).filter(Boolean);

  try {
    for (const encoded of pathname.split("/")) {
      const part = decodeURIComponent(encoded);
      if (part.includes("/") || part.includes("\\") || control.test(part)) return;
      if (!part || part === ".") continue;
      if (part === "..") {
        if (!parts.length) return;
        parts.pop();
      } else {
        parts.push(part);
      }
    }
    const path = pathname ? parts.join("/") : base;
    const fragment = hash < 0 ? undefined : decodeURIComponent(href.slice(hash + 1));
    if (path && !control.test(fragment ?? "")) return { path, fragment };
  } catch {
    // An invalid percent escape cannot identify an archive entry.
  }
}

export function externalReference(value: string): string | undefined {
  if (value.length > 4096 || control.test(value)) return;
  try {
    const url = new URL(value);
    if ((url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password) {
      return url.href;
    }
  } catch {
    // A non-URL target cannot open an external application.
  }
}

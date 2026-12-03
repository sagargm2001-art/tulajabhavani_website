// Shared build-time context. build.mjs fills it (business data, services, URLs, image helpers)
// before any page is rendered, so components read plain values instead of threading props everywhere.
export const C = {};
export const cx = (...a) => a.filter(Boolean).join(" ") || undefined;
export const ext = { target: "_blank", rel: "noopener" };

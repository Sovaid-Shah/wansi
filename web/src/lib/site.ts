/** Canonical public brand / contact — keep storefront + SEO on wansi.pk */
export const SITE_HOST = "wansi.pk";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || `https://${SITE_HOST}`
).replace(/\/$/, "");
export const CARE_EMAIL = "care@wansi.pk";
export const CARE_MAILTO = `mailto:${CARE_EMAIL}`;
export const WHATSAPP_DISPLAY = "0300 000 0000";

/** The layout title template already appends "| Wansi"; CMS and product SEO titles often include it too. */
export const stripBrand = (title: string) => title.replace(/\s*\|\s*Wansi\s*$/i, "");

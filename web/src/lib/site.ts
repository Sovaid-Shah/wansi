/** Canonical public brand / contact — keep storefront + SEO on wansi.pk */
export const SITE_HOST = "wansi.pk";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || `https://${SITE_HOST}`
).replace(/\/$/, "");
export const CARE_EMAIL = "care@wansi.pk";
export const CARE_MAILTO = `mailto:${CARE_EMAIL}`;
export const WHATSAPP_DISPLAY = "0300 000 0000";

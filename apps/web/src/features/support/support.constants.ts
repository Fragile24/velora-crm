export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim().toLowerCase() ||
  "huynhminhthang246@gmail.com";

export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;

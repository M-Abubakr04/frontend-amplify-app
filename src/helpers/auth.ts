/** Email from remember-me cookies (`tm_email` or legacy `email`), if present. */
export function getRememberedLoginEmailFromDocument(): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie.split(";").map((c) => c.trim());
  const emailCookie =
    cookies.find((c) => c.startsWith("tm_email=")) ??
    cookies.find((c) => c.startsWith("email="));
  if (!emailCookie) return null;
  const value = decodeURIComponent(emailCookie.split("=", 2)[1] ?? "");
  return value || null;
}

/** Hide the reCAPTCHA v3 badge (DOM mutation observer). Returns disconnect cleanup. */
export function subscribeRecaptchaBadgeHide(): () => void {
  const hideBadge = () => {
    const el = document.querySelector(".grecaptcha-badge");
    if (el && el instanceof HTMLElement) el.style.display = "none";
  };
  hideBadge();
  const observer = new MutationObserver(hideBadge);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => observer.disconnect();
}

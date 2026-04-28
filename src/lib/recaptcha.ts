const RECAPTCHA_SITE_KEY =
  typeof process !== "undefined"
    ? process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY
    : undefined;

export async function getRecaptchaToken(action: string): Promise<string | null> {
  if (typeof window === "undefined" || !RECAPTCHA_SITE_KEY) return null;
  const w = window as unknown as {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (key: string, opts: { action: string }) => Promise<string>;
    };
  };
  if (!w.grecaptcha) return null;
  return new Promise<string | null>((resolve) => {
    w.grecaptcha!.ready(() => {
      w.grecaptcha!.execute(RECAPTCHA_SITE_KEY, { action })
        .then((token: string) => resolve(token))
        .catch(() => resolve(null));
    });
  });
}

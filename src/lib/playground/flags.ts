/** The test-period switches: set NEXT_PUBLIC_UPLOADS=off or NEXT_PUBLIC_GRANITE=off in Vercel and redeploy. */
export const isOn = (value: string | undefined): boolean => value?.toLowerCase() !== "off";

// literal property reads: Next inlines NEXT_PUBLIC_* at build time only in this form
export const uploadsOn = isOn(process.env.NEXT_PUBLIC_UPLOADS);
export const graniteOn = isOn(process.env.NEXT_PUBLIC_GRANITE);

// shortcut: a guess, not a speed. On an Intel integrated GPU (the browser's default on a laptop with two GPUs) page 1
// of a 10-K was still reading after 136 s (2026-10-30), so 20 pages would take far too long; raise it if a
// discrete GPU is timed to be much faster
export const GRANITE_MAX_PAGES = 5;
export const graniteAllowed = (pages: number): boolean => pages <= GRANITE_MAX_PAGES;

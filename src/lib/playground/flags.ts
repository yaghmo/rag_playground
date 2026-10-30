/** The test-period switches: set NEXT_PUBLIC_UPLOADS=off or NEXT_PUBLIC_GRANITE=off in Vercel and redeploy. */
export const isOn = (value: string | undefined): boolean => value?.toLowerCase() !== "off";

// literal property reads: Next inlines NEXT_PUBLIC_* at build time only in this form
export const uploadsOn = isOn(process.env.NEXT_PUBLIC_UPLOADS);
export const graniteOn = isOn(process.env.NEXT_PUBLIC_GRANITE);

// shortcut: timed once, on the RTX 4070 (2026-10-30): 20 pages in a few seconds. An Intel integrated GPU was still on
// page 1 of a 10-K after 136 s; there the per-page stall timer in read.ts gives up and the browser reading stays.
export const GRANITE_MAX_PAGES = 100;
export const graniteAllowed = (pages: number): boolean => pages <= GRANITE_MAX_PAGES;

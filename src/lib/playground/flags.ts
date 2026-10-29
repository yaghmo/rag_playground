/** The test-period switches: set NEXT_PUBLIC_UPLOADS=off or NEXT_PUBLIC_GRANITE=off in Vercel and redeploy. */
export const isOn = (value: string | undefined): boolean => value?.toLowerCase() !== "off";

// literal property reads: Next inlines NEXT_PUBLIC_* at build time only in this form
export const uploadsOn = isOn(process.env.NEXT_PUBLIC_UPLOADS);
export const graniteOn = isOn(process.env.NEXT_PUBLIC_GRANITE);

// shortcut: placeholder, not timed; lower it after timing a real file with Granite-Docling on a laptop GPU
export const GRANITE_MAX_PAGES = 20;
export const graniteAllowed = (pages: number): boolean => pages <= GRANITE_MAX_PAGES;

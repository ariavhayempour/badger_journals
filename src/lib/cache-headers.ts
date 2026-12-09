import { invalidateByTag } from '@vercel/functions';

// Shared Cache-Control for SSR pages reading live DB data: edge caches briefly, then revalidates.
export const REVALIDATE_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';

export const EVENTS_CACHE_TAG = 'events';

// Event pages CDN-cache until the next UTC midnight (when their "today" rolls over); event writes purge the tag. See docs/claude/0019-cdn-caching.md
export function eventsCacheHeaders(now: Date = new Date()): Record<string, string> {
  const nextMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  const sMaxAge = Math.max(60, Math.ceil((nextMidnight - now.getTime()) / 1000));
  return {
    'Cache-Control': `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=60`,
    'Vercel-Cache-Tag': EVENTS_CACHE_TAG,
  };
}

export function applyEventsCacheHeaders(headers: Headers, now: Date = new Date()): void {
  for (const [name, value] of Object.entries(eventsCacheHeaders(now))) headers.set(name, value);
}

// A failed purge must not fail the admin write that already committed; the cache still expires at midnight.
export async function purgeEventsCache(): Promise<void> {
  try {
    await invalidateByTag(EVENTS_CACHE_TAG);
  } catch (err) {
    console.error('[cache] events tag purge failed', err);
  }
}

import "server-only";
import { decodeInventory } from "../skyblock/nbt";
import { priceBook, type PriceBook } from "../guide/pricing";

/**
 * Live prices from Hypixel's public endpoints (no API key needed):
 * the Bazaar's instant-buy price, and the lowest Buy It Now listing per item
 * across every page of the Auction House. Pets are keyed `PET:TYPE:TIER`.
 *
 * A full auction scan is about 50 pages, so the result is cached for 30
 * minutes and refreshed in the background. Callers get whatever is ready.
 */

const API = "https://api.hypixel.net/v2/skyblock";
const TTL_MS = 30 * 60 * 1000;
const PAGE_CONCURRENCY = 6;

let cache: { book: PriceBook; at: number } | null = null;
let loading: Promise<PriceBook | null> | null = null;

async function json(url: string): Promise<Record<string, unknown>> {
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return (await res.json()) as Record<string, unknown>;
}

function readAuctions(page: Record<string, unknown>, lowest: Map<string, number>) {
  for (const auction of (page.auctions as Record<string, unknown>[]) ?? []) {
    if (auction.bin !== true || typeof auction.item_bytes !== "string") continue;
    const price = Number(auction.starting_bid);
    if (!(price > 0)) continue;
    try {
      const tag = decodeInventory(auction.item_bytes)[0]?.tag as { ExtraAttributes?: Record<string, unknown> } | undefined;
      const extra = tag?.ExtraAttributes;
      let id = typeof extra?.id === "string" ? extra.id : null;
      if (!id) continue;
      if (id === "PET" && typeof extra?.petInfo === "string") {
        const pet = JSON.parse(extra.petInfo) as { type?: string; tier?: string };
        if (!pet.type || !pet.tier) continue;
        id = `PET:${pet.type}:${pet.tier}`;
      }
      const seen = lowest.get(id);
      if (seen === undefined || price < seen) lowest.set(id, price);
    } catch {
      /* skip listings we can't decode */
    }
  }
}

async function scan(): Promise<PriceBook | null> {
  try {
    const lowest = new Map<string, number>();
    const [bazaar, first] = await Promise.all([json(`${API}/bazaar`), json(`${API}/auctions?page=0`)]);
    readAuctions(first, lowest);
    const pages = Math.min(Number(first.totalPages) || 1, 120);
    for (let start = 1; start < pages; start += PAGE_CONCURRENCY) {
      const batch = Array.from({ length: Math.min(PAGE_CONCURRENCY, pages - start) }, (_, i) =>
        json(`${API}/auctions?page=${start + i}`).catch(() => null),
      );
      for (const page of await Promise.all(batch)) if (page) readAuctions(page, lowest);
    }
    // Bazaar items are never auctioned, so the two sources don't collide.
    for (const [id, product] of Object.entries((bazaar.products as Record<string, { quick_status?: { buyPrice?: number } }>) ?? {})) {
      const price = product.quick_status?.buyPrice;
      if (typeof price === "number" && price > 0) lowest.set(id, price);
    }
    const book = priceBook(lowest, Date.now());
    cache = { book, at: Date.now() };
    return book;
  } catch {
    return cache?.book ?? null;
  } finally {
    loading = null;
  }
}

/**
 * Current prices, or null if none are ready within `waitMs`. A stale book
 * is returned at once while a refresh runs in the background.
 */
export async function loadPrices(waitMs = 8000): Promise<PriceBook | null> {
  const fresh = cache && Date.now() - cache.at < TTL_MS;
  if (fresh) return cache!.book;
  loading ??= scan();
  if (cache) return cache.book;
  return Promise.race([loading, new Promise<null>((resolve) => setTimeout(() => resolve(null), waitMs))]);
}

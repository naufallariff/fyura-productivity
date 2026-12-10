import "server-only";
import type { LivePriceMap, LiveQuote } from "@/shared/finance/analytics";

const COINGECKO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  RENDER: "render-token",
  HYPE: "hyperliquid",
  ONDO: "ondo-finance",
  SUI: "sui",
  LINK: "chainlink",
  BNB: "binancecoin",
  XRP: "ripple",
  ADA: "cardano",
  DOGE: "dogecoin",
  AVAX: "avalanche-2",
  TON: "the-open-network",
  ARB: "arbitrum",
  OP: "optimism",
  DOT: "polkadot",
  MATIC: "matic-network",
  USDT: "tether",
  USDC: "usd-coin",
};

interface CachedQuotes {
  expiresAt: number;
  prices: LivePriceMap;
}

const MARKET_TTL_MS = 10 * 60 * 1000;
const quoteCache = new Map<string, CachedQuotes>();

async function fetchCryptoQuotes(tickers: string[]): Promise<LivePriceMap> {
  const result: LivePriceMap = {};
  const mapped: { ticker: string; id: string }[] = [];
  for (const raw of tickers) {
    const ticker = raw.toUpperCase().trim();
    const id = COINGECKO_IDS[ticker];
    if (id) mapped.push({ ticker, id });
  }
  if (!mapped.length) return result;

  try {
    const idsParam = [...new Set(mapped.map((m) => m.id))].join(",");
    const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(
      idsParam,
    )}&vs_currencies=idr&include_24hr_change=true`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    }).finally(() => clearTimeout(timer));

    if (!res.ok) return result;
    const json = (await res.json()) as Record<string, { idr?: number; idr_24h_change?: number }>;

    for (const item of mapped) {
      const entry = json[item.id];
      if (typeof entry?.idr === "number" && entry.idr > 0) {
        result[`crypto:${item.ticker}`] = {
          symbol: item.ticker,
          priceIdr: entry.idr,
          change24h:
            typeof entry.idr_24h_change === "number"
              ? Math.round(entry.idr_24h_change * 100) / 100
              : null,
          source: "coingecko",
        };
      }
    }
  } catch {
    // Graceful fallback to ledger cost-basis when offline or rate-limited
  }
  return result;
}

async function fetchSingleIdxQuote(ticker: string): Promise<LiveQuote | null> {
  const clean = ticker.toUpperCase().trim();
  if (!clean) return null;
  const yahooSymbol = clean.includes(".") ? clean : `${clean}.JK`;

  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      yahooSymbol,
    )}?interval=1d&range=2d`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0",
        Accept: "application/json",
      },
    }).finally(() => clearTimeout(timer));

    if (!res.ok) return null;
    const data = (await res.json()) as {
      chart?: {
        result?: {
          meta?: {
            regularMarketPrice?: number;
            chartPreviousClose?: number;
            previousClose?: number;
          };
        }[];
      };
    };
    const meta = data.chart?.result?.[0]?.meta;
    const price = meta?.regularMarketPrice;
    if (typeof price !== "number" || price <= 0) return null;
    const prev = meta?.chartPreviousClose ?? meta?.previousClose;
    const change24h =
      typeof prev === "number" && prev > 0
        ? Math.round(((price - prev) / prev) * 10000) / 100
        : null;

    return {
      symbol: clean,
      priceIdr: price,
      change24h,
      source: "yahoo",
    };
  } catch {
    return null;
  }
}

export async function fetchLiveMarketQuotes(
  input: { equities: string[]; crypto: string[] },
  forceRefresh = false,
): Promise<LivePriceMap> {
  const sortedEquities = [...new Set(input.equities)].sort();
  const sortedCrypto = [...new Set(input.crypto)].sort();
  const cacheKey = `${sortedEquities.join(",")}|${sortedCrypto.join(",")}`;

  const cached = quoteCache.get(cacheKey);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.prices;
  }

  const [cryptoQuotes, equityResults] = await Promise.all([
    fetchCryptoQuotes(sortedCrypto),
    Promise.all(sortedEquities.slice(0, 15).map((sym) => fetchSingleIdxQuote(sym))),
  ]);

  const combined: LivePriceMap = { ...cryptoQuotes };
  for (const q of equityResults) {
    if (q) combined[`equity:${q.symbol}`] = q;
  }

  // Keep previous quotes if upstream failed temporarily so UI doesn't flash blank
  const merged = Object.keys(combined).length > 0 ? combined : (cached?.prices ?? {});
  quoteCache.set(cacheKey, {
    expiresAt: Date.now() + MARKET_TTL_MS,
    prices: merged,
  });

  return merged;
}

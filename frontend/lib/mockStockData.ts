import type { Stock, OHLCV } from "@/types/stock";

export const mockResearchSessions = 4600;

export const mockStocks: Stock[] = [
  {
    code: "7203",
    name: "トヨタ自動車",
    market: "JP",
    exchange: "東証プライム",
    sector: "輸送用機器",
    currency: "JPY",
    price: 2850,
    previousClose: 2812,
    change: 38,
    changePercent: 1.35,
    marketCap: 45000000000000,
    volume: 28500000,
    per: 10.8,
    pbr: 1.12,
    roe: 10.4,
    roa: 4.8,
    dividendYield: 3.51,
    payoutRatio: 38,
    equityRatio: 42.5,
  },
  {
    code: "7267",
    name: "本田技研工業",
    market: "JP",
    exchange: "東証プライム",
    sector: "輸送用機器",
    currency: "JPY",
    price: 1550,
    previousClose: 1565,
    change: -15,
    changePercent: -0.96,
    marketCap: 7500000000000,
    volume: 12000000,
    per: 9.2,
    pbr: 0.82,
    roe: 8.9,
    roa: 3.7,
    dividendYield: 4.39,
    payoutRatio: 40,
    equityRatio: 38.2,
  },
  {
    code: "8306",
    name: "三菱UFJフィナンシャル・グループ",
    market: "JP",
    exchange: "東証プライム",
    sector: "銀行業",
    currency: "JPY",
    price: 1950,
    previousClose: 1925,
    change: 25,
    changePercent: 1.30,
    marketCap: 23000000000000,
    volume: 42000000,
    per: 11.2,
    pbr: 1.05,
    roe: 9.4,
    roa: 0.6,
    dividendYield: 3.28,
    payoutRatio: 40,
    equityRatio: 5.2,
  },
  {
    code: "3289",
    name: "東急不動産ホールディングス",
    market: "JP",
    exchange: "東証プライム",
    sector: "不動産業",
    currency: "JPY",
    price: 1150,
    previousClose: 1138,
    change: 12,
    changePercent: 1.05,
    marketCap: 830000000000,
    volume: 3200000,
    per: 9.8,
    pbr: 0.92,
    roe: 9.4,
    roa: 3.2,
    dividendYield: 3.91,
    payoutRatio: 38,
    equityRatio: 30.5,
  },
  {
    code: "AAPL",
    name: "Apple",
    market: "US",
    exchange: "NASDAQ",
    sector: "Technology",
    currency: "USD",
    price: 250,
    previousClose: 247,
    change: 3,
    changePercent: 1.21,
    marketCap: 3750000000000,
    volume: 45000000,
    per: 30.2,
    pbr: 42.1,
    roe: 139.4,
    roa: 22.5,
    dividendYield: 0.42,
    payoutRatio: 13,
    equityRatio: 18.5,
  },
];

export function getStock(code: string): Stock | undefined {
  return mockStocks.find(
    (stock) => stock.code.toUpperCase() === code.toUpperCase()
  );
}

// 再現性のある疑似乱数
function createRandom(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// 株価チャート用のモックデータを生成
export function generateMockOHLCV(
  stock: Stock,
  days = 500
): OHLCV[] {
  const seed = Array.from(stock.code).reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0
  );

  const random = createRandom(seed);
  const data: OHLCV[] = [];

  let price = stock.price * 0.75;

  const date = new Date("2025-12-31T00:00:00Z");

  for (let remaining = days - 1; remaining > 0;) {
    date.setUTCDate(date.getUTCDate() - 1);
    if (![0, 6].includes(date.getUTCDay())) remaining--;
  }

  while (data.length < days) {
    const day = date.getUTCDay();

    // 土日を除外
    if (day !== 0 && day !== 6) {
      const open = price;
      const change = (random() - 0.5) * price * 0.04 + (stock.price - price) * 0.006;
      const close = Math.max(1, open + change);

      const high =
        Math.max(open, close) * (1 + random() * 0.015);

      const low =
        Math.min(open, close) * (1 - random() * 0.015);

      const volume = Math.floor(
        stock.volume * (0.4 + random() * 1.2)
      );

      data.push({
        time: date.toISOString().split("T")[0],
        open,
        high,
        low,
        close,
        volume,
      });

      price = close;
    }

    date.setUTCDate(date.getUTCDate() + 1);
  }

  if (data.length === 0) return [];

  // 最終終値を銘柄の設定株価に合わせる
  const scale = stock.price / data[data.length - 1].close;

  const scaled = data.map((item) => ({
    ...item,
    open: Number((item.open * scale).toFixed(2)),
    high: Number((item.high * scale).toFixed(2)),
    low: Number((item.low * scale).toFixed(2)),
    close: Number((item.close * scale).toFixed(2)),
  }));
  const latest = scaled.at(-1)!;
  latest.volume = stock.volume;
  const previous = scaled.at(-2);
  if (previous) {
    previous.close = stock.previousClose;
    previous.high = Math.max(previous.high, previous.close);
    previous.low = Math.min(previous.low, previous.close);
    latest.open = previous.close;
    latest.high = Math.max(latest.high, latest.open);
    latest.low = Math.min(latest.low, latest.open);
  }
  return scaled;
}

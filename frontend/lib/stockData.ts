import { mockCreditData } from "./creditSupply.ts";
import { generateMockOHLCV, getStock, mockResearchSessions, mockStocks } from "./mockStockData.ts";
import type { Fundamentals, StockDataSource } from "../types/stockResearch";

// Explicit synthetic fixtures. Omitted fields simulate an incomplete feed.
const profiles: Record<string, Omit<Fundamentals, "years"> & { base: number; dividend: number; growth: number }> = {
  "7203": { base: 38000, dividend: 55, growth: .055, roic: 8.1, evEbitda: 7.3, currentRatio: 122, netDebtEquity: .73, progressiveDividend: null, doe: 3.9, buybacks: 620, eventDays: 18 },
  "7267": { base: 15400, dividend: 47, growth: .035, roic: 6.8, evEbitda: 6.1, currentRatio: 135, netDebtEquity: .58, progressiveDividend: null, doe: null, buybacks: 410, eventDays: 12 },
  "8306": { base: 8900, dividend: 32, growth: .045, roic: null, evEbitda: null, currentRatio: null, netDebtEquity: null, progressiveDividend: true, doe: null, buybacks: 380, eventDays: 3 },
  "3289": { base: 960, dividend: 26, growth: -.025, roic: 4.9, evEbitda: 10.7, currentRatio: 98, netDebtEquity: 1.54, progressiveDividend: false, doe: null, buybacks: 12, eventDays: 11 },
  AAPL: { base: 330, dividend: .82, growth: .06, roic: 47, evEbitda: 21, currentRatio: 91, netDebtEquity: .62, progressiveDividend: null, doe: null, buybacks: 78, eventDays: null },
};

export const stockData: StockDataSource = {
  async list() {
    return mockStocks;
  },
  async research(code) {
    const stock = getStock(code);
    if (!stock) return undefined;
    const profile = profiles[stock.code];
    const history = generateMockOHLCV(stock, mockResearchSessions);
    const benchmark = generateMockOHLCV({ ...stock, code: stock.market, price: 100, previousClose: 99, volume: 1 }, mockResearchSessions).slice(-21);
    let fundamentals: Fundamentals | null = null;
    if (profile) {
      const { base, dividend, growth, ...metrics } = profile;
      const bank = stock.sector === "銀行業";
      const unit = 1e9;
      fundamentals = {
        ...metrics,
        buybacks: metrics.buybacks == null ? null : metrics.buybacks * unit,
        years: Array.from({ length: 6 }, (_, index) => {
          const revenue = base * (1 + growth) ** index * unit;
          const dividendFactor = stock.code === "3289" && index === 2 ? 0.85 : 1 + index * .09;
          return {
            year: 2020 + index, revenue, operatingProfit: bank ? null : revenue * .11,
            netIncome: revenue * .075, eps: stock.price / stock.per / (1 + growth) ** (5 - index),
            operatingCash: revenue * .13, investingCash: -revenue * .09, financingCash: -revenue * .022,
            capex: bank ? null : revenue * .065, dividend: dividend * dividendFactor,
            per: stock.per * (1 + (5 - index) * .045), pbr: stock.pbr * (1 + (5 - index) * .025),
          };
        }),
      };
    }
    return { stock, history, benchmark, fundamentals, credit: mockCreditData(stock) };
  },
};

export async function listResearch() {
  const results = await Promise.all((await stockData.list()).map(({ code }) => stockData.research(code)));
  return results.filter((item) => item !== undefined);
}

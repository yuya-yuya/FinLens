import { safeRatio } from "./creditSupply.ts";
import { mockNewsSource, groupNews, newsAsOf, newsDirection, relatedNews, sentiment } from "./marketNews.ts";
import { collectObservations, type EvaluationSnapshot, type Observations } from "./parameterEvaluation.ts";
import { stockData } from "./stockData.ts";
import { calculateSMA } from "./technicalAnalysis.ts";
import type { StockResearch } from "../types/stockResearch";
import type { MarketNewsSource } from "../types/marketNews";

export type RankingNews = { score: number | null; known: number; total: number; date: string; headline: string | null; risk: string | null };
export type RankingInput = {
  snapshot: EvaluationSnapshot;
  news: RankingNews | null;
  specialDividend: "unknown" | "included" | "none";
  date: string | null;
};
export type RankingHistory = { date: string; inputs: RankingInput[] };
export type RankingDataset = { current: RankingInput[]; history: RankingHistory[] };

export interface RankingDataSource {
  current(): Promise<RankingInput[]>;
  history(): Promise<RankingHistory[]>;
}

const spread = (top: number | null | undefined, bottom: number | null | undefined) => {
  const fraction = safeRatio(top, bottom);
  return fraction == null ? null : (fraction - 1) * 100;
};

export function rankingInput(research: StockResearch, news: RankingNews | null = null): RankingInput {
  const snapshot = collectObservations(research);
  const fiscal = research.fundamentals?.years.at(-1);
  const previous = research.fundamentals?.years.at(-2);
  const consecutive = fiscal && previous && fiscal.year === previous.year + 1;
  const years = research.fundamentals?.years ?? [];
  const past = years.slice(0, -1).map(({ per }) => per).filter((per) => Number.isFinite(per) && per > 0).sort((a, b) => a - b);
  const middle = Math.floor(past.length / 2);
  const median = past.length < 2 ? null : past.length % 2 ? past[middle] : (past[middle - 1] + past[middle]) / 2;
  const first = years.at(-6);
  const dividendRatio = fiscal && first && fiscal.year - first.year === 5 ? safeRatio(fiscal.dividend, first.dividend) : null;
  const cashMargin = safeRatio(fiscal?.operatingCash, fiscal?.revenue);
  const debt = research.fundamentals?.netDebtEquity;
  const last = research.history.at(-1);
  const sma = (period: number) => calculateSMA(research.history.slice(-period), period).at(-1)?.value;
  const dailyDate = last?.time ?? null;
  const yearDate = fiscal ? `${fiscal.year}年度` : null;
  const point = (value: number | null, date = dailyDate, source = "FinLens モック株価・日足") => ({ value, date, source });
  const financial = (value: number | null) => point(value, yearDate, "FinLens モック財務");
  const observations: Observations = {
    ...snapshot.observations,
    epsGrowth: financial(consecutive ? spread(fiscal.eps, previous.eps) : null),
    operatingCashMargin: financial(cashMargin == null ? null : cashMargin * 100),
    netCash: financial(debt == null ? null : -debt * 100),
    valuationRelative: point(research.stock.per > 0 ? safeRatio(research.stock.per, median) : null, dailyDate, "FinLens モック株価・年度PER履歴"),
    dividendGrowthHistory: financial(dividendRatio == null ? null : 100 * (dividendRatio ** .2 - 1)),
    trendSpread: point(spread(sma(25), sma(75))),
    supportGap: point(spread(last?.close, snapshot.observations.support?.value)),
    oversoldRsi: snapshot.observations.rsi,
    oversoldDeviation: snapshot.observations.deviation,
    bandGap: point(spread(last?.close, snapshot.observations.bbLower?.value)),
  };
  const special = years.slice(-6).map(({ specialDividend }) => specialDividend);
  return {
    snapshot: { ...snapshot, observations }, news, date: dailyDate,
    specialDividend: special.some((value) => value != null && value > 0) ? "included" :
      special.length >= 6 && special.every((value) => value === 0) ? "none" : "unknown",
  };
}

const mockRankingSource: RankingDataSource = {
  async current() {
    const source: MarketNewsSource = mockNewsSource;
    const [stocks, articles] = await Promise.all([stockData.list(), source.listArticles()]);
    const groups = groupNews(articles);
    const rows = await Promise.all(stocks.map(async ({ code }) => {
      const research = await stockData.research(code);
      if (!research) return null;
      const related = relatedNews(groups, [code]);
      const summary = sentiment(related);
      return rankingInput(research, { score: summary.score, known: summary.known, total: related.length, date: newsAsOf,
        headline: related.find(({ primary }) => (newsDirection(primary) ?? 0) > 0)?.primary.title ?? null, risk: related.find(({ primary }) => primary.risk)?.primary.risk ?? null });
    }));
    return rows.filter((row) => row !== null);
  },
  // Price series alone cannot provide point-in-time fundamentals and evaluations.
  async history() { return []; },
};

export async function loadRankingData(source: RankingDataSource = mockRankingSource): Promise<RankingDataset> {
  const [current, history] = await Promise.all([source.current(), source.history()]);
  return { current, history };
}

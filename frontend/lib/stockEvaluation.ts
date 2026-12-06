import { classifySector } from "./evaluationDefinitions.ts";
import { technicalSnapshot } from "./technicalAnalysis.ts";
import type { StockResearch } from "../types/stockResearch";

export const ratingLabels = {
  value: "割安性", yield: "配当魅力度", sustainability: "配当持続性",
  health: "財務健全性", profitability: "収益性", growth: "成長性",
  returns: "株主還元", pullback: "押し目適性", swing: "スイング適性",
};

type Rating = { stars: number | null; reason: string };
const rating = (value: number | null, reason: string): Rating => ({
  stars: value == null || !Number.isFinite(value) ? null : Math.max(1, Math.min(5, Math.round(value))),
  reason,
});
function weightedScore(values: { value: number | null; weight: number }[]) {
  if (values.some(({ value }) => value == null || !Number.isFinite(value))) return null;
  return values.reduce((sum, { value, weight }) => sum + Math.max(1, Math.min(5, value!)) * weight / 5, 0);
}

export function dividendHistory(years: NonNullable<StockResearch["fundamentals"]>["years"]) {
  const recent = years.slice(-6);
  const complete = recent.length === 6 && recent.slice(1).every(({ year }, index) => year === recent[index].year + 1);
  const last = years.at(-1);
  const previous = years.at(-2);
  let streak = 0;
  for (let index = years.length - 1; index > 0; index--) {
    if (years[index].year !== years[index - 1].year + 1 || years[index].dividend <= years[index - 1].dividend) break;
    streak++;
  }
  return {
    cut: complete ? recent.slice(1).some(({ dividend }, index) => dividend < recent[index].dividend) : null,
    growth: last && previous && last.year === previous.year + 1 && previous.dividend > 0 ? 100 * (last.dividend / previous.dividend - 1) : null,
    streak: last && previous ? streak : null,
    streakLowerBound: streak > 0 && streak === years.length - 1,
  };
}

export function evaluateStock({ stock, history, benchmark, fundamentals }: StockResearch) {
  const daily = technicalSnapshot(history);
  const current = history.at(-1);
  const reference = history.at(-21);
  const benchmarkStart = benchmark.at(-21);
  const benchmarkEnd = benchmark.at(-1);
  const relativeStrength = current && reference && benchmarkStart && benchmarkEnd &&
    current.time === benchmarkEnd.time && reference.time === benchmarkStart.time && reference.close > 0 && benchmarkStart.close > 0
    ? 100 * (current.close / reference.close - benchmarkEnd.close / benchmarkStart.close) : null;
  const high = history.length >= 252 ? Math.max(...history.slice(-252).map((bar) => bar.high)) : null;
  const drop = current && high ? 100 * (1 - current.close / high) : null;
  const deviation = current && daily.sma25 ? 100 * (current.close / daily.sma25 - 1) : null;
  const years = fundamentals?.years ?? [];
  const dividends = dividendHistory(years);
  const last = years.at(-1);
  const previous = years.at(-2);
  const growth = last && previous && last.year === previous.year + 1 && previous.revenue > 0 ? 100 * (last.revenue / previous.revenue - 1) : null;
  const profitDelta = last && previous && last.year === previous.year + 1 ? last.netIncome - previous.netIncome : null;
  const downturn = growth == null || profitDelta == null ? null : growth < 0 || profitDelta < 0;
  const bank = stock.sector === "銀行業";
  const withinBand = daily.bands && current ? current.close >= daily.bands.lower : null;
  const pullback = rating(drop == null || deviation == null || daily.rsi == null || daily.adx == null || daily.volumeRatio == null || withinBand == null || downturn == null ? null :
    downturn ? 1 : 1 + Number(drop >= 5 && drop <= 20) + Number(deviation >= -5 && deviation <= 2) +
    Number(daily.rsi >= 35 && daily.rsi <= 55 && withinBand) + Number(daily.adx >= 20 && daily.volumeRatio <= 1.5),
  "252日高値、25日線乖離、RSI・下限バンド、ADX・出来高、売上と純利益の前年比");
  const turnover = current ? current.close * current.volume : null;
  const turnoverYen = turnover == null ? null : turnover * (stock.currency === "USD" ? mockUsdJpy : 1);
  const rr = current && daily.support != null && daily.resistance != null && daily.support < current.close && daily.resistance > current.close
    ? (daily.resistance - current.close) / (current.close - daily.support) : null;
  const atrPct = current && daily.atr != null && current.close > 0 ? 100 * daily.atr / current.close : null;
  const swingInputs = [
    { label: "トレンド", weight: 20, value: deviation == null || daily.adx == null ? null : deviation >= 0 ? 2 + daily.adx / 12 : 1 },
    { label: "流動性", weight: 15, value: turnoverYen == null || daily.averageVolume == null ? null : Math.min(turnoverYen / 2e8, daily.averageVolume / 2e5) },
    { label: "出来高動向", weight: 15, value: daily.volumeRatio == null ? null : daily.volumeRatio * 3 },
    { label: "押し目適性", weight: 15, value: pullback.stars },
    { label: "モメンタム", weight: 10, value: relativeStrength == null || daily.histogram == null ? null : 3 + relativeStrength / 4 + Math.sign(daily.histogram) },
    { label: "ボラティリティ", weight: 10, value: atrPct == null ? null : 5 - Math.abs(atrPct - 2) },
    { label: "リスクリワード", weight: 10, value: rr == null ? null : 1 + rr * 1.5 },
    { label: "イベントリスク", weight: 5, value: fundamentals?.eventDays == null ? null : fundamentals.eventDays <= 3 ? 1 : fundamentals.eventDays <= 7 ? 3 : 5 },
  ].map((input) => ({ ...input, value: rating(input.value, "").stars }));
  const swingScore = weightedScore(swingInputs);
  const longRatings = {
    value: rating(stock.per > 0 && stock.pbr > 0 ? 6 - (stock.per / 12 + stock.pbr / 1.3) : null, "黒字PERとPBRを12倍・1.3倍の基準と比較"),
    yield: rating(stock.dividendYield / .9, "配当利回りを0.9ポイント刻みで評価"),
    sustainability: rating(dividends.cut == null || stock.payoutRatio < 0 ? null : (dividends.cut ? 3 : 6) - stock.payoutRatio / 30, "過去5年間の減配と配当性向"),
    health: bank ? rating(null, "銀行の自己資本規制指標（CET1比率など）がデータにありません") : rating(fundamentals?.netDebtEquity == null ? null : stock.equityRatio / 9 - Math.max(0, fundamentals.netDebtEquity - 1), "自己資本比率とネットD/E"),
    profitability: rating(bank ? stock.roe / 3 : (stock.roe / 3 + stock.roa / 1.5) / 2, bank ? "銀行業のROE" : "ROEとROA"),
    growth: rating(growth == null || downturn == null ? null : downturn ? 1 : 2 + growth / 2, "売上高と純利益の前年比"),
    returns: rating(fundamentals?.buybacks == null ? null : stock.dividendYield / 1.5 + 100 * fundamentals.buybacks / stock.marketCap, "配当利回りと自社株買いの時価総額比"),
  };
  const longScore = weightedScore(Object.values(longRatings).map(({ stars: value }) => ({ value, weight: 100 / 7 })));
  return {
    daily, drop, deviation, downturn, growth, profitDelta, turnover, relativeStrength, atrPct, rr, dividends,
    eventDays: fundamentals?.eventDays ?? null, todayVolume: current?.volume ?? null,
    longScore, swingScore, swingInputs,
    ratings: { ...longRatings, pullback, swing: rating(swingScore == null ? null : swingScore / 20, "8項目を配点に従って加重平均") },
  };
}

export const mockUsdJpy = 150;
export const defaultScreen = {
  per: 12, pbr: 1.3, roe: 7, roa: 3, equityRatio: 35,
  marketCap: 100, dividendYield: 3.5, payoutRatio: 60,
};
export type DividendCutFilter = "none" | "cut" | "any";

export function passesDividendScreen(research: Pick<StockResearch, "stock" | "fundamentals">, limits: typeof defaultScreen, cut: DividendCutFilter) {
  const { stock, fundamentals } = research;
  const sector = classifySector(stock.sector);
  const cutHistory = dividendHistory(fundamentals?.years ?? []).cut;
  return Object.values(limits).every(Number.isFinite) &&
    (sector === "reit" || (stock.per > 0 && stock.per <= limits.per && stock.pbr > 0 && stock.pbr <= limits.pbr && stock.roe >= limits.roe)) &&
    (sector !== "general" || (stock.roa >= limits.roa && stock.equityRatio >= limits.equityRatio)) &&
    stock.marketCap * (stock.currency === "USD" ? mockUsdJpy : 1) / 1e8 >= limits.marketCap &&
    stock.dividendYield >= limits.dividendYield &&
    (sector === "reit" || (stock.payoutRatio >= 0 && stock.payoutRatio <= limits.payoutRatio)) &&
    (cut === "any" || (cutHistory != null && cutHistory === (cut === "cut")));
}

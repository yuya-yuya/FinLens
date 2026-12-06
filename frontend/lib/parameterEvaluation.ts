import { categories, categoryIds, classifySector, definition, labels, metricIds, type CategoryId, type MetricId, type Rule, type Sector, type Thresholds } from "./evaluationDefinitions.ts";
import { creditSnapshot, safeRatio } from "./creditSupply.ts";
import { evaluateStock, mockUsdJpy } from "./stockEvaluation.ts";
import { calculateAverageVolume } from "./technicalAnalysis.ts";
import type { StockResearch } from "../types/stockResearch";

export type EvaluationSettings = { weights: Partial<Record<CategoryId, number>>; rules: Partial<Record<MetricId, Thresholds>> };
export const defaultSettings: EvaluationSettings = { weights: {}, rules: {} };

export function validThresholds(values: unknown): values is Thresholds {
  return Array.isArray(values) && values.length === 4 &&
    values.every((value, index) => typeof value === "number" && Number.isFinite(value) && (!index || value > values[index - 1]));
}

export function parseSettings(raw: string | null): EvaluationSettings {
  const result: EvaluationSettings = { weights: {}, rules: {} };
  try {
    const input = JSON.parse(raw ?? "{}");
    for (const id of categoryIds) {
      const value = input?.weights?.[id];
      if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100) result.weights[id] = value;
    }
    for (const id of metricIds) {
      const value = input?.rules?.[id];
      if (definition(id).rule && validThresholds(value) &&
        (definition(id).rule?.direction !== "target" || value[0] >= 0)) result.rules[id] = value;
    }
  } catch {
    return result;
  }
  return result;
}

export function ruleFor(id: MetricId, settings: EvaluationSettings): Rule | undefined {
  const rule = definition(id).rule;
  return rule && { ...rule, thresholds: settings.rules[id] ?? rule.thresholds };
}

export function starsFor(value: number, rule: Rule) {
  const measured = rule.direction === "target" ? Math.abs(value - rule.target!) : value;
  return rule.direction === "higher"
    ? 1 + rule.thresholds.filter((threshold) => measured >= threshold).length
    : 5 - rule.thresholds.filter((threshold) => measured > threshold).length;
}

export function ruleBoundaries(rule: Rule, stars: number) {
  const format = (n: number) => n.toLocaleString("ja-JP", { maximumFractionDigits: 6 });
  const list = rule.thresholds.map(format);
  if (rule.direction === "higher") {
    return [`x < ${list[0]}`, `${list[0]} ≤ x < ${list[1]}`, `${list[1]} ≤ x < ${list[2]}`, `${list[2]} ≤ x < ${list[3]}`, `${list[3]} ≤ x`][stars - 1];
  }
  return [`${list[3]} < x`, `${list[2]} < x ≤ ${list[3]}`, `${list[1]} < x ≤ ${list[2]}`, `${list[0]} < x ≤ ${list[1]}`, `x ≤ ${list[0]}`][stars - 1];
}

type Point = { value: number | null; date: string | null; source: string };
export type Observations = Partial<Record<MetricId, Point>>;
export type MetricReport = {
  value: number | null; date: string | null; source: string; applicable: boolean;
  stars: number | null; score: number | null; label: string; delta: number | null;
  reason: string; positive: string; negative: string;
};

export function assessMetric(id: MetricId, point: Point | undefined, sector: Sector, settings: EvaluationSettings, market = "JP"): MetricReport {
  const d = definition(id);
  const rule = ruleFor(id, settings);
  const applicable = !d.excluded?.includes(sector) &&
    !(market !== "JP" && (id.startsWith("credit") || ["loanRatio", "loan", "lending", "fee", "short", "shortShare"].includes(id)));
  const value = point?.value != null && Number.isFinite(point.value) ? point.value : null;
  const valid = value != null && (!(id === "per" || id === "pbr" || id === "evEbitda") || value > 0) && !(id === "payout" && value < 0);
  const stars = applicable && valid && rule ? starsFor(value, rule) : null;
  const measured = rule?.direction === "target" ? Math.abs((value ?? 0) - rule.target!) : value;
  const reason = !applicable ? "対象業種・市場に一般基準を適用しません。" : !valid ? "評価に使える値がありません。" : !rule ? "水準の高低だけで良否を判定できない参考指標です。" :
    `${rule.direction === "target" ? "中心値からの距離" : "現在値"} ${measured?.toLocaleString("ja-JP", { maximumFractionDigits: 4 })} は「${ruleBoundaries(rule, stars!)}」に該当します。`;
  return {
    value, date: point?.date ?? null, source: point?.source ?? "データなし", applicable, stars,
    score: stars == null ? null : stars * 20, label: labels[stars ?? 0],
    delta: value != null && applicable && d.recommended != null ? value - d.recommended : null,
    reason, positive: stars != null && stars >= 4 ? "現在値が良好以上の基準を満たします。" : "評価上のプラス要因なし",
    negative: stars != null && stars <= 2 ? "現在値が暫定基準の低評価帯にあります。" : "評価上のマイナス要因なし",
  };
}

function observe(values: Partial<Record<MetricId, number | null>>, date: string | null, source: string): Observations {
  return Object.fromEntries(Object.entries(values).map(([id, value]) => [id, { value: value ?? null, date, source }]));
}

export function collectObservations(research: StockResearch) {
  const { stock: s, fundamentals: f, history } = research;
  const fiscal = f?.years.at(-1);
  const previous = f?.years.at(-2);
  const e = evaluateStock(research);
  const t = e.daily;
  const date = history.at(-1)?.time ?? null;
  const fx = s.currency === "USD" ? mockUsdJpy : 1;
  // Credit balances precede the latest quote. Use only sessions up to the balance date.
  const creditDate = research.credit?.weeks.at(-1)?.date;
  const volumeAtCreditDate = creditDate ? calculateAverageVolume(history.filter((bar) => bar.time <= creditDate)) : null;
  const c = creditSnapshot(research.credit ?? null, volumeAtCreditDate);
  const fcf = fiscal?.capex == null ? null : fiscal.operatingCash - fiscal.capex;
  const fcfMargin = safeRatio(fcf, fiscal?.revenue);
  const profitGrowth = fiscal && previous && fiscal.year === previous.year + 1 ? safeRatio(fiscal.netIncome, previous.netIncome) : null;
  const buybackYield = safeRatio(f?.buybacks, s.marketCap);
  const quoteSource = "FinLens モック株価";
  const fiscalSource = "FinLens モック財務";
  const observations: Observations = {
    ...observe({ price: s.price, previousClose: s.previousClose, change: s.changePercent, marketCap: s.marketCap * fx / 1e8, volume: s.volume, per: s.per, pbr: s.pbr, yield: s.dividendYield }, date, quoteSource),
    ...observe({
      roe: s.roe, roa: s.roa, equity: s.equityRatio, payout: s.payoutRatio, roic: f?.roic, evEbitda: f?.evEbitda, current: f?.currentRatio, debt: f?.netDebtEquity,
      dividendGrowth: e.dividends.growth, streak: e.dividends.streak, cut: e.dividends.cut == null ? null : Number(!e.dividends.cut),
      progressive: f?.progressiveDividend == null ? null : Number(f.progressiveDividend), doe: f?.doe, buybacks: f?.buybacks,
      buybackYield: buybackYield == null ? null : buybackYield * 100, growth: e.growth, profitGrowth: profitGrowth == null ? null : (profitGrowth - 1) * 100,
      revenue: fiscal?.revenue, operatingProfit: fiscal?.operatingProfit, netIncome: fiscal?.netIncome, eps: fiscal?.eps, dividend: fiscal?.dividend,
      operatingCash: fiscal?.operatingCash, investingCash: fiscal?.investingCash, financingCash: fiscal?.financingCash, fcf,
      fcfMargin: fcfMargin == null ? null : fcfMargin * 100,
    }, fiscal ? `${fiscal.year}年度` : null, fiscalSource),
    ...observe({
      rsi: t.rsi, macd: t.macd, signal: t.signal, histogram: t.histogram, bbUpper: t.bands?.upper, bbMiddle: t.bands?.middle, bbLower: t.bands?.lower,
      atr: t.atr, atrPct: e.atrPct, adx: t.adx, obv: t.obv, avgVolume: t.averageVolume, volumeRatio: t.volumeRatio, support: t.support, resistance: t.resistance,
      drawdown: e.drop, deviation: e.deviation, turnover: e.turnover == null ? null : e.turnover * fx / 1e8, relative: e.relativeStrength, rr: e.rr, event: e.eventDays,
    }, date, "FinLens モック株価・日足から算出"),
    ...observe({
      creditBuy: c.buy, creditSell: c.sell, creditRatio: c.ratio, creditBuyChange: c.buyChange, creditSellChange: c.sellChange,
      creditDays: c.days, creditShare: c.buyShare, creditTrend4: c.trend4, creditTrend13: c.trend13,
      creditImproving: c.improving == null ? null : Number(c.improving),
    }, c.date, "FinLens モック信用残・週次"),
    ...observe({ loanRatio: c.loanRatio, loan: c.loan, lending: c.lending, fee: c.fee }, c.settlementDate, "FinLens モック貸借取引"),
    ...observe({ short: c.short, shortShare: c.shortShare }, c.shortDate, "FinLens モック公表空売り残"),
  };
  return { stock: s, observations, credit: c };
}
export type EvaluationSnapshot = ReturnType<typeof collectObservations>;

export function assessSnapshot(snapshot: EvaluationSnapshot, settings: EvaluationSettings) {
  const { stock, observations } = snapshot;
  const sector = classifySector(stock.sector);
  const reports = Object.fromEntries(metricIds.map((id) => [id, assessMetric(id, observations[id], sector, settings, stock.market)])) as Record<MetricId, MetricReport>;
  // A falling ratio driven by a jump in short positions is not evidence of
  // easing long positioning when the outstanding buy balance is still rising.
  if (snapshot.credit.improving && (snapshot.credit.buyChange ?? 0) > 0 && (snapshot.credit.sellChange ?? 0) > 10) {
    for (const id of ["creditTrend4", "creditTrend13"] as const) {
      const report = reports[id];
      if (report.stars == null || report.stars <= 3) continue;
      reports[id] = { ...report, stars: 3, score: 60, label: labels[3],
        reason: "倍率は低下していますが、買い残も増え、売り残が前週比10%超増えたため星3を上限とします。",
        positive: "信用倍率が低下しています。",
        negative: "買い残が積み上がる一方、売り残も急増しています。",
      };
    }
  }
  const groups = categoryIds.map((id) => {
    const category = categories[id];
    const applicable = category.ids.map((metric) => reports[metric]).filter((report) => report.applicable);
    const known = applicable.flatMap(({ score }) => score == null ? [] : [score]);
    return {
      id, name: category.name, group: category.group, weight: settings.weights[id] ?? category.weight, known: known.length, expected: applicable.length,
      score: known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null,
    };
  });
  const summarize = (group: "long" | "short" | "credit") => {
    const applicable = groups.filter((category) => category.group === group && category.weight > 0 && category.expected > 0);
    const expected = applicable.reduce((sum, row) => sum + row.expected, 0);
    const known = applicable.reduce((sum, row) => sum + row.known, 0);
    const present = applicable.filter(({ score }) => score != null);
    const weight = present.reduce((sum, row) => sum + row.weight, 0);
    const coverage = expected ? known / expected : null;
    // Avoid ranking sparse scores alongside well-covered reports.
    const score = weight && coverage != null && coverage >= .6
      ? present.reduce((sum, row) => sum + row.score! * row.weight, 0) / weight : null;
    return { score, coverage, stars: score == null ? null : Math.round(score / 20), known, expected };
  };
  const credit = summarize("credit");
  reports.creditRating = assessMetric("creditRating", { value: credit.stars, date: snapshot.credit.date, source: "FinLens モック信用需給評価" }, sector, settings, stock.market);
  return { reports, categories: groups, long: summarize("long"), short: summarize("short"), credit };
}

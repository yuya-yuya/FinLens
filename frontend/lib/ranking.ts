import { categories, categoryIds, classifySector, definition, type MetricId } from "./evaluationDefinitions.ts";
import { assessMetric, assessSnapshot, type EvaluationSettings, type MetricReport } from "./parameterEvaluation.ts";
import { periods, rankingDefinitions, type RankingDefinition, type RankingId, type RankingPeriod } from "./rankingDefinitions.ts";
import { mockUsdJpy } from "./stockEvaluation.ts";
import type { RankingDataset, RankingHistory, RankingInput } from "./rankingData.ts";

export type Component = { key: string; label: string; weight: number; score: number | null; known: number; expected: number };
type StockAssessment = ReturnType<typeof assessSnapshot>;

export type RankingRow = {
  input: RankingInput; score: number | null; overall: number | null; coverage: number | null;
  reports: StockAssessment["reports"]; components: Component[];
  reason: string; risks: string[]; rank: number | null;
  previousRank: number | null; previousScore: number | null; history: { date: string; score: number }[];
};

export function describeSources(id: RankingId, settings: EvaluationSettings) {
  const config: RankingDefinition = rankingDefinitions[id];
  return config.sources.map((source) => {
    if ("group" in source) {
      const group = source.group;
      return { key: group, label: { long: "長期総合評価", short: "短期評価", credit: "信用需給評価" }[group],
        weight: id === "swing" ? (group === "credit" ? 20 : 80) : 100,
        metrics: categoryIds.filter((key) => categories[key].group === group && (settings.weights[key] ?? categories[key].weight) > 0).flatMap((key) => [...categories[key].ids]),
      };
    }
    if ("metric" in source) {
      const category = source.category;
      const factor = category ? (settings.weights[category] ?? categories[category].weight) / categories[category].weight : 1;
      return { key: source.metric, label: definition(source.metric).name, weight: source.weight * factor, metrics: [source.metric] };
    }
    return { key: source.category, label: categories[source.category].name, weight: settings.weights[source.category] ?? categories[source.category].weight,
      metrics: [...categories[source.category].ids] };
  }).map((source, index) => ({ ...source, source: config.sources[index] }));
}

function priceYen(row: RankingRow) {
  const { currency, price } = row.input.snapshot.stock;
  return price * (currency === "USD" ? mockUsdJpy : 1);
}

function assessInput(input: RankingInput, id: RankingId, settings: EvaluationSettings, assessment: StockAssessment, improvement: number | null): RankingRow {
  const { snapshot, news, specialDividend } = input;
  const sector = classifySector(snapshot.stock.sector);
  const value = (key: MetricId) => snapshot.observations[key]?.value ?? null;
  const reports = { ...assessment.reports };
  if (id === "rising") reports.ratingChange = assessMetric("ratingChange", { value: improvement, date: input.date, source: "FinLens 時点別評価履歴" }, sector, settings);
  const components: Component[] = describeSources(id, settings).flatMap(({ key, label, weight, source }) => {
    if (!weight) return [];
    if ("group" in source) {
      const group = assessment[source.group];
      return group.expected ? [{ key, label, weight, score: group.score, known: group.known, expected: group.expected }] : [];
    }
    if ("metric" in source) {
      const result = reports[source.metric];
      return result.applicable ? [{ key, label, weight, score: result.score, known: Number(result.score != null), expected: 1 }] : [];
    }
    const category = assessment.categories.find((row) => row.id === source.category);
    return category?.expected ? [{ key, label, weight, score: category.score, known: category.known, expected: category.expected }] : [];
  });
  const expected = components.reduce((sum, row) => sum + row.expected, 0);
  const known = components.reduce((sum, row) => sum + row.known, 0);
  const coverage = id === "news" ? (news?.total ? news.known / news.total : null) : (expected ? known / expected : null);
  const active = components.filter(({ score }) => score != null);
  const weight = active.reduce((sum, row) => sum + row.weight, 0);

  let exclusion: string | null = null;
  if (id === "value") {
    if (sector === "reit") exclusion = "REIT向けのP/FFO・NAV倍率データがありません。";
    else if (value("per") == null || value("per")! <= 0) exclusion = "有効な正のPERがありません。";
  }
  if (id === "health" && sector !== "general") exclusion = "規制資本やLTV等の業種固有データがありません。";
  if (id === "credit" && snapshot.stock.market !== "JP") exclusion = "国内の信用取引・日証金貸借データの対象外です。";
  if (id === "yield" || id === "dividendGrowth" || id === "streak") {
    if (specialDividend === "included") exclusion = "通常配当と特別配当の影響を分離できません。";
    else if ((value("yield") ?? 0) <= 0 || (value("eps") ?? 0) <= 0 || (value("netIncome") ?? 0) <= 0) exclusion = "黒字の普通配当を確認できません。";
    else if (sector === "reit" && id === "dividendGrowth") exclusion = "REIT向けのFFO・分配余力データがありません。";
    else if (id === "yield" && sector !== "reit" && (value("payout") == null || value("payout")! < 0 || value("payout")! > 100))
      exclusion = "妥当な配当性向（0〜100%）を確認できません。";
    else if (id === "streak" && (value("streak") ?? 0) <= 0) exclusion = "連続増配を確認できません。";
    else if (id === "yield" && value("cut") == null) exclusion = "過去5年間の減配実績を判定できません。";
  }
  if (id === "pullback") {
    const trend = value("trendSpread");
    const gap = value("supportGap");
    if (trend == null || gap == null || value("rsi") == null) exclusion = "移動平均線・支持線・RSIのデータが不足しています。";
    else if (trend <= 0 || gap < 0 || (value("deviation") ?? Infinity) > 2 || (value("rsi") ?? Infinity) > 60)
      exclusion = "上昇構造・支持線・調整幅の候補条件に該当しません。";
  }
  if (id === "swing" && assessment.short.score == null) exclusion = "短期売買評価の入力が不足しています。";
  if (id === "oversold") {
    const measured = [value("rsi"), value("deviation"), value("bandGap")];
    if (measured.filter((item) => item != null).length < 2) exclusion = "売られすぎ判定に必要な観測値が不足しています。";
    else if (measured.filter((item, index) => item != null && item <= [35, -6, 0][index]).length < 2) exclusion = "売られすぎの候補条件は2項目以上です。";
  }
  if (id === "rising" && (improvement == null || improvement <= 0)) exclusion = improvement == null ? "1週間・1か月前の評価履歴が不足しています。" : "比較可能な期間で評価の改善がありません。";
  if (id === "news" && (news?.score == null || news.score <= 50)) exclusion = news?.score == null ? "評価可能な銘柄関連ニュースがありません。" : "銘柄関連ニュースの加重センチメントが中立以下です。";
  if (!exclusion && (coverage == null || coverage < .6 || (id !== "news" && !weight))) exclusion = "有効な設定配点のデータ充足率が60%未満、または対象指標がありません。";
  const raw = !exclusion ? (id === "news" ? news!.score : active.reduce((sum, row) => sum + row.score! * row.weight, 0) / weight) : null;
  const score = raw == null ? null : Math.round(raw * 10) / 10;
  const highlights = [...active].sort((a, b) => b.score! - a.score! || b.weight - a.weight).slice(0, 2);
  const reason = exclusion ?? (id === "news"
    ? `重複を除く評価可能ニュース${news!.known}件の加重センチメントが${score}点。${news?.headline ?? ""}`
    : id === "rising" ? `比較可能な1週間・1か月のうち、最大${improvement!.toFixed(1)}ポイント改善。`
      : highlights.map(({ label, score: points }) => `${label} ${points!.toFixed(1)}点`).join("、"));
  const risks = [
    ...((id === "credit" || id === "swing") ? snapshot.credit.risks.slice(0, 2) : []),
    ...((id === "news" || id === "swing" || id === "pullback") && news?.risk ? [news.risk] : []),
    ...((id === "yield" || id === "streak" || id === "dividendGrowth") && specialDividend === "unknown" ? ["特別配当の内訳は未取得です。表示利回りと増配履歴に一時的要因が含まれる可能性があります。"] : []),
    ...((id === "pullback" || id === "swing") && (value("profitGrowth") ?? 0) < 0 ? ["直近年度は減益です。業績悪化に伴う下落の可能性があります。"] : []),
    ...(id === "oversold" ? ["売り圧力が強く、下落が続く場合があります。"] : []),
    ...active.filter(({ score }) => score! <= 40).slice(0, 2).map(({ label }) => `${label}が低評価です。`),
  ];
  return { input, score, overall: assessment.long.score, coverage, reports, components, reason, risks, rank: null, previousRank: null, previousScore: null, history: [] };
}

const day = 86_400_000;
const key = (input: RankingInput) => `${input.snapshot.stock.market}:${input.snapshot.stock.code}`;

export function comparisonSnapshot(history: RankingHistory[], asOf: string, period: RankingPeriod) {
  const time = Date.parse(asOf);
  const target = time - periods[period][1] * day;
  const tolerance = Math.max(3, Math.round(periods[period][1] * .12)) * day;
  return [...history].filter(({ date }) => {
    const observed = Date.parse(date);
    return observed < time && (period === "current" || (observed <= target && observed >= target - tolerance));
  }).sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function assignRanks(rows: RankingRow[]) {
  let previousScore: number | null = null;
  let rank = 0;
  return rows.filter((row) => row.score != null).sort((a, b) =>
    b.score! - a.score! || (b.coverage ?? 0) - (a.coverage ?? 0) || key(a.input).localeCompare(key(b.input), "en"),
  ).map((row, index) => {
    if (row.score !== previousScore) rank = index + 1;
    previousScore = row.score;
    return { ...row, rank };
  });
}

export function calculateRanking(dataset: RankingDataset, id: RankingId, settings: EvaluationSettings, period: RankingPeriod) {
  const assess = (inputs: RankingInput[], asOf: string | null) => {
    const references = id === "rising" && asOf ? ["week", "month"].flatMap((window) => {
      const reference = comparisonSnapshot(dataset.history, asOf, window as RankingPeriod);
      return reference ? [new Map(reference.inputs.map((input) => [key(input), assessSnapshot(input.snapshot, settings).long.score]))] : [];
    }) : [];
    return inputs.map((input) => {
      const assessment = assessSnapshot(input.snapshot, settings);
      const deltas = references.flatMap((reference) => {
        const previous = reference.get(key(input));
        return previous != null && assessment.long.score != null ? [assessment.long.score - previous] : [];
      });
      return assessInput(input, id, settings, assessment, deltas.length ? Math.max(...deltas) : null);
    });
  };
  const asOf = dataset.current.flatMap(({ date }) => date ? [date] : []).sort().at(-1) ?? null;
  const reference = asOf ? comparisonSnapshot(dataset.history, asOf, period) : undefined;
  const rows = assess(dataset.current, asOf);
  return {
    rows, asOf, referenceDate: reference?.date ?? null,
    previous: reference ? assess(reference.inputs, reference.date) : [],
    series: asOf ? dataset.history.filter(({ date }) => date < asOf && (!reference || date >= reference.date))
      .sort((a, b) => a.date.localeCompare(b.date)).map(({ date, inputs }) => ({ date, rows: assess(inputs, date) })) : [],
  };
}

export const defaultFilters = {
  market: "", sector: "", marketCap: "", minPrice: "", maxPrice: "", dividend: "", per: "", pbr: "",
  credit: "", minScore: "", turnover: "", coverage: "", watchOnly: false,
};
export type RankingFilters = typeof defaultFilters;
type NumericFilter = Exclude<keyof RankingFilters, "market" | "sector" | "watchOnly">;
const filterMetrics: { key: NumericFilter; value: (row: RankingRow) => number | null; maximum?: boolean }[] = [
  { key: "marketCap", value: (row) => row.reports.marketCap.value },
  { key: "minPrice", value: priceYen },
  { key: "maxPrice", value: priceYen, maximum: true },
  { key: "dividend", value: (row) => row.reports.yield.value },
  { key: "per", value: (row) => row.reports.per.applicable && (row.reports.per.value ?? 0) > 0 ? row.reports.per.value : null, maximum: true },
  { key: "pbr", value: (row) => row.reports.pbr.applicable && (row.reports.pbr.value ?? 0) > 0 ? row.reports.pbr.value : null, maximum: true },
  { key: "credit", value: (row) => row.reports.creditRatio.applicable ? row.reports.creditRatio.value : null, maximum: true },
  { key: "minScore", value: (row) => row.score },
  { key: "turnover", value: (row) => row.reports.turnover.value },
  { key: "coverage", value: (row) => row.coverage == null ? null : row.coverage * 100 },
];

export function matchesRankingFilters(row: RankingRow, filters: RankingFilters, watch: ReadonlySet<string>) {
  const { stock } = row.input.snapshot;
  return (!filters.market || filters.market === stock.market) && (!filters.sector || filters.sector === stock.sector) &&
    (!filters.watchOnly || watch.has(stock.code)) && filterMetrics.every(({ key, value, maximum }) => {
      if (!filters[key].trim()) return true;
      const bound = Number(filters[key]);
      const actual = value(row);
      return Number.isFinite(bound) && bound >= 0 && actual != null && (maximum ? actual <= bound : actual >= bound);
    });
}

export function filterRanking(calculated: ReturnType<typeof calculateRanking>, filters: RankingFilters, watch: ReadonlySet<string>) {
  const rows = calculated.rows.filter((row) => matchesRankingFilters(row, filters, watch));
  const ranked = assignRanks(rows);
  const currentKeys = new Set(ranked.map((row) => key(row.input)));
  const previous = new Map(assignRanks(calculated.previous.filter((row) => currentKeys.has(key(row.input))))
    .map((row) => [key(row.input), row]));
  const comparable = previous.size === ranked.length && ranked.length > 1;
  const historyByDate = calculated.series.map(({ date, rows }) => ({ date, rows: new Map(rows.map((row) => [key(row.input), row.score])) }));
  return {
    rows: ranked.map((row) => {
      const prior = previous.get(key(row.input));
      const history = historyByDate.flatMap(({ date, rows }) => {
        const score = rows.get(key(row.input));
        return score == null ? [] : [{ date, score }];
      });
      if (row.input.date && row.score != null && history.length) history.push({ date: row.input.date, score: row.score });
      return { ...row, previousRank: comparable ? prior?.rank ?? null : null, previousScore: prior?.score ?? null, history };
    }),
    unranked: rows.filter((row) => row.score == null), count: rows.length,
  };
}

export const sortOptions = { rank: "順位", score: "ランキングスコア", overall: "総合評価", coverage: "データ充足率", price: "現在株価", change: "前日比", movement: "順位変動" } as const;
export type SortKey = keyof typeof sortOptions;
export function sortRanking(rows: RankingRow[], by: SortKey, ascending: boolean) {
  const value = (row: RankingRow) => {
    if (by === "price") return priceYen(row);
    if (by === "change") return row.input.snapshot.stock.changePercent;
    if (by === "movement") return row.previousRank == null || row.rank == null ? null : row.previousRank - row.rank;
    return row[by];
  };
  return [...rows].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    if (left == null || right == null) return Number(left == null) - Number(right == null) || (a.rank ?? 0) - (b.rank ?? 0);
    return (ascending ? left - right : right - left) || (a.rank ?? 0) - (b.rank ?? 0);
  });
}

export function formatRankingMetric(id: MetricId, report: MetricReport) {
  if (report.value == null) return "データ不足";
  if (!report.applicable) return "対象外";
  if (id === "cut") return report.value === 1 ? "減配なし" : "減配あり";
  return `${report.value.toLocaleString("ja-JP", { maximumFractionDigits: 2 })}${definition(id).unit}`;
}

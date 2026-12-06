import assert from "node:assert/strict";
import { test } from "node:test";
import { assignRanks, calculateRanking, comparisonSnapshot, defaultFilters, filterRanking, sortRanking } from "../lib/ranking.ts";
import { rankingIds, parseRankingId } from "../lib/rankingDefinitions.ts";
import { loadRankingData, rankingInput, type RankingInput } from "../lib/rankingData.ts";
import { assessSnapshot, defaultSettings } from "../lib/parameterEvaluation.ts";
import { stockData } from "../lib/stockData.ts";

const dataset = await loadRankingData();
const toyota = dataset.current.find(({ snapshot }) => snapshot.stock.code === "7203")!;
const apple = dataset.current.find(({ snapshot }) => snapshot.stock.code === "AAPL")!;
const reportFor = (id: Parameters<typeof calculateRanking>[1], input = toyota) =>
  calculateRanking({ current: [input], history: [] }, id, defaultSettings, "current").rows[0];

test("all 12 ranking definitions run and reused core scores match stock detail", () => {
  assert.equal(rankingIds.length, 12);
  assert.equal(parseRankingId("news"), "news");
  assert.equal(parseRankingId("constructor"), "overall");
  for (const id of rankingIds) {
    const ranked = calculateRanking(dataset, id, defaultSettings, "current");
    assert.equal(ranked.rows.length, dataset.current.length);
    assert.ok(ranked.rows.every(({ score }) => score == null || (score >= 0 && score <= 100)));
  }
  const original = assessSnapshot(toyota.snapshot, defaultSettings);
  assert.equal(reportFor("overall").score, Number(original.long.score!.toFixed(1)));
  assert.equal(reportFor("credit").score, Number(original.credit.score!.toFixed(1)));
  assert.equal(reportFor("credit", apple).score, null);
  assert.match(reportFor("credit", apple).reason, /対象外/);
  assert.equal(reportFor("swing", apple).score, Number(assessSnapshot(apple.snapshot, defaultSettings).short.score!.toFixed(1)));
  assert.equal(reportFor("news", apple).score, apple.news!.score);
});

test("ranking-specific safeguards preserve negative PER, dividend uncertainty, sector applicability and pullback conditions", async () => {
  const research = (await stockData.research("7203"))!;
  const negative = rankingInput({ ...research, stock: { ...research.stock, per: -7 } });
  assert.equal(reportFor("value", negative).score, null);
  const highButUnsafe = rankingInput({ ...research, stock: { ...research.stock, dividendYield: 15, payoutRatio: 111 } });
  assert.match(reportFor("yield", highButUnsafe).reason, /配当性向/);
  const special = rankingInput({
    ...research,
    fundamentals: { ...research.fundamentals!, years: research.fundamentals!.years.map((year) => ({ ...year, specialDividend: 10 })) },
  });
  assert.match(reportFor("yield", special).reason, /特別配当/);
  assert.ok(reportFor("yield", toyota).risks.some((risk) => risk.includes("特別配当")));
  const reit = rankingInput({ ...research, stock: { ...research.stock, sector: "J-REIT" } });
  assert.match(reportFor("health", reit).reason, /業種固有/);
  assert.match(reportFor("value", reit).reason, /P\/FFO/);
  const falling: RankingInput = { ...toyota, snapshot: { ...toyota.snapshot, observations: {
    ...toyota.snapshot.observations, rsi: { value: 20, date: null, source: "test" }, trendSpread: { value: -4, date: null, source: "test" },
  } } };
  assert.equal(reportFor("pullback", falling).score, null);
});

test("evaluation thresholds and category weights are recomputed without adding news to fundamentals", () => {
  const first = reportFor("value");
  const settings = { ...defaultSettings, rules: { per: [1, 2, 3, 4] as [number, number, number, number] } };
  const strict = calculateRanking(dataset, "value", settings, "current").rows.find(({ input }) => input === toyota)!;
  assert.ok(strict.score! < first.score!);
  assert.equal(strict.reports.per.score, assessSnapshot(toyota.snapshot, settings).reports.per.score);
  const noValue = calculateRanking({ current: [toyota], history: [] }, "value", { ...defaultSettings, weights: { value: 0 } }, "current");
  assert.equal(noValue.rows[0].score, null);
  const alternative = reportFor("overall", { ...toyota, news: { score: 100, total: 4, known: 4, date: "2025-12-31", headline: null, risk: null } });
  assert.equal(alternative.score, reportFor("overall").score);
});

test("ties share rank with deterministic ordering; a sort keeps the assigned ranks", () => {
  const toyotaRow = reportFor("overall");
  const appleRow = reportFor("overall", apple);
  const rows = assignRanks([{ ...toyotaRow, score: 80, coverage: .8 }, { ...appleRow, score: 80, coverage: 1 },
    { ...toyotaRow, input: { ...toyota, snapshot: { ...toyota.snapshot, stock: { ...toyota.snapshot.stock, code: "TEST" } } }, score: 70 }]);
  assert.deepEqual(rows.map(({ rank }) => rank), [1, 1, 3]);
  assert.equal(rows[0].input.snapshot.stock.code, "AAPL");
  const ascending = sortRanking(rows, "score", true);
  assert.equal(ascending[0].rank, 3);
  assert.equal(ascending[0].score, 70);
});

test("currency, market, multiple bounds, coverage and shared watchlist filters", () => {
  const computed = calculateRanking(dataset, "overall", defaultSettings, "current");
  const watch = new Set(["7203"]);
  const filtered = filterRanking(computed, { ...defaultFilters, market: "JP", per: "12", minPrice: "1000", maxPrice: "4000",
    minScore: "20", marketCap: "100", dividend: "3", pbr: "2", credit: "10", turnover: "1", coverage: "60", watchOnly: true }, watch);
  assert.deepEqual(filtered.rows.map(({ input }) => input.snapshot.stock.code), ["7203"]);
  assert.equal(filterRanking(computed, { ...defaultFilters, market: "US", credit: "100" }, watch).count, 0);
  assert.equal(filterRanking(computed, { ...defaultFilters, watchOnly: true }, new Set()).count, 0);
  assert.equal(filterRanking(computed, { ...defaultFilters, market: "US", minPrice: "1000" }, watch).count, 1);
  assert.equal(filterRanking(computed, { ...defaultFilters, sector: "銀行業" }, watch).count, 1);
});

test("temporal analysis accepts only saved compatible snapshots and never fabricates default movement", () => {
  const empty = calculateRanking(dataset, "overall", defaultSettings, "month");
  const standard = filterRanking(empty, defaultFilters, new Set());
  assert.ok(standard.rows.every((row) => row.previousRank == null && row.previousScore == null && row.history.length === 0));
  assert.ok(calculateRanking(dataset, "rising", defaultSettings, "current").rows.every((row) => row.score == null));
  const lowRoe = { ...toyota, date: "2025-12-24", snapshot: { ...toyota.snapshot, observations: {
    ...toyota.snapshot.observations,
    roe: { value: 0, date: "2025-12-24", source: "test fixture" },
    per: { value: 90, date: "2025-12-24", source: "test fixture" },
  } } };
  const history = [{ date: "2025-12-24", inputs: [lowRoe, apple] }, { date: "2025-12-29", inputs: [toyota, apple] }];
  assert.equal(comparisonSnapshot(history, "2025-12-31", "week")?.date, "2025-12-24");
  assert.equal(comparisonSnapshot(history, "2025-12-31", "month"), undefined);
  const historic = { current: [toyota, apple], history };
  const rising = calculateRanking(historic, "rising", defaultSettings, "week");
  assert.ok(rising.rows[0].score != null);
  const compared = filterRanking(calculateRanking(historic, "overall", defaultSettings, "week"), defaultFilters, new Set());
  assert.equal(compared.rows.find(({ input }) => input === toyota)?.history.length, 3);
  assert.ok(compared.rows.every(({ previousRank }) => previousRank != null));
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { categories, categoryIds, classifySector } from "../lib/evaluationDefinitions.ts";
import { creditSnapshot, safeRatio } from "../lib/creditSupply.ts";
import { assessMetric, assessSnapshot, collectObservations, defaultSettings, parseSettings, starsFor } from "../lib/parameterEvaluation.ts";
import { stockData } from "../lib/stockData.ts";
import { creditLimits, passesCreditScreen } from "../lib/creditScreen.ts";
import { defaultScreen, passesDividendScreen } from "../lib/stockEvaluation.ts";

test("star boundaries are inclusive on the favorable side and preserve missing and zero", () => {
  const rule = { direction: "lower", thresholds: [1, 3, 5, 10] } as const;
  const evaluate = (value: number | null) => assessMetric("creditRatio", { value, date: null, source: "test" }, "general", defaultSettings);
  assert.equal(starsFor(3, { ...rule, thresholds: [1, 3, 5, 10] }), 4);
  assert.equal(evaluate(3.00001).stars, 3);
  assert.equal(evaluate(0).score, 100);
  assert.equal(evaluate(null).score, null);
  assert.equal(evaluate(Infinity).score, null);
  assert.equal(assessMetric("per", { value: 0, date: null, source: "test" }, "general", defaultSettings).score, null);
  assert.equal(safeRatio(0, 3), 0);
  assert.equal(safeRatio(3, 0), null);
  assert.equal(safeRatio(0, 0), null);
});

test("credit missing denominators remain unknown and sell increases and fees are risks", () => {
  const latest = { date: "2025-12-26", buy: 100, sell: 0 };
  const supply = {
    weeks: [{ date: "2025-12-19", buy: 100, sell: 2 }, latest], shares: 0,
    loan: 10, lending: 0, fee: .5, short: null, settlementDate: null, shortDate: null,
  };
  const result = creditSnapshot(supply, 0);
  assert.equal(result.ratio, null);
  assert.equal(result.loanRatio, null);
  assert.equal(result.buyShare, null);
  assert.equal(result.days, null);
  assert.equal(result.improving, null);
  assert.ok(result.risks.some((risk) => risk.includes("逆日歩")));
  assert.ok(creditSnapshot({ ...supply, weeks: [supply.weeks[0], { ...latest, sell: 10 }] }, 10).risks.some((risk) => risk.includes("売り残")));
});

test("industry exclusions apply to scores and screening for banks, insurance and REITs", async () => {
  const fixture = (await stockData.research("7203"))!;
  for (const [sector, group] of [["銀行業", "bank"], ["保険業", "insurance"], ["J-REIT", "reit"]] as const) {
    assert.equal(classifySector(sector), group);
    const adjusted = { ...fixture, stock: { ...fixture.stock, sector, roa: 0, equityRatio: 0 } };
    assert.equal(passesDividendScreen(adjusted, defaultScreen, "none"), true);
    const report = assessSnapshot(collectObservations(adjusted), defaultSettings);
    assert.equal(report.reports.roa.applicable, false);
    assert.equal(report.reports.equity.score, null);
    assert.equal(report.reports.per.applicable, group !== "reit");
    assert.ok(report.long.expected < assessSnapshot(collectObservations(fixture), defaultSettings).long.expected);
  }
});

test("scores use unique inputs, configured weights, coverage and screening gating", async () => {
  const ids = categoryIds.flatMap((id) => [...categories[id].ids]);
  assert.equal(new Set(ids).size, ids.length);
  const snapshot = collectObservations((await stockData.research("7203"))!);
  const result = assessSnapshot(snapshot, defaultSettings);
  assert.deepEqual(result.categories.filter((group) => group.group === "credit").map((group) => group.weight), [25, 20, 20, 15, 10, 10]);
  assert.equal(result.credit.coverage, 1);
  assert.equal(passesCreditScreen(snapshot, result.credit, creditLimits), true);
  const modified = parseSettings(JSON.stringify({ weights: { positioning: 100, value: -1 }, rules: { creditRatio: [.01, .02, .03, .04], per: [4, 3, 2, 1] } }));
  assert.equal(modified.weights.value, undefined);
  assert.equal(modified.rules.per, undefined);
  const strict = assessSnapshot(snapshot, modified);
  assert.ok(strict.credit.score! < result.credit.score!);
  assert.equal(passesCreditScreen(snapshot, strict.credit, creditLimits), false);
  const empty = assessSnapshot({ ...snapshot, observations: {} }, defaultSettings);
  assert.equal(empty.credit.score, null);
  assert.equal(empty.credit.coverage, 0);
  const american = assessSnapshot(collectObservations((await stockData.research("AAPL"))!), defaultSettings);
  assert.equal(american.credit.coverage, null);
  assert.equal(american.credit.stars, null);
});

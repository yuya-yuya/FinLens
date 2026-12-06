import assert from "node:assert/strict";
import test from "node:test";
import { calculateBook, emptyPlan, exitDecision, planError, positionMetrics, tradeError,
  type SellFactor, type Trade } from "../lib/swingPositions.ts";

const purchase: Trade = { code: "7203", side: "buy", shares: 100, price: 1000, date: "2025-12-01" };
const add: Trade = { ...purchase, price: 1300, shares: 50, date: "2025-12-04" };
const sale: Trade = { ...add, side: "sell", price: 1200, date: "2025-12-08" };

test("additional lots use a weighted cost and a partial sale preserves the remaining cost basis", () => {
  const other = { ...purchase, code: "AAPL", price: 200 };
  const { holdings, history } = calculateBook([purchase, other, add, sale]);
  assert.deepEqual(holdings.get("7203"), { shares: 100, cost: 110000, opened: purchase.date });
  assert.equal(holdings.get("AAPL")?.cost, 20000);
  assert.equal(history.at(-1)?.realized, 5000);
  const metrics = positionMetrics(holdings.get("7203")!, 1210, emptyPlan, []);
  assert.equal(metrics.average, 1100);
  assert.equal(metrics.value, 121000);
  assert.equal(metrics.unrealized, 11000);
  assert.equal(metrics.returnPercent, 10);
});

test("a complete sale keeps its realized loss and a new holding starts on the new acquisition date", () => {
  const close = { ...sale, price: 900, shares: 100 };
  assert.equal(calculateBook([purchase, close]).holdings.has(purchase.code), false);
  const reopened = { ...purchase, date: "2025-12-10" };
  const { holdings, history } = calculateBook([purchase, close, reopened]);
  assert.equal(history[1].realized, -10000);
  assert.equal(holdings.get(purchase.code)?.opened, reopened.date);
});

test("trade and plan validation rejects oversells, out-of-order dates and invalid exit thresholds", () => {
  assert.ok(tradeError(sale, [purchase], "2025-12-31", 49));
  assert.ok(tradeError(purchase, [add], "2025-12-31", 100));
  assert.ok(tradeError({ ...add, shares: 1.25 }, [purchase], "2025-12-31", 100));
  assert.ok(tradeError(add, [purchase], "2025-12-02", 100));
  assert.equal(tradeError(add, [purchase], "2025-12-31", 100), null);
  assert.ok(planError({ ...emptyPlan, target: 900, stop: 1000 }));
  assert.ok(planError({ ...emptyPlan, trailPercent: 100 }));
});

test("trailing stop uses the peak close since opening and takes precedence when it is tighter", () => {
  const holding = { shares: 100, cost: 100000, opened: "2025-12-01" };
  const bar = (time: string, close: number) => ({ time, close, open: close, high: close, low: close, volume: 1 });
  const plan = { target: 1200, stop: 850, trailPercent: 25 };
  const metrics = positionMetrics(holding, 950, plan, [bar("2025-11-30", 1500), bar("2025-12-01", 1200)]);
  assert.equal(metrics.peak, 1200);
  assert.equal(metrics.trailingStop, 900);
  assert.equal(metrics.ratio, 2);
  assert.deepEqual(exitDecision([], 875, plan, metrics.trailingStop).triggers, ["トレーリングストップに到達しました。"]);
});

test("sell decision has five levels, skips unknown factors and prioritizes configured price triggers", () => {
  const factor = (pressure: SellFactor["pressure"]): SellFactor => ({ label: "", reason: "", pressure });
  const cases = [[-1], [-1, 0], [-1, 1], [1, 0], [1]] as const;
  assert.deepEqual(cases.map((values) => exitDecision([...values.map(factor), factor(null)], 1000, emptyPlan, null).level), [1, 2, 3, 4, 5]);
  const profit = exitDecision([factor(-1)], 1100, { ...emptyPlan, target: 1100 }, null);
  assert.equal(profit.level, 5);
  assert.deepEqual(profit.triggers, ["利確目標に到達しました。"]);
});

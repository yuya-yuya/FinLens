import assert from "node:assert/strict";
import { test } from "node:test";
import { aggregateOHLCV, bollingerBands, calculateSMA, calculateVolumeRatio, technicalSnapshot } from "../lib/technicalAnalysis.ts";
import { defaultScreen, dividendHistory, evaluateStock, passesDividendScreen } from "../lib/stockEvaluation.ts";
import { stockData } from "../lib/stockData.ts";
import type { OHLCV } from "../types/stock";

function bars(length: number, price: (index: number) => number, volume = 100): OHLCV[] {
  return Array.from({ length }, (_, index) => {
    const close = price(index);
    return { time: new Date(Date.UTC(2025, 0, index + 1)).toISOString().slice(0, 10), open: close, close, high: close + 1, low: close - 1, volume };
  });
}

test("OHLCV aggregation keeps Monday week starts, first open, extrema, last close and total volume", () => {
  const data = bars(7, (index) => 10 + index);
  assert.deepEqual(aggregateOHLCV(data, "weekly"), [
    { time: "2024-12-30", open: 10, high: 15, low: 9, close: 14, volume: 500 },
    { time: "2025-01-06", open: 15, high: 17, low: 14, close: 16, volume: 200 },
  ]);
  assert.deepEqual(aggregateOHLCV(data, "monthly"), [
    { time: "2025-01-01", open: 10, high: 17, low: 9, close: 16, volume: 700 },
  ]);
});

test("moving averages, Bollinger bands and volume exclude unavailable lookbacks", () => {
  const data = bars(21, (index) => index + 10);
  assert.deepEqual(calculateSMA(data, 5).at(0), { time: "2025-01-05", value: 12 });
  assert.equal(calculateSMA(data, 25).length, 0);
  assert.equal(bollingerBands(data)[0].middle, 19.5);
  assert.ok(Math.abs(bollingerBands(data)[0].upper - (19.5 + 2 * Math.sqrt(33.25))) < 1e-10);
  assert.equal(calculateVolumeRatio(data.slice(1)), null);
  data[20].volume = 250;
  assert.equal(calculateVolumeRatio(data), 2.5);
  assert.equal(calculateVolumeRatio(bars(21, () => 20, 0)), null);
});

test("Wilder indicators, MACD, OBV and support/resistance on known series", () => {
  const empty = technicalSnapshot([]);
  for (const key of ["rsi", "macd", "atr", "adx", "obv", "support", "resistance"] as const) assert.equal(empty[key], null);
  const flat = technicalSnapshot(bars(40, () => 20));
  assert.equal(flat.rsi, 50);
  assert.equal(flat.adx, 0);
  assert.equal(flat.atr, 2);
  assert.equal(flat.obv, 0);
  assert.equal(technicalSnapshot(bars(27, (index) => 20 + index)).adx, null);
  const rising = technicalSnapshot(bars(40, (index) => 20 + index));
  assert.equal(rising.rsi, 100);
  assert.equal(rising.adx, 100);
  assert.equal(rising.macd, 7);
  assert.equal(rising.signal, 7);
  assert.equal(rising.histogram, 0);
  assert.equal(rising.obv, 3900);
  assert.equal(rising.support, 38);
  assert.equal(rising.resistance, 59);
  const reversing = technicalSnapshot(bars(65, (index) => index < 35 ? 80 - index : 10 + index));
  assert.equal(reversing.cross?.kind, "ゴールデンクロス");
});

test("dividend screen adjusts bank rules and requires known dividend history", async () => {
  const bank = await stockData.research("8306");
  assert.ok(bank);
  assert.equal(passesDividendScreen(bank, defaultScreen, "none"), false);
  assert.equal(passesDividendScreen(bank, { ...defaultScreen, dividendYield: 3 }, "none"), true);
  assert.equal(passesDividendScreen({ ...bank, stock: { ...bank.stock, sector: "一般企業" } }, { ...defaultScreen, dividendYield: 3 }, "none"), false);
  assert.equal(passesDividendScreen({ ...bank, fundamentals: null }, { ...defaultScreen, dividendYield: 3 }, "none"), false);
  assert.equal(passesDividendScreen(bank, { ...defaultScreen, roa: NaN, dividendYield: 3 }, "none"), false);
  assert.equal(dividendHistory(bank.fundamentals!.years.slice(1)).cut, null);
  assert.equal(dividendHistory(bank.fundamentals!.years).streak, 5);
});

test("long-term and swing scores preserve missing data and the configured weights", async () => {
  const research = await stockData.research("7203");
  assert.ok(research);
  assert.equal(research.history.at(-1)?.close, research.stock.price);
  assert.equal(research.history.at(-2)?.close, research.stock.previousClose);
  assert.ok(aggregateOHLCV(research.history, "monthly").length >= 200);
  const e = evaluateStock(research);
  assert.notEqual(e.longScore, null);
  assert.deepEqual(e.swingInputs.map(({ weight }) => weight), [20, 15, 15, 15, 10, 10, 10, 5]);
  assert.equal(e.swingInputs.reduce((sum, { weight }) => sum + weight, 0), 100);
  const missing = evaluateStock({ ...research, fundamentals: null, history: [], benchmark: [] });
  assert.equal(missing.longScore, null);
  assert.equal(missing.swingScore, null);
  assert.equal(missing.ratings.pullback.stars, null);
  assert.equal(missing.relativeStrength, null);
  assert.notEqual(missing.ratings.value.stars, null);
  const explicit = evaluateStock({ ...research, history: bars(260, () => 100), benchmark: bars(260, () => 100) });
  assert.equal(explicit.swingScore, explicit.swingInputs.reduce((sum, { value, weight }) => sum + value! * weight / 5, 0));
  assert.ok(explicit.swingScore! > 0);
});

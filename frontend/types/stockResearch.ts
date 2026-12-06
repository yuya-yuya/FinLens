import type { CreditData } from "../lib/creditSupply";
import type { OHLCV, Stock } from "./stock";

export type FiscalYear = {
  year: number;
  revenue: number;
  operatingProfit: number | null;
  netIncome: number;
  eps: number;
  operatingCash: number;
  investingCash: number;
  financingCash: number;
  capex: number | null;
  dividend: number;
  specialDividend?: number | null;
  per: number;
  pbr: number;
};

export type Fundamentals = {
  roic: number | null;
  evEbitda: number | null;
  currentRatio: number | null;
  netDebtEquity: number | null;
  progressiveDividend: boolean | null;
  doe: number | null;
  buybacks: number | null;
  eventDays: number | null;
  years: FiscalYear[];
};

export type StockResearch = {
  stock: Stock;
  history: OHLCV[];
  benchmark: OHLCV[];
  fundamentals: Fundamentals | null;
  credit?: CreditData | null;
};

export interface StockDataSource {
  list(): Promise<Stock[]>;
  research(code: string): Promise<StockResearch | undefined>;
}

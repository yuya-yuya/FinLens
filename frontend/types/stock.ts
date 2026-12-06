export type Market = "JP" | "US";

export type TimeFrame = "daily" | "weekly" | "monthly";

export type Stock = {
  code: string;
  name: string;
  market: Market;
  exchange: string;
  sector: string;
  currency: string;
  price: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketCap: number;
  volume: number;
  per: number;
  pbr: number;
  roe: number;
  roa: number;
  dividendYield: number;
  payoutRatio: number;
  equityRatio: number;
};

export type OHLCV = {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type MovingAverage = {
  time: string;
  value: number;
};

export type TechnicalData = {
  rsi: number | null;
  macd: number | null;
  macdSignal: number | null;
  macdHistogram: number | null;
  bollingerUpper: number | null;
  bollingerMiddle: number | null;
  bollingerLower: number | null;
  atr: number | null;
  averageVolume20: number | null;
  volumeRatio: number | null;
};

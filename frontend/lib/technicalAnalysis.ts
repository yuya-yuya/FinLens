import type {
  OHLCV,
  MovingAverage,
  TimeFrame,
} from "@/types/stock";

// 単純移動平均線（SMA）
export function calculateSMA(
  data: OHLCV[],
  period: number
): MovingAverage[] {
  if (period <= 0) return [];

  const result: MovingAverage[] = [];

  for (let i = period - 1; i < data.length; i++) {
    const values = data.slice(i - period + 1, i + 1);

    const average =
      values.reduce((sum, item) => sum + item.close, 0) /
      period;

    result.push({
      time: data[i].time,
      value: Number(average.toFixed(2)),
    });
  }

  return result;
}

// 平均出来高
export function calculateAverageVolume(
  data: OHLCV[],
  period = 20
): number | null {
  if (period <= 0 || data.length < period) return null;

  const recentData = data.slice(-period);

  return (
    recentData.reduce((sum, item) => sum + item.volume, 0) /
    period
  );
}

// 出来高倍率（当日出来高 / 過去20日平均出来高）
export function calculateVolumeRatio(
  data: OHLCV[],
  period = 20
): number | null {
  if (period <= 0 || data.length < period + 1) return null;

  const average = calculateAverageVolume(
    data.slice(0, -1),
    period
  );

  if (!average) return null;

  return data[data.length - 1].volume / average;
}

// 日足から週足・月足への変換
export function aggregateOHLCV(
  data: OHLCV[],
  timeframe: TimeFrame
): OHLCV[] {
  if (timeframe === "daily") return data;

  const groups = new Map<string, OHLCV>();

  for (const item of data) {
    const date = new Date(`${item.time}T00:00:00Z`);

    let key: string;

    if (timeframe === "weekly") {
      const day = date.getUTCDay();

      date.setUTCDate(
        date.getUTCDate() - ((day + 6) % 7)
      );

      key = date.toISOString().split("T")[0];
    } else {
      key = `${item.time.slice(0, 7)}-01`;
    }

    const existing = groups.get(key);

    if (existing) {
      existing.high = Math.max(existing.high, item.high);
      existing.low = Math.min(existing.low, item.low);
      existing.close = item.close;
      existing.volume += item.volume;
    } else {
      groups.set(key, {
        ...item,
        time: key,
      });
    }
  }

  return Array.from(groups.values());
}

function wilder(values: number[], period: number): number[] {
  if (values.length < period) return [];
  const result = [values.slice(0, period).reduce((sum, value) => sum + value, 0) / period];
  for (const value of values.slice(period)) result.push((result.at(-1)! * (period - 1) + value) / period);
  return result;
}

function ema(values: number[], period: number): number[] {
  if (values.length < period) return [];
  const result = [values.slice(0, period).reduce((sum, value) => sum + value, 0) / period];
  for (const value of values.slice(period)) result.push(result.at(-1)! + (value - result.at(-1)!) * 2 / (period + 1));
  return result;
}

export function bollingerBands(data: OHLCV[]) {
  return calculateSMA(data, 20).map(({ time }, index) => {
    const window = data.slice(index, index + 20);
    const middle = window.reduce((sum, bar) => sum + bar.close, 0) / 20;
    const deviation = Math.sqrt(window.reduce((sum, bar) => sum + (bar.close - middle) ** 2, 0) / 20);
    return { time, middle, upper: middle + 2 * deviation, lower: middle - 2 * deviation };
  });
}

export function technicalSnapshot(data: OHLCV[]) {
  const closes = data.map(({ close }) => close);
  const changes = closes.slice(1).map((close, index) => close - closes[index]);
  const gain = wilder(changes.map((change) => Math.max(change, 0)), 14).at(-1);
  const loss = wilder(changes.map((change) => Math.max(-change, 0)), 14).at(-1);
  const rsi = gain == null || loss == null ? null : loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss);
  const fast = ema(closes, 12).slice(14);
  const macdSeries = ema(closes, 26).map((slow, index) => fast[index] - slow);
  const macd = macdSeries.at(-1) ?? null;
  const signal = ema(macdSeries, 9).at(-1) ?? null;
  const moves = data.slice(1).map((bar, index) => {
    const previous = data[index];
    const up = bar.high - previous.high;
    const down = previous.low - bar.low;
    return {
      range: Math.max(bar.high - bar.low, Math.abs(bar.high - previous.close), Math.abs(bar.low - previous.close)),
      plus: up > Math.max(down, 0) ? up : 0,
      minus: down > Math.max(up, 0) ? down : 0,
    };
  });
  const ranges = wilder(moves.map(({ range }) => range), 14);
  const plus = wilder(moves.map((move) => move.plus), 14);
  const minus = wilder(moves.map((move) => move.minus), 14);
  const adx = wilder(ranges.map((range, index) => {
    const sum = plus[index] + minus[index];
    return range && sum ? 100 * Math.abs(plus[index] - minus[index]) / sum : 0;
  }), 14).at(-1) ?? null;
  const short = calculateSMA(data, 5);
  const long = calculateSMA(data, 25);
  const cross = long.slice(1).reduce<{ time: string; kind: string } | null>((latest, bar, index) => {
    const before = short[index + 20].value - long[index].value;
    const after = short[index + 21].value - bar.value;
    if (before <= 0 && after > 0) return { time: bar.time, kind: "ゴールデンクロス" };
    if (before >= 0 && after < 0) return { time: bar.time, kind: "デッドクロス" };
    return latest;
  }, null);
  const recent = data.slice(-21, -1);
  return {
    rsi, macd, signal, histogram: macd == null || signal == null ? null : macd - signal,
    bands: bollingerBands(data).at(-1) ?? null,
    atr: ranges.at(-1) ?? null, adx,
    obv: data.length ? changes.reduce((sum, change, index) => sum + Math.sign(change) * data[index + 1].volume, 0) : null,
    averageVolume: calculateAverageVolume(data.slice(0, -1)),
    volumeRatio: calculateVolumeRatio(data), cross,
    support: recent.length === 20 ? Math.min(...recent.map(({ low }) => low)) : null,
    resistance: recent.length === 20 ? Math.max(...recent.map(({ high }) => high)) : null,
    sma25: long.at(-1)?.value ?? null,
  };
}

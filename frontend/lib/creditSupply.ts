import type { Stock } from "../types/stock";

export type CreditWeek = { date: string; buy: number | null; sell: number | null };
export type CreditData = {
  weeks: CreditWeek[];
  shares: number | null;
  loan: number | null;
  lending: number | null;
  fee: number | null;
  short: number | null;
  settlementDate: string | null;
  shortDate: string | null;
};

export function safeRatio(numerator: number | null | undefined, denominator: number | null | undefined) {
  return numerator == null || denominator == null || !Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0
    ? null : numerator / denominator;
}

export function creditSnapshot(data: CreditData | null, averageVolume: number | null) {
  const weeks = data?.weeks ?? [];
  const latest = weeks.at(-1);
  const previous = weeks.at(-2);
  const ratio = safeRatio(latest?.buy, latest?.sell);
  const series = weeks.map((week) => ({ ...week, ratio: safeRatio(week.buy, week.sell) }));
  const change = (value: number | null | undefined, base: number | null | undefined) => {
    const result = safeRatio(value, base);
    return result == null ? null : (result - 1) * 100;
  };
  const trend = (period: number) => {
    const base = series.at(-period);
    const days = latest && base ? (Date.parse(latest.date) - Date.parse(base.date)) / 86_400_000 : null;
    return days === (period - 1) * 7 ? change(ratio, base?.ratio) : null;
  };
  const percent = (value: number | null | undefined) => {
    const result = safeRatio(value, data?.shares);
    return result == null ? null : result * 100;
  };
  const buyChange = change(latest?.buy, previous?.buy);
  const sellChange = change(latest?.sell, previous?.sell);
  const trend4 = trend(4);
  const trend13 = trend(13);
  const loanRatio = safeRatio(data?.loan, data?.lending);
  const shortShare = percent(data?.short);
  const fee = data?.fee ?? null;
  const risks = [
    ratio != null && ratio >= 5 ? "信用買い残が売り残の5倍以上です。" : null,
    buyChange != null && buyChange > 5 ? "買い残が前週より5%超増えています。" : null,
    sellChange != null && sellChange > 10 ? "売り残の増加は弱気の需給や踏み上げの両方を示し得ます。" : null,
    fee != null && fee > 0 ? "逆日歩が発生しています。売り方の費用と貸株の逼迫に注意が必要です。" : null,
    shortShare != null && shortShare > 2 ? "モック公表空売り残高が発行済株式数の2%を超えます。" : null,
    loanRatio != null && loanRatio < .5 ? "日証金貸借倍率が0.5倍未満です。貸株の偏りに注意してください。" : null,
  ].filter((risk) => risk !== null);
  return {
    series, date: latest?.date ?? null, settlementDate: data?.settlementDate ?? null, shortDate: data?.shortDate ?? null,
    buy: latest?.buy ?? null, sell: latest?.sell ?? null, ratio,
    buyChange, sellChange,
    days: safeRatio(latest?.buy, averageVolume), buyShare: percent(latest?.buy), trend4, trend13,
    improving: trend4 == null || trend13 == null ? null : trend4 < 0 && trend13 < 0,
    loanRatio, loan: data?.loan ?? null, lending: data?.lending ?? null, fee,
    short: data?.short ?? null, shortShare, risks,
  };
}

export function mockCreditData(stock: Stock): CreditData | null {
  if (stock.market !== "JP") return null;
  const profiles: Record<string, [number, number, number, number, number, number]> = {
    "7203": [43, 18, -.012, .003, 0, .005],
    "7267": [26, 12, -.021, -.002, 0, .009],
    "8306": [130, 12, .016, .010, .15, .014],
    "3289": [19, 4, .010, .018, .1, .024],
  };
  const profile = profiles[stock.code];
  if (!profile) return null;
  const [initialBuy, initialSell, buyGrowth, sellGrowth, fee, shortShare] = profile;
  const shares = Math.round(stock.marketCap / stock.price);
  return {
    shares, fee, loan: Math.round(initialBuy * 160_000), lending: Math.round(initialSell * 300_000),
    short: Math.round(shares * shortShare), settlementDate: "2025-12-29", shortDate: "2025-12-26",
    weeks: Array.from({ length: 13 }, (_, index) => ({
      date: new Date(Date.UTC(2025, 11, 26 - (12 - index) * 7)).toISOString().slice(0, 10),
      buy: Math.round(initialBuy * 1e6 * (1 + buyGrowth) ** index),
      sell: Math.round(initialSell * 1e6 * (1 + sellGrowth) ** index),
    })),
  };
}

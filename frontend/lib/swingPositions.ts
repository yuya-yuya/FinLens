import type { OHLCV } from "../types/stock";

export type Trade = {
  code: string;
  side: "buy" | "sell";
  price: number;
  shares: number;
  date: string;
};

export type ExitPlan = { target: number | null; stop: number | null; trailPercent: number | null };
export type PositionBook = { trades: Trade[]; plans: Record<string, ExitPlan> };
export const emptyPlan: ExitPlan = { target: null, stop: null, trailPercent: null };

export function calculateBook(trades: Trade[]) {
  const holdings = new Map<string, { shares: number; cost: number; opened: string }>();
  const history = trades.map((trade) => {
    const previous = holdings.get(trade.code) ?? { shares: 0, cost: 0, opened: trade.date };
    const buying = trade.side === "buy";
    const shares = previous.shares + (buying ? trade.shares : -trade.shares);
    const average = previous.shares ? previous.cost / previous.shares : 0;
    const cost = buying ? previous.cost + trade.price * trade.shares : average * shares;
    if (shares) holdings.set(trade.code, { shares, cost, opened: previous.opened });
    else holdings.delete(trade.code);
    const realized = buying ? null : Math.round((trade.price - average) * trade.shares * 100) / 100;
    return { ...trade, realized };
  });
  return { holdings, history };
}

const positive = (value: number) => Number.isFinite(value) && value > 0;

export function tradeError(trade: Trade, trades: Trade[], quoteDate: string, available: number) {
  if (!positive(trade.price) || !Number.isSafeInteger(trade.shares) || trade.shares <= 0 ||
    !Number.isFinite(trade.price * trade.shares)) return "単価は正の数、株数は正の整数で入力してください。";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trade.date) || !(trade.date <= quoteDate)) return "株価基準日以前の日付を入力してください。";
  const last = trades.findLast(({ code }) => code === trade.code);
  if (last && trade.date < last.date) return "この銘柄の最終取引日以降の日付を入力してください。";
  if (trade.side === "sell" && trade.shares > available) return "保有株数以内で売却してください。";
  if (trade.side === "buy" && !Number.isSafeInteger(available + trade.shares)) return "保有可能な株数の上限を超えています。";
  return null;
}

export function planError({ target, stop, trailPercent }: ExitPlan) {
  if ([target, stop, trailPercent].some((value) => value != null && !positive(value))) return "設定値は正の数で入力してください。";
  if (trailPercent != null && trailPercent >= 100) return "追随幅は100%未満で入力してください。";
  if (target != null && stop != null && target <= stop) return "利確目標は損切り価格より高く設定してください。";
  return null;
}

export function positionMetrics(
  holding: { cost: number; shares: number; opened: string },
  price: number,
  plan: ExitPlan,
  history: OHLCV[],
) {
  const average = holding.cost / holding.shares;
  const value = price * holding.shares;
  const unrealized = value - holding.cost;
  const peak = history.reduce((high, bar) => bar.time >= holding.opened ? Math.max(high, bar.close) : high, price);
  const trailingStop = plan.trailPercent == null ? null : peak * (1 - plan.trailPercent / 100);
  const stop = Math.max(plan.stop ?? 0, trailingStop ?? 0);
  const ratio = plan.target != null && plan.target > average && stop > 0 && stop < average
    ? (plan.target - average) / (average - stop) : null;
  return { average, value, unrealized, returnPercent: unrealized / holding.cost * 100, peak, trailingStop, ratio };
}

export type SellFactor = { label: string; reason: string; risk?: string; pressure: -1 | 0 | 1 | null };
export const exitLabels = ["保有継続", "慎重に保有", "様子見", "一部売却を検討", "売却を優先検討"] as const;

export function exitDecision(factors: SellFactor[], price: number, plan: ExitPlan, trailingStop: number | null) {
  const triggers: string[] = [];
  if (plan.stop != null && price <= plan.stop) triggers.push("損切り価格に到達しました。");
  if (trailingStop != null && price <= trailingStop) triggers.push("トレーリングストップに到達しました。");
  if (plan.target != null && price >= plan.target) triggers.push("利確目標に到達しました。");
  const known = factors.flatMap(({ pressure }) => pressure == null ? [] : [pressure]);
  const average = known.length ? known.reduce<number>((sum, value) => sum + value, 0) / known.length : 0;
  const level = triggers.length ? 5 : average >= .75 ? 5 : average >= .25 ? 4 : average <= -.75 ? 1 : average <= -.25 ? 2 : 3;
  return { level, triggers, known: known.length };
}

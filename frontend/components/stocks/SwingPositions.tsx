"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { calculateBook, emptyPlan, exitDecision, exitLabels, planError, positionMetrics, tradeError,
  type ExitPlan, type SellFactor, type Trade } from "@/lib/swingPositions";
import { generateMockOHLCV, mockResearchSessions } from "@/lib/mockStockData";
import type { Stock } from "@/types/stock";
import { buttonClass, inputClass, MetricGrid, panelClass } from "./ResearchLayout";
import StockChart, { type PositionPriceLine } from "./StockChart";
import { updatePositionBook, usePositionBook } from "./swingPositionStore";

type Quote = { stock: Stock; quoteDate: string; factors: SellFactor[] };
type Holding = { shares: number; cost: number; opened: string };
const numeric = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });
const money = (value: number, currency: string) => `${numeric.format(value)} ${currency}`;
const signColor = (value: number) => value > 0 ? "text-emerald-300" : value < 0 ? "text-rose-300" : "";
const moneyChange = (value: number, currency: string) => (
  <span className={signColor(value)}>{value > 0 ? "+" : ""}{money(value, currency)}</span>
);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1 text-sm text-slate-300">{label}{children}</label>;
}

function Status({ message, failed }: { message: string; failed: boolean }) {
  return message ? <p role={failed ? "alert" : "status"} className={failed ? "text-sm text-rose-300" : "text-sm text-emerald-300"}>{message}</p> : null;
}

function TradeForm({ quote, side, onSaved }: { quote: Quote; side: Trade["side"]; onSaved?: () => void }) {
  const [status, setStatus] = useState({ message: "", failed: false });
  const { quoteDate } = quote;
  const buying = side === "buy";
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const trade: Trade = {
      code: quote.stock.code, side, date: String(fields.get("date")),
      price: Number(fields.get("price")), shares: Number(fields.get("shares")),
    };
    const error = updatePositionBook((current) => {
      const available = calculateBook(current.trades).holdings.get(trade.code)?.shares ?? 0;
      const invalid = tradeError(trade, current.trades, quoteDate, available);
      if (invalid) throw Object.assign(new Error(invalid), { name: "PositionInputError" });
      const plans = { ...current.plans };
      if (!buying && trade.shares === available) delete plans[trade.code];
      return { trades: [...current.trades, trade], plans };
    });
    setStatus({ message: error ?? (buying ? "購入を記録しました。" : "売却を記録しました。"), failed: error != null });
    if (!error) {
      form.reset();
      onSaved?.();
    }
  }
  return <form className="space-y-3" onSubmit={submit}>
    <div className="grid gap-3 sm:grid-cols-3">
      <Field label={`${buying ? "取得単価" : "売却単価"}（${quote.stock.currency}）`}>
        <input className={inputClass} name="price" type="number" step="any" min="0" required />
      </Field>
      <Field label={buying ? "購入株数" : "売却株数"}>
        <input className={inputClass} name="shares" type="number" min="1" step="1" required />
      </Field>
      <Field label={buying ? "取得日" : "売却日"}>
        <input className={inputClass} name="date" type="date" max={quoteDate} defaultValue={quoteDate} required />
      </Field>
    </div>
    <button className={buttonClass} type="submit">{buying ? "購入を記録" : "売却を記録"}</button>
    <Status {...status} />
  </form>;
}

function ExitPlanForm({ code, currency, plan }: { code: string; currency: string; plan: ExitPlan }) {
  const [status, setStatus] = useState({ message: "", failed: false });
  const [values, setValues] = useState(plan);
  const fields = [["target", `利確目標（${currency}）`], ["stop", `損切り価格（${currency}）`],
    ["trailPercent", "トレーリングストップの追随幅（%）"]] as const;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const invalid = planError(values);
    const error = invalid ?? updatePositionBook((current) => {
      if (!calculateBook(current.trades).holdings.has(code)) {
        throw Object.assign(new Error("この銘柄の保有ポジションは決済済みです。"), { name: "PositionInputError" });
      }
      return { ...current, plans: { ...current.plans, [code]: values } };
    });
    setStatus({ message: error ?? "売却条件を保存しました。", failed: error != null });
  }

  return <form className="space-y-3" onSubmit={submit}>
    <div className="grid gap-3 sm:grid-cols-3">
      {fields.map(([name, label]) => <Field key={name} label={label}>
        <input className={inputClass} name={name} type="number" min="0" step="any" value={values[name] ?? ""}
          onChange={({ target }) => setValues({ ...values, [name]: target.value === "" ? null : target.valueAsNumber })} />
      </Field>)}
    </div>
    <p className="text-xs text-slate-400">空欄にして保存すると解除できます。追随価格はポジション開始日以降の最高終値から計算します。</p>
    <button className={buttonClass} type="submit">売却条件を保存</button>
    <Status {...status} />
  </form>;
}

function PositionDetail({ quote, holding, plan }: { quote: Quote; holding: Holding; plan: ExitPlan }) {
  const { stock, factors } = quote;
  const history = useMemo(() => generateMockOHLCV(stock, mockResearchSessions), [stock]);
  const { code, currency, price } = stock;
  const metrics = useMemo(() => positionMetrics(holding, price, plan, history), [holding, price, plan, history]);
  const decision = exitDecision(factors, price, plan, metrics.trailingStop);
  const lines = useMemo(() => {
    const entries = [
      { price: metrics.average, title: "平均取得単価", color: "#38bdf8" },
      { price: plan.target, title: "利確目標", color: "#34d399" },
      { price: plan.stop, title: "損切り価格", color: "#fb7185" },
      { price: metrics.trailingStop, title: "トレーリングストップ", color: "#fbbf24" },
    ];
    return entries.filter((entry): entry is PositionPriceLine => entry.price != null);
  }, [metrics, plan]);
  return <>
    <section className={`${panelClass} space-y-4`}>
      <h2 className="text-lg font-semibold">{code} {stock.name}</h2>
      <MetricGrid entries={[
        ["保有株数", `${numeric.format(holding.shares)} 株`], ["保有開始日", holding.opened],
        ["平均取得単価", money(metrics.average, currency)], ["現在価格", money(price, currency)],
        ["現在評価額", money(metrics.value, currency)], ["評価損益", moneyChange(metrics.unrealized, currency)],
        ["損益率", <span key="return" className={signColor(metrics.returnPercent)}>{numeric.format(metrics.returnPercent)}%</span>],
        ["リスクリワード比", metrics.ratio == null ? "—" : `${numeric.format(metrics.ratio)} 倍`],
        ["保有後の最高終値", money(metrics.peak, currency)],
        ["トレーリングストップ", metrics.trailingStop == null ? "未設定" : money(metrics.trailingStop, currency)],
      ]} />
      <p className="text-xs text-slate-400">リスクリワード比は平均取得単価から利確目標までの値幅を、平均取得単価から有効な損切り価格までの値幅で割ります。固定と追随の両方を設定した場合は高い方を使います。</p>
      <ExitPlanForm code={code} currency={currency} plan={plan} />
    </section>
    <StockChart history={history} positionLines={lines} />
    <section className={`${panelClass} space-y-4`}>
      <h2 className="text-lg font-semibold">売却判断支援</h2>
      <p className="text-lg font-semibold text-sky-300">レベル {decision.level} / 5 · {exitLabels[decision.level - 1]}</p>
      {decision.triggers.length > 0 && <ul className="space-y-1 text-sm text-amber-300">
        {decision.triggers.map((trigger) => <li key={trigger}>{trigger}</li>)}
      </ul>}
      <p className="text-sm text-slate-400">評価可能な {decision.known} / {factors.length} 項目を等しく評価します。設定価格への到達を優先します。判定には模擬終値を使用します。</p>
      <dl className="grid gap-3 sm:grid-cols-2">
        {factors.map(({ label, reason, risk, pressure }) => <div key={label} className="space-y-2 rounded-lg bg-slate-950 p-3">
          <dt className="font-semibold">{label} <span className="ml-1 text-xs text-slate-300">
            {pressure == null ? "未評価" : pressure > 0 ? "売り圧力" : pressure < 0 ? "保有を支持" : "中立"}
          </span></dt>
          <dd className="text-sm text-slate-300">{reason}</dd>
          {risk && <dd className="text-sm text-amber-200">{risk}</dd>}
        </div>)}
      </dl>
    </section>
    <section className={`${panelClass} space-y-3`}>
      <h2 className="text-lg font-semibold">売却の記録</h2>
      <TradeForm quote={quote} side="sell" />
    </section>
  </>;
}

function TradeHistory({ history, quotes }: { history: ReturnType<typeof calculateBook>["history"]; quotes: Quote[] }) {
  const [scope, setScope] = useState("");
  const tradedQuotes = quotes.filter(({ stock }) => history.some(({ code }) => code === stock.code));
  const filtered = history.filter(({ code }) => !scope || code === scope);
  const sells = filtered.filter(({ realized }) => realized != null);
  const wins = sells.filter(({ realized }) => (realized ?? 0) > 0).length;
  const totals = new Map<string, number>();
  for (const { code, realized } of sells) {
    const currency = tradedQuotes.find(({ stock }) => stock.code === code)?.stock.currency;
    if (currency) totals.set(currency, (totals.get(currency) ?? 0) + (realized ?? 0));
  }
  return <section className={`${panelClass} space-y-4`}>
    <h2 className="text-lg font-semibold">売買履歴</h2>
    <label className="flex flex-wrap items-center gap-2 text-sm">履歴の表示対象
      <select className={inputClass} value={scope} onChange={({ target }) => setScope(target.value)}>
        <option value="">全銘柄</option>
        {tradedQuotes.map(({ stock }) => <option key={stock.code} value={stock.code}>{stock.code} {stock.name}</option>)}
      </select>
    </label>
    <MetricGrid entries={[
      ["実現損益", totals.size ? Array.from(totals, ([currency, total]) => <span key={currency} className="block">{moneyChange(total, currency)}</span>) : "—"],
      ["勝率", sells.length ? `${numeric.format(wins / sells.length * 100)}%（${wins} / ${sells.length}件）` : "—"],
    ]} />
    <p className="text-xs text-slate-400">勝率は利益が出た売却件数 ÷ 全売却件数です。一部売却も1件として集計します。損益は手数料・税引前で、通貨別に集計します。</p>
    {filtered.length ? <div className="overflow-x-auto">
      <table className="w-full whitespace-nowrap text-left text-sm">
        <thead className="text-slate-400"><tr>{["約定日", "銘柄", "区分", "単価", "株数", "実現損益"].map((label) => <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
        <tbody>{filtered.toReversed().map(({ code, date, side, price, shares, realized }, index) => {
          const stock = tradedQuotes.find((quote) => quote.stock.code === code)?.stock;
          const currency = stock?.currency ?? "";
          return <tr key={index} className="border-t border-slate-800">
            <td className="p-2">{date}</td><td className="p-2">{code} {stock?.name}</td>
            <td className="p-2">{side === "buy" ? "購入" : "売却"}</td><td className="p-2">{money(price, currency)}</td>
            <td className="p-2">{numeric.format(shares)}</td><td className="p-2">{realized == null ? "—" : moneyChange(realized, currency)}</td>
          </tr>;
        })}</tbody>
      </table>
    </div> : <p className="text-sm text-slate-400">記録された取引はありません。</p>}
  </section>;
}

export default function SwingPositions({ quotes }: { quotes: Quote[] }) {
  const book = usePositionBook();
  const { holdings, history } = useMemo(() => calculateBook(book.trades), [book.trades]);
  const [buyCode, setBuyCode] = useState(quotes[0]?.stock.code);
  const [selectedCode, setSelectedCode] = useState("");
  const buyQuote = quotes.find(({ stock }) => stock.code === buyCode);
  const heldQuotes = quotes.filter(({ stock }) => holdings.has(stock.code));
  const selected = heldQuotes.find(({ stock }) => stock.code === selectedCode) ?? heldQuotes[0];
  const holding = selected ? holdings.get(selected.stock.code) : undefined;
  return <>
    {buyQuote && <section className={`${panelClass} space-y-3`}>
      <h2 className="text-lg font-semibold">購入の記録</h2>
      <p className="text-sm text-slate-400">模擬株価基準日 {buyQuote.quoteDate} · 取引は銘柄ごとに約定日順で記録し、このブラウザーに保存します。</p>
      <label className="flex flex-wrap items-center gap-2 text-sm">購入銘柄
        <select className={inputClass} value={buyCode} onChange={({ target }) => setBuyCode(target.value)}>
          {quotes.map(({ stock }) => <option key={stock.code} value={stock.code}>{stock.code} {stock.name}</option>)}
        </select>
      </label>
      <TradeForm key={buyCode} quote={buyQuote} side="buy" onSaved={() => setSelectedCode(buyQuote.stock.code)} />
    </section>}
    <section className={`${panelClass} space-y-3`}>
      <h2 className="text-lg font-semibold">保有銘柄</h2>
      {heldQuotes.length ? <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {heldQuotes.map(({ stock }) => {
          const position = holdings.get(stock.code)!;
          return <li key={stock.code}><button type="button" aria-pressed={selected?.stock.code === stock.code}
            className={`${buttonClass} w-full text-left aria-pressed:border-sky-400 aria-pressed:bg-sky-950`}
            onClick={() => setSelectedCode(stock.code)}>
            <span className="block font-semibold">{stock.code} {stock.name}</span>
            <span className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-300">
              <span>{numeric.format(position.shares)} 株</span>
              {moneyChange(stock.price * position.shares - position.cost, stock.currency)}
            </span>
          </button></li>;
        })}
      </ul> : <p className="text-sm text-slate-400">保有銘柄がありません。購入を記録すると評価損益や売却条件を確認できます。</p>}
    </section>
    {selected && holding && <PositionDetail key={selected.stock.code} quote={selected} holding={holding} plan={book.plans[selected.stock.code] ?? emptyPlan} />}
    <TradeHistory history={history} quotes={quotes} />
  </>;
}

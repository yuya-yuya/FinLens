"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dividendHistory } from "@/lib/stockEvaluation";
import type { StockResearch } from "@/types/stockResearch";
import { classifySector, type MetricId } from "@/lib/evaluationDefinitions";
import { ParameterInfo } from "./ParameterInfo";
import { formatMetric, MetricGrid, panelClass } from "./ResearchLayout";

const colors = ["#60a5fa", "#34d399", "#fbbf24", "#c084fc"];
type Point = { year: number } & Record<string, number | null>;

function HistoryChart({ title, data, fields }: { title: string; data: Point[]; fields: [string, string, MetricId][] }) {
  return <div className="min-w-0 rounded-lg bg-slate-950 p-2 sm:p-4">
    <h3 className="mb-2 text-sm font-semibold">{title}</h3>
    <div className="flex flex-wrap gap-x-2 text-xs text-slate-400">
      {fields.map(([key, name, metric]) => <div className="flex items-center" key={key}>{name}<ParameterInfo metric={metric} /></div>)}
    </div>
    {data.length && data.some((point) => fields.some(([key]) => point[key] != null)) ? <div className="h-56 min-w-0">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{ top: 4, right: 15, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="#1e293b" vertical={false} />
          <XAxis dataKey="year" stroke="#94a3b8" tick={{ fontSize: 11 }} />
          <YAxis width={52} stroke="#94a3b8" tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ background: "#0f172a", borderColor: "#334155" }}
            formatter={(value) => typeof value === "number" ? formatMetric(value) : value} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {fields.filter(([key]) => data.some((point) => point[key] != null)).map(([key, name], index) => <Line key={key} dataKey={key} name={name} stroke={colors[index]} dot={false} strokeWidth={2} isAnimationActive={false} />)}
        </LineChart>
      </ResponsiveContainer>
    </div> : <p className="text-sm text-slate-400">履歴がありません。</p>}
  </div>;
}

export default function FundamentalsPanel({ research, peers }: { research: StockResearch; peers: StockResearch["stock"][] }) {
  const { stock, fundamentals: f } = research;
  const nonGeneral = classifySector(stock.sector) !== "general";
  const years = f?.years ?? [];
  const dividends = dividendHistory(years);
  const latest = years.at(-1);
  const unit = stock.currency === "JPY" ? "十億円" : "十億米ドル";
  const data = years.map((year) => ({
    ...year, revenue: year.revenue / 1e9, operatingProfit: year.operatingProfit == null ? null : year.operatingProfit / 1e9,
    netIncome: year.netIncome / 1e9, operatingCash: year.operatingCash / 1e9, investingCash: year.investingCash / 1e9,
    financingCash: year.financingCash / 1e9, fcf: year.capex == null ? null : (year.operatingCash - year.capex) / 1e9,
  }));
  const warnings = [
    !nonGeneral && stock.equityRatio < 35 ? "自己資本比率が35%未満です。" : null,
    f?.currentRatio != null && f.currentRatio < 100 ? "流動比率が100%未満です。" : null,
    f?.netDebtEquity != null && f.netDebtEquity > 1 ? "ネットD/Eが1倍を超えています。" : null,
    stock.payoutRatio > 60 ? "配当性向が60%を超えています。" : null,
    dividends.cut ? "過去5年間に減配があります。" : null,
    latest && latest.capex != null && latest.operatingCash < latest.capex ? "直近年度のフリーキャッシュフローがマイナスです。" : null,
  ].filter(Boolean);
  const average = (key: "per" | "pbr" | "roe" | "dividendYield") => peers.length ? peers.reduce((sum, peer) => sum + peer[key], 0) / peers.length : null;

  return <section className={`${panelClass} space-y-4`}>
    <h2 className="text-lg font-semibold">財務・配当</h2>
    {nonGeneral && <p className="text-sm text-slate-400">銀行・保険は規制資本、REITはLTVやFFOを優先します。一般事業会社向けの評価基準は対象外です。</p>}
    <MetricGrid entries={[
      ["PER", formatMetric(stock.per, "倍")], ["PBR", formatMetric(stock.pbr, "倍")], ["ROE", formatMetric(stock.roe, "%")],
      ["ROA", formatMetric(stock.roa, "%")], ["ROIC", nonGeneral ? "対象外" : formatMetric(f?.roic, "%")], ["EV/EBITDA", nonGeneral ? "対象外" : formatMetric(f?.evEbitda, "倍")],
      ["自己資本比率", formatMetric(stock.equityRatio, "%")], ["流動比率", nonGeneral ? "対象外" : formatMetric(f?.currentRatio, "%")],
      ["ネットD/E", nonGeneral ? "対象外" : formatMetric(f?.netDebtEquity, "倍")], ["配当利回り", formatMetric(stock.dividendYield, "%")],
      ["配当性向", formatMetric(stock.payoutRatio, "%")], ["前年比増配率", formatMetric(dividends.growth, "%")],
      ["連続増配年数", formatMetric(dividends.streak, dividends.streakLowerBound ? "年以上" : "年")], ["5年間の減配", dividends.cut == null ? "データなし" : dividends.cut ? "あり" : "なし"],
      ["累進配当", f?.progressiveDividend == null ? "データなし" : f.progressiveDividend ? "あり" : "なし"],
      ["DOE", formatMetric(f?.doe, "%")], ["自社株買い", formatMetric(f?.buybacks == null ? null : f.buybacks / 1e9, ` ${unit}`)],
    ]} />
    <div className="grid gap-3 lg:grid-cols-2">
      <HistoryChart title={`業績推移（${unit}）`} data={data} fields={[["revenue", "売上高", "revenue"], ["operatingProfit", "営業利益", "operatingProfit"], ["netIncome", "純利益", "netIncome"]]} />
      <HistoryChart title={`EPS・1株配当（${stock.currency}）`} data={data} fields={[["eps", "EPS", "eps"], ["dividend", "1株配当", "dividend"]]} />
      <HistoryChart title={`キャッシュフロー（${unit}）`} data={data} fields={[["operatingCash", "営業CF", "operatingCash"], ["investingCash", "投資CF", "investingCash"], ["financingCash", "財務CF", "financingCash"], ["fcf", "FCF", "fcf"]]} />
      <HistoryChart title="過去のバリュエーション（倍）" data={data} fields={[["per", "PER", "per"], ["pbr", "PBR", "pbr"]]} />
    </div>
    <h3 className="font-semibold">業種内比較</h3>
    {peers.length ? <>
      <p className="text-sm text-slate-400">{stock.sector}・同一市場の他銘柄 {peers.length}件の単純平均</p>
      <MetricGrid entries={[
        ["PER（対象 / 業種内平均）", `${formatMetric(stock.per, "倍")} / ${formatMetric(average("per"), "倍")}`, "per"],
        ["PBR（対象 / 業種内平均）", `${formatMetric(stock.pbr, "倍")} / ${formatMetric(average("pbr"), "倍")}`, "pbr"],
        ["ROE（対象 / 業種内平均）", `${formatMetric(stock.roe, "%")} / ${formatMetric(average("roe"), "%")}`, "roe"],
        ["配当利回り（対象 / 業種内平均）", `${formatMetric(stock.dividendYield, "%")} / ${formatMetric(average("dividendYield"), "%")}`, "yield"],
      ]} />
    </> : <p className="text-sm text-slate-400">同一市場・同業種の比較対象がありません。</p>}
    <h3 className="font-semibold">財務上のリスク警告</h3>
    {warnings.length ? <ul className="list-inside list-disc text-sm text-amber-300">{warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
      : <p className="text-sm text-slate-400">確認できるデータの範囲で警告条件に該当する項目はありません。</p>}
  </section>;
}

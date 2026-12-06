import { ParameterInfo, type ParameterPoint } from "./ParameterInfo";
import type { MetricId } from "@/lib/evaluationDefinitions";
import type { ReactNode } from "react";

export const panelClass = "min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6";
export const inputClass = "min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm";
export const buttonClass = "rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm hover:bg-slate-700";

export function formatMetric(value: number | null | undefined, unit = "", digits = 2) {
  return value == null ? "データなし" : `${value.toLocaleString("ja-JP", { maximumFractionDigits: digits })}${unit}`;
}

export function ResearchLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 lg:px-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
        モックデータを表示しています。株価・財務・評価はデモ用です。
      </p>
      {children}
    </main>
  );
}

export function MetricGrid({ entries }: { entries: [string, ReactNode, MetricId?, ParameterPoint?][] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
      {entries.map(([label, value, id, point]) => {
        const metric = id ?? (Object.hasOwn(metricByLabel, label) ? metricByLabel[label] : undefined);
        return (
        <div key={label} className="min-w-0 rounded-lg bg-slate-950 p-3">
          <dt className="flex flex-wrap items-center gap-x-1 text-xs text-slate-400">{label}{metric && <ParameterInfo metric={metric} point={point} current={value} showStars />}</dt>
          <dd className="mt-1 break-words text-sm font-semibold tabular-nums">{value}</dd>
        </div>
      ); })}
    </dl>
  );
}

const metricByLabel: Record<string, MetricId> = {
  "株価": "price", "前日終値": "previousClose", "前日比": "change", "時価総額": "marketCap", "出来高": "volume", "当日出来高": "volume",
  PER: "per", PBR: "pbr", ROE: "roe", ROA: "roa", ROIC: "roic", "EV/EBITDA": "evEbitda",
  "自己資本比率": "equity", "流動比率": "current", "ネットD/E": "debt", "配当利回り": "yield", "配当性向": "payout",
  "前年比増配率": "dividendGrowth", "連続増配年数": "streak", "5年間の減配": "cut", "累進配当": "progressive", DOE: "doe", "自社株買い": "buybacks",
  "RSI (14)": "rsi", RSI: "rsi", "MACD (12, 26)": "macd", "MACD シグナル (9)": "signal", "MACD ヒストグラム": "histogram",
  "BB 上限": "bbUpper", "BB 中心": "bbMiddle", "BB 下限": "bbLower", "ボリンジャーバンド下限": "bbLower",
  "ATR (14)": "atr", ATR: "atr", "ATR / 終値": "atrPct", "ADX (14)": "adx", "トレンドの強さ (ADX)": "adx", OBV: "obv",
  "直前20期間の平均出来高": "avgVolume", "直前20日平均出来高": "avgVolume", "出来高倍率": "volumeRatio",
  "サポート（直前20期間安値）": "support", "レジスタンス（直前20期間高値）": "resistance", "直近の5/25期間クロス": "cross",
  "252日高値からの下落率": "drawdown", "25日線乖離率": "deviation", "売上高の前年比": "growth", "純利益の前年比較": "profitGrowth",
  "概算売買代金（終値×出来高）": "turnover", "20日対市場相対強度": "relative", "リスクリワード": "rr", "次回決算までの日数": "event",
};

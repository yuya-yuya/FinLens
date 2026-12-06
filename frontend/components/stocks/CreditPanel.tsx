"use client";

import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { definition, provisional, type MetricId } from "@/lib/evaluationDefinitions";
import { assessSnapshot, type EvaluationSnapshot } from "@/lib/parameterEvaluation";
import { useEvaluationSettings } from "./evaluationSettingsStore";
import { buttonClass, formatMetric, MetricGrid, panelClass } from "./ResearchLayout";
import { CompactStars, ParameterInfo } from "./ParameterInfo";

export const creditMetricIds: MetricId[] = ["creditBuy", "creditSell", "creditRatio", "creditBuyChange", "creditSellChange", "creditDays",
  "creditShare", "creditTrend4", "creditTrend13", "creditImproving", "loanRatio", "loan", "lending", "fee", "short", "shortShare"];

export function Coverage({ value }: { value: { known: number; expected: number; coverage: number | null } }) {
  return <span className="text-xs text-slate-400">データ充足率 {value.coverage == null ? "対象外" : `${Math.round(value.coverage * 100)}%（${value.known}/${value.expected}）`}</span>;
}

export default function CreditPanel({ snapshot }: { snapshot: EvaluationSnapshot }) {
  const settings = useEvaluationSettings();
  const report = assessSnapshot(snapshot, settings);
  const credit = report.credit;
  const [period, setPeriod] = useState<4 | 13>(13);
  const series = snapshot.credit.series.slice(-period);
  return <section id="credit" className={`${panelClass} space-y-4`}>
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="text-lg font-semibold">信用需給</h2><ParameterInfo metric="creditRating" report={report.reports.creditRating} />
      <CompactStars stars={credit.stars} /><span className="text-sm">{formatMetric(credit.score, " / 100", 1)}</span><Coverage value={credit} />
    </div>
    <p className="text-xs text-slate-400">{provisional}</p>
    {!series.length ? <p className="text-sm text-slate-400">{snapshot.stock.market === "JP" ? "信用残の履歴がありません。" : "国内の信用取引・日証金貸借データの対象外です。"}</p> : <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">信用残高・信用倍率の推移</h3>
        <div className="flex gap-2">{([4, 13] as const).map((weeks) => <button key={weeks} type="button" aria-pressed={period === weeks}
          className={`${buttonClass} aria-pressed:border-sky-400`} onClick={() => setPeriod(weeks)}>{weeks}週</button>)}</div>
      </div>
      <div className="h-64 min-w-0 overflow-hidden">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={series} margin={{ top: 10, right: 3, bottom: 4, left: 3 }}>
            <CartesianGrid stroke="#1e293b" vertical={false} />
            <XAxis dataKey="date" tickFormatter={(value) => value.slice(5)} minTickGap={19} tick={{ fill: "#94a3b8", fontSize: 10 }} />
            <YAxis yAxisId="shares" width={41} tickFormatter={(value) => `${value / 1e6}M`} tick={{ fill: "#94a3b8", fontSize: 10 }} />
            <YAxis yAxisId="ratio" orientation="right" width={34} tick={{ fill: "#94a3b8", fontSize: 10 }} />
            <Tooltip contentStyle={{ background: "#0f172a", borderColor: "#334155" }} formatter={(value) => typeof value === "number" ? formatMetric(value) : value} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Line yAxisId="shares" dataKey="buy" name="買い残（株）" stroke="#60a5fa" dot={false} isAnimationActive={false} />
            <Line yAxisId="shares" dataKey="sell" name="売り残（株）" stroke="#fb7185" dot={false} isAnimationActive={false} />
            <Line yAxisId="ratio" dataKey="ratio" name="信用倍率（右軸）" stroke="#fbbf24" dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary className="cursor-pointer text-sm font-semibold">信用需給の全指標・評価根拠</summary>
        <div className="mt-3 space-y-3">
          <MetricGrid entries={creditMetricIds.map((id) => {
            const d = definition(id);
            const value = report.reports[id].value;
            return [d.name, id === "creditImproving" && value != null ? value ? "改善" : "改善条件に未達" : formatMetric(value, d.unit), id];
          })} />
          <MetricGrid entries={report.categories.filter((group) => group.group === "credit").map((group) =>
            [group.name + " (" + group.weight + ")", <span key={group.id}>{formatMetric(group.score, "点", 1)} · {group.known}/{group.expected}</span>])} />
        </div>
      </details>
      <div>
        <h3 className="text-sm font-semibold">需給リスク</h3>
        {snapshot.credit.risks.length ? <ul className="mt-1 list-inside list-disc text-sm text-amber-300">{snapshot.credit.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul> :
          <p className="mt-1 text-sm text-slate-400">観測データに警告条件に該当する項目はありません。</p>}
      </div>
    </>}
  </section>;
}

"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { assessSnapshot, type EvaluationSnapshot } from "@/lib/parameterEvaluation";
import type { evaluateStock } from "@/lib/stockEvaluation";
import { CompactStars, ParameterInfo, ParameterScope } from "./ParameterInfo";
import { useEvaluationSettings } from "./evaluationSettingsStore";
import { TradingMetrics } from "./EvaluationPanel";
import { formatMetric, inputClass, panelClass } from "./ResearchLayout";

export default function TradeScreener({ rows, swing, news }: { rows: { snapshot: EvaluationSnapshot; evaluation: ReturnType<typeof evaluateStock> }[]; swing: boolean; news?: Record<string, ReactNode> }) {
  const settings = useEvaluationSettings();
  const [minimum, setMinimum] = useState(0);
  const rated = rows.map((row) => {
    const report = assessSnapshot(row.snapshot, settings);
    const score = swing ? report.short.score : report.categories.find(({ id }) => id === "pullback")?.score ?? null;
    return { ...row, score, stars: score == null ? null : Math.round(score / 20), credit: report.reports.creditRating };
  }).filter(({ stars }) => !minimum || (stars ?? 0) >= minimum).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  return <>
    <label className="flex flex-wrap items-center gap-2 text-sm">星評価
      <select className={inputClass} value={minimum} onChange={(event) => setMinimum(Number(event.target.value))}>
        <option value={0}>指定なし</option>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>★{value}以上</option>)}
      </select>
    </label>
    {!rated.length && <p className={panelClass}>条件に一致する銘柄がありません。</p>}
    <ul className="grid gap-4 xl:grid-cols-2">
      {rated.map(({ snapshot, evaluation, score, stars, credit }) => <li key={snapshot.stock.code} className={panelClass}>
        <ParameterScope snapshot={snapshot}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <Link className="font-semibold text-sky-300" href={`/stocks/${snapshot.stock.code}`}>{snapshot.stock.code} {snapshot.stock.name}</Link>
            <CompactStars stars={stars} />
          </div>
          <div className="mb-2 flex flex-wrap items-center gap-1 text-sm">{formatMetric(score, " / 100", 1)} · 信用需給 <CompactStars stars={credit.value} /><ParameterInfo metric="creditRating" report={credit} /></div>
          {news?.[snapshot.stock.code]}
          <TradingMetrics evaluation={evaluation} currency={snapshot.stock.currency} swing={swing} />
        </ParameterScope>
      </li>)}
    </ul>
  </>;
}

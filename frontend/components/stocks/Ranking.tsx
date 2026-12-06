"use client";

import Link from "next/link";
import { useState } from "react";
import { assessSnapshot, type EvaluationSnapshot } from "@/lib/parameterEvaluation";
import { useEvaluationSettings } from "./evaluationSettingsStore";
import { CompactStars, ParameterInfo } from "./ParameterInfo";
import { formatMetric, inputClass, panelClass } from "./ResearchLayout";

const categories = {
  overall: ["総合評価（長期）", " / 100"], value: ["割安性", " / 5"], yield: ["高配当", "%"],
  increase: ["増配（前年比）", "%"], health: ["財務健全性", " / 5"],
  pullback: ["押し目適性", " / 5"], swing: ["スイング適性", " / 100"], credit: ["信用需給", " / 100"],
} as const;
type Category = keyof typeof categories;

export default function Ranking({ snapshots, creditOnly = false }: { snapshots: EvaluationSnapshot[]; creditOnly?: boolean }) {
  const settings = useEvaluationSettings();
  const [category, setCategory] = useState<Category>(creditOnly ? "credit" : "overall");
  const rows = snapshots.map((snapshot) => {
    const report = assessSnapshot(snapshot, settings);
    const categoryStars = (id: string) => {
      const score = report.categories.find((row) => row.id === id)?.score;
      return score == null ? null : Math.round(score / 20);
    };
    return { stock: snapshot.stock, report, values: {
      overall: report.long.score, value: categoryStars("value"), yield: snapshot.stock.dividendYield,
      increase: snapshot.observations.dividendGrowth?.value ?? null, health: categoryStars("health"),
      pullback: categoryStars("pullback"), swing: report.short.score, credit: report.credit.score,
    } };
  });
  const [label, unit] = categories[category];
  const ranked = rows.filter(({ values }) => values[category] != null).sort((a, b) => b.values[category]! - a.values[category]!);
  const unranked = rows.filter(({ values }) => values[category] == null);

  return <section className={panelClass}>
    {!creditOnly && <label className="mb-4 grid max-w-xs gap-2 text-sm">ランキング項目
      <select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value as Category)}>
        {(Object.keys(categories) as Category[]).map((key) => <option key={key} value={key}>{categories[key][0]}</option>)}
      </select>
    </label>}
    {ranked.length ? <ol className="divide-y divide-slate-800">
      {ranked.map(({ stock, values, report }, index) => {
        const rank = ranked.findIndex((row) => row.values[category] === values[category]) + 1;
        return <li key={stock.code} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 py-3 text-sm" value={index + 1}>
          <span className="text-slate-400">{rank}位</span>
          <Link className="text-sky-300" href={`/stocks/${stock.code}`}>{stock.code} {stock.name}</Link>
          <span aria-label={label} className="text-right tabular-nums">
            {formatMetric(values[category], unit, 1)}
            {category === "credit" && <span className="flex items-center justify-end gap-1"><CompactStars stars={report.credit.stars} /><ParameterInfo metric="creditRating" report={report.reports.creditRating} /></span>}
          </span>
        </li>;
      })}
    </ol> : <p>順位を表示できる銘柄がありません。</p>}
    {!!unranked.length && <p className="mt-4 text-sm text-slate-400">評価不能 {unranked.length}件</p>}
  </section>;
}

"use client";

import { useState } from "react";
import { assessSnapshot, type EvaluationSnapshot } from "@/lib/parameterEvaluation";
import { creditLimits, passesCreditScreen } from "@/lib/creditScreen";
import { type MetricId } from "@/lib/evaluationDefinitions";
import { CompactStars, ParameterInfo, ParameterScope } from "./ParameterInfo";
import { useEvaluationSettings } from "./evaluationSettingsStore";
import Link from "next/link";
import { defaultScreen, dividendHistory, mockUsdJpy, passesDividendScreen, type DividendCutFilter } from "@/lib/stockEvaluation";
import type { StockResearch } from "@/types/stockResearch";
import { buttonClass, formatMetric, inputClass, MetricGrid, panelClass } from "./ResearchLayout";

const fields: [keyof typeof defaultScreen, string, MetricId][] = [
  ["per", "PER 上限（倍）", "per"], ["pbr", "PBR 上限（倍）", "pbr"], ["roe", "ROE 下限（%）", "roe"], ["roa", "ROA 下限（%）", "roa"],
  ["equityRatio", "自己資本比率 下限（%）", "equity"], ["marketCap", "時価総額 下限（億円）", "marketCap"],
  ["dividendYield", "配当利回り 下限（%）", "yield"], ["payoutRatio", "配当性向 上限（%）", "payout"],
];

const creditFields: [Exclude<keyof typeof creditLimits, "improving">, string, MetricId][] = [
  ["ratio", "信用倍率 上限", "creditRatio"], ["buyChange", "買い残前週比 上限", "creditBuyChange"],
  ["days", "消化日数 上限", "creditDays"], ["buyShare", "発行済株式比 上限", "creditShare"], ["stars", "信用需給評価 下限", "creditRating"],
];
export default function DividendScreener({ research }: { research: (Pick<StockResearch, "stock" | "fundamentals"> & { snapshot: EvaluationSnapshot })[] }) {
  const [limits, setLimits] = useState(defaultScreen);
  const [cut, setCut] = useState<DividendCutFilter>("none");
  const settings = useEvaluationSettings();
  const [creditActive, setCreditActive] = useState(false);
  const [creditFilter, setCreditFilter] = useState(creditLimits);
  const [minimumStars, setMinimumStars] = useState(0);
  const results = research.map((row) => ({ ...row, rating: assessSnapshot(row.snapshot, settings) })).filter((row) =>
    passesDividendScreen(row, limits, cut) && (!creditActive || passesCreditScreen(row.snapshot, row.rating.credit, creditFilter)) &&
    (!minimumStars || (row.rating.long.stars ?? 0) >= minimumStars));
  return <>
    <section className={panelClass}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">絞り込み条件</h2>
        <button type="button" className={buttonClass} onClick={() => { setLimits(defaultScreen); setCut("none"); setCreditActive(false); setCreditFilter(creditLimits); setMinimumStars(0); }}>初期条件に戻す</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {fields.map(([key, label, metric]) => {
          const reset = () => setLimits((current) => ({ ...current, [key]: defaultScreen[key] }));
          return <div className="grid gap-1 text-sm" key={key}>
            <div className="flex items-center gap-1"><label htmlFor={`screen-${key}`}>{label}</label>
              <ParameterInfo metric={metric} recommendation={label.replace(/ 上限| 下限/, "") + " " + defaultScreen[key]} onApply={reset} onReset={reset} /></div>
            <input id={`screen-${key}`} type="number" step="any" className={inputClass} value={Number.isFinite(limits[key]) ? limits[key] : ""}
              onChange={(event) => setLimits({ ...limits, [key]: event.target.valueAsNumber })} />
          </div>;
        })}
        <div className="grid gap-1 text-sm">
          <div className="flex items-center gap-1"><label htmlFor="cut">過去5年間の減配</label>
            <ParameterInfo metric="cut" recommendation="減配なし" onApply={() => setCut("none")} onReset={() => setCut("none")} /></div>
          <select id="cut" className={inputClass} value={cut} onChange={(event) => setCut(event.target.value as DividendCutFilter)}>
            <option value="none">減配なし</option><option value="cut">減配あり</option><option value="any">指定なし</option>
          </select>
        </div>
        <label className="grid gap-1 text-sm">長期投資の星評価
          <select className={inputClass} value={minimumStars} onChange={(event) => setMinimumStars(Number(event.target.value))}>
            <option value={0}>指定なし</option>{[1, 2, 3, 4, 5].map((stars) => <option key={stars} value={stars}>★{stars}以上</option>)}
          </select>
        </label>
      </div>
      <p className="mt-4 text-sm text-slate-400">銀行・保険はROAと自己資本比率、REITはさらにPER・PBR・ROEと配当性向を適用対象外とします。REITではP/FFO・NAV・LTVを優先します。米国株は1米ドル＝{mockUsdJpy}円のモックレートで換算します。</p>
      <details className="mt-4 rounded-lg border border-slate-700 p-3">
        <summary className="cursor-pointer text-sm font-semibold">信用需給の追加条件（{creditActive ? "有効" : "無効"}）</summary>
        <label className="my-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={creditActive}
          onChange={(event) => setCreditActive(event.target.checked)} />信用需給条件を有効にする</label>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {creditFields.map(([key, label, metric]) => {
            const reset = () => setCreditFilter((current) => ({ ...current, [key]: creditLimits[key] }));
            return <div className="grid gap-1 text-sm" key={key}>
              <div className="flex items-center gap-1"><label htmlFor={`credit-${key}`}>{label}</label>
                <ParameterInfo metric={metric} onApply={reset} onReset={reset} /></div>
              <input id={`credit-${key}`} className={inputClass} type="number" step={key === "stars" ? 1 : "any"}
                min={key === "stars" ? 1 : undefined} max={key === "stars" ? 5 : undefined}
                value={Number.isFinite(creditFilter[key]) ? creditFilter[key] : ""} onChange={(event) => setCreditFilter({ ...creditFilter, [key]: event.target.valueAsNumber })} />
            </div>;
          })}
          <div className="flex items-center gap-1 text-sm"><label className="flex items-center gap-2">
            <input type="checkbox" checked={creditFilter.improving} onChange={(event) => setCreditFilter({ ...creditFilter, improving: event.target.checked })} />
            信用倍率の改善傾向</label>
            <ParameterInfo metric="creditImproving" recommendation="4週・13週ともに低下" onApply={() => setCreditFilter({ ...creditFilter, improving: true })} onReset={() => setCreditFilter({ ...creditFilter, improving: true })} />
          </div>
        </div>
      </details>
      {Object.values(limits).some((value) => !Number.isFinite(value)) && <p role="status" className="mt-2 text-sm text-amber-300">空欄の条件に数値を入力してください。</p>}
    </section>
    <h2 className="font-semibold" aria-live="polite">該当銘柄 {results.length}件</h2>
    {results.length === 0 ? <p className={panelClass}>条件に一致する銘柄がありません。</p> :
      <ul className="grid gap-4 xl:grid-cols-2">{results.map(({ stock, fundamentals, snapshot, rating }) => {
        const cut = dividendHistory(fundamentals?.years ?? []).cut;
        return <li key={stock.code} className={panelClass}><ParameterScope snapshot={snapshot}>
          <Link className="mb-3 block font-semibold text-sky-300" href={`/stocks/${stock.code}`}>{stock.code} {stock.name}</Link>
          <p className="mb-2 flex flex-wrap items-center gap-2 text-xs">長期 <CompactStars stars={rating.long.stars} /> 信用需給 <CompactStars stars={rating.credit.stars} /></p>
          <MetricGrid entries={[
            ["PER", formatMetric(stock.per, "倍")], ["PBR", formatMetric(stock.pbr, "倍")],
            ["ROE", formatMetric(stock.roe, "%")], ["ROA", formatMetric(stock.roa, "%")],
            ["自己資本比率", formatMetric(stock.equityRatio, "%")], ["配当利回り", formatMetric(stock.dividendYield, "%")],
            ["配当性向", formatMetric(stock.payoutRatio, "%")], ["5年間の減配", cut == null ? "データなし" : cut ? "あり" : "なし"],
          ]} />
        </ParameterScope></li>;
      })}</ul>}
  </>;
}

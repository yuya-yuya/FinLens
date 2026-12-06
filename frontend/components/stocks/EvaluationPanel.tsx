"use client";

import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from "recharts";
import { type evaluateStock } from "@/lib/stockEvaluation";
import { assessSnapshot, type EvaluationSnapshot } from "@/lib/parameterEvaluation";
import { categories, definition, provisional } from "@/lib/evaluationDefinitions";
import { useEvaluationSettings } from "./evaluationSettingsStore";
import { CompactStars, InfoPopover, ParameterInfo } from "./ParameterInfo";
import { Coverage } from "./CreditPanel";
import { formatMetric, MetricGrid, panelClass } from "./ResearchLayout";

type Evaluation = ReturnType<typeof evaluateStock>;
export function TradingMetrics({ evaluation: e, currency, swing = false }: { evaluation: Evaluation; currency: string; swing?: boolean }) {
  const common: [string, string][] = [
    ["252日高値からの下落率", formatMetric(e.drop, "%")], ["25日線乖離率", formatMetric(e.deviation, "%")],
    ["RSI", formatMetric(e.daily.rsi)], ["ボリンジャーバンド下限", formatMetric(e.daily.bands?.lower)],
    ["出来高倍率", formatMetric(e.daily.volumeRatio, "倍")], ["トレンドの強さ (ADX)", formatMetric(e.daily.adx)],
    ["売上高の前年比", formatMetric(e.growth, "%")],
    ["純利益の前年比較", e.profitDelta == null ? "データなし" : e.profitDelta < 0 ? "減益" : e.profitDelta > 0 ? "増益" : "横ばい"],
    ["業績と株価調整", e.downturn == null ? "判定不能" : e.downturn ? "減収・減益あり。業績悪化に注意" : "減収・減益なし。テクニカル調整の候補"],
  ];
  return <MetricGrid entries={swing ? [...common,
    ["当日出来高", formatMetric(e.todayVolume, "株", 0)],
    ["次回決算までの日数", formatMetric(e.eventDays, "日")],
    ["直前20日平均出来高", formatMetric(e.daily.averageVolume, "株", 0)],
    ["概算売買代金（終値×出来高）", formatMetric(e.turnover, ` ${currency}`, 0)],
    ["ATR", formatMetric(e.daily.atr)], ["ATR / 終値", formatMetric(e.atrPct, "%")], ["OBV", formatMetric(e.daily.obv, "株", 0)],
    ["20日対市場相対強度", formatMetric(e.relativeStrength, " pt")], ["リスクリワード", formatMetric(e.rr, "倍")],
  ] : common} />;
}

export default function EvaluationPanel({ evaluation: e, currency, snapshot }: { evaluation: Evaluation; currency: string; snapshot: EvaluationSnapshot }) {
  const settings = useEvaluationSettings();
  const report = assessSnapshot(snapshot, settings);
  const long = report.categories.filter((category) => category.group === "long");
  const short = report.categories.filter((category) => category.group === "short");
  const radar = long.flatMap(({ name, score }) => score == null ? [] : [{ label: name, score: score / 20 }]);
  const pullback = short.find(({ id }) => id === "pullback")!;
  const breakdown = (list: typeof long) => <ul className="divide-y divide-slate-800">
    {list.map(({ id, name, score, weight, known, expected }) => <li key={id} className="py-2 text-sm">
      <details>
        <summary className="cursor-pointer">
          {name} · <CompactStars stars={score == null ? null : Math.round(score / 20)} /> · {formatMetric(score, "点", 1)} · {known}/{expected} · 配点 {weight}
        </summary>
        <ul className="mt-2 space-y-1 pl-3 text-xs text-slate-300">
          {categories[id].ids.map((metric) => <li key={metric} className="flex flex-wrap items-center gap-1">
            {definition(metric).name}<ParameterInfo metric={metric} report={report.reports[metric]} showStars />
          </li>)}
        </ul>
      </details>
    </li>)}
  </ul>;
  return <>
    <section className={panelClass}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">長期投資適性</h2><InfoPopover title="長期投資適性"><p className="text-xs">個別指標をカテゴリー内で平均し、設定配点で総合点を計算します。欠損項目は平均から外し、適用対象の60%以上を確認できる場合に集計します。</p></InfoPopover><CompactStars stars={report.long.stars} />
        <span>{formatMetric(report.long.score, " / 100", 1)}</span><Coverage value={report.long} />
      </div>
      <p className="my-3 text-xs text-slate-400">{provisional} 適用対象のデータを60%以上確認できる場合に集計します。</p>
      <div className="grid items-center gap-4 xl:grid-cols-2">
        {radar.length >= 3 && <div className="h-64 min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <RadarChart data={radar} outerRadius="59%">
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis dataKey="label" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
              <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={{ fill: "#94a3b8", fontSize: 10 }} />
              <Radar dataKey="score" stroke="#60a5fa" fill="#2563eb" fillOpacity={0.35} isAnimationActive={false} />
            </RadarChart>
          </ResponsiveContainer>
        </div>}
        {breakdown(long)}
      </div>
    </section>
    <section className={panelClass}>
      <div className="mb-3 flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold">押し目適性</h2><InfoPopover title="押し目適性"><p className="text-xs">高値からの下落率、25日線との乖離率、RSIの評価を平均します。業績悪化の兆候は売上高と純利益の前年比で別途確認します。</p></InfoPopover>
        <CompactStars stars={pullback.score == null ? null : Math.round(pullback.score / 20)} />
        <span className="text-xs text-slate-400">{pullback.known}/{pullback.expected}指標確認</span></div>
      <TradingMetrics evaluation={e} currency={currency} />
    </section>
    <section className={panelClass}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold">スイング適性</h2><InfoPopover title="スイング適性"><p className="text-xs">重複しない日足指標と決算までの日数を8カテゴリーに集約し、設定配点で総合点を計算します。ニュースと信用需給は別表示です。</p></InfoPopover><CompactStars stars={report.short.stars} />
        <span>{formatMetric(report.short.score, " / 100", 1)}</span><Coverage value={report.short} />
      </div>
      <div className="mb-4">{breakdown(short)}</div>
      <TradingMetrics evaluation={e} currency={currency} swing />
    </section>
  </>;
}

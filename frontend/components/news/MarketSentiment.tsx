"use client";

import Link from "next/link";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNewsDate, newsAsOf, relatedNews, sentiment, sentimentSeries, type NewsGroup } from "@/lib/marketNews";
import { InfoPopover } from "@/components/stocks/ParameterInfo";
import { MetricGrid, panelClass } from "@/components/stocks/ResearchLayout";

export default function MarketSentiment({ groups }: { groups: NewsGroup[] }) {
  const summary = sentiment(groups);
  const sectors = [...new Set(groups.flatMap(({ primary }) => primary.sectors))].sort();
  const themes = [...new Set(groups.filter(({ primary }) => (primary.assessment.importance ?? 0) >= 4).map(({ primary }) => primary.theme))];
  const codes = [...new Set(groups.filter(({ primary }) => (primary.assessment.importance ?? 0) >= 4).flatMap(({ primary }) => primary.codes))];
  const risk = groups.filter(({ primary }) => primary.risk).slice(0, 4);
  const percent = (count: number) => summary.known ? `${(100 * count / summary.known).toFixed(1)}%` : "未評価";
  return <section className={`${panelClass} space-y-4`}>
    <div className="flex flex-wrap items-center gap-2">
      <h2 className="text-lg font-semibold">ニュース・センチメント</h2>
      <InfoPopover title="市場センチメントスコア">
        <div className="space-y-2 text-xs">
          <p>同じ事象を1件にまとめ、方向（ポジティブ度 − ネガティブ度）を重要度 × 信頼性 × 鮮度で加重平均し、0〜100に換算します。</p>
          <p>強気 70以上 · やや強気 56–69 · 中立 45–55 · やや弱気 31–44 · 弱気 30以下</p>
          <p>各割合は評価可能な事象数に対する比率です。価格や株式分析のスコアには加算しません。</p>
        </div>
      </InfoPopover>
      <span className="font-semibold text-sky-300">{summary.score == null ? "未評価" : `${summary.score} / 100 · ${summary.label}`}</span>
    </div>
    <p className="text-xs text-slate-400">モック基準日時 {formatNewsDate(newsAsOf)} JST · 評価対象 {summary.known}/{groups.length}件</p>
    <MetricGrid entries={[["ポジティブ", percent(summary.counts.positive)], ["中立", percent(summary.counts.neutral)], ["ネガティブ", percent(summary.counts.negative)]]} />
    <div className="h-56 min-w-0 overflow-hidden">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={sentimentSeries(groups)} margin={{ left: 3, right: 14, top: 8, bottom: 6 }}>
          <CartesianGrid vertical={false} stroke="#1e293b" />
          <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 10 }} minTickGap={18} />
          <YAxis domain={[0, 100]} width={35} tick={{ fill: "#94a3b8", fontSize: 10 }} />
          <Tooltip contentStyle={{ background: "#0f172a", borderColor: "#334155" }} />
          <Line dataKey="score" name="センチメント（直近72時間）" stroke="#60a5fa" strokeWidth={2} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
    <p className="text-xs text-slate-400">推移は各基準日の直近72時間。総合スコアは全モック記事を対象とします。</p>
    <div className="grid gap-4 md:grid-cols-2">
      <div><h3 className="text-sm font-semibold">主要テーマ</h3><p className="mt-2 text-sm text-slate-400">{themes.join(" · ") || "データなし"}</p></div>
      <div><h3 className="text-sm font-semibold">リスク要因</h3><ul className="mt-2 list-inside list-disc text-sm text-slate-400">{risk.map(({ id, primary }) => <li key={id}>{primary.risk}</li>)}</ul></div>
      <div><h3 className="text-sm font-semibold">業種別センチメント</h3><ul className="mt-2 space-y-1 text-sm">
        {sectors.map((sector) => { const value = sentiment(relatedNews(groups, [], sector)); return <li key={sector}>
          <Link className="text-sky-300" href={`/sectors#${encodeURIComponent(sector)}`}>{sector}</Link> · {value.score ?? "未評価"} · {value.label}
        </li>; })}
      </ul></div>
      <div><h3 className="text-sm font-semibold">影響を受ける可能性のある銘柄</h3><p className="mt-2 flex flex-wrap gap-3 text-sm">
        {codes.map((code) => <Link className="text-sky-300" key={code} href={`/stocks/${code}`}>{code}</Link>)}
      </p></div>
    </div>
  </section>;
}

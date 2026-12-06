import Link from "next/link";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { definition } from "@/lib/evaluationDefinitions";
import { formatRankingMetric, type RankingRow } from "@/lib/ranking";
import type { RankingDefinition, RankingId } from "@/lib/rankingDefinitions";
import { CompactStars, ParameterInfo } from "@/components/stocks/ParameterInfo";
import { formatMetric } from "@/components/stocks/ResearchLayout";
import { WatchButton } from "@/components/stocks/Watchlist";

const placement = ["", "text-amber-300 bg-amber-400/10", "text-slate-200 bg-slate-400/15", "text-orange-300 bg-orange-500/15"];

function Rank({ row }: { row: RankingRow }) {
  const change = row.rank == null || row.previousRank == null ? null : row.previousRank - row.rank;
  return <div className="space-y-1 text-xs">
    <span className={`inline-flex rounded-md px-2 py-1 text-sm font-bold tabular-nums ${placement[row.rank ?? 0] ?? "text-slate-200"}`}>{row.rank}位</span>
    {change == null ? <p className="text-slate-400">前回・変動 データ不足</p> : <p className="flex flex-wrap items-center gap-1 text-slate-400">
      前回 {row.previousRank}位
      <span className={`inline-flex items-center gap-0.5 ${change > 0 ? "text-emerald-300" : change < 0 ? "text-rose-300" : ""}`}
        aria-label={change === 0 ? "変動なし" : `${Math.abs(change)}位${change > 0 ? "上昇" : "下降"}`}>
        {change > 0 ? <ArrowUp size={12} /> : change < 0 ? <ArrowDown size={12} /> : <Minus size={12} />}{Math.abs(change)}
      </span>
    </p>}
  </div>;
}
function Quote({ row }: { row: RankingRow }) {
  const { stock } = row.input.snapshot;
  return <div className="text-sm tabular-nums">
    <p>{formatMetric(stock.price, ` ${stock.currency}`)}</p>
    <p className={stock.changePercent >= 0 ? "text-emerald-300" : "text-rose-300"}>{stock.changePercent > 0 ? "+" : ""}{formatMetric(stock.changePercent, "%")}</p>
  </div>;
}
function Name({ row }: { row: RankingRow }) {
  const { stock } = row.input.snapshot;
  return <div className="min-w-0">
    <Link className="break-words text-sm font-semibold text-sky-300 hover:underline" href={`/stocks/${stock.code}`}>{stock.name}</Link>
    <p className="mt-1 break-words text-xs text-slate-400">{stock.code} · {stock.market === "JP" ? "日本" : "米国"} · {stock.sector}</p>
  </div>;
}
function Sparkline({ row }: { row: RankingRow }) {
  if (row.history.length < 2) return <p className="text-xs text-slate-400">スコア推移 データ不足</p>;
  const begin = Date.parse(row.history[0].date);
  const elapsed = Date.parse(row.history.at(-1)!.date) - begin;
  if (elapsed <= 0) return <p className="text-xs text-slate-400">スコア推移 データ不足</p>;
  const points = row.history.map(({ date, score }) => `${4 + 112 * (Date.parse(date) - begin) / elapsed},${28 - score * .24}`).join(" ");
  return <svg role="img" aria-label={`スコア推移 ${row.history.map(({ date, score }) => `${date} ${score}点`).join("、")}`}
    viewBox="0 0 120 32" className="h-8 w-[120px] max-w-full text-sky-400">
    <line x1="0" x2="120" y1="16" y2="16" stroke="#334155" strokeDasharray="3 3" />
    <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>;
}
function Score({ row, id }: { row: RankingRow; id: RankingId }) {
  const score = row.score!;
  const stars = Math.max(1, Math.min(5, Math.round(score / 20)));
  const difference = row.previousScore == null ? null : score - row.previousScore;
  return <div className="min-w-0 space-y-1 text-xs">
    <div className="flex flex-wrap items-center gap-x-2">
      <strong className="text-base tabular-nums">{score.toFixed(1)}<span className="text-xs font-normal text-slate-400"> / 100</span></strong>
      <CompactStars stars={stars} label={id === "oversold" ? "売り圧力の強さ" : undefined} />
    </div>
    <progress className="block h-1.5 w-full max-w-36 overflow-hidden rounded bg-slate-800 accent-sky-400" aria-label="ランキングスコア" value={score} max={100} />
    <p className="text-slate-400">総合評価 {formatMetric(row.overall, " / 100", 1)}</p>
    <p className="text-slate-400">{difference == null ? "前回スコア データ不足" : `前回 ${row.previousScore?.toFixed(1)}点（${difference > 0 ? "+" : ""}${difference.toFixed(1)}pt）`}</p>
    <Sparkline row={row} />
  </div>;
}
function Metrics({ row, config, id }: { row: RankingRow; config: RankingDefinition; id: RankingId }) {
  if (id === "news") return <p className="text-xs text-slate-300">
    評価可能 {row.input.news?.known ?? 0} / {row.input.news?.total ?? 0} 件<br />{row.input.news?.headline}
  </p>;
  return <dl className="space-y-1 text-xs">
    {config.display.map((metric) => {
      const report = row.reports[metric];
      return <div key={metric} className="flex flex-wrap items-center gap-x-1">
        <dt className="text-slate-400">{definition(metric).name}</dt>
        <dd className="flex flex-wrap items-center font-medium text-slate-100">
          {formatRankingMetric(metric, report)} <ParameterInfo metric={metric} report={report} current={formatRankingMetric(metric, report)} />
        </dd>
      </div>;
    })}
  </dl>;
}
function Reasons({ row }: { row: RankingRow }) {
  return <div className="space-y-1 break-words text-xs">
    <p className="text-slate-200">{row.reason}</p>
    {row.risks.length > 0 ? <details className="text-amber-200">
      <summary className="cursor-pointer">注意すべきリスク {row.risks.length}件</summary>
      <ul className="mt-1 list-inside list-disc space-y-1">{row.risks.map((risk) => <li key={risk}>{risk}</li>)}</ul>
    </details> : <p className="text-slate-400">観測範囲で主要な警告なし</p>}
  </div>;
}
function Status({ row, id }: { row: RankingRow; id: RankingId }) {
  const date = id === "news" ? row.input.news?.date : id === "credit" ? row.input.snapshot.credit.date : row.input.date;
  const formatted = date?.includes("T") ? new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", dateStyle: "short", timeStyle: "short" }).format(new Date(date)) + " JST" : date;
  return <div className="space-y-1 text-xs text-slate-400">
    <p>データ充足率 {row.coverage == null ? "対象外" : `${Math.round(row.coverage * 100)}%`}</p>
    <p>更新基準 {formatted ?? "データ不足"}</p>
    <WatchButton code={row.input.snapshot.stock.code} compact />
  </div>;
}
export default function RankingRows({ rows, config, id }: { rows: RankingRow[]; config: RankingDefinition; id: RankingId }) {
  return <>
    <table className="hidden w-full table-fixed text-left text-sm lg:table" aria-label={config.label}>
      <thead className="border-b border-slate-700 text-xs text-slate-400">
        <tr>{[["順位", "8%"], ["銘柄", "16%"], ["株価・前日比", "11%"], ["評価", "16%"], ["主要指標", "20%"], ["評価理由・リスク", "17%"], ["データ・登録", "12%"]].map(([label, width]) =>
          <th key={label} scope="col" style={{ width }} className="px-2 pb-2 font-medium">{label}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-slate-800">{rows.map((row) => <tr key={row.input.snapshot.stock.code} className="align-top">
        <td className="px-2 py-3"><Rank row={row} /></td><td className="px-2 py-3"><Name row={row} /></td>
        <td className="px-2 py-3"><Quote row={row} /></td><td className="px-2 py-3"><Score row={row} id={id} /></td>
        <td className="px-2 py-3"><Metrics row={row} config={config} id={id} /></td><td className="px-2 py-3"><Reasons row={row} /></td>
        <td className="px-2 py-3"><Status row={row} id={id} /></td>
      </tr>)}</tbody>
    </table>
    <ul className="grid gap-3 lg:hidden">
      {rows.map((row) => <li key={row.input.snapshot.stock.code} className="min-w-0 space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-2"><Name row={row} /><Rank row={row} /></div>
        <div className="grid grid-cols-2 gap-3"><Quote row={row} /><Score row={row} id={id} /></div>
        <Metrics row={row} config={config} id={id} />
        <Reasons row={row} />
        <Status row={row} id={id} />
      </li>)}
    </ul>
  </>;
}

"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { categories, categoryIds, definition, provisional } from "@/lib/evaluationDefinitions";
import { calculateRanking, defaultFilters, describeSources, filterRanking, sortOptions, sortRanking, type RankingFilters as Filters, type SortKey } from "@/lib/ranking";
import type { RankingDataset } from "@/lib/rankingData";
import { parseRankingId, periods, rankingDefinitions, rankingIds, type RankingDefinition, type RankingId, type RankingPeriod } from "@/lib/rankingDefinitions";
import type { EvaluationSettings } from "@/lib/parameterEvaluation";
import { InfoPopover } from "@/components/stocks/ParameterInfo";
import { buttonClass, inputClass, panelClass } from "@/components/stocks/ResearchLayout";
import { useEvaluationSettings } from "@/components/stocks/evaluationSettingsStore";
import { useWatchlist } from "@/components/stocks/Watchlist";
import RankingFilters from "./RankingFilters";
import RankingRows from "./RankingRows";

function RankingInfo({ id, config, settings }: { id: RankingId; config: RankingDefinition; settings: EvaluationSettings }) {
  const sources = describeSources(id, settings);
  const total = sources.reduce((sum, row) => sum + row.weight, 0);
  return <InfoPopover title={config.label + "ランキング"}>
    <div className="space-y-3 text-xs leading-relaxed">
      <p><strong>目的・投資スタイル</strong> · {config.group}。{config.purpose}</p>
      <div><strong>評価指標と設定配点</strong>
        {id === "news" ? <p>1事象につき代表1件。方向（ポジティブ度−ネガティブ度）を、重要度×信頼性×鮮度で重み付けします。</p>
          : <ul className="mt-1 space-y-2">{sources.map(({ key, label, weight, metrics, source }) => <li key={key}>
            <span className="font-semibold text-sky-300">{label} · {total ? (100 * weight / total).toFixed(1) : "0"}%</span>
            {"group" in source ? <ul className="ml-2">
              {categoryIds.filter((category) => categories[category].group === source.group).map((category) => <li key={category}>
                {categories[category].name}（配点 {settings.weights[category] ?? categories[category].weight}） · {categories[category].ids.map((metric) => definition(metric).name).join("、")}
              </li>)}
            </ul> : <p>{metrics.map((metric) => definition(metric).name).join("、")}</p>}
          </li>)}</ul>}
      </div>
      <p><strong>計算・評価基準</strong> · {id === "news" ? "既存の銘柄関連ニュースを0〜100点に換算し、50点超かつ充足率60%以上を対象にします。"
        : "既存の個別評価を100点換算し、有効な設定配点で加重平均します。対象外・欠損は除外し、適用対象の60%以上が充足した場合に集計します。候補条件も適用されます。"}
        表示スコアは小数1桁、星は20点刻みに四捨五入します。比較は同じ評価設定を用います。</p>
      <p><strong>同点</strong> · 表示スコアが同じ場合は同順位で、次の順位は人数分繰り下げます。同順位内はデータ充足率の高い順、次に市場・銘柄コード順です。</p>
      <p><strong>注意事項</strong> · {config.caution}</p>
      <p><strong>データソース</strong> · {id === "news" ? "FinLens モックニュース、公表日時、模擬出典" : "FinLens モック株価・財務・信用需給・評価履歴のうち該当指標"}。{provisional}</p>
      <Link href="/settings" className="text-sky-300">評価設定を開く</Link>
    </div>
  </InfoPopover>;
}

export default function RankingExplorer({ dataset }: { dataset: RankingDataset }) {
  const search = useSearchParams();
  const selected = parseRankingId(search.get("type"));
  const config: RankingDefinition = rankingDefinitions[selected];
  const settings = useEvaluationSettings();
  const { codes } = useWatchlist();
  const widgetId = useId();
  const [filters, setFilters] = useState(defaultFilters);
  const [period, setPeriod] = useState<RankingPeriod>("current");
  const [sort, setSort] = useState<SortKey>("rank");
  const [ascending, setAscending] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(4);
  const calculated = useMemo(() => calculateRanking(dataset, selected, settings, period), [dataset, selected, settings, period]);
  const filtered = filterRanking(calculated, filters, new Set(codes));
  const rows = sortRanking(filtered.rows, sort, ascending);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const sectors = [...new Set(dataset.current.map(({ snapshot }) => snapshot.stock.sector))].sort((a, b) => a.localeCompare(b, "ja"));

  function select(id: RankingId) {
    if (id === selected) return;
    const next = new URL(window.location.href);
    next.searchParams.set("type", id);
    window.history.pushState(null, "", next.pathname + next.search + next.hash);
    setPage(1);
  }
  function tabKeys(event: KeyboardEvent<HTMLButtonElement>, id: RankingId) {
    const index = rankingIds.indexOf(id);
    let nextIndex: number;
    switch (event.key) {
      case "ArrowRight": nextIndex = (index + 1) % rankingIds.length; break;
      case "ArrowLeft": nextIndex = (index + rankingIds.length - 1) % rankingIds.length; break;
      case "Home": nextIndex = 0; break;
      case "End": nextIndex = rankingIds.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const next = rankingIds[nextIndex];
    document.getElementById(`${widgetId}-${next}`)?.focus();
    select(next);
  }
  function updateFilters(next: Filters) {
    setFilters(next);
    setPage(1);
  }

  return <>
    <div className="sticky top-0 z-30 -mx-4 min-w-0 border-y border-slate-800 bg-slate-950 px-4 py-2 lg:-mx-6 lg:px-6">
      <div role="tablist" aria-label="投資目的別ランキング" className="flex min-w-0 touch-pan-x gap-1 overflow-x-auto overscroll-x-contain pb-1">
        {rankingIds.map((id) => <button key={id} id={`${widgetId}-${id}`} type="button" role="tab" aria-selected={selected === id}
          aria-controls={`${widgetId}-panel`} tabIndex={selected === id ? 0 : -1} onKeyDown={(event) => tabKeys(event, id)} onClick={() => select(id)}
          className="shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-slate-300 aria-selected:bg-blue-700 aria-selected:text-white focus-visible:outline-2 focus-visible:outline-sky-400">
          {rankingDefinitions[id].label}
        </button>)}
      </div>
    </div>
    <section id={`${widgetId}-panel`} role="tabpanel" aria-labelledby={`${widgetId}-${selected}`} className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-x-2">
        <h2 className="text-xl font-semibold">{config.label}</h2><RankingInfo id={selected} config={config} settings={settings} />
        <span className="text-xs text-slate-400">{config.group}</span>
      </div>
      <p className="text-sm text-slate-300">{config.purpose} {provisional} 銘柄発掘のための参考情報です。</p>
      <nav aria-label="関連分析" className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-sky-300">
        {config.links.map(({ href, label }) => <Link href={href} key={href}>{label}</Link>)}
        <Link href="/watchlist">ウォッチリスト</Link><Link href="/settings">評価設定</Link><Link href="/">ダッシュボード</Link>
      </nav>
      <RankingFilters filters={filters} sectors={sectors} update={updateFilters} />
      <div className={panelClass}>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid min-w-0 gap-1 text-xs">比較期間
            <select className={inputClass} value={period} onChange={(event) => { setPeriod(event.target.value as RankingPeriod); setPage(1); }}>
              {Object.entries(periods).map(([value, [label]]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <label className="grid min-w-0 gap-1 text-xs">並び替え
            <select className={inputClass} value={sort} onChange={(event) => {
              const next = event.target.value as SortKey; setSort(next); setAscending(next === "rank"); setPage(1);
            }}>
              {Object.entries(sortOptions).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <button type="button" className={buttonClass} onClick={() => { setAscending(!ascending); setPage(1); }}>順序 {ascending ? "昇順" : "降順"}</button>
          <label className="grid min-w-0 gap-1 text-xs">表示件数
            <select className={inputClass} value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}>
              {[4, 10, 25].map((count) => <option key={count}>{count}</option>)}
            </select>
          </label>
        </div>
        <p aria-live="polite" className="mt-4 text-sm text-slate-300">対象 {filtered.count}銘柄 · 順位対象 {rows.length}銘柄</p>
        <p className="mb-3 mt-1 text-xs text-slate-400">
          現在基準 {calculated.asOf ?? "データ不足"} · 比較基準 {calculated.referenceDate ?? "データ不足"}。
          順位変動は現行の順位対象と同じ銘柄の比較スコアがすべてある場合に表示します。
        </p>
        {!rows.length ? <p className="rounded-lg bg-slate-950 px-3 py-5 text-sm text-slate-400">
          {filtered.count ? "評価可能な順位対象がありません。" : "条件に一致する銘柄がありません。"}
        </p> : <RankingRows rows={rows.slice((currentPage - 1) * pageSize, currentPage * pageSize)} config={config} id={selected} />}
        {rows.length > 0 && <nav aria-label="ランキングのページ切り替え" className="mt-3 flex flex-wrap items-center justify-end gap-2 text-xs">
          <button type="button" className={`${buttonClass} disabled:opacity-40`} disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>前へ</button>
          <span aria-live="polite">{currentPage} / {pageCount} ページ</span>
          <button type="button" className={`${buttonClass} disabled:opacity-40`} disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>次へ</button>
        </nav>}
        {!!filtered.unranked.length && <details className="mt-4 border-t border-slate-800 pt-3">
          <summary className="cursor-pointer text-sm text-slate-300">順位対象外 {filtered.unranked.length}銘柄</summary>
          <ul className="mt-2 space-y-2 text-sm">
            {filtered.unranked.map(({ input: { snapshot: { stock } }, reason, coverage }) => <li key={stock.code} className="break-words">
              <Link href={`/stocks/${stock.code}`} className="text-sky-300">{stock.code} {stock.name}</Link>
              <span className="ml-2 text-xs text-slate-400">{reason}{coverage != null && ` · 充足率 ${Math.round(coverage * 100)}%`}</span>
            </li>)}
          </ul>
        </details>}
      </div>
    </section>
  </>;
}

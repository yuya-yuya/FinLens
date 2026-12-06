import { buttonClass, inputClass, panelClass } from "@/components/stocks/ResearchLayout";
import { defaultFilters, type RankingFilters as Filters } from "@/lib/ranking";
import { mockUsdJpy } from "@/lib/stockEvaluation";

const fields = [
  ["marketCap", "最低時価総額（億円）"], ["minPrice", "最低株価（円換算）"], ["maxPrice", "最高株価（円換算）"],
  ["dividend", "最低配当利回り（%）"], ["per", "最高PER（倍）"], ["pbr", "最高PBR（倍）"],
  ["credit", "最高信用倍率（倍）"], ["minScore", "最低ランキングスコア"], ["turnover", "最低売買代金（億円）"],
  ["coverage", "最低データ充足率（%）"],
] as const;

export default function RankingFilters({ filters, sectors, update }: { filters: Filters; sectors: string[]; update: (filters: Filters) => void }) {
  return <details className={panelClass}>
    <summary className="cursor-pointer font-semibold">ランキングの絞り込み</summary>
    <div className="mt-4 grid min-w-0 grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
      <label className="grid min-w-0 gap-1 text-xs">市場
        <select className={inputClass} value={filters.market} onChange={(event) => update({ ...filters, market: event.target.value })}>
          <option value="">すべて</option><option value="JP">日本株</option><option value="US">米国株</option>
        </select>
      </label>
      <label className="grid min-w-0 gap-1 text-xs">業種・セクター
        <select className={inputClass} value={filters.sector} onChange={(event) => update({ ...filters, sector: event.target.value })}>
          <option value="">すべて</option>{sectors.map((sector) => <option key={sector}>{sector}</option>)}
        </select>
      </label>
      {fields.map(([key, label]) => <label key={key} className="grid min-w-0 gap-1 text-xs">{label}
        <input type="number" min={0} max={key === "coverage" || key === "minScore" ? 100 : undefined} step="any"
          className={inputClass} value={filters[key]} onChange={(event) => update({ ...filters, [key]: event.target.value })} />
      </label>)}
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={filters.watchOnly} onChange={(event) => update({ ...filters, watchOnly: event.target.checked })} />
        ウォッチリスト登録銘柄のみ
      </label>
      <button type="button" className={buttonClass} onClick={() => update(defaultFilters)}>絞り込みをリセット</button>
    </div>
    <p className="mt-2 text-xs text-slate-400">円換算の検索・ソートはモックの1ドル＝{mockUsdJpy}円を使用します。条件に必要な値が未取得の場合は除外します。</p>
  </details>;
}

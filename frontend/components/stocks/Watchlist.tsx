"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { CreditSummary } from "./CreditSummary";
import { ParameterScope } from "./ParameterInfo";
import { NewsList } from "@/components/news/NewsList";
import { relatedNews, type NewsGroup } from "@/lib/marketNews";
import type { EvaluationSnapshot } from "@/lib/parameterEvaluation";
import type { Stock } from "@/types/stock";
import { buttonClass, formatMetric, inputClass, MetricGrid, panelClass } from "./ResearchLayout";

const key = "finlens.watchlist.v1";
const eventName = "finlens:watchlist";
function snapshot() {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(eventName, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(eventName, refresh);
  };
}

function parse(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(value) ? Array.from(new Set(value.filter((item): item is string => typeof item === "string"))) : [];
  } catch {
    return [];
  }
}

export function useWatchlist() {
  const codes = parse(useSyncExternalStore(subscribe, snapshot, () => null));
  const [error, setError] = useState(false);
  function update(code: string, added: boolean) {
    try {
      const current = parse(localStorage.getItem(key));
      const next = added ? Array.from(new Set([...current, code])) : current.filter((item) => item !== code);
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(eventName));
      setError(false);
    } catch {
      setError(true);
    }
  }
  return { codes, update, error };
}

export function WatchButton({ code, compact = false }: { code: string; compact?: boolean }) {
  const { codes, update, error } = useWatchlist();
  const added = codes.includes(code);
  return <div>
    <button type="button" className={buttonClass} aria-label={compact ? `${code}をウォッチリスト${added ? "から削除" : "に追加"}` : undefined} aria-pressed={added} onClick={() => update(code, !added)}>
      {compact ? (added ? "★ 登録済み" : "☆ 追加") : (added ? "★ ウォッチリストから削除" : "☆ ウォッチリストに追加")}
    </button>
    {error && <p role="alert" className="mt-2 text-sm text-rose-300">ブラウザーに保存できませんでした。</p>}
  </div>;
}

export default function Watchlist({ stocks, snapshots, news }: { stocks: Stock[]; snapshots: EvaluationSnapshot[]; news: NewsGroup[] }) {
  const { codes, update, error } = useWatchlist();
  const [selection, setSelection] = useState("");
  const available = stocks.filter(({ code }) => !codes.includes(code));
  const selected = available.find(({ code }) => code === selection)?.code ?? "";
  return <section className="space-y-4">
    <form className={`${panelClass} flex flex-wrap items-end gap-3`} onSubmit={(event) => {
      event.preventDefault();
      if (selected) update(selected, true);
    }}>
      <label className="grid min-w-0 gap-1 text-sm">銘柄を追加
        <select className={inputClass} value={selected} onChange={(event) => setSelection(event.target.value)}>
          <option value="">銘柄を選択</option>
          {available.map(({ code, name }) => <option key={code} value={code}>{code} {name}</option>)}
        </select>
      </label>
      <button type="submit" className={`${buttonClass} disabled:opacity-50`} disabled={!selected}>追加</button>
    </form>
    {error && <p role="alert" className="text-sm text-rose-300">ブラウザーに保存できませんでした。</p>}
    {codes.length === 0 && <p className={panelClass}>登録銘柄はありません。銘柄詳細からも追加できます。</p>}
    <ul className="grid gap-4 xl:grid-cols-2">
      {codes.map((code) => {
        const stock = stocks.find((item) => item.code === code);
        const snapshot = snapshots.find((item) => item.stock.code === code);
        return <li key={code} className={panelClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {stock ? <Link className="font-semibold text-sky-300" href={`/stocks/${code}`}>{code} {stock.name}</Link>
              : <span>{code}（データなし）</span>}
            <button type="button" aria-label={`${code}を削除`} className={buttonClass} onClick={() => update(code, false)}>削除</button>
          </div>
          {stock && snapshot && <ParameterScope snapshot={snapshot}><MetricGrid entries={[
            ["株価", formatMetric(stock.price, ` ${stock.currency}`)], ["前日比", formatMetric(stock.changePercent, "%")],
            ["PER", formatMetric(stock.per, "倍")], ["PBR", formatMetric(stock.pbr, "倍")],
            ["配当利回り", formatMetric(stock.dividendYield, "%")], ["出来高", formatMetric(stock.volume, "株", 0)],
          ]} /><div className="mt-2"><CreditSummary snapshot={snapshot} /></div></ParameterScope>}
        </li>;
      })}
    </ul>
    {!!codes.length && <section className={panelClass}>
      <h2 className="text-lg font-semibold">登録銘柄の重要ニュース（モック）</h2>
      <NewsList groups={relatedNews(news, codes).filter(({ primary }) => (primary.assessment.importance ?? 0) >= 4).slice(0, 5)} compact />
    </section>}
  </section>;
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  Search,
  ArrowUpRight,
  ChartCandlestick,
} from "lucide-react";

import { ParameterInfo, ParameterScope } from "./ParameterInfo";
import type { EvaluationSnapshot } from "@/lib/parameterEvaluation";
import type { Market } from "@/types/stock";

type MarketFilter = "ALL" | Market;

const filters: {
  label: string;
  value: MarketFilter;
}[] = [
  { label: "すべて", value: "ALL" },
  { label: "日本株", value: "JP" },
  { label: "米国株", value: "US" },
];

export default function StockSearch({ snapshots }: { snapshots: EvaluationSnapshot[] }) {
  const [keyword, setKeyword] = useState("");

  const [market, setMarket] =
    useState<MarketFilter>("ALL");

  const filteredStocks = useMemo(() => {
    const query = keyword.trim().toLowerCase();

    return snapshots.filter(({ stock }) => {
      const matchesMarket =
        market === "ALL" || stock.market === market;

      const matchesKeyword =
        stock.name.toLowerCase().includes(query) ||
        stock.code.toLowerCase().includes(query) ||
        stock.sector.toLowerCase().includes(query);

      return matchesMarket && matchesKeyword;
    });
  }, [keyword, market, snapshots]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 lg:px-6">
      {/* ページタイトル */}
      <div>
        <div className="mb-2 flex items-center gap-2 text-blue-400">
          <ChartCandlestick size={22} />
          <span className="text-sm font-medium">
            Stock Analysis
          </span>
        </div>

        <h1 className="text-3xl font-bold">
          銘柄分析
        </h1>

        <p className="mt-2 text-sm text-slate-400">
          日本株・米国株の株価や財務指標を分析できます。
        </p>
      </div>

      {/* デモデータのお知らせ */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
        現在は開発用の架空データを表示しています。
      </div>

      {/* 検索・フィルター */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="relative">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
          />

          <input
            type="search"
            value={keyword}
            onChange={(event) =>
              setKeyword(event.target.value)
            }
            aria-label="銘柄検索"
            placeholder="銘柄名・証券コード・業種で検索"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-12 pr-4 text-sm outline-none transition-colors focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filters.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setMarket(value)}
              aria-pressed={market === value}
              className={`rounded-lg px-4 py-2 text-sm transition-colors ${
                market === value
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      {/* 検索結果 */}
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          銘柄一覧
        </h2>

        <span className="text-sm text-slate-400">
          {filteredStocks.length}件
        </span>
      </div>

      {filteredStocks.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-10 text-center text-slate-400">
          該当する銘柄が見つかりませんでした。
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredStocks.map((snapshot) => {
            const { stock } = snapshot;
            return <article key={stock.code} className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <ParameterScope snapshot={snapshot}>
              <Link href={`/stocks/${stock.code}`} className="group flex items-start justify-between gap-3 rounded hover:text-sky-300">
                <div className="min-w-0">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-blue-400">
                      {stock.code}
                    </span>

                    <span className="rounded bg-slate-800 px-2 py-1 text-xs text-slate-400">
                      {stock.exchange}
                    </span>
                  </div>

                  <h3 className="font-bold">
                    {stock.name}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {stock.sector}
                  </p>
                </div>

                <ArrowUpRight
                  size={20}
                  className="shrink-0 text-slate-500 group-hover:text-blue-400"
                />
              </Link>

              <div className="my-5 flex flex-wrap items-center gap-3">
                <div className="flex items-center text-2xl font-bold">
                  {new Intl.NumberFormat("ja-JP", {
                    style: "currency",
                    currency: stock.currency,
                    maximumFractionDigits: 2,
                  }).format(stock.price)}<ParameterInfo metric="price" />
                </div>

                <div
                  className={`flex items-center text-sm font-medium ${
                    stock.changePercent >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {stock.changePercent >= 0 ? "+" : ""}
                  {stock.changePercent.toFixed(2)}%<ParameterInfo metric="change" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-slate-800 pt-4">
                <div>
                  <div className="flex flex-wrap items-center text-xs text-slate-400">
                    PER<ParameterInfo metric="per" showStars />
                  </div>

                  <p className="mt-1 font-semibold">
                    {stock.per.toFixed(1)}倍
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap items-center text-xs text-slate-400">
                    PBR<ParameterInfo metric="pbr" showStars />
                  </div>

                  <p className="mt-1 font-semibold">
                    {stock.pbr.toFixed(2)}倍
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap items-center text-xs text-slate-400">
                    配当利回り<ParameterInfo metric="yield" showStars />
                  </div>

                  <p className="mt-1 font-semibold text-emerald-400">
                    {stock.dividendYield.toFixed(2)}%
                  </p>
                </div>
              </div>
            </ParameterScope></article>;
          })}
        </div>
      )}
    </main>
  );
}

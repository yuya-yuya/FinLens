import { ParameterInfo } from "./ParameterInfo";
import type { MetricId } from "@/lib/evaluationDefinitions";
import { TrendingUp, TrendingDown } from "lucide-react";
import type { Stock } from "@/types/stock";

type StockHeaderProps = {
  stock: Stock;
};

export default function StockHeader({
  stock,
}: StockHeaderProps) {
  const isPositive = stock.change >= 0;

  const priceColor = isPositive
    ? "text-emerald-400"
    : "text-red-400";

  const formatPrice = (value: number) =>
    new Intl.NumberFormat("ja-JP", {
      style: "currency",
      currency: stock.currency,
      maximumFractionDigits: 2,
    }).format(value);

  const formatMarketCap = (value: number) => {
    if (stock.currency === "JPY") {
      return `${(value / 100000000).toLocaleString(
        "ja-JP",
        { maximumFractionDigits: 0 }
      )}億円`;
    }

    return `$${(value / 1000000000).toFixed(2)}B`;
  };

  const metrics: { label: string; value: string; id: MetricId }[] = [
    {
      label: "時価総額",
      id: "marketCap",
      value: formatMarketCap(stock.marketCap),
    },
    {
      label: "PER",
      id: "per",
      value: `${stock.per.toFixed(2)}倍`,
    },
    {
      label: "PBR",
      id: "pbr",
      value: `${stock.pbr.toFixed(2)}倍`,
    },
    {
      label: "配当利回り",
      id: "yield",
      value: `${stock.dividendYield.toFixed(2)}%`,
    },
    {
      label: "ROE",
      id: "roe",
      value: `${stock.roe.toFixed(2)}%`,
    },
    {
      label: "ROA",
      id: "roa",
      value: `${stock.roa.toFixed(2)}%`,
    },
    {
      label: "配当性向",
      id: "payout",
      value: `${stock.payoutRatio.toFixed(1)}%`,
    },
    {
      label: "出来高",
      id: "volume",
      value: `${stock.volume.toLocaleString()}株`,
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5 md:p-6">
      {/* 銘柄情報 */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-400">
              {stock.code}
            </span>

            <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
              {stock.exchange}
            </span>

            <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
              {stock.sector}
            </span>
          </div>

          <h1 className="text-xl font-bold md:text-3xl">
            {stock.name}
          </h1>

          <p className="mt-2 text-xs text-slate-500">
            開発用モックデータ
          </p>
        </div>
      </div>

      {/* 株価 */}
      <div className="my-6 flex flex-wrap items-end gap-4">
        <div className="flex items-center text-4xl font-bold tracking-tight md:text-5xl">
          {formatPrice(stock.price)}<ParameterInfo metric="price" current={formatPrice(stock.price)} />
        </div>

        <div
          className={`flex items-center gap-2 pb-1 text-sm font-semibold ${priceColor}`}
        >
          {isPositive ? (
            <TrendingUp size={20} />
          ) : (
            <TrendingDown size={20} />
          )}

          <span>
            {isPositive ? "+" : ""}
            {stock.change.toFixed(2)}
          </span>

          <div className="flex items-center">
            ({isPositive ? "+" : ""}
            {stock.changePercent.toFixed(2)}%)<ParameterInfo metric="change" />
          </div>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center text-xs text-slate-400">
        前日終値：{formatPrice(stock.previousClose)}<ParameterInfo metric="previousClose" />
      </div>

      {/* 主要指標 */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {metrics.map(({ label, value, id }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-800 bg-slate-950 p-4"
          >
            <div className="flex flex-wrap items-center gap-1 text-xs text-slate-400">
              {label}<ParameterInfo metric={id} current={id === "marketCap" ? undefined : value} showStars />
            </div>

            <p className="mt-2 break-all text-lg font-semibold">
              {value}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

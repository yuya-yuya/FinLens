
import {
  Banknote,
  TrendingUp,
  Wallet,
  ShieldCheck,
  Coins,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import type { Company } from "@/types/financial";

type Props = {
  company: Company;
};

export default function FinancialSummary({ company }: Props) {
  const latest = company.financials[company.financials.length - 1];
  const previous = company.financials[company.financials.length - 2];

  const metrics = [
    {
      label: "売上高",
      value: latest.revenue,
      previous: previous?.revenue,
      unit: "億円",
      icon: Banknote,
    },
    {
      label: "営業利益",
      value: latest.operatingProfit,
      previous: previous?.operatingProfit,
      unit: "億円",
      icon: TrendingUp,
    },
    {
      label: "純利益",
      value: latest.netIncome,
      previous: previous?.netIncome,
      unit: "億円",
      icon: Wallet,
    },
    {
      label: "自己資本比率",
      value: latest.equityRatio,
      previous: previous?.equityRatio,
      unit: "%",
      icon: ShieldCheck,
    },
    {
      label: "年間配当金",
      value: latest.dividend,
      previous: previous?.dividend,
      unit: "円",
      icon: Coins,
    },
  ];

  return (
    <section>
      <div className="mb-5">
        <p className="text-sm text-blue-400">
          {company.code} / {company.industry}
        </p>

        <h2 className="mt-1 text-3xl font-bold text-white">
          {company.name}
        </h2>

        <p className="mt-2 text-sm text-slate-400">
          {latest.year}年{company.fiscalYear}期 / サンプルデータ
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {metrics.map((metric) => {
          const change =
            metric.previous !== undefined &&
            metric.previous !== 0
              ? ((metric.value - metric.previous) /
                  Math.abs(metric.previous)) *
                100
              : null;

          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-5"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {metric.label}
                </p>

                <Icon size={20} className="text-blue-400" />
              </div>

              <p className="text-2xl font-bold text-white">
                {metric.value.toLocaleString("ja-JP")}
                <span className="ml-1 text-sm text-slate-400">
                  {metric.unit}
                </span>
              </p>

              {change !== null && (
                <div
                  className={`mt-3 flex items-center gap-1 text-sm ${
                    change >= 0
                      ? "text-emerald-400"
                      : "text-red-400"
                  }`}
                >
                  {change >= 0 ? (
                    <ArrowUpRight size={16} />
                  ) : (
                    <ArrowDownRight size={16} />
                  )}

                  前年比 {change >= 0 ? "+" : ""}
                  {change.toFixed(1)}%
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

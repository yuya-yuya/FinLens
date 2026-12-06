
"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import type { Company } from "@/types/financial";

type Props = {
  company: Company;
};

const tooltipStyle = {
  backgroundColor: "#0f172a",
  border: "1px solid #334155",
  borderRadius: "12px",
  color: "#ffffff",
};

export default function FinancialChart({ company }: Props) {
  return (
    <section className="grid grid-cols-1 gap-5">
      <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <h3 className="text-lg font-semibold text-white">
          業績推移
        </h3>

        <p className="mb-6 mt-1 text-sm text-slate-400">
          過去3年間の売上高・営業利益・純利益（億円）
        </p>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={company.financials}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1e293b"
              vertical={false}
            />

            <XAxis
              dataKey="year"
              stroke="#94a3b8"
              tickFormatter={(value) => `${value}年`}
            />

            <YAxis
              stroke="#94a3b8"
              width={75}
              tickFormatter={(value) => value.toLocaleString()}
            />

            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: "#ffffff" }}
              cursor={{ fill: "#1e293b" }}
            />

            <Legend />

            <Bar
              dataKey="revenue"
              name="売上高"
              fill="#3b82f6"
              radius={[4, 4, 0, 0]}
            />

            <Bar
              dataKey="operatingProfit"
              name="営業利益"
              fill="#10b981"
              radius={[4, 4, 0, 0]}
            />

            <Bar
              dataKey="netIncome"
              name="純利益"
              fill="#8b5cf6"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="min-w-0 rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <h3 className="text-lg font-semibold text-white">
          年間配当金推移
        </h3>

        <p className="mb-6 mt-1 text-sm text-slate-400">
          過去3年間の1株当たり配当金（円）
        </p>

        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={company.financials}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#1e293b"
              vertical={false}
            />

            <XAxis
              dataKey="year"
              stroke="#94a3b8"
              tickFormatter={(value) => `${value}年`}
            />

            <YAxis
              stroke="#94a3b8"
              domain={[0, "auto"]}
            />

            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: "#ffffff" }}
            />

            <Line
              type="monotone"
              dataKey="dividend"
              name="年間配当金"
              stroke="#f59e0b"
              strokeWidth={3}
              dot={{ r: 5, fill: "#f59e0b" }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}


"use client";

import { useState } from "react";
import { Sparkles, FileText } from "lucide-react";

import Header from "@/components/Header";
import CompanySearch from "@/components/CompanySearch";
import FinancialSummary from "@/components/FinancialSummary";
import FinancialChart from "@/components/FinancialChart";
import AIChat from "@/components/AIChat";

import { mockCompanies } from "@/lib/mockData";

export default function Home() {
  const [selectedCompany, setSelectedCompany] = useState(
    mockCompanies[0]
  );

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <Header />

      <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
        {/* サービス紹介 */}
        <section className="mb-8 rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900 to-blue-950 p-8">
          <div className="mb-3 flex items-center gap-2 text-sm text-blue-400">
            <Sparkles size={18} />
            AI × Financial Intelligence
          </div>

          <h2 className="text-3xl font-bold leading-tight md:text-4xl">
            決算書を、もっと身近に。
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-slate-400 md:text-base">
            企業の財務情報を可視化し、
            生成AIによる決算分析をサポートします。
          </p>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-slate-800 px-4 py-2 text-xs text-slate-300">
            <FileText size={14} />
            EDINET × Amazon Bedrock
          </div>
        </section>

        {/* 開発中のお知らせ */}
        <div className="mb-6 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
          開発中のデモ画面です。表示される財務情報は架空のデータです。
        </div>

        {/* ダッシュボード */}
        <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside>
            <CompanySearch
              companies={mockCompanies}
              selectedCompany={selectedCompany}
              onSelect={setSelectedCompany}
            />
          </aside>

          <div className="min-w-0 space-y-6">
            {/* 財務サマリー */}
            <FinancialSummary company={selectedCompany} />

            {/* 財務グラフ */}
            <FinancialChart company={selectedCompany} />

            {/* AIチャット */}
            <AIChat
              key={selectedCompany.code}
              company={selectedCompany}
            />
          </div>
        </div>

        {/* フッター */}
        <footer className="mt-12 border-t border-slate-800 py-6 text-center text-xs text-slate-500">
          <p>FinLens | AI Financial Intelligence</p>

          <p className="mt-2">
            本サービスは情報提供を目的とし、投資を推奨するものではありません。
          </p>
        </footer>
      </main>
    </div>
  );
}

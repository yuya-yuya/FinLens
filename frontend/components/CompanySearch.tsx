
"use client";

import { useState } from "react";
import { Search, Building2, ChevronRight } from "lucide-react";
import type { Company } from "@/types/financial";

type Props = {
  companies: Company[];
  selectedCompany: Company;
  onSelect: (company: Company) => void;
};

export default function CompanySearch({
  companies,
  selectedCompany,
  onSelect,
}: Props) {
  const [query, setQuery] = useState("");

  const filteredCompanies = companies.filter(
    (company) =>
      company.code.includes(query.trim()) ||
      company.name.includes(query.trim())
  );

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <h2 className="mb-4 text-lg font-semibold text-white">
        企業検索
      </h2>

      <div className="relative mb-5">
        <Search
          size={18}
          className="absolute left-3 top-3.5 text-slate-400"
        />

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="企業名・証券コード"
          aria-label="企業名・証券コード"
          className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
        />
      </div>

      <p className="mb-3 text-xs text-slate-400">
        対象企業一覧
      </p>

      <div className="space-y-2">
        {filteredCompanies.map((company) => (
          <button
            key={company.code}
            type="button"
            onClick={() => onSelect(company)}
            aria-pressed={selectedCompany.code === company.code}
            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
              selectedCompany.code === company.code
                ? "border-blue-500 bg-blue-500/10"
                : "border-transparent hover:bg-slate-800"
            }`}
          >
            <div className="rounded-lg bg-slate-800 p-2">
              <Building2 size={20} className="text-blue-400" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">
                {company.name}
              </p>
              <p className="text-xs text-slate-400">
                {company.code} / {company.industry}
              </p>
            </div>

            <ChevronRight size={16} className="text-slate-500" />
          </button>
        ))}

        {filteredCompanies.length === 0 && (
          <p className="py-4 text-center text-sm text-slate-400">
            該当する企業がありません
          </p>
        )}
      </div>
    </section>
  );
}

"use client";

import { useState } from "react";
import { newsCategories } from "@/types/marketNews";
import { type NewsGroup } from "@/lib/marketNews";
import { inputClass, panelClass } from "@/components/stocks/ResearchLayout";
import { NewsList } from "./NewsList";

export default function NewsExplorer({ groups }: { groups: NewsGroup[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [importance, setImportance] = useState(0);
  const normalized = query.trim().normalize("NFKC").toLowerCase();
  const filtered = groups.filter(({ articles, primary }) => (primary.assessment.importance ?? 0) >= importance && articles.some((item) =>
    (!category || item.categories.some((value) => value === category)) &&
    [item.title, item.reported, item.source.name, ...item.sectors, ...item.codes].join(" ").normalize("NFKC").toLowerCase().includes(normalized)));
  return <section className={panelClass}>
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="grid gap-1 text-sm">ニュース検索<input type="search" className={inputClass} value={query}
        onChange={(event) => setQuery(event.target.value)} placeholder="見出し・業種・銘柄コード" /></label>
      <label className="grid gap-1 text-sm">カテゴリー<select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)}>
        <option value="">すべて</option>{newsCategories.map((item) => <option value={item} key={item}>{item}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm">重要度<select className={inputClass} value={importance} onChange={(event) => setImportance(Number(event.target.value))}>
        <option value={0}>指定なし</option>{[3, 4, 5].map((value) => <option key={value} value={value}>{value}以上</option>)}
      </select></label>
    </div>
    <p aria-live="polite" className="mt-4 text-sm text-slate-400">{filtered.length}件（事象単位）</p>
    <NewsList groups={filtered} />
  </section>;
}

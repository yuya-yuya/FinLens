import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { navigation } from "@/lib/navigation";
import { NewsList } from "@/components/news/NewsList";
import { groupNews, mockNewsSource } from "@/lib/marketNews";
import { collectObservations } from "@/lib/parameterEvaluation";
import { CreditSummary } from "@/components/stocks/CreditSummary";
import { listResearch } from "@/lib/stockData";
import { formatMetric, panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";

export default async function Dashboard() {
  const [research, articles] = await Promise.all([listResearch(), mockNewsSource.listArticles()]);
  const groups = groupNews(articles).filter(({ primary }) => (primary.assessment.importance ?? 0) >= 4);
  return <ResearchLayout title="株式分析ダッシュボード">
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="分析メニュー">
      {navigation.slice(1).map(({ label, href, icon: Icon }) => <Link key={href} href={href} className={`${panelClass} flex items-center gap-3 hover:border-sky-500/60`}>
        <Icon className="shrink-0 text-sky-400" size={20} />
        <span className="flex-1 font-semibold">{label}</span><ArrowUpRight className="text-slate-400" size={16} />
      </Link>)}
    </section>
    <section className={panelClass}><h2 className="text-lg font-semibold">重要ニュース（モック）</h2><NewsList groups={groups.slice(0, 3)} compact /></section>
    <section className={panelClass}>
      <h2 className="mb-3 text-lg font-semibold">銘柄スナップショット</h2>
      {research.length ? <ul className="divide-y divide-slate-800">
        {research.map((row) => { const stock = row.stock; return <li key={stock.code} className="flex flex-wrap items-center gap-x-4">
          <Link href={`/stocks/${stock.code}`} className="grid min-w-0 flex-1 items-center gap-1 py-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-4">
            <span className="text-sky-300">{stock.code} {stock.name}</span>
            <span className="tabular-nums">{formatMetric(stock.price, ` ${stock.currency}`)}</span>
            <span className={stock.changePercent >= 0 ? "text-emerald-300" : "text-rose-300"}>{stock.changePercent > 0 ? "+" : ""}{formatMetric(stock.changePercent, "%")}</span>
          </Link>
          <CreditSummary snapshot={collectObservations(row)} />
        </li>; })}
      </ul> : <p>表示できる銘柄がありません。</p>}
    </section>
  </ResearchLayout>;
}

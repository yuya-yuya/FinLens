import Link from "next/link";
import { NewsList } from "@/components/news/NewsList";
import EconomicCalendar from "@/components/news/EconomicCalendar";
import MarketSentiment from "@/components/news/MarketSentiment";
import { panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";
import { groupNews, mockNewsSource } from "@/lib/marketNews";

export default async function MarketPage() {
  const [articles, events] = await Promise.all([mockNewsSource.listArticles(), mockNewsSource.listEvents()]);
  const groups = groupNews(articles);
  return <ResearchLayout title="市場環境分析">
    <MarketSentiment groups={groups} />
    <section className={panelClass}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">重要ニュース（モック）</h2><Link href="/news" className="text-sm text-sky-300">ニュース分析</Link></div>
      <NewsList groups={groups.filter(({ primary }) => (primary.assessment.importance ?? 0) >= 4).slice(0, 4)} compact />
    </section>
    <EconomicCalendar events={events} />
  </ResearchLayout>;
}

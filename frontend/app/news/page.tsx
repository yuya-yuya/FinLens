import NewsExplorer from "@/components/news/NewsExplorer";
import MarketSentiment from "@/components/news/MarketSentiment";
import EconomicCalendar from "@/components/news/EconomicCalendar";
import { ResearchLayout } from "@/components/stocks/ResearchLayout";
import { groupNews, mockNewsSource } from "@/lib/marketNews";

export default async function NewsPage() {
  const [articles, events] = await Promise.all([mockNewsSource.listArticles(), mockNewsSource.listEvents()]);
  const groups = groupNews(articles);
  return <ResearchLayout title="ニュース分析">
    <p className="text-sm text-amber-200">記事・報道機関・日程は架空のモックです。実際の報道や経済カレンダーと対応しません。</p>
    <NewsExplorer groups={groups} />
    <MarketSentiment groups={groups} />
    <EconomicCalendar events={events} />
  </ResearchLayout>;
}

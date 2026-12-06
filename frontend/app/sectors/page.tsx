import Link from "next/link";
import { NewsList } from "@/components/news/NewsList";
import { panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";
import { groupNews, mockNewsSource, relatedNews, sentiment } from "@/lib/marketNews";
import { stockData } from "@/lib/stockData";

export default async function SectorsPage() {
  const [articles, stocks] = await Promise.all([mockNewsSource.listArticles(), stockData.list()]);
  const groups = groupNews(articles);
  const sectors = [...new Set(stocks.map(({ sector }) => sector))];
  return <ResearchLayout title="業種別分析">
    <div className="flex flex-wrap gap-3 text-sm">{sectors.map((sector) => <a className="text-sky-300" href={`#${encodeURIComponent(sector)}`} key={sector}>{sector}</a>)}</div>
    {sectors.map((sector) => {
      const news = relatedNews(groups, [], sector);
      const score = sentiment(news);
      return <section className={panelClass} key={sector} id={sector}>
        <h2 className="text-lg font-semibold">{sector}</h2>
        <p className="my-2 text-sm text-slate-400">ニュース・センチメント {score.score == null ? "未評価" : `${score.score}/100 · ${score.label}`}</p>
        <p className="mb-3 flex flex-wrap gap-2 text-sm">{stocks.filter((stock) => stock.sector === sector).map(({ code, name }) =>
          <Link className="text-sky-300" key={code} href={`/stocks/${code}`}>{name}</Link>)}</p>
        <NewsList groups={news} compact />
      </section>;
    })}
  </ResearchLayout>;
}

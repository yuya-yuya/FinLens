import { Suspense } from "react";
import Loading from "@/app/loading";
import Link from "next/link";
import { ArticleText } from "@/components/news/NewsList";
import { panelClass, ResearchLayout } from "@/components/stocks/ResearchLayout";
import { formatNewsDate, mockNewsSource } from "@/lib/marketNews";

export async function generateStaticParams() {
  return (await mockNewsSource.listArticles()).map(({ id }) => ({ id }));
}
export default function MockArticlePage({ params }: PageProps<"/news/mock/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <MockArticlePageContent params={params} />
    </Suspense>
  );
}

async function MockArticlePageContent({ params }: Pick<PageProps<"/news/mock/[id]">, "params">) {
  const { id } = await params;
  const article = (await mockNewsSource.listArticles()).find((item) => item.id === id);
  return <ResearchLayout title={article?.title ?? "記事が見つかりません"}>
    <Link href="/news" className="text-sm text-sky-300">ニュース分析へ戻る</Link>
    {article && <article className={`${panelClass} space-y-4`}>
      <p className="text-sm text-amber-200">架空の元記事（モック） · {article.source.name} · {formatNewsDate(article.publishedAt)} JST</p>
      <ArticleText article={article} />
    </article>}
  </ResearchLayout>;
}

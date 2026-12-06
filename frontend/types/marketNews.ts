export const newsCategories = ["国内経済", "海外経済", "金融政策", "為替", "金利", "企業決算", "地政学", "産業政策"] as const;
export type NewsCategory = typeof newsCategories[number];
export type NewsProviderKind = "mock" | "rss" | "official" | "tdnet" | "edinet" | "company-ir";
export type Evidence = "一次発表" | "一次発表を参照する報道" | "出典明示の報道" | "未確認報道";
export type Grade = 1 | 2 | 3 | 4 | 5;
export type NewsArticle = {
  id: string;
  eventId?: string;
  title: string;
  categories: NewsCategory[];
  publishedAt: string;
  fetchedAt: string;
  source: { name: string; kind: NewsProviderKind; url: string; evidence: Evidence };
  facts: string | null;
  reported: string;
  inference: string | null;
  sectors: string[];
  codes: string[];
  theme: string;
  risk: string | null;
  assessment: {
    positive: Grade | null; negative: Grade | null; importance: Grade | null; relevance: Grade | null;
    surprise: Grade | null; horizon: Grade | null; pricedIn: Grade | null;
    reason: Partial<Record<"positive" | "negative" | "importance" | "relevance" | "surprise" | "horizon" | "pricedIn", string>>;
  };
};
export type EconomicEvent = {
  id: string;
  name: string;
  region: "日本" | "米国" | "その他";
  releaseAt: string;
  previous: string | null;
  consensus: string | null;
  actual: string | null;
  importance: Grade;
  reaction: { instrument: string; before: number | null; after: number | null; unit: string; window: string } | null;
};
export interface MarketNewsSource {
  listArticles(range?: { from?: string; to?: string }): Promise<NewsArticle[]>;
  listEvents(): Promise<EconomicEvent[]>;
}
export interface OptionalNewsAnalysis {
  analyze(articleId: string): Promise<{ inference: string; evidence: string[]; limitations: string[] }>;
}

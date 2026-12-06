import type { EconomicEvent, Grade, MarketNewsSource, NewsArticle, NewsCategory } from "../types/marketNews";

export const newsAsOf = "2025-12-31T08:00:00Z";
const HOUR = 3_600_000;
const mockSource = (id: string, name: string, evidence: NewsArticle["source"]["evidence"]): NewsArticle["source"] =>
  ({ name: `${name}（架空）`, kind: "mock", url: `/news/mock/${id}`, evidence });

type Story = {
  id: string; title: string; day: string; categories: NewsCategory[]; sectors: string[]; codes: string[];
  theme: string; facts: string | null; reported: string; inference: string | null; risk: string | null;
  positive: Grade | null; negative: Grade | null; importance: Grade; relevance: Grade;
  surprise?: Grade; horizon?: Grade; pricedIn?: Grade; surpriseReason?: string; pricedReason?: string;
  evidence?: NewsArticle["source"]["evidence"]; source?: string;
};
function mockArticle(story: Story): NewsArticle {
  return {
    id: story.id, title: story.title, categories: story.categories, publishedAt: story.day + "T02:00:00Z", fetchedAt: newsAsOf,
    source: mockSource(story.id, story.source ?? "FinLens デモ通信", story.evidence ?? "一次発表を参照する報道"),
    facts: story.facts, reported: story.reported, inference: story.inference, sectors: story.sectors, codes: story.codes, theme: story.theme, risk: story.risk,
    assessment: {
      positive: story.positive, negative: story.negative, importance: story.importance, relevance: story.relevance, surprise: story.surprise ?? null,
      horizon: story.horizon ?? null, pricedIn: story.pricedIn ?? null,
      reason: {
        positive: story.positive == null ? undefined : story.inference ?? "想定シナリオでは明確な上昇要因を確認できません。",
        negative: story.negative == null ? undefined : story.risk ?? "想定シナリオでは目立つ下振れ経路を確認できません。",
        importance: `${story.theme}に関連し、${story.sectors.length}業種に波及する想定です。`,
        relevance: `${story.sectors.join("・")}と関連し、${story.codes.length}銘柄を明示的に関連付けています。`,
        surprise: story.surpriseReason, horizon: story.horizon == null ? undefined : "想定する政策・業績の波及時期を基に分類しました。",
        pricedIn: story.pricedReason,
      },
    },
  };
}
const stories = [
  mockArticle({ id: "boj-demo", title: "国内の金融政策が据え置かれるシナリオ", day: "2025-12-30", categories: ["金融政策", "金利", "国内経済"], sectors: ["銀行業", "不動産業"], codes: ["8306", "3289"],
    theme: "金融政策の再評価", facts: "デモの政策シナリオでは政策金利を0.50%で維持。", reported: "模擬発表では次回判断に賃金と物価を重視すると説明。",
    inference: "不動産の金利負担には短期の安心材料となる可能性。", risk: "銀行業の利ざや期待が後退する可能性があります。",
    positive: 3, negative: 3, importance: 5, relevance: 5, surprise: 2, horizon: 3, pricedIn: 4,
    surpriseReason: "モック市場予想と政策金利が一致しました。", pricedReason: "予想との一致と小幅な模擬価格反応から、相当程度の織り込みを推定します。", evidence: "一次発表", source: "模擬中央銀行資料" }),
  mockArticle({ id: "supply-demo", title: "車載部品の供給に一時的な制約が生じるシナリオ", day: "2025-12-29", categories: ["地政学", "産業政策"], sectors: ["輸送用機器"], codes: ["7203", "7267"],
    theme: "供給網の制約", facts: null, reported: "模擬報道は、一部の車載部品で納品期間が伸びる見通しと伝えました。",
    inference: "供給の正常化時期を確認できず、業績への影響額は未評価です。", risk: "生産計画や納期に下振れが出る可能性があります。",
    positive: 1, negative: 5, importance: 4, relevance: 4, horizon: 3, evidence: "出典明示の報道" }),
  mockArticle({ id: "fx-demo", title: "円高方向に振れる模擬為替市場", day: "2025-12-28", categories: ["為替", "海外経済"], sectors: ["輸送用機器", "Technology"], codes: ["7203", "7267", "AAPL"],
    theme: "為替の変動", facts: "モック為替レートは1ドル150円から148円に変化。", reported: "模擬市況記事は米金利見通しの変化を一因として挙げています。",
    inference: "輸出採算の感応度が高い企業に売り圧力が出る可能性。", risk: "為替の再反転や企業のヘッジによって影響は変わります。",
    positive: 1, negative: 4, importance: 4, relevance: 4, surprise: 3, surpriseReason: "モック前日比で通常の想定レンジ上限付近です。", horizon: 2 }),
  mockArticle({ id: "factory-demo", title: "省エネ設備投資を支援する模擬産業政策", day: "2025-12-27", categories: ["産業政策", "国内経済"], sectors: ["輸送用機器", "不動産業"], codes: ["7203", "3289"],
    theme: "設備投資支援", facts: "デモ制度では設備更新に対する補助率を20%に設定。", reported: "模擬発表では対象設備の募集開始を案内しました。",
    inference: "対象設備への投資負担を下げる可能性。", risk: null,
    positive: 4, negative: 1, importance: 4, relevance: 4, horizon: 4, evidence: "一次発表", source: "模擬産業政策資料" }),
  mockArticle({ id: "earnings-demo", title: "米テクノロジー企業の模擬業績が予想を上回る", day: "2025-12-26", categories: ["企業決算", "海外経済"], sectors: ["Technology"], codes: ["AAPL"],
    theme: "企業利益の伸び", facts: "仮想のEPSは1.72ドルで、デモ予想は1.60ドル。", reported: "模擬記事はサービス部門の伸びを主因として記載。",
    inference: "模擬の株価反応には上方修正を期待する買いが含まれる可能性。", risk: null,
    positive: 5, negative: 1, importance: 4, relevance: 5, horizon: 3, surprise: 4,
    surpriseReason: "モック実績はモック予想を7.5%上回っています。", evidence: "一次発表", source: "模擬企業IR" }),
  mockArticle({ id: "gdp-demo", title: "模擬国内GDPの伸びが市場予想と一致", day: "2025-12-24", categories: ["国内経済"], sectors: ["銀行業", "不動産業"], codes: ["8306"], theme: "国内の景気動向",
    facts: "デモ実績の実質GDP前期比は+0.3%、デモ予想も+0.3%。", reported: "模擬記事は個人消費と公共投資の寄与を報じました。",
    inference: "方向を決める材料にはなりにくい想定です。", risk: null, positive: 2, negative: 2, importance: 3, relevance: 3, surprise: 1,
    surpriseReason: "予想と実績が一致します。", horizon: 2 }),
  mockArticle({ id: "unverified-demo", title: "未確認の供給見通しに関する模擬速報", day: "2025-12-31", categories: ["地政学"], sectors: ["輸送用機器"], codes: ["7267"],
    theme: "供給網の制約", facts: null, reported: "模擬速報では追加の物流制約の可能性が取り上げられました。",
    inference: null, risk: "一次資料がなく、事実関係が未確認です。", positive: null, negative: null, importance: 3, relevance: 3, evidence: "未確認報道" }),
];
const secondary: NewsArticle = {
  ...stories[0], id: "boj-demo-followup", eventId: "demo-policy-hold", title: "模擬政策据え置きを報じる続報",
  publishedAt: "2025-12-30T03:00:00Z", source: mockSource("boj-demo-followup", "デモ経済速報", "出典明示の報道"),
};
const articles = [{ ...stories[0], eventId: "demo-policy-hold" }, ...stories.slice(1), secondary];

const events: EconomicEvent[] = [
  { id: "boj", name: "日銀金融政策決定会合", region: "日本", releaseAt: "2025-12-30T02:00:00Z", previous: "0.50%", consensus: "0.50%", actual: "0.50%", importance: 5, reaction: { instrument: "模擬・国内株指数", before: 0.12, after: 0.18, unit: "%", window: "発表前後30分の窓の騰落率" } },
  { id: "fomc", name: "FOMC 政策金利発表", region: "米国", releaseAt: "2026-01-08T19:00:00Z", previous: "4.00–4.25%", consensus: "4.00–4.25%", actual: null, importance: 5, reaction: null },
  { id: "cpi", name: "米国 消費者物価指数（CPI）", region: "米国", releaseAt: "2026-01-07T13:30:00Z", previous: "+2.8%（前年比）", consensus: "+2.7%（前年比）", actual: null, importance: 5, reaction: null },
  { id: "jobs", name: "米国 雇用統計", region: "米国", releaseAt: "2025-12-23T13:30:00Z", previous: "+12.0万人", consensus: "+13.5万人", actual: "+10.1万人", importance: 5, reaction: { instrument: "模擬・米国株指数", before: .05, after: -.4, unit: "%", window: "発表前後30分の窓の騰落率" } },
  { id: "gdp", name: "日本 実質GDP", region: "日本", releaseAt: "2025-12-24T00:50:00Z", previous: "+0.1%（前期比）", consensus: "+0.3%（前期比）", actual: "+0.3%（前期比）", importance: 4, reaction: { instrument: "模擬・国内株指数", before: .1, after: .09, unit: "%", window: "発表前後30分の窓の騰落率" } },
  { id: "pmi", name: "製造業購買担当者景気指数（PMI）", region: "日本", releaseAt: "2026-01-05T00:30:00Z", previous: "49.5", consensus: "50.1", actual: null, importance: 3, reaction: null },
];
export const mockNewsSource: MarketNewsSource = {
  async listArticles(range) {
    return articles.filter(({ publishedAt }) => (!range?.from || publishedAt >= range.from) && (!range?.to || publishedAt <= range.to));
  },
  async listEvents() { return events; },
};

const reliabilityGrades: Record<NewsArticle["source"]["evidence"], Grade> = { "一次発表": 5, "一次発表を参照する報道": 4, "出典明示の報道": 3, "未確認報道": 1 };
export const reliability = (article: NewsArticle) => reliabilityGrades[article.source.evidence];
export function freshness(article: NewsArticle, asOf: string): Grade | null {
  const age = (Date.parse(asOf) - Date.parse(article.publishedAt)) / HOUR;
  return !Number.isFinite(age) || age < 0 ? null : age <= 12 ? 5 : age <= 36 ? 4 : age <= 72 ? 3 : age <= 168 ? 2 : 1;
}

export type NewsGroup = { id: string; primary: NewsArticle; articles: NewsArticle[] };
export function groupNews(items: NewsArticle[]): NewsGroup[] {
  const groups = new Map<string, NewsArticle[]>();
  for (const article of items) {
    const title = article.title.normalize("NFKC").toLowerCase().replace(/[\s\p{P}]/gu, "");
    const key = article.eventId ?? `${article.publishedAt.slice(0, 10)}:${title}`;
    const group = groups.get(key) ?? [];
    if (!group.some(({ id }) => id === article.id)) group.push(article);
    groups.set(key, group);
  }
  return Array.from(groups.entries()).map(([id, articles]) => {
    const sorted = [...articles].sort((a, b) => reliability(b) - reliability(a) || b.publishedAt.localeCompare(a.publishedAt));
    return { id, primary: sorted[0], articles: sorted };
  }).sort((a, b) => (b.primary.assessment.importance ?? 0) - (a.primary.assessment.importance ?? 0) ||
    b.primary.publishedAt.localeCompare(a.primary.publishedAt));
}

export function newsDirection(article: NewsArticle) {
  const { positive, negative } = article.assessment;
  return positive == null || negative == null ? null : (positive - negative) / 4;
}

export function sentiment(groups: NewsGroup[], asOf = newsAsOf) {
  const counts = { positive: 0, neutral: 0, negative: 0 };
  let weighted = 0;
  let total = 0;
  let known = 0;
  for (const { primary } of groups) {
    const direction = newsDirection(primary);
    const recency = freshness(primary, asOf);
    const importance = primary.assessment.importance;
    if (direction == null || recency == null || importance == null) continue;
    const weight = importance * reliability(primary) * recency;
    weighted += direction * weight;
    total += weight;
    counts[direction > 0 ? "positive" : direction < 0 ? "negative" : "neutral"]++;
    known++;
  }
  const score = total ? Math.round(50 + 50 * weighted / total) : null;
  const label = score == null ? "未評価" : score >= 70 ? "強気" : score >= 56 ? "やや強気" : score >= 45 ? "中立" : score >= 31 ? "やや弱気" : "弱気";
  return { score, label, counts, known };
}

export function sentimentSeries(groups: NewsGroup[]) {
  const date = Date.parse(newsAsOf);
  return Array.from({ length: 8 }, (_, index) => {
    const asOf = new Date(date - (7 - index) * 24 * HOUR).toISOString();
    const windowStart = Date.parse(asOf) - 3 * 24 * HOUR;
    // Re-select the representative using only stories available at the historical cutoff.
    const eligible = groups.flatMap((group) => group.articles).filter((item) =>
      item.publishedAt <= asOf && Date.parse(item.publishedAt) >= windowStart);
    return { date: asOf.slice(5, 10), score: sentiment(groupNews(eligible), asOf).score };
  });
}

export function relatedNews(groups: NewsGroup[], codes: string[], sector?: string) {
  return groups.filter((group) => group.articles.some((item) =>
    item.codes.some((code) => codes.includes(code)) || (sector != null && item.sectors.includes(sector))));
}

export function formatNewsDate(date: string) {
  return new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(date));
}

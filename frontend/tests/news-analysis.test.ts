import assert from "node:assert/strict";
import { test } from "node:test";
import { freshness, groupNews, mockNewsSource, newsAsOf, relatedNews, sentiment, sentimentSeries } from "../lib/marketNews.ts";

test("duplicate reports keep one strongest source and do not change sentiment", async () => {
  const articles = await mockNewsSource.listArticles();
  const groups = groupNews(articles);
  assert.equal(groups.length, articles.length - 1);
  const policy = groups.find(({ id }) => id === "demo-policy-hold");
  assert.equal(policy?.primary.source.evidence, "一次発表");
  assert.equal(policy?.articles.length, 2);
  const comparison = groupNews(articles.filter(({ id }) => id !== "boj-demo-followup"));
  assert.deepEqual(sentiment(groups), sentiment(comparison));
  assert.ok(relatedNews(groups, ["7203"]).every((group) => group.articles.some(({ codes }) => codes.includes("7203"))));
});

test("sentiment excludes unknown and future assessments and weights by evidence and importance", async () => {
  const articles = await mockNewsSource.listArticles();
  const positive = articles.find(({ id }) => id === "earnings-demo")!;
  const negative = articles.find(({ id }) => id === "supply-demo")!;
  const unknown = articles.find(({ id }) => id === "unverified-demo")!;
  assert.equal(sentiment(groupNews([unknown])).score, null);
  const commonDate = positive.publishedAt;
  const balanced = groupNews([positive, { ...negative, publishedAt: commonDate }]);
  const result = sentiment(balanced);
  assert.deepEqual(result.counts, { positive: 1, negative: 1, neutral: 0 });
  assert.equal(result.score, 63);
  assert.equal(freshness({ ...positive, publishedAt: "2026-01-10T00:00:00Z" }, newsAsOf), null);
  assert.equal(sentimentSeries(groupNews(articles)).length, 8);
});

import type { EvaluationSnapshot, assessSnapshot } from "./parameterEvaluation";

export const creditLimits = { ratio: 3, buyChange: 0, days: 5, buyShare: 2, stars: 4, improving: true };
export function passesCreditScreen(snapshot: EvaluationSnapshot, rating: ReturnType<typeof assessSnapshot>["credit"], limits: typeof creditLimits) {
  const { credit } = snapshot;
  return Number.isInteger(limits.stars) && limits.stars >= 1 && limits.stars <= 5 && credit.ratio != null && credit.ratio <= limits.ratio &&
    credit.buyChange != null && credit.buyChange <= limits.buyChange &&
    credit.days != null && credit.days <= limits.days &&
    credit.buyShare != null && credit.buyShare <= limits.buyShare &&
    rating.stars != null && rating.stars >= limits.stars &&
    (!limits.improving || credit.improving === true);
}

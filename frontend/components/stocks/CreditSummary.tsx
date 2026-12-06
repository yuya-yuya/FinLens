"use client";

import { assessSnapshot, type EvaluationSnapshot } from "@/lib/parameterEvaluation";
import { useEvaluationSettings } from "./evaluationSettingsStore";
import { CompactStars, ParameterInfo } from "./ParameterInfo";

export function CreditSummary({ snapshot }: { snapshot: EvaluationSnapshot }) {
  const settings = useEvaluationSettings();
  const { credit, reports } = assessSnapshot(snapshot, settings);
  return <div className="inline-flex shrink-0 flex-wrap items-center gap-1 text-xs text-slate-400">
    信用需給 <CompactStars stars={credit.stars} />
    <ParameterInfo metric="creditRating" report={reports.creditRating} />
  </div>;
}

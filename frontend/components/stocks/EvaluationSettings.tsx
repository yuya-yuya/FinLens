"use client";

import { useState, type FormEvent } from "react";
import { categories, categoryIds, definition, metricIds, provisional, type CategoryId, type MetricId } from "@/lib/evaluationDefinitions";
import { defaultSettings, ruleFor, validThresholds } from "@/lib/parameterEvaluation";
import { useEvaluationSettings, writeEvaluationSettings } from "./evaluationSettingsStore";
import { buttonClass, inputClass, panelClass } from "./ResearchLayout";
import { ParameterInfo } from "./ParameterInfo";

const groups = { long: "長期投資", short: "短期売買", credit: "信用需給" } as const;
const configurable = metricIds.filter((id) => definition(id).rule && id !== "creditRating");

export default function EvaluationSettings() {
  const settings = useEvaluationSettings();
  const [metric, setMetric] = useState<MetricId>("per");
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState<string[] | null>(null);
  const rule = ruleFor(metric, settings)!;
  const values = draft ?? rule.thresholds.map(String);
  function updateWeight(id: CategoryId, value: number) {
    if (!Number.isFinite(value) || value < 0 || value > 100) return;
    setMessage(writeEvaluationSettings({ ...settings, weights: { ...settings.weights, [id]: value } }) ? "配点を保存しました。" : "設定を保存できませんでした。");
  }
  function saveRule(event?: FormEvent) {
    event?.preventDefault();
    const next = values.map((value) => value.trim() === "" ? NaN : Number(value));
    if (!validThresholds(next) || (rule.direction === "target" && next[0] < 0)) {
      setMessage("4つの境界値を小さい順に入力してください。中心値からの距離は0以上です。");
      return;
    }
    const saved = writeEvaluationSettings({ ...settings, rules: { ...settings.rules, [metric]: next } });
    setMessage(saved ? "評価基準を保存しました。" : "設定を保存できませんでした。");
    if (saved) setDraft(null);
  }
  function resetRule() {
    const rules = { ...settings.rules };
    delete rules[metric];
    setDraft(null);
    setMessage(writeEvaluationSettings({ ...settings, rules }) ? "この指標の評価基準を初期値に戻しました。" : "設定を保存できませんでした。");
  }
  return <>
    <p className="text-sm text-slate-400">{provisional} 配点と星の基準はこのブラウザーに保存されます。スクリーニングの数値条件は各画面で変更できます。</p>
    <section className={panelClass}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">カテゴリー配点</h2>
        <button type="button" className={buttonClass} onClick={() => {
          setDraft(null);
          setMessage(writeEvaluationSettings(defaultSettings) ? "すべての評価設定を初期値に戻しました。" : "設定を保存できませんでした。");
        }}>評価設定を初期化</button>
      </div>
      <p className="mb-4 text-sm text-slate-400">有効なカテゴリーの合計を100%に換算します。0は集計対象外です。数値を変更すると自動保存します。</p>
      <div className="grid gap-5 lg:grid-cols-3">
        {(Object.keys(groups) as (keyof typeof groups)[]).map((group) => <fieldset key={group} className="min-w-0 space-y-2">
          <legend className="mb-2 text-sm font-semibold text-sky-300">{groups[group]}</legend>
          {categoryIds.filter((id) => categories[id].group === group).map((id) => <label className="grid grid-cols-[minmax(0,1fr)_5rem] items-center gap-2 text-sm" key={id}>
            <span>{categories[id].name}</span>
            <input type="number" className={inputClass} min={0} max={100} value={settings.weights[id] ?? categories[id].weight}
              onChange={(event) => updateWeight(id, event.target.valueAsNumber)} />
          </label>)}
        </fieldset>)}
      </div>
    </section>
    <form className={panelClass} onSubmit={saveRule}>
      <h2 className="mb-3 font-semibold">個別指標の星評価基準</h2>
      <div className="flex flex-wrap items-end gap-2">
        <label className="grid min-w-0 gap-1 text-sm">指標
          <select className={inputClass} value={metric} onChange={(event) => { setMetric(event.target.value as MetricId); setDraft(null); }}>
            {configurable.map((id) => <option key={id} value={id}>{definition(id).name}</option>)}
          </select>
        </label>
        <ParameterInfo metric={metric} onApply={() => saveRule()} onReset={resetRule} />
      </div>
      <p className="my-3 text-sm text-slate-400">
        {rule.direction === "higher" ? "値が大きいほど高評価。" : rule.direction === "lower" ? "値が小さいほど高評価。" : `中心値 ${rule.target} からの距離が小さいほど高評価。`}
        星1〜5の区切りを昇順で設定してください。
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {values.map((value, index) => <label className="grid min-w-0 gap-1 text-xs" key={index}>境界値 {index + 1}
          <input type="number" step="any" className={inputClass} value={value}
            onChange={(event) => setDraft(values.map((item, i) => i === index ? event.target.value : item))} />
        </label>)}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="submit" className={buttonClass}>評価基準を保存</button>
        <button type="button" className={buttonClass} onClick={resetRule}>この指標を初期化</button>
      </div>
    </form>
    {message && <p role="status" className="text-sm text-sky-300">{message}</p>}
  </>;
}

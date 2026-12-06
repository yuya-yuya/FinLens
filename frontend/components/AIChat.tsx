
"use client";

import { useState } from "react";
import { Bot, Send, Sparkles, User } from "lucide-react";

import type { Company, ChatMessage } from "@/types/financial";
import { suggestedQuestions } from "@/lib/mockData";

type Props = {
  company: Company;
};

export default function AIChat({ company }: Props) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  function sendMessage(text: string) {
    if (!text.trim()) return;

    const latest =
      company.financials[company.financials.length - 1];

    const answer = `【デモ回答】
${company.name}の財務情報についての分析です。

売上高：${latest.revenue.toLocaleString()}億円
営業利益：${latest.operatingProfit.toLocaleString()}億円
自己資本比率：${latest.equityRatio}%
年間配当金：${latest.dividend}円

現在は架空の財務データを表示しています。
今後、Amazon BedrockとRAGを連携し、有価証券報告書に基づいた回答を生成します。`;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: text },
      { role: "assistant", content: answer },
    ]);

    setQuestion("");
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-blue-600/20 p-3">
          <Bot className="text-blue-400" size={24} />
        </div>

        <div>
          <h3 className="text-lg font-semibold text-white">
            AI決算分析
          </h3>

          <p className="text-sm text-slate-400">
            {company.name}について質問する
          </p>
        </div>
      </div>

      <div className="mb-5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-xs text-amber-300">
        デモモード：現在はAIと未接続です。
      </div>

      {messages.length === 0 && (
        <div className="mb-6">
          <p className="mb-3 flex items-center gap-2 text-sm text-slate-400">
            <Sparkles size={16} />
            おすすめの質問
          </p>

          <div className="grid gap-2 sm:grid-cols-2">
            {suggestedQuestions.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => sendMessage(item)}
                className="rounded-xl border border-slate-700 p-3 text-left text-sm text-slate-300 transition hover:border-blue-500 hover:bg-blue-500/10"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      <div
        aria-live="polite"
        className="mb-5 max-h-[500px] space-y-4 overflow-y-auto"
      >
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-3 ${
              message.role === "user"
                ? "flex-row-reverse"
                : ""
            }`}
          >
            <div className="h-fit rounded-lg bg-slate-800 p-2">
              {message.role === "user" ? (
                <User size={18} />
              ) : (
                <Bot size={18} className="text-blue-400" />
              )}
            </div>

            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-xl p-4 text-sm leading-relaxed ${
                message.role === "user"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-200"
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(question);
        }}
        className="flex gap-2"
      >
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="企業の財務情報について質問..."
          aria-label="AIへの質問"
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
        />

        <button
          type="submit"
          aria-label="質問を送信"
          disabled={!question.trim()}
          className="rounded-xl bg-blue-600 px-4 text-white hover:bg-blue-500 disabled:opacity-40"
        >
          <Send size={20} />
        </button>
      </form>
    </section>
  );
}

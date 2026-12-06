
import type { Company } from "@/types/financial";

// 売上高・利益の単位：億円
// 配当金の単位：円
// 画面開発用の架空データ

export const mockCompanies: Company[] = [
  {
    code: "7203",
    name: "トヨタ自動車",
    industry: "輸送用機器",
    fiscalYear: "3月",
    financials: [
      {
        year: "2024",
        revenue: 450000,
        operatingProfit: 53000,
        netIncome: 49000,
        equityRatio: 38.5,
        dividend: 75,
      },
      {
        year: "2025",
        revenue: 480000,
        operatingProfit: 48000,
        netIncome: 47000,
        equityRatio: 40.2,
        dividend: 90,
      },
      {
        year: "2026",
        revenue: 500000,
        operatingProfit: 51000,
        netIncome: 48000,
        equityRatio: 41.5,
        dividend: 95,
      },
    ],
  },
  {
    code: "6758",
    name: "ソニーグループ",
    industry: "電気機器",
    fiscalYear: "3月",
    financials: [
      {
        year: "2024",
        revenue: 130000,
        operatingProfit: 12000,
        netIncome: 9700,
        equityRatio: 35.2,
        dividend: 17,
      },
      {
        year: "2025",
        revenue: 135000,
        operatingProfit: 13000,
        netIncome: 11000,
        equityRatio: 37.1,
        dividend: 20,
      },
      {
        year: "2026",
        revenue: 140000,
        operatingProfit: 14500,
        netIncome: 12000,
        equityRatio: 39.5,
        dividend: 25,
      },
    ],
  },
  {
    code: "7974",
    name: "任天堂",
    industry: "その他製品",
    fiscalYear: "3月",
    financials: [
      {
        year: "2024",
        revenue: 16700,
        operatingProfit: 5200,
        netIncome: 4900,
        equityRatio: 80.1,
        dividend: 200,
      },
      {
        year: "2025",
        revenue: 12000,
        operatingProfit: 2800,
        netIncome: 2700,
        equityRatio: 81.5,
        dividend: 120,
      },
      {
        year: "2026",
        revenue: 19000,
        operatingProfit: 4500,
        netIncome: 4000,
        equityRatio: 82.3,
        dividend: 180,
      },
    ],
  },
];

export const suggestedQuestions = [
  "直近3年間の業績推移を分析してください",
  "財務健全性を評価してください",
  "増配の持続可能性を分析してください",
  "主な事業リスクを教えてください",
];

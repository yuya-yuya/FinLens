
export type Company = {
  code: string;
  name: string;
  industry: string;
  fiscalYear: string;
  financials: FinancialData[];
};

export type FinancialData = {
  year: string;
  revenue: number;
  operatingProfit: number;
  netIncome: number;
  equityRatio: number;
  dividend: number;
};

export type Source = {
  title: string;
  page?: number;
  url?: string;
};

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
};

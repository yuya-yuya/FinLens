import type { Metadata } from "next";
import AppShell from "@/components/layout/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinLens | 株式・AI決算分析",
  description:
    "財務分析、高配当銘柄検索、テクニカル分析を提供する株式分析プラットフォーム",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html lang="ja" className="h-full antialiased">
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

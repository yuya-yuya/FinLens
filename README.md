# FinLens

生成AIを活用した日本株の財務分析Webアプリケーション。

EDINETから取得した有価証券報告書をもとに、
Amazon BedrockとRAGを活用して企業分析を行います。

## 完成イメージ（開発中）

![FinLens Preview](docs/images/preview.png)

## システムアーキテクチャ（完成予定）

![Architecture](docs/images/architecture.png)

## 技術スタック

- Frontend: Next.js / TypeScript / Tailwind CSS
- Backend: Python / AWS Lambda / API Gateway
- AI: Amazon Bedrock / Amazon Nova Lite
- RAG: Bedrock Knowledge Bases / S3 Vectors
- Storage: Amazon S3
- Data Source: EDINET API
- Scheduler: Amazon EventBridge Scheduler
- Infrastructure: Terraform
- Hosting: Vercel
- Testing: pytest

## 開発状況

- [x] 開発環境構築
- [x] EDINET API連携（ローカル）
- [x] Lambda・Bedrock連携
- [ ] RAG基盤構築
- [ ] API Gateway連携
- [ ] 定期取得バッチ
- [ ] フロントエンド実装・連携
- [ ] Terraformによるインフラ管理
- [ ] 認証・利用制限

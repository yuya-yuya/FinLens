# FinLens

**生成AI × AWS × 金融データ**

有価証券報告書をAIで読み解く、日本株の企業分析プラットフォーム。

![FinLens Preview](docs/images/preview.png)

> 現在開発中です。画像は完成予定のイメージであり、
> 掲載されている財務数値や一部の機能はサンプルです。

## サービス概要

FinLensは、金融庁が提供するEDINET APIから有価証券報告書を取得し、
Amazon BedrockとRAG（Retrieval-Augmented Generation）を活用して、
企業の財務状況・事業戦略・リスクを分析するWebアプリケーションです。

自然言語による質問を通じて、膨大な開示資料から
必要な企業情報を効率的に取得できるサービスを目指しています。

## デモサイト

https://fin-lens-mu.vercel.app

※ 現在開発中のため、分析機能は未公開です。

## 開発背景

生成AIを活用したアプリケーション開発と、
AWSによるサーバーレスアーキテクチャへの理解を深めることを目的として開発しています。

また、個人投資家が企業分析を行う際の
情報収集・分析にかかる時間を削減することを目指しています。

## 主な機能（実装予定を含む）

- 企業名・証券コードによる企業検索
- EDINET APIによる有価証券報告書の取得
- 有価証券報告書の定期収集・蓄積
- RAGを活用した企業分析
- 自然言語によるAIへの質問
- 回答の根拠となる資料の提示
- 財務情報の可視化

## システムアーキテクチャ

![AWS Architecture](docs/images/architecture.png)

※ 完成予定のアーキテクチャです。

AWSのマネージドサービスを中心としたサーバーレス構成により、
運用負荷と固定費の削減を目指しています。

AWSリソースは東京リージョン（ap-northeast-1）を中心に構築し、
Amazon Nova Liteはクロスリージョン推論を利用します。

### 企業分析フロー

1. ユーザーがWeb画面から企業に関する質問を入力
2. API Gatewayを経由して分析用Lambdaを呼び出す
3. Bedrock Knowledge Basesで関連する文書を検索
4. S3 Vectorsから質問に関連する情報を取得
5. Amazon Nova Liteが取得した情報をもとに回答を生成
6. 回答と参照元の情報をフロントエンドに返却

### データ取得・蓄積フロー

1. EventBridge Schedulerが取得用Lambdaを定期実行
2. LambdaがParameter StoreからEDINET APIキーを取得
3. EDINET APIから有価証券報告書を取得
4. 取得したPDFをAmazon S3に保存
5. Bedrock Knowledge Basesの取り込み処理を実行
6. Amazon Titan Text Embeddingsで文書をベクトル化
7. S3 Vectorsにベクトルデータを保存

## 技術スタック

| 分類 | 使用技術 |
| --- | --- |
| フロントエンド | Next.js, TypeScript, Tailwind CSS |
| バックエンド | Python 3.11 |
| API | Amazon API Gateway |
| コンピューティング | AWS Lambda |
| 生成AI | Amazon Bedrock, Amazon Nova Lite |
| RAG | Amazon Bedrock Knowledge Bases |
| Embedding | Amazon Titan Text Embeddings |
| ベクトルストア | Amazon S3 Vectors |
| ストレージ | Amazon S3 |
| 定期実行 | Amazon EventBridge Scheduler |
| 外部API | EDINET API |
| インフラ管理 | Terraform |
| セキュリティ | AWS IAM, Systems Manager Parameter Store |
| ログ管理 | Amazon CloudWatch Logs |
| コスト管理 | AWS Budgets |
| ホスティング | Vercel |
| パッケージ管理 | uv, npm |
| テスト | pytest |
| バージョン管理 | Git, GitHub |

※ 実装予定の技術を含みます。

## 技術選定理由

### Amazon Bedrock

生成AIモデルをAPI経由で利用でき、
AWSの各種サービスとの連携が容易であるため採用。

### RAG

生成AIの事前学習データだけに依存せず、
有価証券報告書に基づいた回答を生成するため採用。

### AWS Lambda

サーバー管理を不要とし、
利用量に応じた課金によって運用コストを抑えるため採用。

また、分析処理とデータ取得処理を別々のLambdaに分離し、
責務の明確化と保守性の向上を図る。

### Amazon S3 Vectors

ベクトル検索基盤の固定費を抑えながら、
RAGを実現するため採用予定。

### Next.js / Vercel

フロントエンドの開発効率を高め、
GitHubと連携した自動デプロイを実現するため採用。

### Terraform

AWSリソースをコードで管理し、
インフラ構成の再現性・保守性を高めるため採用予定。

## セキュリティ・運用設計

### セキュリティ

- IAMによるアクセス権限の制御
- Lambda実行ロールによるAWSサービス間認証
- Bedrockの呼び出し権限を使用モデルに限定
- APIキーのソースコードへの直接記載防止
- Parameter Storeによる機密情報管理（予定）
- API認証・利用制限（予定）

### 監視・コスト管理

- CloudWatch Logsによる実行ログの収集
- AWS Budgetsによる月額予算の監視・アラート
- サーバーレス構成による固定費の削減
- Bedrockのオンデマンド推論による従量課金
- 低コストなベクトル検索基盤の採用（予定）

## ディレクトリ構成

```text
FinLens/
├── frontend/
│   └── app/
├── backend/
│   ├── src/
│   │   └── backend/
│   │       ├── __init__.py
│   │       ├── edinet.py
│   │       ├── bedrock.py
│   │       └── handler.py
│   ├── tests/
│   ├── pyproject.toml
│   └── uv.lock
├── infra/
├── docs/
│   └── images/
│       ├── preview.png
│       └── architecture.png
├── .gitignore
├── .nvmrc
└── README.md
```

## 開発ロードマップ

| Phase | 開発内容 | Status |
| --- | --- | --- |
| 1 | 開発環境構築・Vercelデプロイ | 完了 |
| 2 | EDINET API連携・PDF取得（ローカル） | 完了 |
| 3 | Amazon Bedrock・AWS Lambda連携 | 完了 |
| 4 | S3・Knowledge Bases・S3 Vectors構築 | 未着手 |
| 5 | RAGによる企業分析 | 未着手 |
| 6 | API Gateway・定期取得バッチ構築 | 未着手 |
| 7 | フロントエンド実装・API連携 | 未着手 |
| 8 | Terraformによるインフラ管理 | 未着手 |
| 9 | テスト・AI回答精度評価 | 未着手 |
| 10 | 認証・利用制限・ドキュメント整備 | 未着手 |

## 開発進捗

- [x] Next.js・Python開発環境構築
- [x] GitHub・Vercel自動デプロイ連携
- [x] EDINET APIによる書類一覧取得
- [x] 有価証券報告書のPDFダウンロード
- [x] AWS Budgetsによる予算設定
- [x] Bedrock呼び出し処理の実装
- [x] pytestによる単体テスト
- [x] AWS Lambdaへのデプロイ
- [x] LambdaからBedrockへの実際の推論リクエスト
- [x] IAMによるモデル呼び出し権限の制限
- [ ] S3へのPDF保存
- [ ] Knowledge Bases・S3 Vectors連携
- [ ] RAGによる回答生成
- [ ] API Gateway構築
- [ ] EDINET定期取得バッチ
- [ ] フロントエンド実装・API連携
- [ ] TerraformによるIaC化
- [ ] AI回答精度の評価
- [ ] 認証・利用制限

## データソース

- [EDINET（金融庁）](https://disclosure2.edinet-fsa.go.jp/)

## 免責事項

本サービスは個人開発・技術学習を目的としています。
AIが生成する回答の正確性を保証するものではなく、
特定の金融商品の売買を推奨するものではありません。

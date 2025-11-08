# TypeScript Playground

Hono + Drizzle ORM + Zod + React + Tailwind CSS で構築されたモダンなTypeScript Playgroundプロジェクトです。

## 技術スタック

### バックエンド
- **Hono**: 高速で軽量なWebフレームワーク
- **Drizzle ORM**: 型安全なSQLiteクライアント
- **Zod**: TypeScriptファーストなスキーマバリデーション
- **better-sqlite3**: SQLiteデータベースドライバー

### フロントエンド
- **React**: UIライブラリ
- **Vite**: 高速ビルドツール
- **Tailwind CSS**: ユーティリティファーストCSSフレームワーク
- **daisyUI**: Tailwind CSSコンポーネントライブラリ

### 開発環境
- **pnpm**: パッケージマネージャー (ワークスペース対応)
- **TypeScript**: 型安全な開発
- **tsx**: TypeScript実行環境

## ディレクトリ構造

```
.
├── packages/
│   ├── contracts/       # 共有型定義 (Zodスキーマ)
│   └── db/             # Drizzle ORM設定とスキーマ
└── apps/
    ├── server/         # Hono APIサーバー
    └── web/            # React Webアプリ
```

## セットアップ

### 必要な環境
- Node.js (LTS推奨)
- pnpm v9以上

### インストール手順

1. 依存関係のインストール
```bash
pnpm install
```

2. ビルドスクリプトの承認（初回のみ）
```bash
pnpm approve-builds
# better-sqlite3を選択してEnter
```

3. データベースのセットアップ
```bash
# マイグレーションファイルの生成
pnpm db:generate

# データベースにスキーマを適用
sqlite3 apps/server/dev.db < packages/db/migrations/0000_*.sql
```

4. contractsパッケージのビルド
```bash
pnpm -C packages/contracts build
```

5. Webアプリのビルド (本番環境用)
```bash
pnpm -C apps/web build
```

## 開発

### 開発サーバーの起動

別々のターミナルで以下のコマンドを実行:

```bash
# APIサーバー (http://localhost:8787)
pnpm -C apps/server dev

# Webアプリ (http://localhost:5173)
pnpm -C apps/web dev
```

### 型チェック

```bash
pnpm typecheck
```

### データベース管理

```bash
# マイグレーションの生成
pnpm db:generate

# データベーススキーマのプッシュ
pnpm db:push

# Drizzle Studio（GUI）の起動
pnpm db:studio
```

## API エンドポイント

### タスク管理API

- `GET /api/health` - ヘルスチェック
- `GET /api/tasks` - タスク一覧取得
- `POST /api/tasks` - タスク作成
  ```json
  {
    "title": "タスク名"
  }
  ```
- `POST /api/tasks/:id/toggle` - タスク完了状態のトグル

### API使用例

```bash
# タスク作成
curl -X POST http://localhost:8787/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"新しいタスク"}'

# タスク一覧取得
curl http://localhost:8787/api/tasks
```

## プロジェクト構成の詳細

### packages/contracts
共有型定義とZodスキーマを管理。フロントエンドとバックエンドで型の整合性を保証します。

### packages/db
Drizzle ORMの設定とスキーマ定義。SQLiteデータベースとの接続を管理します。

### apps/server
Honoを使用したREST APIサーバー。本番環境ではWebアプリの静的ファイルも配信します。

### apps/web
Reactで構築されたSPAアプリケーション。開発時はViteのプロキシ機能でAPIサーバーと通信します。

## 本番ビルド

```bash
# すべてのパッケージをビルド
pnpm build

# サーバーのみ起動（静的ファイルも配信）
pnpm -C apps/server dev
# http://localhost:8787 でアクセス可能
```

## ライセンス

MIT

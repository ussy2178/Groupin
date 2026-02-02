# Gourpin プロジェクト構成ガイド

## 📁 プロジェクト全体の構造（マインドマップ形式）

```
fukuoka-step/
│
├── 📱 app/                          【メインアプリケーション】
│   │
│   ├── api/                         【バックエンドAPI】
│   │   └── fetch-place-data/
│   │       └── route.ts            → Googleマップから店舗情報を取得するAPI
│   │                                → 短縮URL展開、Place ID抽出、店舗情報取得を担当
│   │
│   ├── globals.css                  → アプリ全体のスタイル定義
│   ├── layout.tsx                   → 全ページ共通のレイアウト（メタデータ、PWA設定）
│   └── page.tsx                     → メインページ（店舗登録フォーム、一覧表示、地図表示）
│                                      → 2500行以上の巨大ファイル！全機能がここに集約
│
├── 🧩 components/                   【再利用可能なUI部品】
│   │
│   ├── AlertToast.tsx               → 通知メッセージ（成功・エラー・警告）を表示
│   ├── CategorySelect.tsx           → カテゴリー選択ドロップダウン
│   ├── CustomSelect.tsx             → カスタム選択UI
│   ├── DeleteConfirmDialog.tsx      → 削除確認ダイアログ
│   ├── Map.tsx                      → Googleマップの表示コンポーネント
│   ├── OpeningHours.tsx             → 営業時間の表示・解析コンポーネント
│   ├── StarRating.tsx               → 星評価の入力・表示コンポーネント
│   └── Tooltip.tsx                  → ツールチップ（説明文の表示）
│
├── 📚 constants/                    【定数定義】
│   └── categories.ts                → カテゴリー一覧と設定（Dining、Cafe等）
│
├── 🗄️ lib/                          【ライブラリ・設定ファイル】
│   └── supabase.ts                  → Supabase（データベース）への接続設定
│
├── 🖼️ image/                        【画像リソース】
│   └── icon/                        → カテゴリーアイコン（No1-No4.jpg）
│
├── 📦 public/                       【静的ファイル（そのまま公開される）】
│   │
│   ├── icon-192.png                 → PWAアイコン（192x192）
│   ├── icon-512.png                 → PWAアイコン（512x512）
│   └── manifest.json                → PWA設定ファイル（アプリ名、アイコン、色など）
│
├── 📄 設定ファイル
│   │
│   ├── package.json                 → プロジェクトの依存関係とスクリプト定義
│   ├── tsconfig.json                → TypeScriptの設定
│   ├── tailwind.config.js           → Tailwind CSSの設定（色、フォントなど）
│   ├── next.config.js               → Next.jsの設定
│   ├── postcss.config.js            → PostCSSの設定（CSS処理用）
│   └── next-env.d.ts                → Next.jsの型定義（自動生成）
│
└── 📝 その他
    ├── README.md                    → プロジェクトの説明書
    ├── SUPABASE_MIGRATION.sql       → データベース初期化用SQL
    └── SUPABASE_MIGRATION_VISIT_STATUS.sql → 訪問状態機能追加用SQL
```

---

## 📖 各ディレクトリの役割（詳細解説）

### 1. **`app/`** - Next.js App Routerのルートディレクトリ
   - **役割**: Next.js 14の新しいルーティングシステム「App Router」の中心
   - **特徴**: 
     - `page.tsx` = そのディレクトリのページとして表示される
     - `layout.tsx` = 全ページ共通のレイアウト
     - `api/` = バックエンドAPIエンドポイント（サーバー側で実行）

### 2. **`app/page.tsx`** - メインページ（超重要！）
   - **役割**: アプリの全ての機能がここに集約
   - **主な機能**:
     - 店舗登録フォーム
     - 店舗一覧表示（カード形式）
     - Googleマップとの連動
     - 検索・フィルタリング
     - 編集・削除機能
   - **注意**: 2500行以上の巨大ファイル！

### 3. **`app/api/fetch-place-data/route.ts`** - バックエンドAPI
   - **役割**: GoogleマップURLから店舗情報を自動取得
   - **主な処理**:
     - 短縮URLの展開（`maps.app.goo.gl` → 実際のURL）
     - Place IDや座標の抽出
     - Google Places APIを呼び出して店舗情報を取得
     - 店名、住所、営業時間、電話番号などを返す

### 4. **`components/`** - 再利用可能なUI部品
   - **役割**: 複数の場所で使えるUIコンポーネント
   - **設計思想**: 「DRY原則」（同じコードを繰り返さない）
   - **例**: `StarRating.tsx`は星評価が必要な場所で何度でも使い回せる

### 5. **`constants/`** - 定数定義
   - **役割**: アプリ全体で使う固定値（カテゴリー一覧など）
   - **利点**: 値を一箇所で管理できる（変更が容易）

### 6. **`lib/`** - ライブラリ設定
   - **役割**: 外部サービス（Supabase）への接続設定
   - **Supabase**: クラウドデータベース（店舗データを保存）

### 7. **`public/`** - 静的ファイル
   - **役割**: 画像、アイコン、manifest.jsonなど、そのまま公開されるファイル
   - **特徴**: URLのルートから直接アクセス可能（例: `/icon-192.png`）

### 8. **`image/`** - 画像リソース
   - **役割**: アプリ内で使用する画像ファイル
   - **用途**: カテゴリーアイコンなど

---

## 🔄 データの流れ（フロー）

### 店舗登録の流れ
```
1. ユーザーがGoogleマップURLを入力
   ↓
2. page.tsx が URL を app/api/fetch-place-data/route.ts に送信
   ↓
3. route.ts が Google Places API を呼び出して店舗情報を取得
   ↓
4. 取得した情報を page.tsx に返す
   ↓
5. page.tsx がフォームに情報を自動入力
   ↓
6. ユーザーが追加情報を入力して保存
   ↓
7. Supabase データベースに保存（lib/supabase.ts経由）
```

### 店舗一覧表示の流れ
```
1. page.tsx が起動時に Supabase から店舗データを取得
   ↓
2. 取得したデータを ShopCard コンポーネントで表示
   ↓
3. Map.tsx コンポーネントが Googleマップ上にピンを表示
   ↓
4. ユーザーがピンをクリック → 該当カードがハイライト
```

---

## 🛠️ 主要な技術スタック

- **Next.js 14**: Reactベースのフレームワーク（ページルーティング、API作成）
- **TypeScript**: 型安全なJavaScript
- **Tailwind CSS**: ユーティリティファーストのCSSフレームワーク
- **Supabase**: クラウドデータベース（PostgreSQL）
- **Google Maps API**: 地図表示と店舗情報取得
- **React Hooks**: 状態管理（useState、useEffect等）

---

## 📝 初心者へのアドバイス

### どこから始めるべきか？

1. **まず見るべきファイル**: 
   - `app/page.tsx` → アプリの全体像を把握
   - `components/Map.tsx` → 地図機能の理解

2. **理解すべき概念**:
   - **React Hooks**: `useState`（状態管理）、`useEffect`（副作用処理）
   - **Next.js App Router**: `app/`ディレクトリの役割
   - **API Routes**: `app/api/` でのバックエンド処理

3. **デバッグ方法**:
   - `console.log()` でデータの流れを追跡
   - ブラウザの開発者ツール（F12）でエラーを確認

4. **よく触るファイル**:
   - `app/page.tsx` → UI変更はここ
   - `app/api/fetch-place-data/route.ts` → バックエンド処理
   - `components/` → UI部品の追加・修正

---

## 🎯 プロジェクトの全体像

このプロジェクトは「Gourpin（グルピン）」というPWAアプリで、以下の機能を提供：

1. **店舗登録**: GoogleマップURLから自動で店舗情報を取得
2. **地図表示**: 登録した店舗をGoogleマップ上にピンで表示
3. **カテゴリー管理**: Dining、Cafe、Barなどで分類
4. **評価機能**: ソロ快適度、星評価で評価
5. **検索・フィルタ**: カテゴリー、訪問状態で絞り込み

---

## 📌 次のステップ

- 機能追加: `app/page.tsx` を編集
- スタイル変更: `app/globals.css` または Tailwindクラスを編集
- API追加: `app/api/` に新しいディレクトリを作成
- コンポーネント追加: `components/` に新しいファイルを作成


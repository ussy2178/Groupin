# FUKUOKA STEP

福岡・開拓アプリのプロトタイプです。

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Google Maps APIキーの設定

`.env.local`ファイルをプロジェクトルートに作成し、以下の内容を追加してください：

```
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
```

Google Maps APIキーは[Google Cloud Console](https://console.cloud.google.com/google/maps-apis)から取得できます。

### 3. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開いて確認できます。

## 機能

- GoogleマップのURLを登録するフォーム
- 登録済みのお店をGoogle Maps上にマーカー表示
- お店カードからマーカーを選択して情報を表示
- マーカークリックで詳細情報を表示

## 技術スタック

- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- @react-google-maps/api


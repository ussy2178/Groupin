# お店登録処理の流れ（ファイル順）

## 📋 処理フロー全体図

```
ユーザーが「Pin to My Map」ボタンをクリック
    ↓
1. app/page.tsx (2071行目) - ボタンのクリックイベント
    ↓
2. app/page.tsx (1488行目) - <form onSubmit={handleSubmit}>
    ↓
3. app/page.tsx (1029行目) - handleSubmit関数の実行
    ↓
4. app/page.tsx (1047-1070行目) - データ変換（camelCase → snake_case）
    ↓
5. app/page.tsx (14行目) - supabaseクライアントのインポート
    ↓
6. lib/supabase.ts - Supabase接続設定の提供
    ↓
7. app/page.tsx (1072行目) - supabase.from('cafes').insert()実行
    ↓
8. Supabaseデータベース - 実際の保存処理（クラウド）
    ↓
9. app/page.tsx (1111行目) - fetchShops()で再取得
    ↓
10. app/page.tsx (832行目) - fetchShops関数の実行
    ↓
11. app/page.tsx (1112-1116行目) - 成功メッセージ表示
```

---

## 📄 関連ファイル（処理順）

### 1. **`app/page.tsx`** (2071行目)
   - **役割**: 「Pin to My Map」ボタンの定義
   - **コード**: 
     ```tsx
     <button type="submit" ...>
       {isSubmitting ? '登録中...' : 'Pin to My Map'}
     </button>
     ```
   - **処理**: ボタンがクリックされると、フォームの`onSubmit`イベントが発火

---

### 2. **`app/page.tsx`** (1488行目)
   - **役割**: フォームの定義と`onSubmit`ハンドラーの設定
   - **コード**: 
     ```tsx
     <form onSubmit={handleSubmit} className="space-y-6">
     ```
   - **処理**: フォーム送信時に`handleSubmit`関数を呼び出す

---

### 3. **`app/page.tsx`** (1029-1127行目) - `handleSubmit`関数
   - **役割**: 店舗登録処理のメインロジック
   - **処理の流れ**:
   
   **3-1. バリデーション（1033-1042行目）**
   ```typescript
   if (!formData.name.trim() && !formData.url.trim()) {
     // エラーメッセージを表示して処理を中断
     return
   }
   ```
   
   **3-2. データ変換（1047-1070行目）**
   ```typescript
   const supabaseData = {
     name: formData.name,
     category: formData.category || 'others',
     solo_rating: formData.soloRating,  // camelCase → snake_case
     // ... その他のフィールド
   }
   ```
   - **重要なポイント**: JavaScriptの`camelCase`（例: `soloRating`）をデータベースの`snake_case`（例: `solo_rating`）に変換

---

### 4. **`app/page.tsx`** (14行目) - Supabaseクライアントのインポート
   - **コード**: 
     ```typescript
     import { supabase } from '@/lib/supabase'
     ```
   - **役割**: Supabaseクライアントを他のファイルから取得

---

### 5. **`lib/supabase.ts`** - Supabase接続設定
   - **役割**: Supabaseデータベースへの接続を初期化
   - **コード**:
     ```typescript
     export const supabase = createClient(supabaseUrl, supabaseAnonKey)
     ```
   - **環境変数**: 
     - `NEXT_PUBLIC_SUPABASE_URL` - SupabaseプロジェクトのURL
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabaseの匿名キー
   - **処理**: Supabase JavaScript SDKを使用してクライアントを作成

---

### 6. **`app/page.tsx`** (1072行目) - データベースへの保存
   - **コード**: 
     ```typescript
     const { error } = await supabase.from('cafes').insert([supabaseData])
     ```
   - **処理**: 
     - `supabase.from('cafes')` - `cafes`テーブルを指定
     - `.insert([supabaseData])` - データを1件挿入
     - `await` - 非同期処理を待つ
   - **エラーハンドリング** (1074-1084行目):
     ```typescript
     if (error) {
       // エラーメッセージを表示
       setAlertToast({ ... })
       return
     }
     ```

---

### 7. **Supabaseデータベース（クラウド）**
   - **役割**: 実際のデータ保存先（PostgreSQLデータベース）
   - **テーブル**: `cafes`
   - **処理**: Supabaseが受け取ったデータをデータベースに保存

---

### 8. **`app/page.tsx`** (1111行目) - リストの再取得
   - **コード**: 
     ```typescript
     await fetchShops()
     ```
   - **役割**: 保存が成功したら、最新の店舗リストを取得して画面を更新

---

### 9. **`app/page.tsx`** (832-876行目) - `fetchShops`関数
   - **役割**: Supabaseから店舗データを取得
   - **処理の流れ**:
   
   **9-1. データ取得（835行目）**
   ```typescript
   const { data, error } = await supabase.from('cafes').select('*')
   ```
   
   **9-2. データ変換（845-873行目）**
   ```typescript
   const mappedShops: ShopCard[] = data.map((item: any) => ({
     soloRating: item.solo_rating,  // snake_case → camelCase
     // ... その他のフィールド
   }))
   ```
   - **重要なポイント**: データベースの`snake_case`をJavaScriptの`camelCase`に変換
   
   **9-3. 状態更新（866行目）**
   ```typescript
   setShops(mappedShops)
   ```
   - **役割**: 取得したデータをReactの状態に保存（画面に反映される）

---

### 10. **`app/page.tsx`** (1112-1116行目) - 成功メッセージ表示
   - **コード**: 
     ```typescript
     setAlertToast({
       isOpen: true,
       type: 'success',
       title: '登録が完了しました',
     })
     ```
   - **役割**: ユーザーに成功を知らせる
   - **使用コンポーネント**: `components/AlertToast.tsx`

---

### 11. **`components/AlertToast.tsx`** - トースト通知コンポーネント
   - **役割**: 成功・エラー・警告メッセージを画面に表示
   - **表示内容**: 「登録が完了しました」などのメッセージ

---

## 🔄 データ変換の流れ

### 保存時（JavaScript → データベース）
```
formData (camelCase)
  ↓
supabaseData (snake_case)
  ↓
Supabaseデータベース
```

**変換例**:
- `soloRating` → `solo_rating`
- `hasWifi` → `has_wifi`
- `cityArea` → `city_area`

### 取得時（データベース → JavaScript）
```
Supabaseデータベース
  ↓
data (snake_case)
  ↓
mappedShops (camelCase)
  ↓
Reactの状態（setShops）
```

---

## 🎯 重要なポイント

1. **非同期処理**: `async/await`を使用してデータベース操作を待つ
2. **エラーハンドリング**: `try-catch`でエラーをキャッチし、ユーザーに通知
3. **楽観的更新**: 保存後にリストを再取得して最新状態を保つ
4. **データ変換**: JavaScriptとデータベース間で命名規則を変換
5. **バリデーション**: 保存前にデータの妥当性をチェック

---

## 📌 関連するその他のファイル

- **`components/AlertToast.tsx`**: エラー・成功メッセージの表示
- **`constants/categories.ts`**: カテゴリー一覧（登録時のデフォルト値など）
- **`.env.local`**: Supabase接続情報（環境変数）

---

## 🐛 よくあるエラーと対処

1. **「Supabase環境変数が設定されていません」**
   - 原因: `.env.local`ファイルが存在しない、または環境変数が未設定
   - 対処: `.env.local`に`NEXT_PUBLIC_SUPABASE_URL`と`NEXT_PUBLIC_SUPABASE_ANON_KEY`を設定

2. **「登録に失敗しました」**
   - 原因: データベースのスキーマと送信データの形式が一致しない
   - 対処: `cafes`テーブルのカラム名と送信データのキー名を確認

3. **「情報が不足しています」**
   - 原因: バリデーションエラー（店名とURLが両方とも空）
   - 対処: 店名またはURLのどちらかを入力する


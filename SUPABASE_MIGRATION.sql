-- Gourpin: 訪問状態管理機能のためのマイグレーション
-- cafes テーブルに is_visited カラムを追加

-- 既存のテーブルにカラムを追加
ALTER TABLE cafes
ADD COLUMN IF NOT EXISTS is_visited BOOLEAN DEFAULT false;

-- 既存のレコードはすべて false（未訪問）として初期化
UPDATE cafes
SET is_visited = false
WHERE is_visited IS NULL;

-- インデックスを追加（オプション：検索パフォーマンス向上のため）
CREATE INDEX IF NOT EXISTS idx_cafes_is_visited ON cafes(is_visited);

-- 確認用クエリ（実行後、削除してもOK）
-- SELECT id, name, is_visited FROM cafes LIMIT 10;




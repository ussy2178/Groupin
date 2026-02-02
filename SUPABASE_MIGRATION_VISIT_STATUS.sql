-- Gourpin: 訪問ステータス機能のためのマイグレーション
-- cafes テーブルに訪問ステータス関連のカラムを追加

-- 既存のテーブルにカラムを追加
ALTER TABLE cafes
ADD COLUMN IF NOT EXISTS is_visited BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS star_rating INTEGER DEFAULT 0 CHECK (star_rating >= 0 AND star_rating <= 5),
ADD COLUMN IF NOT EXISTS visited_menu TEXT;

-- 既存のレコードはすべて false（未訪問）、星評価0として初期化
UPDATE cafes
SET is_visited = false,
    star_rating = 0
WHERE is_visited IS NULL OR star_rating IS NULL;

-- インデックスを追加（オプション：検索パフォーマンス向上のため）
CREATE INDEX IF NOT EXISTS idx_cafes_is_visited ON cafes(is_visited);
CREATE INDEX IF NOT EXISTS idx_cafes_star_rating ON cafes(star_rating);

-- 確認用クエリ（実行後、削除してもOK）
-- SELECT id, name, is_visited, star_rating, visited_menu FROM cafes LIMIT 10;




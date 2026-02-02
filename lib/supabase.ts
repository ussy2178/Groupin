// Supabase（データベース）への接続を設定するファイル
// このファイルでは、Supabase JavaScript SDKを使用してクライアントを作成し、他のファイルから使用できるようにエクスポートします

// @supabase/supabase-js から createClient 関数をインポート
// この関数を使ってSupabaseクライアントを作成します
import { createClient } from '@supabase/supabase-js'

// 環境変数からSupabaseのプロジェクトURLを取得
// NEXT_PUBLIC_ で始まる環境変数は、Next.jsのクライアント側（ブラウザ）でもアクセス可能です
// もし環境変数が設定されていない場合は空文字列 '' を使用
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''

// 環境変数からSupabaseの匿名キー（Anon Key）を取得
// 匿名キーは、認証されていないユーザーでもデータベースにアクセスできるようにするためのキーです
// セキュリティのため、Row Level Security (RLS) ポリシーで制限を設定する必要があります
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Supabaseの環境変数が設定されているかどうか
// これがfalseのままだと、ブラウザ側の通信が「Failed to fetch」になりやすいので、
// 呼び出し元で早期にガードできるように公開します。
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

// 環境変数が正しく設定されているかチェック
// URLまたは匿名キーのどちらかが空の場合は、警告メッセージをコンソールに表示
// 本番環境では、このチェックを通さないように環境変数を必ず設定してください
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase環境変数が設定されていません')
}

// Supabaseクライアントを作成してエクスポート
// createClient関数に、取得したURLと匿名キーを渡してクライアントインスタンスを作成します
// このクライアントを使って、他のファイルからデータベースの操作（取得、追加、更新、削除）ができます
export const supabase = createClient(supabaseUrl, supabaseAnonKey)




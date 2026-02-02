// 'use client' ディレクティブ: Next.js 13+ のApp Routerで、このコンポーネントをクライアントコンポーネントとして実行することを指定
// クライアントコンポーネントでは、useState、useEffect、イベントハンドラーなどのブラウザ専用機能が使用できます
'use client'

// React Hooksのインポート
// useState: コンポーネント内で状態（データ）を管理するためのフック
// useEffect: コンポーネントのライフサイクル（マウント、更新、アンマウント）に応じて処理を実行するフック
// useRef: DOM要素への参照を保持するためのフック（フォーカス制御などに使用）
// useMemo: 計算結果をメモ化してパフォーマンスを最適化するフック
import { useState, useEffect, useRef, useMemo } from 'react'

// Google Maps API用のコンポーネント（LoadScript）をインポート
// LoadScriptは、Google Maps JavaScript APIを動的に読み込むためのラッパーコンポーネントです
import { LoadScript } from '@react-google-maps/api'

// lucide-reactからアイコンコンポーネントをインポート
// 各アイコンはUI上で視覚的な表現に使用されます（例: MapPin=マップピン、Star=星評価）
import { Trash2, Utensils, MapPin, PenTool, Clock, Search, Bookmark, Award, CheckCircle2, Star, ArrowUp, Map as MapIcon, ChevronDown, ChevronUp, Copy, Wifi, Zap, X, User, Globe, ExternalLink, Coffee, Instagram, Sparkles, Link } from 'lucide-react'

// カスタムコンポーネントのインポート
import StarRating from '@/components/StarRating' // 星評価を表示するコンポーネント
import Tooltip from '@/components/Tooltip' // ツールチップ（ホバー時の説明）コンポーネント
import Map from '@/components/Map' // Googleマップを表示するコンポーネント
import OpeningHours, { getShopStatus } from '@/components/OpeningHours' // 営業時間を表示・解析するコンポーネントと関数
import DeleteConfirmDialog from '@/components/DeleteConfirmDialog' // 削除確認ダイアログコンポーネント
import AlertToast, { AlertType } from '@/components/AlertToast' // トースト通知（成功・エラー・警告メッセージ）コンポーネント
import CategorySelect from '@/components/CategorySelect' // カテゴリー選択コンポーネント

// カテゴリー関連の定数と関数をインポート
// CATEGORY_OPTIONS: カテゴリーの選択肢一覧
// getCategoryConfig: カテゴリーIDから設定を取得する関数
// CATEGORIES: カテゴリーの定義（アイコン、色など）
import { CATEGORY_OPTIONS, getCategoryConfig, CATEGORIES } from '@/constants/categories'

// Supabase（データベース）クライアントをインポート
// このクライアントを使って、店舗データの取得・追加・更新・削除を行います
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

// ソロ快適度の数値から称号（タイトル）を取得する関数
// rating: ソロ快適度の数値（0-5、またはnull/undefined）
// 戻り値: 対応する称号の文字列
function getSoloTitle(rating: number | null | undefined): string {
  // ratingが0、null、undefinedの場合は「ソロ活検討中」を返す
  if (rating === 0 || rating === null || rating === undefined) {
    return 'ソロ活検討中'
  }
  
  // 数値と称号の対応表を定義
  // Record<number, string>は、数値をキー、文字列を値とするオブジェクト型です
  const titles: Record<number, string> = {
    5: 'ソロの聖地',        // 最高評価
    4: 'ソロの定番',        // 高評価
    3: 'ソロOK',            // 標準評価
    2: '少し勇気が必要',    // 低評価
    1: 'ソロ・チャレンジ',  // 最低評価
  }
  
  // 対応表から該当する称号を取得し、見つからない場合はデフォルト値「ソロOK」を返す
  return titles[rating] || 'ソロOK'
}

// ShopCardインターフェース: 店舗カード（表示用）のデータ構造を定義
// このインターフェースは、データベースから取得したデータを画面に表示する際の型として使用されます
interface ShopCard {
  id: number | string                    // 店舗の一意なID（データベースの主キー）
  name: string                           // 店舗名（必須）
  description: string                    // 店舗の説明・概要（必須）
  category: string                       // カテゴリー（例: 'cafe', 'noodles', 'dining'）
  lat: number                            // 緯度（必須）
  lng: number                            // 経度（必須）
  url: string                            // GoogleマップのURL（必須）
  soloRating: number                     // ソロ快適度（0-5、必須）
  address?: string                       // 住所（オプション: ?は省略可能を意味する）
  personalNote?: string                  // 個人的なメモ・体験記（オプション）
  openingHours?: string                  // 営業時間（オプション）
  created_at?: string                    // 登録日時（オプション、データベースから自動生成される場合が多い）
  isVisited?: boolean                    // 訪問済みかどうか（オプション、デフォルト: false）
  starRating?: number                    // 星評価（1-5、オプション、訪問済みの場合のみ使用）
  visitedMenu?: string                   // 訪問時に食べたメニュー・感想（オプション）
  hasWifi?: boolean                      // Wi-Fiの有無（オプション、デフォルト: false）
  hasPower?: boolean                     // 電源の有無（オプション、デフォルト: false）
  snsUrl?: string                        // SNSのリンク（Instagramなど、オプション）
  websiteUrl?: string                    // 公式ウェブサイトのURL（オプション）
}

// ShopFormDataインターフェース: 店舗登録フォームのデータ構造を定義
// このインターフェースは、ユーザーがフォームに入力する際の型として使用されます
// ShopCardと似ていますが、フォーム用に一部フィールドが異なります（例: prefecture, cityArea）
interface ShopFormData {
  name: string                           // 店舗名（必須）
  category: string                       // カテゴリー（必須、デフォルト: 'others'）
  description: string                    // 店舗の説明（必須、空文字列も可）
  soloRating: number                     // ソロ快適度（必須、デフォルト: 0）
  address: string                        // 詳細住所（必須、空文字列も可）
  prefecture: string                     // 都道府県（必須、空文字列も可、例: '福岡県'）
  cityArea: string                       // 市区町村・エリア（必須、空文字列も可、例: '福岡市博多区'）
  hasWifi: boolean                       // Wi-Fiの有無（必須、デフォルト: false）
  hasPower: boolean                      // 電源の有無（必須、デフォルト: false）
  url: string                            // GoogleマップのURL（必須、空文字列も可）
  websiteUrl: string                     // 公式ウェブサイトのURL（必須、空文字列も可）
  openingHours: string                   // 営業時間（必須、空文字列も可）
  personalNote: string                   // 個人的なメモ（必須、空文字列も可）
  lat: number                            // 緯度（必須、デフォルト: 0）
  lng: number                            // 経度（必須、デフォルト: 0）
  phoneNumber?: string                   // 電話番号（オプション、現在は使用されていない）
  isVisited?: boolean                    // 訪問済みかどうか（オプション、デフォルト: false）
  starRating?: number                    // 星評価（オプション、訪問済みの場合のみ使用）
  visitedMenu?: string                   // 訪問時に食べたメニュー（オプション）
  snsUrl?: string                        // SNSのリンク（オプション）
}

// ShopDetailModalコンポーネント
function ShopDetailModal({
  shop,
  isOpen,
  onClose,
}: {
  shop: ShopCard | null
  isOpen: boolean
  onClose: () => void
}) {
  // 背面スクロールの禁止（スクロールロック）
  useEffect(() => {
    if (isOpen) {
      // モーダルが開いている時、背景のスクロールを禁止
      document.body.style.overflow = 'hidden'
    } else {
      // モーダルが閉じている時、スクロールを有効化
      document.body.style.overflow = 'unset'
    }

    // クリーンアップ関数：コンポーネントがアンマウントされる時にも確実に戻す
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen || !shop) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* 背景オーバーレイ */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300" />
      
      {/* モーダルコンテンツ */}
      <div
        className={`relative bg-[#FEFCF9] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto custom-scrollbar ${
          shop.isVisited ? 'border-2 border-[#D4A574]' : 'border-2 border-[#6B7F5A]/20'
        }`}
        style={{
          animation: 'modalEnter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className={`sticky top-0 p-6 rounded-t-2xl flex items-center justify-between z-10 relative overflow-hidden ${
          shop.isVisited ? 'bg-[#D4A574]' : 'bg-[#6B7F5A]'
        }`}>
          {/* 背景装飾：フォークピンアイコン（icon_No3） */}
          <div className="absolute top-0 right-0 opacity-10 pointer-events-none">
            <Utensils className="w-32 h-32 text-[#FEFCF9]" style={{ filter: 'drop-shadow(4px 4px 8px rgba(0,0,0,0.3))' }} />
          </div>
          
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-12 h-12 rounded-full bg-[#FEFCF9] flex items-center justify-center shadow-lg" style={{ filter: 'drop-shadow(2px 2px 4px rgba(0,0,0,0.2))' }}>
              <Utensils className={`w-7 h-7 ${shop.isVisited ? 'text-[#D4A574]' : 'text-[#6B7F5A]'}`} />
            </div>
            <h2 className="text-2xl font-bold text-[#FEFCF9] drop-shadow-sm">{shop.name}</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#FEFCF9]/20 transition-colors text-[#FEFCF9] relative z-10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* コンテンツ */}
        <div className="p-6 space-y-6">
          {/* ステータスバッジ */}
          <div className="flex items-center gap-3 flex-wrap mb-6 pb-6 border-b border-[#E8E0D5]">
            {/* Solo Friendly バッジ */}
            {shop.soloRating && shop.soloRating > 0 ? (
              <span
                className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full border whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(107, 127, 90, 0.05)',
                  color: '#6B7F5A',
                  borderColor: 'rgba(107, 127, 90, 0.1)',
                }}
              >
                <User className="w-4 h-4" />
                {getSoloTitle(shop.soloRating)}
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap"
                style={{
                  backgroundColor: 'rgba(139, 115, 85, 0.05)',
                  color: '#8B7355',
                  borderColor: 'rgba(139, 115, 85, 0.1)',
                }}
              >
                <User className="w-3 h-3" />
                {getSoloTitle(shop.soloRating ?? 0)}
              </span>
            )}

            {/* Score バッジ (訪問済み時のみ) */}
            {shop.isVisited && (
              <span
                className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full border"
                style={{
                  backgroundColor: 'rgba(159, 122, 84, 0.1)',
                  color: '#9F7A54',
                  borderColor: 'rgba(159, 122, 84, 0.2)',
                }}
              >
                <Star className="w-4 h-4 fill-[#9F7A54] text-[#9F7A54]" />
                <span className="opacity-90">Score</span>
                <span>{shop.starRating !== undefined && shop.starRating > 0 ? `${shop.starRating}.0` : '未評価'}</span>
              </span>
            )}
          </div>

          {/* Discovery Memo */}
          {(shop.description || shop.snsUrl) && (
            <div>
              <h3 className="text-lg font-semibold text-[#5A4A3F] mb-3 flex items-center gap-2">
                <Search className="w-5 h-5 text-[#6B7F5A]" />
                Discovery Memo <span className="text-sm font-normal text-[#8B7355]">/ きっかけ・評判</span>
              </h3>
              {shop.description && (
                <p className="text-[#6B5A4F] leading-relaxed whitespace-pre-wrap mb-3">
                  {shop.description}
                </p>
              )}
              {/* SNSカード */}
              {shop.snsUrl && (() => {
                const isInstagram = shop.snsUrl.includes('instagram.com')
                const isTwitter = shop.snsUrl.includes('twitter.com') || shop.snsUrl.includes('x.com')
                const SnsIcon = isInstagram ? Instagram : isTwitter ? X : ExternalLink
                const snsLabel = isInstagram ? 'Instagram' : isTwitter ? 'X (Twitter)' : 'SNS'
                
                return (
                  <a
                    href={shop.snsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#F5F0E8] border border-[#E8E0D5] rounded-lg px-4 py-3 hover:bg-[#F0EAE0] transition-colors group"
                  >
                    <SnsIcon className="w-5 h-5 text-[#6B7F5A] group-hover:text-[#5A6D4A]" />
                    <span className="text-sm font-medium text-[#5A4A3F]">{snsLabel}の情報ソース</span>
                    <ExternalLink className="w-4 h-4 text-[#8B7355] opacity-60 group-hover:opacity-100" />
                  </a>
                )
              })()}
            </div>
          )}

          {/* Experience Report（訪問済みの場合のみ） */}
          {shop.isVisited && (shop.personalNote || shop.visitedMenu) && (
            <div className="bg-[#F5F0E8] border-2 border-[#D4A574] rounded-xl p-5 space-y-4">
              <h3 className="text-lg font-semibold text-[#8B7355] mb-3 flex items-center gap-2">
                <Coffee className="w-5 h-5 text-[#D4A574]" />
                Experience Report <span className="text-sm font-normal text-[#8B7355]">/ 実際の体験</span>
              </h3>

              {/* Experience Note */}
              {shop.personalNote && (
                <div>
                  <h4 className="text-base font-semibold text-[#8B7355] mb-2 flex items-center gap-2">
                    <Coffee className="w-4 h-4 text-[#D4A574]" />
                    Experience Note <span className="text-xs font-normal text-[#8B7355]">/ お店の雰囲気・体験</span>
                  </h4>
                  <p className="text-[#5A4A3F] leading-relaxed whitespace-pre-wrap">
                    {shop.personalNote}
                  </p>
                </div>
              )}

              {/* Today's Flavor */}
              {shop.visitedMenu && (
                <div>
                  <h4 className="text-base font-semibold text-[#8B7355] mb-2 flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-[#D4A574]" />
                    Today's Flavor <span className="text-xs font-normal text-[#8B7355]">/ 食べたもの・味の感想</span>
                  </h4>
                  <p className="text-[#5A4A3F] leading-relaxed whitespace-pre-wrap">
                    {shop.visitedMenu}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 詳細な営業時間 */}
          {shop.openingHours && (
            <div>
              <h3 className="text-lg font-semibold text-[#5A4A3F] mb-3 flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#6B7F5A]" />
                営業時間
              </h3>
              <OpeningHours openingHours={shop.openingHours} showDetails={true} />
            </div>
          )}

          {/* 設備 */}
          {(shop.hasWifi || shop.hasPower) && (
            <div>
              <h3 className="text-lg font-semibold text-[#5A4A3F] mb-3">設備</h3>
              <div className="flex items-center gap-6">
                {shop.hasWifi && (
                  <div className="flex items-center gap-2 text-[#6B7F5A]">
                    <Wifi className="w-6 h-6" />
                    <span className="text-sm font-medium">Wi-Fi</span>
                  </div>
                )}
                {shop.hasPower && (
                  <div className="flex items-center gap-2 text-[#6B7F5A]">
                    <Zap className="w-6 h-6" />
                    <span className="text-sm font-medium">コンセント</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 住所 */}
          {shop.address && (
            <div>
              <h3 className="text-lg font-semibold text-[#5A4A3F] mb-3 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#6B7F5A]" />
                住所
              </h3>
              <div className="flex items-center gap-3">
                <p className="text-[#6B5A4F] leading-relaxed flex-1">{shop.address}</p>
                <button
                  type="button"
                  onClick={async (e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    try {
                      await navigator.clipboard.writeText(shop.address || '')
                      // トースト通知は親コンポーネントで管理しているため、ここでは実装しない
                    } catch (err) {
                      console.error('Failed to copy address:', err)
                    }
                  }}
                  className="p-2.5 text-[#6B7F5A] hover:text-[#5A6D4A] hover:bg-[#6B7F5A]/10 rounded-lg transition-colors flex-shrink-0"
                  aria-label="住所をコピー"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {/* GoogleマップリンクとHPリンク */}
          <div className="flex flex-col gap-3">
            {shop.url && (
              <div>
                <a
                  href={shop.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#6B7F5A] hover:text-[#5A6D4A] text-sm font-medium underline transition-colors"
                >
                  <MapIcon className="w-4 h-4" />
                  Googleマップで見る
                </a>
              </div>
            )}
            {shop.websiteUrl && (
              <div>
                <a
                  href={shop.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[#6B7F5A] hover:text-[#5A6D4A] text-sm font-medium underline transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  公式サイト
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// EditShopModalコンポーネント
function EditShopModal({
  shop,
  editFormData,
  setEditFormData,
  isOpen,
  onClose,
  onSave,
  onCancel,
}: {
  shop: ShopCard | null
  editFormData: Partial<ShopCard>
  setEditFormData: (data: Partial<ShopCard>) => void
  isOpen: boolean
  onClose: () => void
  onSave: (e: React.FormEvent) => void
  onCancel: () => void
}) {
  // 背面スクロールの禁止（スクロールロック）
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!isOpen || !shop) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* 背景オーバーレイ */}
      <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] transition-opacity duration-300" />
      
      {/* モーダルコンテンツ */}
      <div
        className={`relative bg-[#FEFCF9] rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col ${
          shop.isVisited ? 'border-2 border-[#D4A574]' : 'border-2 border-[#6B7F5A]/20'
        }`}
        style={{
          animation: 'modalEnter 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* ヘッダー */}
        <div className={`flex-shrink-0 p-6 rounded-t-2xl flex items-center justify-between z-10 relative overflow-hidden ${
          shop.isVisited ? 'bg-[#D4A574]' : 'bg-[#6B7F5A]'
        }`}>
          <div className="flex items-center gap-3 relative z-10">
            <div className="w-12 h-12 rounded-full bg-[#FEFCF9] flex items-center justify-center shadow-lg">
              <PenTool className={`w-7 h-7 ${shop.isVisited ? 'text-[#D4A574]' : 'text-[#6B7F5A]'}`} />
            </div>
            <h2 className="text-2xl font-bold text-[#FEFCF9] drop-shadow-sm">店舗を編集</h2>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#FEFCF9]/20 transition-colors text-[#FEFCF9] relative z-10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* フォームコンテンツ */}
        <form onSubmit={onSave} className="flex flex-col h-full">
          {/* スクロール可能なコンテンツエリア */}
          <div className="max-h-[calc(90vh-200px)] overflow-y-auto custom-scrollbar p-6 space-y-6 pb-24">
            {/* 店名 */}
            <div>
              <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                店名 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={editFormData.name || ''}
                onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white"
                required
              />
            </div>

            {/* 詳細住所 */}
            <div>
              <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                詳細住所
              </label>
              <input
                type="text"
                value={editFormData.address || ''}
                onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white"
                placeholder="例: 東京都渋谷区..."
              />
            </div>

            {/* GoogleマップURL */}
            <div>
              <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                GoogleマップURL
              </label>
              <input
                type="url"
                value={editFormData.url || ''}
                onChange={(e) => setEditFormData({ ...editFormData, url: e.target.value })}
                className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white"
                placeholder="Googleマップのリンクをここに。コピーした内容をそのまま貼り付けてもOKです"
              />
            </div>

            {/* Discovery Memo */}
            <div>
              <label className="block text-sm font-semibold text-[#5A4A3F] mb-2 flex items-center gap-2">
                <Search className="w-4 h-4 text-[#6B7F5A]" />
                Discovery Memo <span className="text-xs font-normal text-[#8B7355]">/ きっかけ・評判</span>
              </label>
              <textarea
                value={editFormData.personalNote || ''}
                onChange={(e) => setEditFormData({ ...editFormData, personalNote: e.target.value })}
                rows={4}
                className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white resize-none"
                placeholder="心惹かれた理由や、今の期待をそっと書き留めて..."
              />
            </div>

            {/* SNSのURL */}
            <div>
              <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                SNSのURL
              </label>
              <input
                type="url"
                value={editFormData.snsUrl || ''}
                onChange={(e) => setEditFormData({ ...editFormData, snsUrl: e.target.value })}
                className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white"
                placeholder="きっかけになったSNSの投稿があればURLを"
              />
            </div>

            {/* カテゴリー */}
            <div>
              <CategorySelect
                value={editFormData.category || ''}
                onChange={(value) => setEditFormData({ ...editFormData, category: value })}
                placeholder="カテゴリーを選択（未選択なら「その他」）"
                label="カテゴリー"
              />
            </div>

            {/* 設備（カフェ・その他・チェーン店のみ表示） */}
            {(editFormData.category === 'cafe' || editFormData.category === 'others' || editFormData.category === 'chain') && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                  Facilities
                </h3>
                <div className="space-y-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editFormData.hasWifi || false}
                      onChange={(e) => setEditFormData({ ...editFormData, hasWifi: e.target.checked })}
                      className="w-5 h-5 text-[#6B7F5A] border-[#D4C4B0] rounded focus:ring-[#6B7F5A]"
                    />
                    <span className="ml-2 text-[#5A4A3F]">Wi-Fiあり</span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editFormData.hasPower || false}
                      onChange={(e) => setEditFormData({ ...editFormData, hasPower: e.target.checked })}
                      className="w-5 h-5 text-[#6B7F5A] border-[#D4C4B0] rounded focus:ring-[#6B7F5A]"
                    />
                    <span className="ml-2 text-[#5A4A3F]">コンセントあり</span>
                  </label>
                </div>
              </div>
            )}

            {/* Solo Friendly */}
            <div>
              <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                Solo Friendly <span className="text-xs font-normal text-[#8B7355]">(おひとり様快適度)</span>
              </label>
              <select
                value={editFormData.soloRating ?? 0}
                onChange={(e) => setEditFormData({ ...editFormData, soloRating: parseInt(e.target.value) })}
                className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white"
              >
                <option value={0}>未設定（検討中）</option>
                {[1, 2, 3, 4, 5].map((rating) => (
                  <option key={rating} value={rating}>
                    {getSoloTitle(rating)}
                  </option>
                ))}
              </select>
            </div>

            {/* 訪問済みの場合のみ星評価とMenu Noteを表示 */}
            {shop.isVisited && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                    星評価
                  </label>
                  <StarRating
                    rating={editFormData.starRating || 0}
                    onRatingChange={(rating) => setEditFormData({ ...editFormData, starRating: rating })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#5A4A3F] mb-2 flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-[#D4A574]" />
                    Today's Flavor <span className="text-xs font-normal text-[#8B7355]">/ 食べたもの・味の感想</span>
                  </label>
                  <textarea
                    value={editFormData.visitedMenu || ''}
                    onChange={(e) => setEditFormData({ ...editFormData, visitedMenu: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white resize-none"
                    placeholder="今日の一皿。味の感想やおすすめポイントを..."
                  />
                </div>
              </>
            )}
          </div>

          {/* 固定フッター（保存・キャンセルボタン） */}
          <div className="sticky bottom-0 p-4 bg-white/95 backdrop-blur-sm border-t border-[#E8E0D5] rounded-b-2xl z-10">
            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 bg-[#6B7F5A] hover:bg-[#5A6D4A] text-white font-semibold py-3 px-6 rounded-xl transition duration-200 shadow-md hover:shadow-lg"
              >
                保存
              </button>
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 bg-[#D4C4B0] hover:bg-[#C4B4A0] text-[#5A4A3F] font-semibold py-3 px-6 rounded-xl transition duration-200"
              >
                キャンセル
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}


// Homeコンポーネント: アプリケーションのメインコンポーネント
// export default: このコンポーネントを他のファイルからインポートできるようにする
export default function Home() {
  // ========== 状態管理（useState Hooks） ==========
  // useState: Reactのフックで、コンポーネント内で状態（データ）を管理します
  // [値, 更新関数] = useState(初期値) の形式で使用します
  
  // フォームデータの状態: 店舗登録フォームに入力される全ての情報を管理
  const [formData, setFormData] = useState<ShopFormData>({
    name: '',              // 店名（初期値: 空文字列）
    category: '',          // カテゴリー（初期値: 空文字列）
    description: '',       // 説明（初期値: 空文字列）
    soloRating: 0,         // ソロ快適度（初期値: 0）
    address: '',           // 住所（初期値: 空文字列）
    prefecture: '',        // 都道府県（初期値: 空文字列）
    cityArea: '',          // 市区町村（初期値: 空文字列）
    hasWifi: false,        // Wi-Fiの有無（初期値: false）
    hasPower: false,       // 電源の有無（初期値: false）
    url: '',               // GoogleマップURL（初期値: 空文字列）
    websiteUrl: '',        // 公式サイトURL（初期値: 空文字列）
    openingHours: '',      // 営業時間（初期値: 空文字列）
    personalNote: '',      // 個人的なメモ（初期値: 空文字列）
    lat: 0,                // 緯度（初期値: 0）
    lng: 0,                // 経度（初期値: 0）
    phoneNumber: '',       // 電話番号（初期値: 空文字列、現在は使用されていない）
    isVisited: false,      // 訪問済みフラグ（初期値: false）
    starRating: 0,         // 星評価（初期値: 0）
    visitedMenu: '',       // 訪問時に食べたメニュー（初期値: 空文字列）
  })
  
  // フォーム送信中の状態: 登録処理中かどうかを管理（ボタンの無効化などに使用）
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // 選択中の店舗ID: 現在選択されている（クリックされた）店舗のIDを管理（地図のピン表示などに使用）
  const [selectedShopId, setSelectedShopId] = useState<number | string | null>(null)
  
  // ハイライト中の店舗ID: 現在ハイライト（点滅）表示されている店舗のIDを管理（地図連動時に使用）
  const [highlightedId, setHighlightedId] = useState<number | string | null>(null)
  
  // 地図の中心に移動すべき店舗ID: 地図を特定の店舗にスクロールする際に使用
  const [centerToShopId, setCenterToShopId] = useState<number | string | null>(null)
  
  // 現在地: ユーザーの現在位置（緯度・経度）を管理（距離計算などに使用）
  const [currentLocation, setCurrentLocation] = useState<{ lat: number; lng: number } | null>(null)
  
  // 編集中の店舗ID: 現在編集中の店舗のIDを管理（編集モーダルの表示制御に使用）
  const [editingShopId, setEditingShopId] = useState<number | string | null>(null)
  
  // 編集フォームデータ: 編集モーダル内で編集されている店舗データを管理
  const [editFormData, setEditFormData] = useState<Partial<ShopCard>>({})
  
  // 店舗リスト: データベースから取得した全店舗データの配列を管理（画面に表示される店舗リスト）
  const [shops, setShops] = useState<ShopCard[]>([])
  
  // ローディング状態: データベースからデータを取得中かどうかを管理（ローディングスピナーの表示制御に使用）
  const [isLoading, setIsLoading] = useState(true) // 初期値はtrue（アプリ起動時に自動的にデータ取得を開始するため）
  
  // 店舗情報取得中の状態: GoogleマップAPIから店舗情報を取得中かどうかを管理
  const [isFetchingPlaceData, setIsFetchingPlaceData] = useState(false)
  
  // 店舗情報取得完了フラグ: 店舗情報の取得が完了した直後かどうかを管理（自動フォーカスのトリガーとして使用）
  const [hasJustFetched, setHasJustFetched] = useState(false)
  
  // 店舗情報取得エラー: 店舗情報取得時に発生したエラーメッセージを管理（フォームにエラーを表示するため）
  const [placeDataError, setPlaceDataError] = useState<string | null>(null)
  
  // 詳細表示の開閉状態: フォーム内の詳細セクション（スマート・サマリー）が開いているかどうかを管理
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)
  
  // 削除対象の店舗ID: 削除確認ダイアログに表示する店舗のIDを管理
  const [deletingShopId, setDeletingShopId] = useState<number | string | null>(null)
  
  // 削除確認ダイアログの表示状態: 削除確認ダイアログが開いているかどうかを管理
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  
  // 削除対象の店舗情報: 削除確認ダイアログに表示する店舗のIDと名前を管理
  const [shopToDelete, setShopToDelete] = useState<{ id: number | string; name: string } | null>(null)
  
  // トースト通知の状態: 成功・エラー・警告などの通知メッセージを管理
  const [alertToast, setAlertToast] = useState<{
    isOpen: boolean      // トーストを表示するかどうか
    type: AlertType      // トーストの種類（'success', 'error', 'warning', 'info'）
    title: string        // トーストのタイトル
    message?: string     // トーストの詳細メッセージ（オプション）
  }>({
    isOpen: false,       // 初期状態では非表示
    type: 'info',        // デフォルトタイプは'info'
    title: '',           // 初期タイトルは空
  })
  
  // 選択中のカテゴリーフィルター: 現在フィルタリングされているカテゴリーを管理（例: 'cafe', 'noodles'）
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string | null>(null) // nullの場合は全カテゴリー表示
  
  // 検索クエリ: 店舗リストを検索するためのキーワードを管理
  const [searchQuery, setSearchQuery] = useState<string>('') // 初期値は空文字列
  
  // クリップボードから取得したURL: クリップボードにURLが含まれている場合、そのURLを一時的に保存
  const [clipboardUrl, setClipboardUrl] = useState<string | null>(null) // nullの場合はURLなし

  // URLがGoogleマップ関連かどうかを判定する関数
  // フロントエンドでは一切弾かず、API側に渡して解析させる
  // 「httpを含むかどうか」だけの極めてシンプルな判定
  const isValidGoogleMapsUrl = (url: string): boolean => {
    if (!url || typeof url !== 'string') return false
    
    const urlTrimmed = url.trim().toLowerCase()
    
    // httpを含むかどうかだけをチェック（極めてシンプル）
    return urlTrimmed.includes('http')
  }

  // 文字列からURLを抽出する関数
  const extractUrlFromText = (text: string): string | null => {
    if (!text || typeof text !== 'string') return null
    
    // http://またはhttps://で始まるURLを抽出
    const urlPattern = /https?:\/\/[^\s]+/gi
    const matches = text.match(urlPattern)
    
    if (matches && matches.length > 0) {
      // 最初に見つかったURLを返す
      return matches[0].trim()
    }
    
    // URLパターンが見つからない場合、Googleマップ関連の文字列を含むかチェック
    if (isValidGoogleMapsUrl(text)) {
      return text.trim()
    }
    
    return null
  }
  // ソート順: 店舗リストの並び順を管理
  // 'newest': 登録が新しい順、'distance': 距離が近い順、'category': カテゴリー順、'soloRating': ソロ快適度順、'starRating': 星評価順
  const [sortBy, setSortBy] = useState<'newest' | 'distance' | 'category' | 'soloRating' | 'starRating'>('newest')
  
  // 訪問状態フィルター: 店舗リストの訪問状態によるフィルタリングを管理
  // 'all': 全て表示、'wish': 未訪問のみ、'tasted': 訪問済みのみ
  const [visitFilter, setVisitFilter] = useState<'all' | 'wish' | 'tasted'>('all')
  
  // ========== DOM参照（useRef Hooks） ==========
  // useRef: DOM要素への直接的な参照を保持するためのフック
  // .currentプロパティでDOM要素にアクセスできます（例: ref.current?.focus()）
  
  // 地図セクションの参照: 地図セクションのDOM要素を参照（スクロール操作などに使用）
  const mapSectionRef = useRef<HTMLDivElement>(null)
  
  // Discovery Memo（personalNote）テキストエリアの参照: 自動フォーカスなどに使用
  const personalNoteTextareaRef = useRef<HTMLTextAreaElement>(null)
  
  // 店名入力欄の参照: バリデーションエラー時にフォーカスを当てるために使用
  const nameInputRef = useRef<HTMLInputElement>(null)
  
  // URL入力欄の参照: クリップボード貼り付け時のフォーカス操作に使用
  const urlInputRef = useRef<HTMLInputElement>(null)
  
  // フローティングアクションボタン（FAB）の表示状態: ページトップに戻るボタンの表示制御
  const [showFAB, setShowFAB] = useState(false)
  
  // 全店舗表示フラグ: 「もっと見る」ボタンで全店舗を表示するかどうかを管理
  const [showAllShops, setShowAllShops] = useState(false)
  
  // モーダルで表示中の店舗ID: 詳細モーダルで表示されている店舗のIDを管理
  const [modalShopId, setModalShopId] = useState<number | string | null>(null)

  // 距離を計算する関数（2点間の距離をkmで返す）
  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371 // 地球の半径（km）
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLng = ((lng2 - lng1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  // カテゴリーフィルタリング → 訪問状態フィルター → 検索 → ソート
  const displayedShops = useMemo(() => {
    let result = [...shops]

    // 1. カテゴリーフィルタリング
    if (selectedCategoryFilter) {
      result = result.filter((shop) => {
        // 旧カテゴリー名との互換性を保つ
        const categoryMap: Record<string, string> = {
          'Cafe & Sweets': 'cafe',
          'Noodles': 'noodles',
          'Dining & Teishoku': 'dining',
          'Night & Bar': 'night',
          'Other Flavors': 'others',
          'その他': 'others',
        }
        const normalizedCategory = categoryMap[shop.category] || shop.category
        return normalizedCategory === selectedCategoryFilter
      })
    }

    // 2. 訪問状態フィルタリング
    if (visitFilter === 'wish') {
      result = result.filter((shop) => !shop.isVisited)
    } else if (visitFilter === 'tasted') {
      result = result.filter((shop) => shop.isVisited)
    }

    // 3. 検索キーワードでフィルタリング
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      result = result.filter((shop) => {
        const name = (shop.name || '').toLowerCase()
        const description = (shop.description || '').toLowerCase()
        const personalNote = (shop.personalNote || '').toLowerCase()
        return name.includes(query) || description.includes(query) || personalNote.includes(query)
      })
    }

    // 3. ソート
    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          // 登録が新しい順（created_at または id で判定）
          if (a.created_at && b.created_at) {
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          }
          // created_atがない場合はidで判定（大きい方が新しい）
          return Number(b.id) - Number(a.id)
        
        case 'distance':
          // 近い順（現在地がある場合のみ）
          if (currentLocation) {
            const distanceA = calculateDistance(
              currentLocation.lat,
              currentLocation.lng,
              a.lat,
              a.lng
            )
            const distanceB = calculateDistance(
              currentLocation.lat,
              currentLocation.lng,
              b.lat,
              b.lng
            )
            return distanceA - distanceB
          }
          // 現在地がない場合は登録順にフォールバック
          if (a.created_at && b.created_at) {
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          }
          return Number(b.id) - Number(a.id)
        
        case 'category':
          // カテゴリー順（アルファベット順）
          const categoryMap: Record<string, string> = {
            'Cafe & Sweets': 'cafe',
            'Noodles': 'noodles',
            'Dining & Teishoku': 'dining',
            'Night & Bar': 'night',
            'Other Flavors': 'others',
            'その他': 'others',
          }
          const categoryA = categoryMap[a.category] || a.category
          const categoryB = categoryMap[b.category] || b.category
          return categoryA.localeCompare(categoryB)
        
        case 'soloRating':
          // おひとり様快適度順（高い順）
          return b.soloRating - a.soloRating
        
        case 'starRating':
          // 星評価順（高い順）
          return (b.starRating || 0) - (a.starRating || 0)
        
        default:
          return 0
      }
    })

    return result
  }, [shops, selectedCategoryFilter, visitFilter, searchQuery, sortBy, currentLocation])

  // 後方互換性のため、filteredShopsも保持（既存のコードで使用されている可能性があるため）
  const filteredShops = displayedShops

  // Supabase（データベース）から店舗データを取得する関数
  // async関数: 非同期処理（データベースへのアクセス）を含むため、async/awaitを使用
  // この関数は、アプリ起動時や店舗登録・更新・削除後に呼び出されます
  const fetchShops = async () => {
    // Supabaseの接続情報が無い（またはビルド環境に注入されていない）場合は、
    // 後続の通信が TypeError: Failed to fetch になりやすいので早期returnする
    if (!isSupabaseConfigured) {
      console.error('Supabase is not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.')
      setShops([])
      setAlertToast({
        isOpen: true,
        type: 'error',
        title: 'DBに接続できません',
        message: 'Supabaseの環境変数（NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY）を設定してください',
      })
      return
    }
    // ローディング状態を true に設定（ローディングスピナーを表示するため）
    setIsLoading(true)
    
    // try-catch-finally文: エラーハンドリング
    try {
      // Supabaseから全ての店舗データを取得
      // supabase.from('cafes'): 'cafes'テーブルを指定
      // .select('*'): 全てのカラム（列）を取得
      // await: 非同期処理が完了するまで待つ
      // { data, error }: レスポンスからdataとerrorプロパティを分割代入で取得
      const { data, error } = await supabase.from('cafes').select('*')

      // エラーが発生した場合の処理
      if (error) {
        // エラー内容をコンソールに出力（開発時のデバッグ用）
        console.error('Supabaseデータ取得エラー:', error)
        // ローディング状態を false に戻す
        setIsLoading(false)
        // 関数を終了（以下の処理は実行されない）
        return
      }

      // データが正常に取得できた場合の処理
      if (data) {
        // データ変換: データベースのsnake_case形式 → JavaScriptのcamelCase形式
        // map関数: 配列の各要素を変換して新しい配列を作成
        // item: データベースから取得した1件の店舗データ（snake_case形式）
        const mappedShops: ShopCard[] = data.map((item: any) => {
          // DBスキーマ差異へのフォールバック
          // - 旧: website_url に GoogleMap URL を保存していた
          // - 新: url に GoogleMap URL、website_url に公式サイトURL を保存する想定
          const googleMapsUrl = (item.url ?? item.website_url ?? '') as string
          const officialWebsiteUrl = (item.url ? item.website_url : undefined) as (string | undefined)

          return ({
          id: item.id,                                    // ID（そのまま）
          name: item.name || '',                          // 店名（nullの場合は空文字列に変換）
          description: item.description || '',            // 説明（nullの場合は空文字列に変換）
          category: item.category || '',                  // カテゴリー（nullの場合は空文字列に変換）
          lat: item.lat || 0,                             // 緯度（nullの場合は0に変換）
          lng: item.lng || 0,                             // 経度（nullの場合は0に変換）
          url: googleMapsUrl,                             // GoogleマップURL（url優先、なければwebsite_urlをフォールバック）
          soloRating: item.solo_rating ?? 0,              // ソロ快適度（snake_case → camelCase、null/undefinedの場合は0、??演算子はnullish coalescing）
          address: item.address || undefined,             // 住所（nullの場合はundefinedに変換）
          personalNote: item.personal_note || undefined,  // 個人的なメモ（snake_case → camelCase、nullの場合はundefined）
          openingHours: item.opening_hours || undefined,  // 営業時間（snake_case → camelCase、nullの場合はundefined）
          created_at: item.created_at || undefined,       // 登録日時（nullの場合はundefined）
          isVisited: item.is_visited || false,            // 訪問済みフラグ（snake_case → camelCase、nullの場合はfalse）
          starRating: item.star_rating || 0,              // 星評価（snake_case → camelCase、nullの場合は0）
          visitedMenu: item.visited_menu || undefined,    // 訪問時に食べたメニュー（snake_case → camelCase、nullの場合はundefined）
          hasWifi: item.has_wifi || false,                // Wi-Fiの有無（snake_case → camelCase、nullの場合はfalse）
          hasPower: item.has_power || false,              // 電源の有無（snake_case → camelCase、nullの場合はfalse）
          snsUrl: item.sns_url || undefined,              // SNSのリンク（snake_case → camelCase、nullの場合はundefined）
          websiteUrl: officialWebsiteUrl,                 // 公式サイトURL（新スキーマ時のみwebsite_urlを公式サイトとして扱う）
        })
        })
        // 変換したデータを状態に保存（これにより、画面に店舗リストが表示されます）
        setShops(mappedShops)
      } else {
        // データが取得できなかった場合（dataがnullまたはundefined）、空の配列を設定
        setShops([])
      }
    } catch (error) {
      // 予期しないエラー（ネットワークエラー、構文エラーなど）が発生した場合の処理
      console.error('Supabaseデータ取得中にエラーが発生しました:', error)
      // エラー時は空の配列を設定（アプリがクラッシュしないようにする）
      setShops([])
    } finally {
      // 成功・失敗に関わらず、必ず実行される処理
      // ローディング状態を false に戻す（ローディングスピナーを非表示にするため）
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchShops()
  }, [])

  // 他のアプリから共有されたURLを受け取る
  useEffect(() => {
    if (typeof window === 'undefined') return

    const searchParams = new URLSearchParams(window.location.search)
    const sharedText = searchParams.get('text')
    const sharedUrl = searchParams.get('url')

    // textパラメータからURLを抽出（Googleマップから共有された場合、text内にURLが含まれることが多い）
    let extractedUrl: string | null = null
    
    if (sharedUrl) {
      // urlパラメータが直接指定されている場合
      extractedUrl = sharedUrl
    } else if (sharedText) {
      // textパラメータからURLを抽出
      extractedUrl = extractUrlFromText(sharedText)
    }

    if (extractedUrl && isValidGoogleMapsUrl(extractedUrl)) {
      // フォームにURLをセット
      setFormData((prev) => ({
        ...prev,
        url: extractedUrl!,
      }))
      
      // 自動的に店舗情報を取得
      fetchPlaceDataFromUrl(extractedUrl)
      
      // URLからクエリパラメータを削除（クリーンアップ）
      const newUrl = window.location.pathname
      window.history.replaceState({}, '', newUrl)
    }
  }, [])

  // クリップボードからURLを読み取る関数
  const checkClipboardForUrl = async () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return

    try {
      const text = await navigator.clipboard.readText()
      const extractedUrl = extractUrlFromText(text)
      
      if (extractedUrl && isValidGoogleMapsUrl(extractedUrl)) {
        setClipboardUrl(extractedUrl)
      } else {
        setClipboardUrl(null)
      }
    } catch (error) {
      // クリップボードへのアクセスが拒否された場合など
      setClipboardUrl(null)
    }
  }

  // アプリ起動時またはフォーカス時にクリップボードを確認
  useEffect(() => {
    if (typeof window === 'undefined') return

    // 初回チェック
    checkClipboardForUrl()

    // ウィンドウフォーカス時に再チェック
    const handleFocus = () => {
      checkClipboardForUrl()
    }

    window.addEventListener('focus', handleFocus)
    return () => {
      window.removeEventListener('focus', handleFocus)
    }
  }, [])

  // GoogleマップのURLから店舗情報を取得する関数（API Route経由）
  // async関数: 非同期処理（API呼び出し）を含むため、async/awaitを使用
  // url: string - GoogleマップのURL
  // この関数は、ユーザーがURLを入力したときや、他のアプリから共有されたURLを受け取ったときに呼び出されます
  const fetchPlaceDataFromUrl = async (url: string) => {
    // URLバリデーション：基本的なチェック（空でないか、文字列かどうか）
    if (!url || typeof url !== 'string' || !url.trim()) {
      // エラーメッセージを設定（フォームに表示される）
      setPlaceDataError('URLを入力してください。')
      // 関数を終了（以下の処理は実行されない）
      return
    }

    // URLバリデーション：httpを含むかどうかをチェック（極めてシンプルな判定）
    // 詳細なバリデーションはAPI側で行う
    if (!isValidGoogleMapsUrl(url.trim())) {
      // エラーメッセージを設定
      setPlaceDataError('有効なURLを入力してください。')
      // 関数を終了
      return
    }

    // 取得中の状態を true に設定（ローディングスピナーを表示するため）
    setIsFetchingPlaceData(true)
    // エラーメッセージをクリア（前回のエラーを消去）
    setPlaceDataError(null)

    // try-catch文: エラーハンドリング
    try {
      // Next.jsのAPI Route（/api/fetch-place-data）を呼び出し
      // fetch: ブラウザの標準APIでHTTPリクエストを送信
      const response = await fetch('/api/fetch-place-data', {
        method: 'POST',                                    // POSTメソッド（データを送信するため）
        headers: {
          'Content-Type': 'application/json',             // 送信データの形式をJSONとして指定
        },
        body: JSON.stringify({ url: url.trim() }),       // リクエストボディにURLを含める（JSON形式に変換）
      })

      // レスポンスをJSON形式で解析
      // await: 非同期処理が完了するまで待つ
      const data = await response.json()

      // レスポンスがエラー（HTTPステータスコードが200-299以外）の場合の処理
      if (!response.ok) {
        // エラーメッセージを組み立て
        // data.detailsがある場合は詳細メッセージも含める
        const errorMessage = data.details 
          ? `${data.error || '店舗情報の取得に失敗しました。'}: ${data.details}`
          : data.error || '店舗情報の取得に失敗しました。'
        // エラーメッセージを設定（フォームに表示される）
        setPlaceDataError(errorMessage)
        // 取得中の状態を false に戻す
        setIsFetchingPlaceData(false)
        // 関数を終了
        return
      }

      // 成功時: 取得したデータをフォームに自動入力
      // setFormDataの引数に関数を渡すことで、前の状態（prev）を参照できます
      // これにより、既に入力済みのフィールドを保持しつつ、新しいデータで上書きできます
      setFormData((prev) => ({
        ...prev,                          // 既存のフォームデータを展開（保持）
        name: data.name || prev.name,     // 店名（取得できた場合は使用、なければ既存の値を保持）
        address: data.address || prev.address,             // 住所（取得できた場合は使用、なければ既存の値を保持）
        prefecture: data.prefecture || prev.prefecture,     // 都道府県（取得できた場合は使用、なければ既存の値を保持）
        cityArea: data.cityArea || prev.cityArea,           // 市区町村（取得できた場合は使用、なければ既存の値を保持）
        lat: data.lat || prev.lat,                          // 緯度（取得できた場合は使用、なければ既存の値を保持）
        lng: data.lng || prev.lng,                          // 経度（取得できた場合は使用、なければ既存の値を保持）
        url: data.url || url,                               // GoogleマップURL（取得できた場合は使用、なければ元のURLを使用）
        websiteUrl: data.websiteUrl || prev.websiteUrl,     // 公式サイトURL（取得できた場合は使用、なければ既存の値を保持）
        phoneNumber: data.phoneNumber || prev.phoneNumber,  // 電話番号（取得できた場合は使用、なければ既存の値を保持）
        openingHours: data.openingHours || prev.openingHours, // 営業時間（取得できた場合は使用、なければ既存の値を保持）
      }))

      // 取得中の状態を false に戻す（ローディングスピナーを非表示にするため）
      setIsFetchingPlaceData(false)
      // 取得完了フラグを true に設定（useEffectで自動フォーカスのトリガーとして使用）
      setHasJustFetched(true)
    } catch (error) {
      // 予期しないエラー（ネットワークエラー、JSON解析エラーなど）が発生した場合の処理
      // エラー内容をコンソールに出力（開発時のデバッグ用）
      console.error('Error fetching place data:', error)
      // 取得中の状態を false に戻す
      setIsFetchingPlaceData(false)
      // エラーメッセージを設定（フォームに表示される）
      setPlaceDataError('店舗情報の取得中にエラーが発生しました。')
    }
  }

  // 店舗情報取得完了後にDiscovery Memoに自動フォーカス
  useEffect(() => {
    if (hasJustFetched) {
      // フォームデータが更新された後、少し遅延してフォーカスを当てる
      const timer = setTimeout(() => {
        personalNoteTextareaRef.current?.focus()
      }, 150)
      setHasJustFetched(false)
      return () => clearTimeout(timer)
    }
  }, [hasJustFetched])

  // フォームのバリデーション
  const isFormValid = (formData.name.trim() !== '' || formData.url.trim() !== '') && !isFetchingPlaceData

  // フォーム送信時の処理関数（店舗登録処理のメインロジック）
  // async関数: 非同期処理（データベースへの保存など）を含むため、async/awaitを使用
  // e: React.FormEvent - フォーム送信イベント
  const handleSubmit = async (e: React.FormEvent) => {
    // フォームのデフォルト動作（ページリロード）を防ぐ
    // これにより、SPA（Single Page Application）として動作し、ページがリロードされません
    e.preventDefault()
    
    // バリデーションチェック: 店名もURLも空の場合は警告を表示して処理を中断
    // trim(): 文字列の前後の空白を削除（スペースのみの入力も空とみなす）
    if (!formData.name.trim() && !formData.url.trim()) {
      // エラートースト通知を表示
      setAlertToast({
        isOpen: true,                                    // トーストを表示する
        type: 'error',                                  // エラータイプ（赤色で表示）
        title: '情報が不足しています',                  // エラーのタイトル
        message: '店名かURLのどちらか一方を必ず教えてください', // エラーの詳細メッセージ
      })
      // 店名入力欄にフォーカスを当てて、ユーザーに再入力を促す
      nameInputRef.current?.focus()
      // 関数を終了（以下の処理は実行されない）
      return
    }
    
    // 送信中の状態を true に設定（ボタンを無効化し、「登録中...」と表示するため）
    setIsSubmitting(true)

    // try-catch-finally文: エラーハンドリングを行う
    // エラーが発生してもアプリがクラッシュしないようにする
    try {
      if (!isSupabaseConfigured) {
        setAlertToast({
          isOpen: true,
          type: 'error',
          title: 'DBに接続できません',
          message: 'Supabaseの環境変数（NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY）を設定してください',
        })
        return
      }
      // データ変換: JavaScriptのcamelCase形式 → データベースのsnake_case形式
      // データベースのカラム名は通常スネークケース（アンダースコア区切り）を使用するため
      // 新スキーマ想定: url=GoogleMap、website_url=公式サイト
      const supabaseDataV2 = {
        name: formData.name,                           // 店名（そのまま）
        category: formData.category || 'others',       // カテゴリー（未選択の場合は'others'をデフォルト値として使用）
        description: formData.description,             // 説明（そのまま）
        solo_rating: formData.soloRating,              // ソロ快適度（camelCase → snake_case）
        address: formData.address || null,             // 住所（空文字列の場合はnullに変換）
        prefecture: formData.prefecture || null,       // 都道府県（空文字列の場合はnullに変換）
        city_area: formData.cityArea || null,          // 市区町村（camelCase → snake_case、空文字列の場合はnull）
        has_wifi: formData.hasWifi,                    // Wi-Fiの有無（camelCase → snake_case）
        has_power: formData.hasPower,                  // 電源の有無（camelCase → snake_case）
        url: formData.url || null,                     // GoogleマップのURL（空文字列の場合はnull）
        website_url: formData.websiteUrl || null,      // 公式サイトURL（camelCase → snake_case、空文字列の場合はnull）
        opening_hours: formData.openingHours || null,  // 営業時間（camelCase → snake_case、空文字列の場合はnull）
        personal_note: formData.personalNote || null,  // 個人的なメモ（camelCase → snake_case、空文字列の場合はnull）
        lat: formData.lat || null,                     // 緯度（0の場合はnullに変換）
        lng: formData.lng || null,                     // 経度（0の場合はnullに変換）
        is_visited: formData.isVisited || false,       // 訪問済みフラグ（camelCase → snake_case、デフォルト: false）
        star_rating: formData.isVisited ? (formData.starRating || 0) : 0, // 星評価（訪問済みの場合のみ値を設定、未訪問の場合は0）
        visited_menu: formData.isVisited ? (formData.visitedMenu || null) : null, // 訪問時に食べたメニュー（訪問済みの場合のみ、空文字列の場合はnull）
        sns_url: formData.snsUrl || null,              // SNSのリンク（camelCase → snake_case、空文字列の場合はnull）
        // phone_numberカラムが存在しない場合はコメントアウト
        // phone_number: formData.phoneNumber || null,  // 電話番号（現在は使用されていないためコメントアウト）
      }
      // 旧スキーマ想定: website_url=GoogleMap（公式サイトは保存しない）
      const supabaseDataLegacy: any = {
        ...supabaseDataV2,
        website_url: formData.url || null,
      }
      delete supabaseDataLegacy.url

      // Supabaseにデータを保存
      // supabase.from('cafes'): 'cafes'テーブルを指定
      // .insert([supabaseData]): 1件のデータを挿入（配列形式で渡す）
      // await: 非同期処理が完了するまで待つ
      // { error }: レスポンスからerrorプロパティを分割代入で取得
      // まず新スキーマでinsertを試行し、失敗したら旧スキーマにフォールバック
      let { error } = await supabase.from('cafes').insert([supabaseDataV2])
      if (error) {
        const msg = (error.message || '').toLowerCase()
        const looksLikeMissingColumn =
          msg.includes('could not find') ||
          msg.includes('schema cache') ||
          msg.includes('column') ||
          msg.includes('unknown')

        if (looksLikeMissingColumn) {
          console.warn('Insert failed; retrying with legacy schema mapping:', error)
          ;({ error } = await supabase.from('cafes').insert([supabaseDataLegacy]))
        }
      }

      // エラーが発生した場合の処理
      if (error) {
        // エラー内容をコンソールに出力（開発時のデバッグ用）
        console.error('Supabase保存エラー:', error)
        // エラートースト通知を表示
        setAlertToast({
          isOpen: true,                    // トーストを表示
          type: 'error',                  // エラータイプ
          title: '登録に失敗しました',    // エラーのタイトル
          message: error.message,         // Supabaseから返されたエラーメッセージを表示
        })
        // 送信中の状態を false に戻す（ボタンを再度有効化するため）
        setIsSubmitting(false)
        // 関数を終了（以下の処理は実行されない）
        return
      }

      // 成功時の処理: フォームをリセット（空の状態に戻す）
      // これにより、次の店舗をすぐに登録できるようになります
      setFormData({
        name: '',              // 店名を空に
        category: '',          // カテゴリーを空に
        description: '',       // 説明を空に
        soloRating: 0,         // ソロ快適度を0に
        address: '',           // 住所を空に
        prefecture: '',        // 都道府県を空に
        cityArea: '',          // 市区町村を空に
        hasWifi: false,        // Wi-Fiフラグをfalseに
        hasPower: false,       // 電源フラグをfalseに
        url: '',               // URLを空に
        websiteUrl: '',        // 公式サイトURLを空に
        openingHours: '',      // 営業時間を空に
        personalNote: '',      // メモを空に
        lat: 0,                // 緯度を0に
        lng: 0,                // 経度を0に
        phoneNumber: '',       // 電話番号を空に
        isVisited: false,      // 訪問済みフラグをfalseに
        starRating: 0,         // 星評価を0に
        visitedMenu: '',       // 訪問メニューを空に
        snsUrl: '',            // SNSリンクを空に
      })

      // 店舗リストを再取得して、最新のデータを画面に反映させる
      // これにより、今登録した店舗が即座にリストに表示されます
      await fetchShops()
      
      // 成功トースト通知を表示
      setAlertToast({
        isOpen: true,                    // トーストを表示
        type: 'success',                 // 成功タイプ（緑色で表示）
        title: '登録が完了しました',     // 成功のタイトル
      })
    } catch (error) {
      // 予期しないエラー（ネットワークエラー、構文エラーなど）が発生した場合の処理
      // tryブロック内で捕捉できなかったエラーをここでキャッチします
      console.error('登録中にエラーが発生しました:', error)
      // エラートースト通知を表示
      setAlertToast({
        isOpen: true,                          // トーストを表示
        type: 'error',                        // エラータイプ
        title: '登録中にエラーが発生しました', // エラーのタイトル
      })
    } finally {
      // 成功・失敗に関わらず、必ず実行される処理
      // 送信中の状態を false に戻す（ボタンを再度有効化するため）
      setIsSubmitting(false)
    }
  }

  const handleShopCardClick = (shopId: number | string) => {
    if (selectedShopId === shopId) {
      setSelectedShopId(null)
      setCenterToShopId(null)
    } else {
      setSelectedShopId(shopId)
      setCenterToShopId(shopId)
    }
  }

  // centerToShopIdが変更されたら地図セクションまでスムーズにスクロール
  useEffect(() => {
    if (centerToShopId && mapSectionRef.current) {
      // DOM更新を待つために少し遅延
      const timer = setTimeout(() => {
        if (mapSectionRef.current) {
          mapSectionRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          })
        }
      }, 150)
      return () => clearTimeout(timer)
    }
  }, [centerToShopId])

  // スクロール位置を監視してFABの表示/非表示を制御
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop
      setShowFAB(scrollY > 300)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    // 初回チェック
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('お使いのブラウザは位置情報をサポートしていません')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        }
        setCurrentLocation(location)
      },
      (error) => {
        console.error('位置情報の取得に失敗しました:', error)
        alert('位置情報の取得に失敗しました。位置情報の許可を確認してください。')
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    )
  }

  const handleEditClick = (shop: ShopCard, e: React.MouseEvent) => {
    e.stopPropagation()
    setEditingShopId(shop.id)
    setEditFormData({
      name: shop.name,
      address: shop.address || '',
      url: shop.url || '',
      personalNote: shop.personalNote || '',
      soloRating: shop.soloRating,
      category: shop.category || '',
      starRating: shop.starRating || 0,
      visitedMenu: shop.visitedMenu || '',
      snsUrl: shop.snsUrl || '',
    })
  }

  // 地図のピンをクリックした時に、リスト内の該当カードまでスクロールし、ハイライトを表示
  useEffect(() => {
    if (selectedShopId) {
      // DOM更新を待つために少し遅延
      const scrollTimer = setTimeout(() => {
        const element = document.getElementById(`shop-card-${selectedShopId}`)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 100)

      // ハイライトを設定
      setHighlightedId(selectedShopId)
      
      // 4秒後にハイライトをクリア
      const highlightTimer = setTimeout(() => {
        setHighlightedId(null)
      }, 4000)

      return () => {
        clearTimeout(scrollTimer)
        clearTimeout(highlightTimer)
      }
    }
  }, [selectedShopId])

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (editingShopId) {
      try {
        if (!isSupabaseConfigured) {
          setAlertToast({
            isOpen: true,
            type: 'error',
            title: 'DBに接続できません',
            message: 'Supabaseの環境変数（NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY）を設定してください',
          })
          return
        }
        // camelCase → snake_case にマッピング
        const updateData: any = {}
        if (editFormData.name !== undefined) updateData.name = editFormData.name
        if (editFormData.address !== undefined) updateData.address = editFormData.address
        // まず新スキーマ想定で url に保存。失敗したら旧スキーマ website_url にフォールバックする
        if (editFormData.url !== undefined) updateData.url = editFormData.url
        if (editFormData.personalNote !== undefined) updateData.personal_note = editFormData.personalNote
        if (editFormData.soloRating !== undefined) updateData.solo_rating = editFormData.soloRating
        if (editFormData.category !== undefined) updateData.category = editFormData.category || 'others'
        if (editFormData.hasWifi !== undefined) updateData.has_wifi = editFormData.hasWifi
        if (editFormData.hasPower !== undefined) updateData.has_power = editFormData.hasPower
        if (editFormData.starRating !== undefined) updateData.star_rating = editFormData.starRating
        if (editFormData.visitedMenu !== undefined) updateData.visited_menu = editFormData.visitedMenu || null
        if (editFormData.snsUrl !== undefined) updateData.sns_url = editFormData.snsUrl || null

        let { error } = await supabase
          .from('cafes')
          .update(updateData)
          .eq('id', editingShopId)

        // urlカラムがないDBの場合、website_urlへフォールバック
        if (error && editFormData.url !== undefined) {
          const msg = (error.message || '').toLowerCase()
          const looksLikeMissingColumn =
            msg.includes('could not find') ||
            msg.includes('schema cache') ||
            msg.includes('column') ||
            msg.includes('unknown')

          if (looksLikeMissingColumn) {
            console.warn('Update failed; retrying with legacy schema mapping:', error)
            const legacyUpdateData = { ...updateData }
            legacyUpdateData.website_url = editFormData.url
            delete legacyUpdateData.url

            ;({ error } = await supabase
              .from('cafes')
              .update(legacyUpdateData)
              .eq('id', editingShopId))
          }
        }

        if (error) {
          console.error('Supabase更新エラー:', error)
          setAlertToast({
            isOpen: true,
            type: 'error',
            title: '更新に失敗しました',
            message: error.message,
          })
          return
        }

        // ローカルstateも更新
        setShops((prevShops) =>
          prevShops.map((shop) =>
            shop.id === editingShopId
              ? { ...shop, ...editFormData }
              : shop
          )
        )
        setEditingShopId(null)
        setEditFormData({})
        setAlertToast({
          isOpen: true,
          type: 'success',
          title: '更新が完了しました',
        })
      } catch (error) {
        console.error('更新中にエラーが発生しました:', error)
        setAlertToast({
          isOpen: true,
          type: 'error',
          title: '更新中にエラーが発生しました',
        })
      }
    }
  }

  const handleCancelEdit = () => {
    setEditingShopId(null)
    setEditFormData({})
  }

  // 訪問状態をトグルする関数
  const handleToggleVisitStatus = async (shop: ShopCard, e: React.MouseEvent) => {
    e.stopPropagation()
    const newVisitStatus = !shop.isVisited

    try {
      if (!isSupabaseConfigured) {
        setAlertToast({
          isOpen: true,
          type: 'error',
          title: 'DBに接続できません',
          message: 'Supabaseの環境変数（NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY）を設定してください',
        })
        return
      }
      const updateData: any = { is_visited: newVisitStatus }
      
      // 未訪問に戻す場合は星評価とMenu Noteをリセット
      if (!newVisitStatus) {
        updateData.star_rating = 0
        updateData.visited_menu = null
      }

      const { error } = await supabase
        .from('cafes')
        .update(updateData)
        .eq('id', shop.id)

      if (error) {
        console.error('訪問状態の更新エラー:', error)
        setAlertToast({
          isOpen: true,
          type: 'error',
          title: '更新に失敗しました',
          message: error.message,
        })
        return
      }

      // 楽観的更新
      setShops((prevShops) =>
        prevShops.map((s) =>
          s.id === shop.id
            ? {
                ...s,
                isVisited: newVisitStatus,
                starRating: newVisitStatus ? s.starRating : 0,
                visitedMenu: newVisitStatus ? s.visitedMenu : undefined,
              }
            : s
        )
      )

      setAlertToast({
        isOpen: true,
        type: 'success',
        title: newVisitStatus ? '訪問済みにマークしました！' : 'Wishリストに戻しました',
      })
    } catch (error) {
      console.error('訪問状態の更新中にエラーが発生しました:', error)
      setAlertToast({
        isOpen: true,
        type: 'error',
        title: '更新に失敗しました',
        message: 'ネットワークエラーが発生しました',
      })
    }
  }

  const handleDeleteClick = (shopId: number | string, shopName: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setShopToDelete({ id: shopId, name: shopName })
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!shopToDelete) return

    const { id: shopId, name: shopName } = shopToDelete

    // 楽観的更新: 先にStateから削除
    const previousShops = [...shops]
    setShops((prevShops) => prevShops.filter((shop) => shop.id !== shopId))
    setDeletingShopId(shopId)
    setDeleteDialogOpen(false)

    try {
      if (!isSupabaseConfigured) {
        // エラー時はStateを元に戻す
        setShops(previousShops)
        setAlertToast({
          isOpen: true,
          type: 'error',
          title: 'DBに接続できません',
          message: 'Supabaseの環境変数（NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY）を設定してください',
        })
        return
      }
      // Supabaseから削除
      const { error } = await supabase
        .from('cafes')
        .delete()
        .eq('id', shopId)

      if (error) {
        console.error('Supabase削除エラー:', error)
        // エラー時はStateを元に戻す
        setShops(previousShops)
        setAlertToast({
          isOpen: true,
          type: 'error',
          title: '削除に失敗しました',
          message: error.message,
        })
        return
      }

      // 選択中の店舗が削除された場合は選択を解除
      if (selectedShopId === shopId) {
        setSelectedShopId(null)
        setCenterToShopId(null)
      }

      // 編集モード中だった場合は編集をキャンセル
      if (editingShopId === shopId) {
        setEditingShopId(null)
        setEditFormData({})
      }

      setAlertToast({
        isOpen: true,
        type: 'success',
        title: '削除が完了しました',
        message: `「${shopName}」を削除しました`,
      })
    } catch (error: any) {
      console.error('削除中にエラーが発生しました:', error)
      // エラー時はStateを元に戻す
      setShops(previousShops)
      setAlertToast({
        isOpen: true,
        type: 'error',
        title: '削除中にエラーが発生しました',
        message: 'もう一度お試しください',
      })
    } finally {
      setDeletingShopId(null)
      setShopToDelete(null)
    }
  }

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false)
    setShopToDelete(null)
  }

  // ページ最上部へスムーズスクロール
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // 地図セクションへスムーズスクロール
  const scrollToMap = () => {
    if (mapSectionRef.current) {
      mapSectionRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    }
  }

  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ''

  return (
    <LoadScript
      googleMapsApiKey={apiKey}
      libraries={['places']}
      onError={(error) => console.error('Error loading Google Maps API:', error)}
    >
      <div className="min-h-screen bg-[#FDFBF7] flex flex-col items-center justify-start pt-20 px-4">
      <div className="w-full max-w-4xl space-y-12">
        {/* タイトル */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-3 mb-3">
            <Utensils className="w-10 h-10 text-[#D4A574]" />
            <h1 className="text-5xl font-bold text-[#6B7F5A] drop-shadow-sm">
              Gourpin
            </h1>
          </div>
          <p className="text-[#8B7355] text-lg">
            自分だけの特別な一皿をストックする、プライベート・グルメガイド
          </p>
        </div>

        {/* Pin a New Spot フォーム */}
        <div className="bg-[#FEFCF9] border border-[#E8E0D5] rounded-2xl shadow-md p-8">
          <h2 className="text-2xl font-semibold text-[#5A4A3F] mb-6 flex items-center gap-2">
            <MapPin className="w-6 h-6 text-[#D4A574]" />
            Pin a New Spot / 新しいお店をピン留め
          </h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* GoogleマップURL入力（最上部） */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-[#5A4A3F] mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#D4A574]" />
                  GoogleマップのURL 📍
                </label>
                <div className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={formData.url}
                      onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                      onBlur={(e) => {
                        const url = e.target.value.trim()
                        if (url && url !== formData.url && isValidGoogleMapsUrl(url)) {
                          fetchPlaceDataFromUrl(url)
                        }
                      }}
                      placeholder="Googleマップのリンクをここに。コピーした内容をそのまま貼り付けてもOKです"
                      className="w-full sm:flex-1 px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white text-sm sm:text-base"
                      ref={urlInputRef}
                    />
                    <div className="flex gap-2">
                      {clipboardUrl && (
                        <Tooltip content="クリップボードからURLを読み込み" position="top">
                          <button
                            type="button"
                            onClick={() => {
                              setFormData((prev) => ({ ...prev, url: clipboardUrl }))
                              fetchPlaceDataFromUrl(clipboardUrl)
                              setClipboardUrl(null)
                            }}
                            className="w-full sm:w-auto px-4 py-3 bg-[#6B7F5A] hover:bg-[#5A6E4F] text-white font-semibold rounded-xl transition duration-200 shadow-md hover:shadow-lg text-sm sm:text-base whitespace-nowrap flex items-center gap-2"
                          >
                            <Copy className="w-4 h-4" />
                            貼り付け
                          </button>
                        </Tooltip>
                      )}
                      <Tooltip content="GoogleマップのURLから店舗情報を自動取得" position="top">
                        <button
                          type="button"
                          onClick={() => {
                            if (formData.url.trim()) {
                              fetchPlaceDataFromUrl(formData.url.trim())
                            }
                          }}
                          disabled={isFetchingPlaceData || !formData.url.trim()}
                          className="w-full sm:w-auto px-6 py-3 bg-[#D4A574] hover:bg-[#C49564] disabled:bg-[#A08E7A] disabled:cursor-not-allowed text-white font-semibold rounded-xl transition duration-200 shadow-md hover:shadow-lg text-sm sm:text-base whitespace-nowrap"
                        >
                          {isFetchingPlaceData ? '取得中...' : '情報取得'}
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  {/* クリップボードから貼り付けボタン（iOS対応・貼り付けフローの最適化） */}
                  {/* Geminiに従って手動で修正 */}
                  {/* 
                  <button
                    type="button"
                    onClick={() => {
                      // iOSのセキュリティを突破するため、一切の遅延や別関数の呼び出しを挟まずに readText() を実行
                      navigator.clipboard.readText()
                        .then((text) => {
                          // 読み取った後に extractUrlFromText でURLを抽出
                          const extractedUrl = extractUrlFromText(text)
                          
                          // httpを含む文字列であれば即座に formData.url を更新し、自動取得を開始
                          if (extractedUrl && isValidGoogleMapsUrl(extractedUrl)) {
                            setFormData((prev) => ({ ...prev, url: extractedUrl }))
                            fetchPlaceDataFromUrl(extractedUrl)
                          } else {
                            // URLが見つからない場合も、入力欄にフォーカスして手動ペーストを促す
                            urlInputRef.current?.focus()
                            setAlertToast({
                              isOpen: true,
                              type: 'info',
                              title: 'URLが見つかりません',
                              message: '入力欄を長押ししてペーストしてください',
                            })
                          }
                        })
                        .catch((error) => {
                          // 読み取りエラー（NotAllowedError等）が発生した場合
                          // 即座にURL入力欄にフォーカスし、iPhoneのキーボードと「ペースト」メニューがすぐに出る状態にする
                          urlInputRef.current?.focus()
                          // iOSでキーボードを確実に立ち上げるため、少し遅延して再度フォーカス
                          setTimeout(() => {
                            urlInputRef.current?.focus()
                          }, 100)
                          setAlertToast({
                            isOpen: true,
                            type: 'error',
                            title: 'ブラウザの制限で貼り付けできませんでした',
                            message: '入力欄を長押ししてペーストしてください',
                          })
                        })
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#6B7F5A] hover:bg-[#5A6E4F] text-white font-medium rounded-lg transition duration-200 shadow-sm hover:shadow-md text-sm"
                  >
                    <Copy className="w-4 h-4" />
                    <span>📋 コピーしたURLを貼り付ける</span>
                  </button>
                  */}
                  {/* 修正後のコード：app/page.tsx */}
                  <button
                    type="button"
                    onClick={() => {
                      // iOS対策：何よりも先に、一番最初に readText を呼ぶ
                      navigator.clipboard.readText()
                        .then((text) => {
                          const extractedUrl = extractUrlFromText(text)
                          if (extractedUrl) {
                            setFormData((prev) => ({ ...prev, url: extractedUrl }))
                            fetchPlaceDataFromUrl(extractedUrl)
                          } else {
                            // URLが見つからない場合は入力欄にフォーカスして長押しを促す
                            urlInputRef.current?.focus()
                            setAlertToast({
                              isOpen: true,
                              type: 'info',
                              title: 'URLが見つかりません',
                              message: '入力欄を長押ししてペーストしてください',
                            })
                          }
                        })
                        .catch(() => {
                          // 拒否された場合は即座に入力欄にフォーカス
                          urlInputRef.current?.focus()
                          setAlertToast({
                            isOpen: true,
                            type: 'info',
                            title: '貼り付けをタップしてください',
                            message: 'ブラウザの制限により、入力欄を一度タップして「ペースト」してください',
                          })
                        })
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#6B7F5A] hover:bg-[#5A6E4F] text-white font-medium rounded-lg transition duration-200 shadow-sm hover:shadow-md text-sm"
                  >
                    <Copy className="w-4 h-4" />
                    <span>📋 コピーしたURLを貼り付ける</span>
                  </button>
                </div>
                {isFetchingPlaceData && (
                  <div className="flex items-center gap-2 mt-2 text-[#6B7F5A]">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-xs">店舗情報を取得しています...</span>
                  </div>
                )}
                {placeDataError && (
                  <p className="text-xs text-red-600 mt-2">{placeDataError}</p>
                )}
                {formData.lat !== 0 && formData.lng !== 0 && !isFetchingPlaceData && (
                  <p className="text-xs text-[#6B7F5A] mt-2">
                    ✓ 店舗情報を取得しました
                  </p>
                )}
              </div>
            </div>

            {/* Discovery Memo（最優先表示） */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2 flex items-center gap-2">
                <Search className="w-5 h-5 text-[#6B7F5A]" />
                Discovery Memo <span className="text-sm font-normal text-[#8B7355]">/ きっかけ・評判</span>
              </h3>
              <div>
                <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                  メモ
                </label>
                <textarea
                  ref={personalNoteTextareaRef}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white resize-none"
                  placeholder="心惹かれた理由や、今の期待をそっと書き留めて..."
                />
              </div>
              {/* Suggested Tags */}
              {(() => {
                // 将来的にAIが抽出するキーワードの土台（現時点では簡単なキーワードマッチング）
                const menuKeywords = ['ラーメン', 'パスタ', 'カレー', 'ピザ', 'ハンバーガー', 'サンドイッチ', 'パンケーキ', 'ワッフル', 'ケーキ', 'ドーナツ', 'クッキー', 'チーズケーキ', 'タルト', 'プリン', 'アイス', 'コーヒー', '紅茶', 'ジュース', 'ビール', 'ワイン', '日本酒', '焼き鳥', '寿司', '天ぷら', 'うどん', 'そば', 'お好み焼き', 'たこ焼き', 'パフェ', 'モンブラン', 'チョコレート', 'マカロン']
                const descriptionText = formData.description || ''
                const foundKeywords = menuKeywords.filter(keyword => descriptionText.includes(keyword))
                
                if (foundKeywords.length === 0) return null
                
                return (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-[#8B7355]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span className="font-medium">Suggested Tags</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {foundKeywords.map((keyword, index) => (
                        <button
                          key={index}
                          type="button"
                          onClick={() => {
                            const currentMenu = formData.visitedMenu || ''
                            const newMenu = currentMenu 
                              ? (currentMenu.includes(keyword) ? currentMenu : `${currentMenu}、${keyword}`)
                              : keyword
                            setFormData({ ...formData, visitedMenu: newMenu })
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F5F0E8] border border-[#E8E0D5] rounded-full text-xs font-medium text-[#5A4A3F] hover:bg-[#E8E0D5] hover:border-[#D4C4B0] transition-colors cursor-pointer"
                        >
                          <span>{keyword}</span>
                          <span className="text-[#8B7355]">+</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })()}
              <div>
                <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                  SNSのURL
                </label>
                <input
                  type="url"
                  value={formData.snsUrl || ''}
                  onChange={(e) => setFormData({ ...formData, snsUrl: e.target.value })}
                  className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                  placeholder="きっかけになったSNSの投稿があればURLを"
                />
              </div>
            </div>

            {/* Category（折りたたみの外に移動） */}
            <div className="space-y-4">
              <CategorySelect
                value={formData.category}
                onChange={(value) => setFormData({ ...formData, category: value })}
                placeholder="カテゴリーを選択（未選択なら「その他」）"
                label="カテゴリー"
              />
            </div>

            {/* 設備（カフェ・その他・チェーン店のみ表示） */}
            {(formData.category === 'cafe' || formData.category === 'others' || formData.category === 'chain') && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                  Facilities
                </h3>
                <div className="space-y-2">
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasWifi}
                      onChange={(e) => setFormData({ ...formData, hasWifi: e.target.checked })}
                      className="w-5 h-5 text-[#6B7F5A] border-[#D4C4B0] rounded focus:ring-[#6B7F5A]"
                    />
                    <span className="ml-2 text-[#5A4A3F]">Wi-Fiあり</span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.hasPower}
                      onChange={(e) => setFormData({ ...formData, hasPower: e.target.checked })}
                      className="w-5 h-5 text-[#6B7F5A] border-[#D4C4B0] rounded focus:ring-[#6B7F5A]"
                    />
                    <span className="ml-2 text-[#5A4A3F]">コンセントあり</span>
                  </label>
                </div>
              </div>
            )}

            {/* Solo Friendly */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                Solo Friendly <span className="text-sm font-normal text-[#8B7355]">(おひとり様快適度)</span>
              </h3>
              <div>
                <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                  評価
                </label>
                <select
                  value={formData.soloRating}
                  onChange={(e) => setFormData({ ...formData, soloRating: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white"
                >
                  <option value={0}>未設定（検討中）</option>
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <option key={rating} value={rating}>
                      {getSoloTitle(rating)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 訪問済みチェック */}
            <div className="space-y-4">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isVisited || false}
                  onChange={(e) => setFormData({ ...formData, isVisited: e.target.checked })}
                  className="w-5 h-5 text-[#D4A574] border-[#D4C4B0] rounded focus:ring-[#D4A574]"
                />
                <span className="ml-2 text-[#5A4A3F] flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-[#D4A574]" />
                  すでに行ったことがある
                </span>
              </label>
            </div>

            {/* 訪問済み時の追加情報 */}
            {formData.isVisited && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                  Tasted Details
                </h3>
                <div>
                  <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                    星評価 <span className="text-red-500">*</span>
                  </label>
                  <StarRating
                    rating={formData.starRating || 0}
                    onRatingChange={(rating) => setFormData({ ...formData, starRating: rating })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#5A4A3F] mb-2 flex items-center gap-2">
                    <Coffee className="w-4 h-4 text-[#D4A574]" />
                    Experience Note <span className="text-xs font-normal text-[#8B7355]">/ お店の雰囲気・体験</span>
                  </label>
                  <textarea
                    value={formData.personalNote || ''}
                    onChange={(e) => setFormData({ ...formData, personalNote: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white resize-none"
                    placeholder="店内の雰囲気や、一人の居心地はどうだった？"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-[#5A4A3F] mb-2 flex items-center gap-2">
                    <Utensils className="w-4 h-4 text-[#D4A574]" />
                    Today's Flavor <span className="text-xs font-normal text-[#8B7355]">/ 食べたもの・味の感想</span>
                  </label>
                  <textarea
                    value={formData.visitedMenu || ''}
                    onChange={(e) => setFormData({ ...formData, visitedMenu: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white resize-none"
                    placeholder="今日の一皿。味の感想やおすすめポイントを..."
                  />
                </div>
              </div>
            )}

            {/* スマート・サマリー（折りたたみセクション） */}
            <details 
              className="space-y-4 list-none [&::-webkit-details-marker]:hidden"
              open={isDetailsOpen}
              onToggle={(e) => setIsDetailsOpen(e.currentTarget.open)}
            >
              <summary className="cursor-pointer bg-[#F5F0E8] border border-[#E8E0D5] rounded-xl p-4 hover:bg-[#F0EAE0] transition-colors">
                {(() => {
                  // URL入力前の状態チェック
                  const hasUrlData = formData.url && (formData.address || formData.prefecture || formData.cityArea || formData.openingHours)
                  
                  if (!hasUrlData) {
                    return (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-[#8B7355]">
                          URLを入力すると、住所や営業時間を自動でセットします
                        </span>
                        <div className="flex items-center gap-2 text-[#6B7F5A] text-sm">
                          <span>詳細を編集</span>
                          {isDetailsOpen ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </div>
                      </div>
                    )
                  }

                  // 住所サマリー（市区町村まで）
                  const addressParts = []
                  if (formData.prefecture) addressParts.push(formData.prefecture)
                  if (formData.cityArea) addressParts.push(formData.cityArea)
                  const addressSummary = addressParts.length > 0 ? addressParts.join('') : '住所未入力'

                  // 営業状態
                  const shopStatus = formData.openingHours ? getShopStatus(formData.openingHours) : null
                  const statusText = shopStatus === 'open' ? 'Open' : shopStatus === 'closed' ? 'Close' : '営業時間未入力'

                  // 設備情報
                  const facilitiesList = []
                  if (formData.hasWifi) facilitiesList.push('Wi-Fi')
                  if (formData.hasPower) facilitiesList.push('電源')
                  const facilitiesText = facilitiesList.length > 0 ? facilitiesList.join('・') : '設備未設定'

                  return (
                    <div className="space-y-3">
                      {/* ヘッダーラベル */}
                      <div className="text-xs font-semibold text-[#6B7F5A] flex items-center gap-1">
                        ✨ Googleから自動取得した情報
                      </div>
                      
                      {/* チップ表示 */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* 地点チップ */}
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full border border-[#E8E0D5] text-xs font-medium text-[#5A4A3F]">
                          <MapPin className="w-3.5 h-3.5 text-[#6B7F5A]" />
                          {addressSummary}
                        </span>

                        {/* 営業チップ */}
                        {formData.openingHours && (
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full border text-xs font-medium ${
                            shopStatus === 'open' 
                              ? 'border-[#0D9488] text-[#0D9488]' 
                              : 'border-[#8B7355] text-[#8B7355]'
                          }`}>
                            <Clock className="w-3.5 h-3.5" />
                            {statusText}
                          </span>
                        )}

                        {/* 設備チップ */}
                        {(formData.hasWifi || formData.hasPower) && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white rounded-full border border-[#E8E0D5] text-xs font-medium text-[#5A4A3F]">
                            <Zap className="w-3.5 h-3.5 text-[#D4A574]" />
                            {facilitiesText}
                          </span>
                        )}
                      </div>

                      {/* 右側のガイド */}
                      <div className="flex items-center justify-end gap-2 text-[#6B7F5A] text-sm">
                        <span>詳細を編集</span>
                        {isDetailsOpen ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </div>
                    </div>
                  )
                })()}
              </summary>
              
              <div className="mt-4 space-y-6 pl-2">
                {/* Store Name */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                    Store Name
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2 flex items-center gap-2">
                      <Link className="w-4 h-4 text-[#D4A574]" />
                      店名 🔗
                    </label>
                    <p className="text-xs text-[#8B7355] mb-2">🔗店名 か 📍URL、どちらか片方があればピン留めできます</p>
                    <input
                      ref={nameInputRef}
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                      placeholder="店名が自動入力されます"
                    />
                  </div>
                </div>

                {/* 位置情報 */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                    Location
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                      都道府県
                    </label>
                    <input
                      type="text"
                      value={formData.prefecture}
                      onChange={(e) => setFormData({ ...formData, prefecture: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                      placeholder="例: 東京都"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                      地域
                    </label>
                    <input
                      type="text"
                      value={formData.cityArea}
                      onChange={(e) => setFormData({ ...formData, cityArea: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                      placeholder="例: 渋谷区"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                      詳細住所
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                      placeholder="例: 東京都渋谷区..."
                    />
                  </div>
                </div>

                {/* リンク・その他 */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-[#6B7F5A] border-b border-[#E8E0D5] pb-2">
                    Links & More
                  </h3>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                      公式サイト/食べログ等
                    </label>
                    <input
                      type="url"
                      value={formData.websiteUrl}
                      onChange={(e) => setFormData({ ...formData, websiteUrl: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                      placeholder="https://..."
                    />
                    {formData.websiteUrl && (
                      <p className="text-xs text-[#6B7F5A] mt-2">
                        ✓ 公式サイトURLが自動入力されました
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                      営業時間
                    </label>
                    <textarea
                      value={formData.openingHours}
                      onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                      rows={7}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white resize-none"
                      placeholder="例: 月曜日: 11:00 – 22:00&#10;火曜日: 11:00 – 22:00&#10;..."
                    />
                    {formData.openingHours && (
                      <p className="text-xs text-[#6B7F5A] mt-2">
                        ✓ 営業時間が自動入力されました
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#5A4A3F] mb-2">
                      電話番号
                    </label>
                    <input
                      type="tel"
                      value={formData.phoneNumber || ''}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      className="w-full px-4 py-3 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                      placeholder="例: 092-123-4567"
                    />
                    {formData.phoneNumber && (
                      <p className="text-xs text-[#6B7F5A] mt-2">
                        ✓ 電話番号が自動入力されました
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </details>

            <div className="flex items-end gap-3">
              <div className="flex-1"></div>
              <Tooltip content={isSubmitting ? '登録中...' : '店舗情報を地図に登録'} position="top">
                <button
                  type="submit"
                  disabled={isFetchingPlaceData || isSubmitting}
                  className="bg-[#D4A574] hover:bg-[#C49564] disabled:bg-[#A08E7A] disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl transition duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 disabled:transform-none flex items-center justify-center gap-2 opacity-100"
                >
                  <MapPin className="w-5 h-5" />
                  {isSubmitting ? '登録中...' : 'Pin to My Map'}
                </button>
              </Tooltip>
            </div>
          </form>
        </div>

        {/* Google Maps */}
        <div ref={mapSectionRef} className="space-y-6">
          <h2 className="text-3xl font-bold text-[#6B7F5A] text-center drop-shadow-sm">
            地図で見る
          </h2>
          <div className="bg-[#FEFCF9] border border-[#E8E0D5] rounded-2xl shadow-md p-6 relative">
            <div className="relative w-full" style={{ minHeight: '384px' }}>
              <Map
                shops={displayedShops.map((shop) => ({
                  id: shop.id,
                  name: shop.name,
                  lat: shop.lat,
                  lng: shop.lng,
                  description: shop.description,
                  category: shop.category,
                  personalNote: shop.personalNote,
                  isVisited: shop.isVisited,
                  starRating: shop.starRating,
                  visitedMenu: shop.visitedMenu,
                  soloRating: shop.soloRating,
                  openingHours: shop.openingHours,
                }))}
                selectedShopId={selectedShopId}
                onMarkerClick={setSelectedShopId}
                centerToShopId={centerToShopId}
                currentLocation={currentLocation}
              />
              {/* 現在地ボタン */}
              <div className="absolute bottom-4 right-4 z-20">
                <Tooltip content="現在地を取得して地図を移動" position="top">
                  <button
                    onClick={handleGetCurrentLocation}
                    className="bg-[#6B7F5A] hover:bg-[#5A6D4A] text-white font-semibold py-2.5 px-6 rounded-lg shadow-md hover:shadow-lg transition duration-200 flex items-center gap-2"
                  >
                    <span>📍</span>
                    <span>現在地を表示</span>
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>
        </div>

        {/* 登録済みお店カード */}
        <div className="space-y-6 pb-12">
          <h2 className="text-3xl font-bold text-[#6B7F5A] text-center drop-shadow-sm flex items-center justify-center gap-2">
            <MapPin className="w-8 h-8 text-[#D4A574]" />
            My Pinned Spots
          </h2>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[#6B7F5A] mb-4"></div>
                <p className="text-[#6B7F5A] text-lg">データを読み込んでいます...</p>
              </div>
            </div>
          ) : shops.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-[#8B7355] text-lg">お店が登録されていません</p>
              <p className="text-[#A08E7A] text-sm mt-2">上のフォームからお店を登録してください</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* カテゴリーフィルター */}
              <div className="w-full pb-4">
                <div className="flex flex-wrap gap-2 px-1">
                  <button
                    onClick={() => setSelectedCategoryFilter(null)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 whitespace-nowrap flex-shrink-0 ${
                      selectedCategoryFilter === null
                        ? 'bg-[#6B7F5A] text-white shadow-md'
                        : 'bg-[#E8E0D5] text-[#6B7F5A] hover:bg-[#D4C4B0]'
                    }`}
                  >
                    <Utensils className="w-4 h-4 flex-shrink-0" />
                    すべて
                  </button>
                  {Object.values(CATEGORIES).map((category) => {
                    const CategoryIcon = category.icon
                    const isSelected = selectedCategoryFilter === category.id
                    const shopCount = shops.filter((shop) => {
                      // 旧カテゴリー名との互換性を保つ
                      const categoryMap: Record<string, string> = {
                        'Cafe & Sweets': 'cafe',
                        'Noodles': 'noodles',
                        'Dining & Teishoku': 'dining',
                        'Night & Bar': 'night',
                        'Other Flavors': 'others',
                        'その他': 'others',
                      }
                      const normalizedCategory = categoryMap[shop.category] || shop.category
                      // 検索クエリも考慮
                      if (searchQuery.trim()) {
                        const query = searchQuery.toLowerCase().trim()
                        const name = (shop.name || '').toLowerCase()
                        const description = (shop.description || '').toLowerCase()
                        const personalNote = (shop.personalNote || '').toLowerCase()
                        const matchesSearch = name.includes(query) || description.includes(query) || personalNote.includes(query)
                        return normalizedCategory === category.id && matchesSearch
                      }
                      return normalizedCategory === category.id
                    }).length
                    
                    return (
                      <button
                        key={category.id}
                        onClick={() => setSelectedCategoryFilter(category.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-all duration-200 whitespace-nowrap border-2 flex-shrink-0 ${
                          isSelected
                            ? 'shadow-md'
                            : 'hover:shadow-sm'
                        }`}
                        style={{
                          backgroundColor: isSelected ? category.bgColor : '#FEFCF9',
                          color: isSelected ? category.color : '#6B7F5A',
                          borderColor: isSelected ? category.color : category.borderColor,
                        }}
                      >
                        <CategoryIcon className="w-4 h-4 flex-shrink-0" />
                        <span className="whitespace-nowrap">{category.badgeLabel}</span>
                        {shopCount > 0 && (
                          <span
                            className="ml-1 px-1.5 py-0.5 rounded-full text-xs flex-shrink-0"
                            style={{
                              backgroundColor: isSelected ? category.color : category.bgColor,
                              color: isSelected ? '#FFFFFF' : category.color,
                            }}
                          >
                            {shopCount}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* 検索・ソートツールバー */}
              <div className="flex flex-col sm:flex-row gap-3">
                {/* 検索窓 */}
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-[#8B7355]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="お店を検索..."
                    className="w-full pl-10 pr-4 py-2.5 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] placeholder-[#A08E7A] bg-white"
                  />
                </div>
                {/* ソート選択 */}
                <div className="sm:w-64">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'newest' | 'distance' | 'category' | 'soloRating' | 'starRating')}
                    className="w-full px-4 py-2.5 border-2 border-[#D4C4B0] rounded-xl focus:outline-none focus:border-[#D4A574] focus:ring-2 focus:ring-[#D4A574]/20 text-[#5A4A3F] bg-white appearance-none cursor-pointer"
                  >
                    <option value="newest">登録が新しい順</option>
                    <option value="distance" disabled={!currentLocation}>
                      {currentLocation ? '近い順' : '近い順（現在地が必要）'}
                    </option>
                    <option value="category">カテゴリー順</option>
                    <option value="soloRating">おひとり様快適度順</option>
                    <option value="starRating">星評価が高い順</option>
                  </select>
                </div>
              </div>

              {/* フィルター結果 */}
              {displayedShops.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-[#8B7355] text-lg">
                    {searchQuery.trim()
                      ? '検索条件に一致するお店が見つかりませんでした'
                      : selectedCategoryFilter
                      ? `「${getCategoryConfig(selectedCategoryFilter).badgeLabel}」にはまだお店がありません`
                      : 'お店が登録されていません'}
                  </p>
                  <p className="text-[#A08E7A] text-sm mt-2">
                    {searchQuery.trim()
                      ? '検索キーワードを変更するか、フィルターを解除してください'
                      : selectedCategoryFilter
                      ? '他のカテゴリーを選択するか、上のフォームからお店を登録してください'
                      : '上のフォームからお店を登録してください'}
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {(showAllShops ? displayedShops : displayedShops.slice(0, 9)).map((shop, index) => (
              <div
                id={`shop-card-${shop.id}`}
                key={shop.id}
                className={`rounded-2xl pt-5 px-5 pb-4 animate-in fade-in slide-in-from-bottom-4 flex flex-col min-h-[320px] border-2 relative ${
                  shop.isVisited
                    ? 'border-[#D4A574]'
                    : 'border-[#E8E0D5]'
                } ${
                  highlightedId === shop.id
                    ? 'animate-pulse-highlight z-30'
                    : 'shadow-md hover:shadow-lg transition-all duration-300 ease-out transform hover:-translate-y-2'
                }`}
                style={{
                  animationDelay: `${index * 50}ms`,
                  animationDuration: '300ms',
                  '--pulse-color': shop.isVisited ? '#D4A574' : '#E8E0D5',
                } as any}
              >
                {/* TASTED! バッジ */}
                {shop.isVisited && (
                  <div className="mb-2 pt-1">
                    <div className="inline-flex items-center gap-1 bg-gradient-to-r from-[#D4A574] to-[#C8965A] text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                      <Award className="w-3 h-3" />
                      TASTED!
                    </div>
                  </div>
                )}
                {/* 右上ボタン群 */}
                <div className="absolute top-3 right-3 z-10 flex flex-col items-center gap-1.5">
                  {/* 訪問状態トグルボタン */}
                  <Tooltip content={shop.isVisited ? 'Wishリストに戻す' : '訪問済みにマーク'} position="left">
                    <button
                      onClick={(e) => handleToggleVisitStatus(shop, e)}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg transition-all duration-200 hover:scale-110 box-border ${
                        shop.isVisited
                          ? 'bg-[#D4A574] text-white shadow-md hover:bg-[#C8965A] border-2 border-[#D4A574]'
                          : 'bg-white text-[#D4A574] border-2 border-[#D4A574] hover:bg-[#D4A574]/10'
                      }`}
                    >
                      {shop.isVisited ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </Tooltip>
                  {/* 編集・削除ボタン（通常表示時のみ） */}
                  {editingShopId !== shop.id && (
                    <>
                      <Tooltip content="店舗情報を編集" position="left">
                        <button
                          onClick={(e) => handleEditClick(shop, e)}
                          className="w-8 h-8 flex items-center justify-center text-[#6B7F5A] hover:text-[#5A6D4A] hover:bg-[#6B7F5A]/10 border-2 border-[#6B7F5A] rounded-lg transition-all duration-200 hover:scale-110 box-border"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-3.5 w-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        </button>
                      </Tooltip>
                      <Tooltip content="店舗を削除" position="left">
                        <button
                          onClick={(e) => handleDeleteClick(shop.id, shop.name, e)}
                          disabled={deletingShopId === shop.id}
                          className="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 border-2 border-gray-300 hover:border-red-300 rounded-lg transition-all duration-200 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed box-border"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </Tooltip>
                    </>
                  )}
                </div>
                {/* 通常表示 */}
                  <div onClick={() => handleShopCardClick(shop.id)} className="cursor-pointer flex flex-col h-full">
                    {/* トップ・セクション（高さ固定・保護エリア） */}
                    <div className="flex-shrink-0 relative pr-20">
                      {/* カテゴリーバッジとSolo Friendly */}
                      <div className="flex items-start justify-between flex-wrap gap-2 mb-2">
                        {(() => {
                          const categoryConfig = getCategoryConfig(shop.category || 'others')
                          const CategoryIcon = categoryConfig.icon
                          return (
                            <span
                              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full flex-shrink-0 border"
                              style={{
                                backgroundColor: categoryConfig.bgColor,
                                color: categoryConfig.color,
                                borderColor: categoryConfig.borderColor,
                              }}
                            >
                              <CategoryIcon className="w-3 h-3" />
                              {categoryConfig.badgeLabel}
                            </span>
                          )
                        })()}
                        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                          {/* Solo Friendly バッジ */}
                          {shop.soloRating && shop.soloRating > 0 ? (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap"
                              style={{
                                backgroundColor: 'rgba(107, 127, 90, 0.05)',
                                color: '#6B7F5A',
                                borderColor: 'rgba(107, 127, 90, 0.1)',
                              }}
                            >
                              <User className="w-3 h-3" />
                              {getSoloTitle(shop.soloRating)}
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border whitespace-nowrap"
                              style={{
                                backgroundColor: 'rgba(139, 115, 85, 0.05)',
                                color: '#8B7355',
                                borderColor: 'rgba(139, 115, 85, 0.1)',
                              }}
                            >
                              <User className="w-3 h-3" />
                              {getSoloTitle(shop.soloRating ?? 0)}
                            </span>
                          )}
                          {/* My Rating バッジ (訪問済みの場合のみ) */}
                          {shop.isVisited && (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border"
                              style={{
                                backgroundColor: 'rgba(159, 122, 84, 0.1)',
                                color: '#9F7A54',
                                borderColor: 'rgba(159, 122, 84, 0.2)',
                              }}
                            >
                              <Star className="w-3 h-3 fill-[#9F7A54] text-[#9F7A54]" />
                              <span className="opacity-90">Score</span>
                              <span>{shop.starRating !== undefined && shop.starRating > 0 ? `${shop.starRating}.0` : '未評価'}</span>
                            </span>
                          )}
                        </div>
                      </div>
                      
                      {/* 店名 */}
                      <h3 className="text-lg md:text-xl font-bold text-[#5A4A3F] line-clamp-2 mb-3 text-left">{shop.name}</h3>
                      
                      {/* 住所 */}
                      {shop.address && (
                        <p className="text-xs text-[#8B7355] line-clamp-1 mt-0 text-left">📍 {shop.address}</p>
                      )}
                    </div>
                    
                    {/* ミドル・セクション（可変・営業ステータス） */}
                    <div className="flex-none flex items-start mt-3 mb-3">
                      <OpeningHours openingHours={shop.openingHours} showDetails={false} />
                    </div>
                    
                    {/* ボトム・セクション（アクション） */}
                    <div className="flex-shrink-0 mt-3 flex flex-col gap-2.5 items-start">
                      <a
                        href={shop.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[#6B7F5A] hover:text-[#5A6D4A] text-xs underline inline-flex items-center text-left"
                      >
                        Googleマップで見る →
                      </a>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setModalShopId(shop.id)
                        }}
                        className="w-full py-2 px-4 bg-[#6B7F5A] hover:bg-[#5A6D4A] text-white text-sm font-semibold rounded-xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                      >
                        <span>View Note</span>
                        <span className="text-xs opacity-80">/ ノートを読む</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
              </div>
                  ))}
                </div>
                  
                  {/* 9枚を超える場合の「全て表示」リンク */}
                  {displayedShops.length > 9 && !showAllShops && (
                    <div className="text-center pt-4">
                      <button
                        onClick={() => setShowAllShops(true)}
                        className="text-[#6B7F5A] hover:text-[#5A6D4A] font-semibold underline transition-colors"
                      >
                        全てのお店を表示する ({displayedShops.length}件)
                      </button>
                    </div>
                  )}
                  
                  {/* 全て表示中の場合は「折りたたむ」リンク */}
                  {showAllShops && displayedShops.length > 9 && (
                    <div className="text-center pt-4">
                      <button
                        onClick={() => {
                          setShowAllShops(false)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className="text-[#6B7F5A] hover:text-[#5A6D4A] font-semibold underline transition-colors"
                      >
                        最初の9件のみ表示する
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 削除確認ダイアログ */}
      {shopToDelete && (
        <DeleteConfirmDialog
          isOpen={deleteDialogOpen}
          onClose={handleDeleteCancel}
          onConfirm={handleDeleteConfirm}
          shopName={shopToDelete.name}
          isDeleting={deletingShopId !== null}
        />
      )}

      {/* アラートトースト */}
      <AlertToast
        isOpen={alertToast.isOpen}
        onClose={() => setAlertToast({ ...alertToast, isOpen: false })}
        type={alertToast.type}
        title={alertToast.title}
        message={alertToast.message}
      />

      {/* ショップ詳細モーダル */}
      <ShopDetailModal
        shop={shops.find((s) => s.id === modalShopId) || null}
        isOpen={modalShopId !== null}
        onClose={() => setModalShopId(null)}
      />

      {/* 編集モーダル */}
      <EditShopModal
        shop={shops.find((s) => s.id === editingShopId) || null}
        editFormData={editFormData}
        setEditFormData={setEditFormData}
        isOpen={editingShopId !== null}
        onClose={handleCancelEdit}
        onSave={handleSaveEdit}
        onCancel={handleCancelEdit}
      />

      {/* 固定ナビゲーションボタン（FAB） */}
      <div
        className={`fixed bottom-6 right-6 z-50 flex flex-col gap-3 transition-opacity duration-300 ${
          showFAB ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Topボタン */}
        <button
          onClick={scrollToTop}
          className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#6B7F5A]/80 backdrop-blur-sm text-white shadow-lg hover:bg-[#6B7F5A]/90 active:bg-[#6B7F5A] transition-all duration-200 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#6B7F5A] focus:ring-offset-2"
          aria-label="ページ最上部へスクロール"
        >
          <ArrowUp className="w-6 h-6 md:w-7 md:h-7" />
        </button>

        {/* Mapボタン */}
        <button
          onClick={scrollToMap}
          className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-[#6B7F5A]/80 backdrop-blur-sm text-white shadow-lg hover:bg-[#6B7F5A]/90 active:bg-[#6B7F5A] transition-all duration-200 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#6B7F5A] focus:ring-offset-2"
          aria-label="地図セクションへスクロール"
        >
          <MapIcon className="w-6 h-6 md:w-7 md:h-7" />
        </button>
      </div>
    </div>
    </LoadScript>
  )
}



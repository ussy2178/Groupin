'use client'

import { useState, useMemo } from 'react'
import { Clock, ChevronDown, ChevronUp } from 'lucide-react'

interface OpeningHoursProps {
  openingHours?: string
  showDetails?: boolean // 詳細表示を制御（デフォルト: true）
}

type DayStatus = {
  day: string
  hours: string
  isToday: boolean
  isClosed: boolean
  is24Hours: boolean
}

type ShopStatus = 'open' | 'closing_soon' | 'closed' | 'closed_today'

// 時間文字列を24時間制の数値（分）に変換する関数
function parseTimeToMinutes(timeStr: string): number | null {
  const trimmed = timeStr.trim()
  
  // 日本語形式のパターン（例: "17時30分", "17時"）
  const jpTimeMatch = trimmed.match(/^(\d{1,2})時(?:(\d{1,2})分)?$/)
  if (jpTimeMatch) {
    const hour = parseInt(jpTimeMatch[1], 10)
    const minute = jpTimeMatch[2] ? parseInt(jpTimeMatch[2], 10) : 0
    if (hour >= 0 && hour < 24 && minute >= 0 && minute < 60) {
      return hour * 60 + minute
    }
  }
  
  const upperTrimmed = trimmed.toUpperCase()
  
  // 24時間制のパターン（例: "10:00", "23:30"）
  const time24Match = upperTrimmed.match(/^(\d{1,2}):(\d{2})$/)
  if (time24Match) {
    const hour = parseInt(time24Match[1], 10)
    const minute = parseInt(time24Match[2], 10)
    if (hour >= 0 && hour < 24 && minute >= 0 && minute < 60) {
      return hour * 60 + minute
    }
  }
  
  // 12時間制のパターン（例: "10:00 AM", "11:30 PM"）
  const time12Match = upperTrimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/)
  if (time12Match) {
    let hour = parseInt(time12Match[1], 10)
    const minute = parseInt(time12Match[2], 10)
    const ampm = time12Match[3]
    
    if (hour < 1 || hour > 12 || minute < 0 || minute >= 60) {
      return null
    }
    
    if (ampm === 'AM') {
      if (hour === 12) hour = 0
    } else { // PM
      if (hour !== 12) hour += 12
    }
    
    return hour * 60 + minute
  }
  
  return null
}

// 営業時間文字列を開始時刻と終了時刻に分割する関数
function parseHoursRange(hoursText: string): { start: number | null; end: number | null } {
  // 区切り文字で分割（ハイフン、エンダッシュ、全角チルダ「～」U+FF5E、波ダッシュ「〜」U+301C、空白など）
  // 全角「～」と波ダッシュ「〜」を確実に含める
  const separators = /[–\-～〜\s]+/
  const parts = hoursText.split(separators).map(s => s.trim()).filter(s => s.length > 0)
  
  if (parts.length < 2) {
    return { start: null, end: null }
  }
  
  const start = parseTimeToMinutes(parts[0])
  const end = parseTimeToMinutes(parts[parts.length - 1])
  
  return { start, end }
}

// 営業ステータスを取得する関数（外部から使用可能）
export function getShopStatus(openingHours?: string): 'open' | 'closed' {
  if (!openingHours || openingHours.trim() === '') {
    return 'closed'
  }

  const lines = openingHours.split('\n').filter(line => line.trim() !== '')
  if (lines.length === 0) {
    return 'closed'
  }

  // JavaScriptのgetDay(): 0=日曜日, 1=月曜日, ..., 6=土曜日
  // データの並び: 月曜日(0), 火曜日(1), ..., 日曜日(6)
  const today = new Date()
  const jsDayIndex = today.getDay() // 0=日, 1=月, ..., 6=土
  // データのインデックスに変換: 月=0, 火=1, ..., 日=6
  const dataDayIndex = jsDayIndex === 0 ? 6 : jsDayIndex - 1

  if (dataDayIndex >= lines.length) {
    return 'closed'
  }

  const todayLine = lines[dataDayIndex].trim()

  // 24時間営業の判定
  if (todayLine.includes('24時間') || todayLine.includes('24時間営業') || todayLine.toLowerCase().includes('24 hours')) {
    return 'open'
  }

  // 定休日の判定
  if (todayLine.includes('定休日') || 
      todayLine.toLowerCase().includes('closed') || 
      todayLine.includes('休業') ||
      todayLine.includes('休み')) {
    return 'closed'
  }

  // 曜日名を除去（例: "月曜日: 10:00–22:00" → "10:00–22:00"）
  const dayNames = ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日', '月', '火', '水', '木', '金', '土', '日']
  const dayNamesEn = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  
  let hoursText = todayLine
  for (const dayName of [...dayNames, ...dayNamesEn]) {
    const pattern = new RegExp(`^${dayName}:?\\s*`, 'i')
    if (pattern.test(hoursText)) {
      hoursText = hoursText.replace(pattern, '').trim()
      break
    }
  }

  // 営業時間範囲をパース
  const { start, end } = parseHoursRange(hoursText)
  
  if (start === null || end === null) {
    return 'closed'
  }

  const now = new Date()
  const nowMinutes = now.getHours() * 60 + now.getMinutes()

  // 深夜営業（日付跨ぎ）の判定
  if (end < start) {
    // 終了時刻が開始時刻より小さい場合、日付を跨いでいると判断
    if (nowMinutes >= start || nowMinutes < end) {
      return 'open'
    }
  } else {
    // 通常の営業時間
    if (nowMinutes >= start && nowMinutes < end) {
      return 'open'
    }
  }

  return 'closed'
}

export default function OpeningHours({ openingHours, showDetails = true }: OpeningHoursProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  // 営業時間データをパースして、週表示用の配列に変換
  const parsedHours = useMemo(() => {
    if (!openingHours || openingHours.trim() === '') {
      return null
    }

    const lines = openingHours.split('\n').filter(line => line.trim() !== '')
    const days: DayStatus[] = []
    
    const dayNames = ['月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日', '日曜日']
    const dayNamesShort = ['月', '火', '水', '木', '金', '土', '日']
    const today = new Date()
    // JavaScriptのgetDay(): 0=日曜日, 1=月曜日, ..., 6=土曜日
    // データの並び: 月曜日(0), 火曜日(1), ..., 日曜日(6)
    const jsDayIndex = today.getDay() // 0=日, 1=月, ..., 6=土
    const todayDayIndex = jsDayIndex === 0 ? 6 : jsDayIndex - 1 // 月=0, 火=1, ..., 日=6

    lines.forEach((line, index) => {
      const trimmedLine = line.trim()
      
      // 24時間営業の判定
      const is24Hours = trimmedLine.includes('24時間') || trimmedLine.includes('24時間営業') || trimmedLine.toLowerCase().includes('24 hours')
      
      // 定休日の判定
      const isClosed = trimmedLine.includes('定休日') || 
                      trimmedLine.toLowerCase().includes('closed') || 
                      trimmedLine.includes('休業') ||
                      trimmedLine.includes('休み')
      
      // 曜日名を抽出（例: "月曜日: 10:00–22:00" または "月: 10:00–22:00"）
      let dayName = ''
      let hoursText = trimmedLine
      
      for (let i = 0; i < dayNames.length; i++) {
        // 完全一致（"月曜日:" または "月:"）
        const fullDayPattern = new RegExp(`^${dayNames[i]}:?\\s*`)
        const shortDayPattern = new RegExp(`^${dayNamesShort[i]}:?\\s*`)
        
        if (fullDayPattern.test(trimmedLine)) {
          dayName = dayNames[i]
          hoursText = trimmedLine.replace(fullDayPattern, '').trim()
          break
        } else if (shortDayPattern.test(trimmedLine)) {
          dayName = dayNames[i]
          hoursText = trimmedLine.replace(shortDayPattern, '').trim()
          break
        }
      }
      
      // 曜日名が見つからない場合は、インデックスから推測
      if (!dayName && index < dayNames.length) {
        dayName = dayNames[index]
        // 行全体が営業時間の可能性がある
        if (!hoursText.match(/^\d{1,2}:/)) {
          hoursText = trimmedLine
        }
      }
      
      days.push({
        day: dayName,
        hours: hoursText,
        isToday: index === todayDayIndex,
        isClosed,
        is24Hours,
      })
    })

    return days.length > 0 ? days : null
  }, [openingHours])

  // 現在の営業ステータスを判定
  const shopStatus = useMemo((): ShopStatus => {
    if (!parsedHours) return 'closed'

    const today = new Date()
    const jsDayIndex = today.getDay()
    const todayDayIndex = jsDayIndex === 0 ? 6 : jsDayIndex - 1
    const todayData = parsedHours[todayDayIndex]

    if (!todayData) return 'closed'

    if (todayData.isClosed) return 'closed_today'
    if (todayData.is24Hours) return 'open'

    // 営業時間範囲をパース
    const { start, end } = parseHoursRange(todayData.hours)
    
    if (start === null || end === null) return 'closed'

    const now = new Date()
    const nowMinutes = now.getHours() * 60 + now.getMinutes()

    // 深夜営業（日付跨ぎ）の判定
    if (end < start) {
      // 終了時刻が開始時刻より小さい場合、日付を跨いでいると判断
      if (nowMinutes >= start || nowMinutes < end) {
        // 閉店30分前かチェック
        const closingSoonMinutes = end < 30 ? (end + 24 * 60 - 30) : (end - 30)
        if (nowMinutes >= closingSoonMinutes || nowMinutes < end) {
          return 'closing_soon'
        }
        return 'open'
      }
    } else {
      // 通常の営業時間
      if (nowMinutes >= start && nowMinutes < end) {
        // 閉店30分前かチェック
        const closingSoonMinutes = end - 30
        if (nowMinutes >= closingSoonMinutes) {
          return 'closing_soon'
        }
        return 'open'
      }
    }

    return 'closed'
  }, [parsedHours])

  // 今日の営業時間を取得
  const todayHours = useMemo(() => {
    if (!parsedHours) return null

    const today = new Date()
    const jsDayIndex = today.getDay()
    const todayDayIndex = jsDayIndex === 0 ? 6 : jsDayIndex - 1
    return parsedHours[todayDayIndex] || null
  }, [parsedHours])

  if (!openingHours || openingHours.trim() === '') {
    return null
  }

  const statusConfig = {
    open: {
      label: 'Open',
      className: 'border',
      iconColor: 'text-[#0D9488]',
      style: {
        backgroundColor: 'rgba(20, 184, 166, 0.08)',
        color: '#0D9488',
        borderColor: 'rgba(20, 184, 166, 0.2)',
      },
    },
    closing_soon: {
      label: 'Open',
      className: 'border',
      iconColor: 'text-[#0D9488]',
      style: {
        backgroundColor: 'rgba(20, 184, 166, 0.08)',
        color: '#0D9488',
        borderColor: 'rgba(20, 184, 166, 0.2)',
      },
    },
    closed: {
      label: 'Close',
      className: 'border',
      iconColor: 'text-[#8B7355]',
      style: {
        backgroundColor: 'rgba(0, 0, 0, 0.05)',
        color: '#8B7355',
        borderColor: 'rgba(0, 0, 0, 0.1)',
      },
    },
    closed_today: {
      label: 'Close',
      className: 'border',
      iconColor: 'text-[#8B7355]',
      style: {
        backgroundColor: 'rgba(0, 0, 0, 0.05)',
        color: '#8B7355',
        borderColor: 'rgba(0, 0, 0, 0.1)',
      },
    },
  }

  const status = statusConfig[shopStatus]

  return (
    <div className="space-y-2">
      {/* ステータスバッジと今日の営業時間（コンパクト表示） */}
      <div className="flex items-center flex-wrap gap-x-4 gap-y-2">
        <span 
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${status.className}`}
          style={status.style}
        >
          <Clock className={`w-3 h-3 ${status.iconColor}`} />
          {status.label}
        </span>
        {todayHours && (
          <span className="text-xs text-[#8B7355] whitespace-nowrap">
            {todayHours.is24Hours ? '24時間営業' : todayHours.isClosed ? '定休日' : todayHours.hours}
          </span>
        )}
        {showDetails && parsedHours && parsedHours.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded(!isExpanded)
            }}
            className="flex items-center gap-1 text-xs text-[#6B7F5A] hover:text-[#5A6D4A] transition-colors whitespace-nowrap flex-shrink-0"
          >
            {isExpanded ? (
              <>
                <span>閉じる</span>
                <ChevronUp className="w-3 h-3" />
              </>
            ) : (
              <>
                <span>詳細を見る</span>
                <ChevronDown className="w-3 h-3" />
              </>
            )}
          </button>
        )}
      </div>

      {/* アコーディオン: 週表示 */}
      {isExpanded && parsedHours && (
        <div className="mt-2 bg-[#F5F0E8] rounded-lg p-3 space-y-1.5 border border-[#E8E0D5]">
          {parsedHours.map((day, index) => (
            <div
              key={index}
              className={`flex items-center justify-between text-xs py-1 px-2 rounded ${
                day.isToday
                  ? 'bg-[#6B7F5A]/10 font-semibold text-[#5A4A3F]'
                  : 'text-[#6B5A4F]'
              }`}
            >
              <span className="flex-shrink-0 w-16">{day.day}</span>
              <span
                className={`flex-1 text-right ${
                  day.isClosed ? 'text-red-600 font-semibold' : ''
                }`}
              >
                {day.is24Hours ? (
                  <span className="text-[#6B7F5A] font-medium">24時間営業</span>
                ) : day.isClosed ? (
                  <span className="text-red-600">定休日</span>
                ) : (
                  day.hours
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

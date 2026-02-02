'use client'

import { useMemo, useRef, useState, useCallback, useEffect } from 'react'
import { GoogleMap, Marker, InfoWindow } from '@react-google-maps/api'
import { getCategoryConfig } from '@/constants/categories'
import { X, User, Star, Clock } from 'lucide-react'
import { getShopStatus } from '@/components/OpeningHours'

interface ShopLocation {
  id: number | string
  name: string
  lat: number
  lng: number
  description: string
  category?: string
  personalNote?: string
  isVisited?: boolean
  starRating?: number
  visitedMenu?: string
  soloRating?: number
  openingHours?: string
}

interface MapProps {
  shops: ShopLocation[]
  selectedShopId?: number | string | null
  onMarkerClick?: (shopId: number | string | null) => void
  centerToShopId?: number | string | null
  currentLocation?: { lat: number; lng: number } | null
}

const Map = ({
  shops,
  selectedShopId,
  onMarkerClick,
  centerToShopId,
  currentLocation,
}: MapProps) => {
  const mapRef = useRef<google.maps.Map | null>(null)
  const [zoom, setZoom] = useState(13)

  // 福岡の中心座標
  const center = useMemo(
    () => ({
      lat: 33.5904,
      lng: 130.4017,
    }),
    []
  )

  const mapOptions = useMemo(
    () => ({
      disableDefaultUI: false,
      clickableIcons: true,
      scrollwheel: true,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }],
        },
      ],
    }),
    []
  )

  // 地図のインスタンスがロードされたときに呼ばれる
  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map
  }, [])

  // お店の場所に地図をスムーズに移動
  useEffect(() => {
    if (centerToShopId && mapRef.current) {
      const shop = shops.find((s) => s.id === centerToShopId)
      if (shop) {
        const targetPosition = { lat: shop.lat, lng: shop.lng }
        mapRef.current.panTo(targetPosition)
        mapRef.current.setZoom(16)
        setZoom(16)
      }
    }
  }, [centerToShopId, shops])

  // 現在地に地図を移動
  useEffect(() => {
    if (currentLocation && mapRef.current) {
      mapRef.current.panTo(currentLocation)
      mapRef.current.setZoom(15)
      setZoom(15)
    }
  }, [currentLocation])

  // APIキーは環境変数から取得（開発用にデフォルト値を設定）
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || ''

  // APIキーがない場合はプレースホルダーを表示
  if (!apiKey) {
    return (
      <div className="w-full h-96 bg-gray-200 rounded-xl flex items-center justify-center">
        <div className="text-center p-8">
          <p className="text-gray-600 mb-2">Google Maps APIキーを設定してください</p>
          <p className="text-sm text-gray-500">
            .env.localファイルに以下を追加してください：
          </p>
          <code className="text-xs bg-gray-100 p-2 rounded mt-2 block">
            NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_api_key_here
          </code>
        </div>
      </div>
    )
  }

  // カスタムマーカーアイコンを生成する関数
  const createMarkerIcon = (category: string, isSelected: boolean) => {
    if (typeof window === 'undefined' || !window.google) {
      return undefined
    }
    
    const config = getCategoryConfig(category || 'others')
    const scale = isSelected ? 1.3 : 1.0
    
    // 標準的なマーカー形状のSVGパス（ドロップ型）
    const markerPath = 'M12 0C5.373 0 0 5.373 0 12c0 8 12 20 12 20s12-12 12-20c0-6.627-5.373-12-12-12zm0 7c-2.761 0-5 2.239-5 5s2.239 5 5 5 5-2.239 5-5-2.239-5-5-5z'
    
    return {
      path: markerPath,
      fillColor: config.color,
      fillOpacity: 1,
      strokeColor: '#FFFFFF',
      strokeWeight: isSelected ? 3 : 2,
      scale: scale,
      anchor: new google.maps.Point(12, 32),
    }
  }

  // InfoWindowのデフォルトスタイル調整（バツボタンの強制配置）
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = `
      /* InfoWindowを包む親要素の余白を消去 */
      .gm-style-iw-c {
        padding: 0 !important;
        padding-right: 0 !important;
      }
      /* バツボタンを右上に強制固定し、中身の邪魔をさせない */
      .gm-ui-hover-effect {
        /* 位置固定（これは維持） */
        position: absolute !important;
        top: 4px !important;
        right: 4px !important;
        margin: 0 !important;
        z-index: 100 !important;

        /* 装飾の完全削除 */
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        outline: none !important;
      }

      /* ボタン内部の要素もリセット */
      .gm-ui-hover-effect span,
      .gm-ui-hover-effect img {
        margin: 0 !important;
        padding: 0 !important;
      }
      /* 中身の表示領域を調整 */
      .gm-style-iw-d {
        overflow: hidden !important;
      }
    `
    document.head.appendChild(style)
    return () => {
      document.head.removeChild(style)
    }
  }, [])

  // LoadScriptはpage.tsxで読み込まれるため、ここでは直接GoogleMapを使用
  return (
    <div className="relative">
      <GoogleMap
          mapContainerStyle={{
            width: '100%',
            height: '384px',
            borderRadius: '0.75rem',
          }}
          center={center}
          zoom={zoom}
          options={mapOptions}
          onLoad={onLoad}
        >
          {shops.map((shop) => {
            const isSelected = selectedShopId === shop.id
            const markerIcon = createMarkerIcon(
              shop.category || 'Other Flavors', 
              isSelected
            )
            
            return (
              <Marker
                key={shop.id}
                position={{ lat: shop.lat, lng: shop.lng }}
                onClick={() => onMarkerClick?.(shop.id)}
                title={shop.name}
                icon={markerIcon}
                animation={isSelected && typeof google !== 'undefined' ? google.maps.Animation.BOUNCE : undefined}
              >
                {isSelected && (
                  <InfoWindow
                    onCloseClick={() => {
                      onMarkerClick?.(null)
                    }}
                    position={{ lat: shop.lat, lng: shop.lng }}
                    options={{
                      maxWidth: 350,
                      minWidth: 250,
                      pixelOffset: new google.maps.Size(0, -10),
                    }}
                  >
                    <div 
                      style={{ maxWidth: '350px' }}
                      onClick={(e) => {
                        e.stopPropagation()
                        onMarkerClick?.(shop.id)
                      }}
                      className="cursor-pointer relative pr-9 min-w-[180px] flex flex-col"
                    >
                      {/* 店名とステータスバッジ */}
                      <div className="px-3 py-2.5 flex flex-col gap-2.5">
                        <h3 className="font-bold text-gray-800 text-sm mb-2.5">{shop.name}</h3>
                        {/* ステータスバッジ */}
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* 営業状態バッジ */}
                          {shop.openingHours && (() => {
                            const status = getShopStatus(shop.openingHours)
                            return (
                              <span
                                className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border"
                                style={
                                  status === 'open'
                                    ? {
                                        backgroundColor: 'rgba(20, 184, 166, 0.08)',
                                        color: '#0D9488',
                                        borderColor: 'rgba(20, 184, 166, 0.2)',
                                      }
                                    : {
                                        backgroundColor: 'rgba(0, 0, 0, 0.05)',
                                        color: '#8B7355',
                                        borderColor: 'rgba(0, 0, 0, 0.1)',
                                      }
                                }
                              >
                                <Clock className="w-3 h-3" style={{ color: status === 'open' ? '#0D9488' : '#8B7355' }} />
                                {status === 'open' ? 'Open' : 'Close'}
                              </span>
                            )
                          })()}
                          {/* Solo Friendly バッジ */}
                          <span
                            className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border"
                            style={{
                              backgroundColor: 'rgba(107, 127, 90, 0.05)',
                              color: '#6B7F5A',
                              borderColor: 'rgba(107, 127, 90, 0.1)',
                            }}
                          >
                            <User className="w-3 h-3" />
                            ソロ Lv.{shop.soloRating || 5}
                          </span>
                          {/* Score バッジ (訪問済み時のみ) */}
                          {shop.isVisited && (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full border"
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
                    </div>
                  </InfoWindow>
                )}
              </Marker>
            )
          })}
          {/* 現在地マーカー（青色） */}
          {currentLocation && (
            <Marker
              position={currentLocation}
              icon={{
                path: google.maps.SymbolPath.CIRCLE,
                scale: 10,
                fillColor: '#3B82F6',
                fillOpacity: 1,
                strokeColor: '#FFFFFF',
                strokeWeight: 3,
              }}
              title="現在地"
            />
          )}
        </GoogleMap>
      </div>
  )
}

export default Map


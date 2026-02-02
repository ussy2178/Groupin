// Next.js 13+ App RouterのAPI Routeファイル
// このファイルは、/api/fetch-place-data エンドポイントとして動作します
// クライアント側からこのAPI Routeを呼び出すことで、Google Maps APIを使用して店舗情報を取得できます

// Next.jsのAPI Route用の型をインポート
// NextRequest: 受信したHTTPリクエストを表す型
// NextResponse: 返すHTTPレスポンスを表す型
import { NextRequest, NextResponse } from 'next/server'

// Google Maps Services JS SDKのクライアントをインポート
// このSDKを使用して、Google Maps Places API、Geocoding API、Text Search APIなどを呼び出します
import { Client } from '@googlemaps/google-maps-services-js'

// Google Maps APIクライアントを初期化
// 空のオブジェクト{}を渡すことで、デフォルト設定でクライアントを作成します
// APIキーは環境変数から自動的に読み込まれます
const client = new Client({})

// 2点間の距離を計算する関数（ハーバーサイン公式を使用）
// ハーバーサイン公式: 地球を球体として扱い、2点間の距離を計算する公式
// lat1, lon1: 1点目の緯度・経度
// lat2, lon2: 2点目の緯度・経度
// 戻り値: 2点間の距離（メートル）
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000  // 地球の半径（メートル単位）
  // 緯度の差をラジアンに変換（度からラジアンへの変換: × Math.PI / 180）
  const dLat = (lat2 - lat1) * Math.PI / 180
  // 経度の差をラジアンに変換
  const dLon = (lon2 - lon1) * Math.PI / 180
  // ハーバーサイン公式の計算（中間値）
  // a: 半弦の長さの二乗
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +                              // 緯度差のsinの二乗
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *      // 緯度のcosの積
    Math.sin(dLon / 2) * Math.sin(dLon / 2)                                // 経度差のsinの二乗
  // ハーバーサイン公式の計算（最終値）
  // c: 中心角（ラジアン）
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  // 距離 = 半径 × 中心角（メートル単位で返す）
  return R * c
}

// 短縮URL（例: https://maps.app.goo.gl/...）を展開して最終URLを取得する関数
// Googleマップの共有URLは、短縮URL→googleusercontent.com→最終URLという2段階のリダイレクトを経る場合があります
// async関数: 非同期処理（HTTPリクエスト）を含むため、Promiseを返します
// url: string - 展開する短縮URL
// 戻り値: Promise<string> - 展開された最終URL（エラー時は元のURLを返す）
async function expandShortUrl(url: string): Promise<string> {
  // try-catch文: エラーハンドリング（ネットワークエラーなどに対応）
  try {
    // 第1段階のリダイレクト追跡
    // method: 'GET' - HTTP GETメソッドでリクエスト（リダイレクトを追跡するため）
    // redirect: 'follow' - リダイレクトを自動的に追跡して最終URLまで到達
    // headers: ブラウザを装うためのHTTPヘッダー（一部のサーバーはUser-Agentで判定するため）
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',  // リダイレクトを自動的に追跡
      headers: {
        // iPhoneのUser-Agentを設定（モバイルブラウザとして認識させることで、より正確なリダイレクトを取得）
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        // 受け入れるコンテンツタイプ（HTML形式を優先）
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        // 優先する言語（日本語を優先）
        'Accept-Language': 'ja-JP,ja;q=0.9',
      },
    })
    
    // リダイレクト後の最終URLを取得
    // response.url: リダイレクトを追跡した後の最終的なURL
    // もしresponse.urlが存在しない場合は、元のURLを使用
    let finalUrl = response.url || url
    
    // リダイレクトが発生した場合はログに記録（デバッグ用）
    if (finalUrl !== url) {
      console.log('URL expanded:', url, '->', finalUrl)
    }
    
    // 第2段階のリダイレクト追跡（googleusercontent.comを含む場合）
    // Googleマップの共有URLは、googleusercontent.comを経由して最終URLにリダイレクトされる場合があります
    // そのため、googleusercontent.comが含まれている場合は、さらに1回リダイレクトを追跡します
    if (finalUrl.includes('googleusercontent.com') && finalUrl !== url) {
      try {
        // 2回目のHTTPリクエスト（googleusercontent.comのURLに対して）
        const secondResponse = await fetch(finalUrl, {
          method: 'GET',
          redirect: 'follow',
          headers: {
            // 同じヘッダーを使用（一貫性を保つため）
            'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'ja-JP,ja;q=0.9',
          },
        })
        // 2回目のリダイレクト後の最終URLを取得
        const secondFinalUrl = secondResponse.url || finalUrl
        // さらにリダイレクトが発生した場合は、それを最終URLとして使用
        if (secondFinalUrl !== finalUrl) {
          console.log('URL expanded again:', finalUrl, '->', secondFinalUrl)
          finalUrl = secondFinalUrl
        }
      } catch (secondError) {
        // 2回目のリダイレクト追跡が失敗した場合は、1回目の結果を使用
        // エラーを警告としてログに記録（アプリはクラッシュしない）
        console.warn('Second expansion failed, using first result:', secondError)
      }
    }
    
    // 展開された最終URLを返す
    return finalUrl
  } catch (error) {
    // エラーが発生した場合（ネットワークエラー、タイムアウトなど）
    // エラーをログに記録し、元のURLを返す（アプリはクラッシュしない）
    console.error('Failed to expand short URL:', error)
    return url
  }
}

// Place IDが有効かどうかをチェックする関数
function isValidPlaceId(placeId: string): boolean {
  // Place IDは通常、ChIJで始まる、または0xで始まる英数字と特殊文字の組み合わせ
  // 日本語文字が含まれていないことを確認
  if (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(placeId)) {
    return false
  }
  // 0xで始まる形式（例: 0x354191a5426da4cd）も有効
  if (placeId.startsWith('0x')) {
    return /^0x[A-Za-z0-9]+$/.test(placeId) && placeId.length > 10
  }
  // 通常のPlace ID形式（ChIJで始まるなど）
  return /^[A-Za-z0-9_-]+$/.test(placeId) && placeId.length > 10
}

// URLからPlace IDまたは緯度経度を抽出する関数
function extractPlaceInfoFromUrl(url: string): { placeId?: string; lat?: number; lng?: number; searchQuery?: string } {
  try {
    console.log('Extracting place info from URL:', url)
    console.log('URL length:', url.length)
    console.log('URL contains !3d:', url.includes('!3d'))
    console.log('URL contains !4d:', url.includes('!4d'))
    console.log('URL contains !1s:', url.includes('!1s'))
    console.log('URL contains @:', url.includes('@'))
    console.log('URL contains /place/:', url.includes('/place/'))
    console.log('URL contains data=:', url.includes('data='))
    console.log('URL contains /search/:', url.includes('/search/'))
    console.log('URL contains cid=:', url.includes('cid='))
    console.log('URL contains ll=:', url.includes('ll='))
    console.log('URL contains q=:', url.includes('q='))
    // URLの最初の200文字をログに出力（デバッグ用）
    console.log('URL first 200 chars:', url.substring(0, 200))
    const result: { placeId?: string; lat?: number; lng?: number; searchQuery?: string } = {}

    // !3d と !4d で緯度経度を取得（例: !3d33.578814!4d130.420181）
    // これはより正確な座標なので優先
    const latMatch = url.match(/!3d(-?\d+\.?\d*)/)
    const lngMatch = url.match(/!4d(-?\d+\.?\d*)/)
    console.log('!3d match:', latMatch ? latMatch[1] : 'none')
    console.log('!4d match:', lngMatch ? lngMatch[1] : 'none')
    if (latMatch && lngMatch) {
      result.lat = parseFloat(latMatch[1])
      result.lng = parseFloat(lngMatch[1])
      console.log('Extracted coordinates from !3d!4d:', result.lat, result.lng)
    } else {
      console.log('!3d!4d pattern not found or incomplete')
    }
    
    // data= パラメータ内の!3d!4dパターンも検索
    if ((!result.lat || !result.lng) && url.includes('data=')) {
      const dataMatch = url.match(/data=([^&]+)/)
      if (dataMatch) {
        const dataParam = decodeURIComponent(dataMatch[1])
        const dataLatMatch = dataParam.match(/!3d(-?\d+\.?\d*)/)
        const dataLngMatch = dataParam.match(/!4d(-?\d+\.?\d*)/)
        if (dataLatMatch && dataLngMatch) {
          result.lat = parseFloat(dataLatMatch[1])
          result.lng = parseFloat(dataLngMatch[1])
          console.log('Extracted coordinates from data= !3d!4d:', result.lat, result.lng)
        }
      }
    }

    // @緯度,経度 の形式（例: @33.578814,130.4176061）
    // 緯度経度がまだ取得できていない場合のみ
    if (!result.lat || !result.lng) {
      const coordMatch = url.match(/@(-?\d+\.?\d*),(-?\d+\.?\d*)/)
      console.log('@lat,lng match:', coordMatch ? `${coordMatch[1]},${coordMatch[2]}` : 'none')
      if (coordMatch) {
        result.lat = parseFloat(coordMatch[1])
        result.lng = parseFloat(coordMatch[2])
        console.log('Extracted coordinates from @lat,lng:', result.lat, result.lng)
      } else {
        console.log('@lat,lng pattern not found')
      }
    }
    
    // さらに、URLパラメータから座標を取得（例: ?center=33.578814,130.4176061）
    if (!result.lat || !result.lng) {
      const centerMatch = url.match(/[?&]center=(-?\d+\.?\d*),(-?\d+\.?\d*)/)
      console.log('center= parameter match:', centerMatch ? `${centerMatch[1]},${centerMatch[2]}` : 'none')
      if (centerMatch) {
        result.lat = parseFloat(centerMatch[1])
        result.lng = parseFloat(centerMatch[2])
        console.log('Extracted coordinates from center parameter:', result.lat, result.lng)
      } else {
        console.log('center= parameter not found')
      }
    }
    
    // ll= パラメータから座標を取得（例: ?ll=33.578814,130.4176061）
    if (!result.lat || !result.lng) {
      const llMatch = url.match(/[?&]ll=(-?\d+\.?\d*),(-?\d+\.?\d*)/)
      console.log('ll= parameter match:', llMatch ? `${llMatch[1]},${llMatch[2]}` : 'none')
      if (llMatch) {
        result.lat = parseFloat(llMatch[1])
        result.lng = parseFloat(llMatch[2])
        console.log('Extracted coordinates from ll= parameter:', result.lat, result.lng)
      }
    }
    
    // さらに、URL内の任意の位置から座標パターンを検索（より柔軟な検索）
    if (!result.lat || !result.lng) {
      // より柔軟な座標パターン: 数字.数字,数字.数字 の形式を探す（日本の範囲内）
      const flexibleCoordMatch = url.match(/(-?\d+\.\d+),(-?\d+\.\d+)/)
      console.log('Flexible coordinate pattern match:', flexibleCoordMatch ? `${flexibleCoordMatch[1]},${flexibleCoordMatch[2]}` : 'none')
      if (flexibleCoordMatch) {
        const lat = parseFloat(flexibleCoordMatch[1])
        const lng = parseFloat(flexibleCoordMatch[2])
        // 日本の範囲内の座標かチェック（緯度: 24-46度、経度: 123-146度）
        if (lat >= 24 && lat <= 46 && lng >= 123 && lng <= 146) {
          result.lat = lat
          result.lng = lng
          console.log('Extracted coordinates from flexible pattern:', result.lat, result.lng)
        } else {
          console.log('Coordinates out of Japan range, ignoring:', lat, lng)
        }
      } else {
        console.log('Flexible coordinate pattern not found')
      }
    }

    // !1s で始まるPlace ID形式（例: !1sChIJ... または !1s0x354191a5426da4cd:0x3c05dee06bb07d13）
    // 新しいPlace ID形式（ChIJで始まる）を優先的に抽出
    // より柔軟なパターン: !1sの後に任意の文字列（!や&や?や/まで）
    const placeIdMatch1s = url.match(/!1s([^!&?/]+)/)
    console.log('!1s pattern search result:', placeIdMatch1s ? 'found' : 'not found')
    if (placeIdMatch1s) {
      let extracted = placeIdMatch1s[1]
      console.log('Found !1s pattern, extracted:', extracted)
      
      // URLデコードを試行
      try {
        extracted = decodeURIComponent(extracted)
        console.log('After URL decode:', extracted)
      } catch (e) {
        console.log('URL decode failed, using original')
      }
      
      // コロンで区切られている場合は最初の部分を取得
      const placeId = extracted.split(':')[0].split('/')[0] // スラッシュも区切りとして扱う
      console.log('Place ID candidate from !1s:', placeId)
      
      // 新しいPlace ID形式（ChIJで始まる）を優先
      if (placeId.startsWith('ChIJ') && isValidPlaceId(placeId)) {
        result.placeId = placeId
        console.log('Valid ChIJ Place ID found:', placeId)
      } else if (isValidPlaceId(placeId) && !placeId.startsWith('0x')) {
        // Legacy Place ID（0xで始まる）は無視、それ以外は有効
        result.placeId = placeId
        console.log('Valid non-ChIJ Place ID found:', placeId)
      } else {
        console.log('Place ID from !1s is invalid or legacy:', placeId)
      }
    }
    
    // data= パラメータ内の!1sパターンも検索（例: data=!3d...!4d...!1sChIJ...）
    if (!result.placeId) {
      const dataMatch = url.match(/data=([^&]+)/)
      if (dataMatch) {
        const dataParam = decodeURIComponent(dataMatch[1])
        console.log('Found data= parameter, searching for !1s pattern')
        const dataPlaceIdMatch = dataParam.match(/!1s([^!]+)/)
        if (dataPlaceIdMatch) {
          let extracted = dataPlaceIdMatch[1]
          console.log('Found !1s in data= parameter, extracted:', extracted)
          
          // URLデコードを試行
          try {
            extracted = decodeURIComponent(extracted)
            console.log('After URL decode:', extracted)
          } catch (e) {
            console.log('URL decode failed, using original')
          }
          
          const placeId = extracted.split(':')[0].split('/')[0]
          console.log('Place ID candidate from data= !1s:', placeId)
          
          if (placeId.startsWith('ChIJ') && isValidPlaceId(placeId)) {
            result.placeId = placeId
            console.log('Valid ChIJ Place ID found in data= parameter:', placeId)
          } else if (isValidPlaceId(placeId) && !placeId.startsWith('0x')) {
            result.placeId = placeId
            console.log('Valid non-ChIJ Place ID found in data= parameter:', placeId)
          }
        }
      }
    }

    // place_id= の形式
    if (!result.placeId) {
      const placeIdMatch = url.match(/place_id=([^&]+)/)
      if (placeIdMatch) {
        const pid = decodeURIComponent(placeIdMatch[1])
        console.log('Found place_id= parameter:', pid)
        // Legacy Place IDは無視
        if (!pid.startsWith('0x')) {
          result.placeId = pid
          console.log('Valid Place ID from place_id= parameter:', pid)
        } else {
          console.log('Legacy Place ID ignored:', pid)
        }
      }
    }

    // q=place_id: の形式
    if (!result.placeId) {
      const qPlaceIdMatch = url.match(/q=place_id:([^&]+)/)
      if (qPlaceIdMatch) {
        const pid = decodeURIComponent(qPlaceIdMatch[1])
        console.log('Found q=place_id: parameter:', pid)
        // Legacy Place IDは無視
        if (!pid.startsWith('0x')) {
          result.placeId = pid
          console.log('Valid Place ID from q=place_id: parameter:', pid)
        } else {
          console.log('Legacy Place ID ignored:', pid)
        }
      }
    }
    
    // cid= の形式（Google MapsのカスタムID）
    if (!result.placeId) {
      const cidMatch = url.match(/[?&]cid=(\d+)/)
      if (cidMatch) {
        console.log('Found cid= parameter:', cidMatch[1])
        // cidはPlace IDではないが、ログに記録
      }
    }
    
    // q= パラメータから検索クエリを抽出（例: ?q=店舗名 または ?q=住所+店舗名）
    // これは優先度を高くする（q=パラメータは検索クエリの可能性が高い）
    const qMatch = url.match(/[?&]q=([^&]+)/)
    console.log('q= parameter search result:', qMatch ? 'found' : 'not found')
    if (qMatch) {
      try {
        let extracted = decodeURIComponent(qMatch[1])
        console.log('Found q= parameter, extracted (length:', extracted.length, '):', extracted.substring(0, 100))
        
        // place_id: で始まる場合はPlace IDとして扱う
        if (extracted.startsWith('place_id:')) {
          const pid = extracted.replace('place_id:', '')
          if (!pid.startsWith('0x')) {
            result.placeId = pid
            console.log('Valid Place ID from q=place_id: parameter:', pid)
          }
        } else {
          // システム的な文字列でない場合のみ、検索キーワードとして採用
          const isSystemString = extracted.includes('google.com') || 
                                extracted.includes('googleusercontent') || 
                                /^\d+$/.test(extracted);
          
          if (!isSystemString && extracted.length > 1) {
            // q=パラメータの検索クエリは優先的に使用（既存のsearchQueryを上書き）
            result.searchQuery = extracted
            console.log('Search query from q= parameter (priority, length:', extracted.length, '):', extracted.substring(0, 100))
          } else {
            console.log('q= parameter value rejected (isSystemString:', isSystemString, ', length:', extracted.length, ')')
          }
        }
      } catch (decodeError) {
        console.error('Error decoding q= parameter:', decodeError)
        // デコードに失敗した場合でも、エンコードされたままの値を試す
        const rawValue = qMatch[1]
        if (rawValue.length > 1) {
          result.searchQuery = rawValue
          console.log('Using raw q= parameter value as search query:', rawValue.substring(0, 100))
        }
      }
    }

    // google.com/maps/place/ の形式（最後に試行）
    // 複数の形式に対応: /place/店舗名/@lat,lng や /place/PlaceID など
    if (!result.placeId && !result.searchQuery) {
      // より柔軟なパターン: /place/の後に任意の文字列（/や?や&や@まで）
      const placeMatch = url.match(/\/place\/([^/@?&]+)/)
      console.log('/place/ pattern search result:', placeMatch ? 'found' : 'not found')
      if (placeMatch) {
        let extracted = placeMatch[1]
        console.log('Found /place/ pattern, extracted:', extracted)
        
        // URLデコードを試行
        try {
          extracted = decodeURIComponent(extracted)
          console.log('After URL decode:', extracted)
        } catch (e) {
          console.log('URL decode failed, using original')
        }
        
        // 【重要】ドメイン名や単なる数字を店名として拾わないためのガード
        const isSystemString = extracted.includes('google.com') || 
                              extracted.includes('googleusercontent') || 
                              /^\d+$/.test(extracted);

        if (isValidPlaceId(extracted) && !extracted.startsWith('0x')) {
          result.placeId = extracted
          console.log('Valid Place ID from /place/ pattern:', extracted)
        } else if (!isSystemString && extracted.length > 1) {
          // システム的な文字列（/31など）でない場合のみ、検索キーワードとして採用
          result.searchQuery = extracted
          console.log('Search query from /place/ pattern:', extracted)
        } else {
          console.log('Ignored system string from /place/ pattern:', extracted)
        }
      }
    }
    
    // /maps/@lat,lng の形式からも座標を抽出（/place/がない場合）
    if ((!result.lat || !result.lng) && url.includes('/maps/@')) {
      const mapsCoordMatch = url.match(/\/maps\/@(-?\d+\.?\d*),(-?\d+\.?\d*)/)
      if (mapsCoordMatch) {
        result.lat = parseFloat(mapsCoordMatch[1])
        result.lng = parseFloat(mapsCoordMatch[2])
        console.log('Extracted coordinates from /maps/@lat,lng:', result.lat, result.lng)
      }
    }
    
    // 最終的な抽出結果をログに記録
    console.log('Final extracted place info:', {
      placeId: result.placeId || 'none',
      lat: result.lat || 'none',
      lng: result.lng || 'none',
      searchQuery: result.searchQuery || 'none'
    })

    return result
  } catch (error) {
    console.error('Error extracting place info from URL:', error)
    return {}
  }
}

// POSTハンドラー: クライアントからのPOSTリクエストを処理するメイン関数
// Next.js 13+ App Routerでは、route.tsファイルでexport async function POSTを定義することで、POSTエンドポイントを作成できます
// request: NextRequest - クライアントから送信されたHTTPリクエスト
// 戻り値: Promise<NextResponse> - クライアントに返すHTTPレスポンス
export async function POST(request: NextRequest) {
  // try-catch文: エラーハンドリング（予期しないエラーが発生してもアプリがクラッシュしないようにする）
  try {
    // リクエストボディをJSON形式で解析
    // await: 非同期処理が完了するまで待つ
    const body = await request.json()
    // リクエストボディからurlプロパティを取得（分割代入）
    const { url } = body

    // バリデーション: URLが存在し、文字列型であることを確認
    if (!url || typeof url !== 'string') {
      // バリデーションエラーの場合、400 Bad Requestステータスコードとエラーメッセージを返す
      return NextResponse.json(
        { error: 'URL is required' },  // エラーメッセージ（JSON形式）
        { status: 400 }                // HTTPステータスコード（400: クライアントエラー）
      )
    }

    // 環境変数からGoogle Maps APIキーを取得
    // NEXT_PUBLIC_ で始まる環境変数は、Next.jsのビルド時にクライアント側でもアクセス可能になりますが、
    // このAPI Routeはサーバー側で実行されるため、process.envから直接取得できます
    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
    // APIキーが設定されていない場合のエラーハンドリング
    if (!apiKey) {
      // エラーをコンソールに出力（サーバー側のログとして記録）
      console.error('Google Maps API key is not configured')
      // 500 Internal Server Errorステータスコードとエラーメッセージを返す
      return NextResponse.json(
        { error: 'Google Maps API key is not configured' },
        { status: 500 }  // HTTPステータスコード（500: サーバーエラー）
      )
    }

    // 処理開始をログに記録（デバッグ用）
    console.log('Processing URL:', url)

    // 短縮URLを展開する処理
    // Googleマップの共有URLは、短縮URL（maps.app.goo.glなど）を経由する場合があります
    // そのため、短縮URLを展開して最終的なURLを取得する必要があります
    let expandedUrl = url  // 初期値は元のURL
    
    // 短縮URLまたはリダイレクトURLを含む場合のみ展開処理を実行
    // 条件: maps.app.goo.gl、goo.gl/maps、googleusercontent.comを含むURL
    if (url.includes('maps.app.goo.gl') || url.includes('goo.gl/maps') || url.includes('googleusercontent.com')) {
      console.log('Expanding URL (may be redirect)...')
      try {
        // expandShortUrl関数を呼び出してURLを展開
        expandedUrl = await expandShortUrl(url)
        console.log('Expanded URL:', expandedUrl)
      } catch (error) {
        // URL展開に失敗した場合でも、元のURLで処理を続行（エラーを無視）
        // 一部のURLは展開できなくても、直接処理できる場合があるため
        console.warn('Failed to expand URL, using original:', error)
        // 展開に失敗しても元のURLで処理を続行
      }
    }

    // URLからPlace ID、緯度経度、検索クエリを抽出
    // extractPlaceInfoFromUrl関数は、URL内の様々なパターン（!3d!4d、@lat,lng、/place/、q=など）から情報を抽出します
    const placeInfo = extractPlaceInfoFromUrl(expandedUrl)
    // 抽出結果をログに記録（デバッグ用）
    console.log('Extracted place info:', placeInfo)

    let placeId = placeInfo.placeId
    
    // Legacy Place ID（0xで始まる）の場合は無視して、緯度経度から検索する
    if (placeId && placeId.startsWith('0x')) {
      console.log('Legacy Place ID detected, ignoring and will use coordinates instead:', placeId)
      placeId = undefined
    }
    
    // 【重要】Place IDが正しく抽出されている場合は、必ずPlace IDを優先して使用
    // 座標があっても、Place IDがある場合はPlace IDを優先（誤った場所を取得しないため）
    if (placeId && placeId.startsWith('ChIJ')) {
      console.log('Valid Place ID (ChIJ) found, will use it (coordinates will be ignored):', placeId)
      // ChIJで始まる有効なPlace IDがある場合は、座標を無視してPlace IDを優先
      placeInfo.lat = undefined
      placeInfo.lng = undefined
    } else if (placeId && !placeId.startsWith('0x') && !placeId.startsWith('ChIJ')) {
      // ChIJで始まらないが有効なPlace IDがある場合も優先
      console.log('Valid Place ID found (non-ChIJ), will use it:', placeId)
      placeInfo.lat = undefined
      placeInfo.lng = undefined
    } else if (placeInfo.lat && placeInfo.lng && !placeId) {
      console.log('Coordinates found but no Place ID, will use nearby search')
      // Place IDがない場合のみ座標から検索
    }

    // 検索クエリがある場合は、Text Search APIで検索（座標がある場合はlocationBiasを使用）
    if (placeInfo.searchQuery && !placeId) {
      try {
        console.log('Searching for place with query:', placeInfo.searchQuery)
        
        // 検索クエリに住所が含まれている場合、Geocoding APIで座標を取得してlocationBiasとして使用
        let searchLat = placeInfo.lat
        let searchLng = placeInfo.lng
        
        // 座標がない場合、検索クエリからGeocoding APIで座標を取得を試みる
        if (!searchLat || !searchLng) {
          try {
            console.log('Attempting geocoding for search query to get coordinates')
            const geocodeResponse = await fetch(
              `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(placeInfo.searchQuery)}&key=${apiKey}&language=ja`
            )
            
            if (geocodeResponse.ok) {
              const geocodeData = await geocodeResponse.json()
              if (geocodeData.results && geocodeData.results.length > 0) {
                const location = geocodeData.results[0].geometry.location
                searchLat = location.lat
                searchLng = location.lng
                console.log('Geocoded coordinates from search query:', searchLat, searchLng)
              } else {
                console.log('Geocoding returned no results')
              }
            } else {
              console.log('Geocoding API request failed:', geocodeResponse.status)
            }
          } catch (geocodeError) {
            console.error('Error in geocoding:', geocodeError)
            // Geocodingに失敗しても検索は続行
          }
        }
        
        // URL内に緯度経度が含まれている場合、locationBiasとして使用
        const searchBody: any = {
          textQuery: placeInfo.searchQuery,
          maxResultCount: 1,
          languageCode: 'ja',
        }
        
        if (searchLat && searchLng) {
          searchBody.locationBias = {
            circle: {
              center: {
                latitude: searchLat,
                longitude: searchLng,
              },
              radius: 100.0, // 100m以内（Geocodingで取得した座標の場合は少し広めに）
            },
          }
          console.log('Using locationBias for search:', searchLat, searchLng)
        }
        
        const searchResponse = await fetch(
          `https://places.googleapis.com/v1/places:searchText`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'places.id,places.displayName',
              'Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
              'User-Agent': 'Mozilla/5.0 (compatible; Next.js Server)',
            },
            body: JSON.stringify(searchBody),
          }
        )

        if (!searchResponse.ok) {
          const errorData = await searchResponse.json().catch(() => ({}))
          console.error('Text search API error:', searchResponse.status, errorData)
        } else {
          const searchData = await searchResponse.json()
          console.log('Text search response:', JSON.stringify(searchData, null, 2))
          if (searchData.places && searchData.places.length > 0) {
            placeId = searchData.places[0].id
            console.log('Found place ID from search:', placeId)
          } else {
            console.warn('No places found in search results')
          }
        }
      } catch (error) {
        console.error('Error in text search:', error)
      }
    }

    // Place IDがない場合のみ緯度経度から取得（極めて厳格な範囲で検索）
    if (!placeId && placeInfo.lat && placeInfo.lng) {
      try {
        console.log('Searching nearby places for coordinates (strict search):', placeInfo.lat, placeInfo.lng)
        
        // 新しいPlaces API (New)のsearchNearbyを使用
        // 誤った場所を取得しないため、極めて狭い範囲（10m以内）で検索
        const nearbySearchResponse = await fetch(
          `https://places.googleapis.com/v1/places:searchNearby`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'places.id,places.displayName,places.location',
              'Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
              'User-Agent': 'Mozilla/5.0 (compatible; Next.js Server)',
            },
            body: JSON.stringify({
              includedTypes: ['restaurant', 'food', 'establishment', 'point_of_interest'],
              maxResultCount: 10, // より多くの結果から最も近いものを選択
              languageCode: 'ja',
              locationRestriction: {
                circle: {
                  center: {
                    latitude: placeInfo.lat,
                    longitude: placeInfo.lng,
                  },
                  radius: 10.0, // 10メートル以内に極めて厳格化（誤った場所を取得しないため）
                },
              },
            }),
          }
        )

        if (!nearbySearchResponse.ok) {
          const errorData = await nearbySearchResponse.json().catch(() => ({}))
          console.error('Nearby search API error:', nearbySearchResponse.status, errorData)
        } else {
          const nearbyData = await nearbySearchResponse.json()
          console.log('Nearby search response:', JSON.stringify(nearbyData, null, 2))
          
          if (nearbyData.places && nearbyData.places.length > 0) {
            // 座標から距離を計算して、最も近い場所を選択
            let closestPlace = nearbyData.places[0]
            let closestDistance = Infinity
            
            for (const place of nearbyData.places) {
              if (place.location) {
                const placeLat = place.location.latitude
                const placeLng = place.location.longitude
                // ハーバーサイン公式で距離を計算
                const distance = calculateDistance(placeInfo.lat!, placeInfo.lng!, placeLat, placeLng)
                if (distance < closestDistance) {
                  closestDistance = distance
                  closestPlace = place
                }
              }
            }
            
            placeId = closestPlace.id
            console.log('Found place ID from nearby search (closest match, distance:', closestDistance.toFixed(2), 'm):', placeId)
          } else {
            console.warn('No places found in nearby search (10m radius)')
          }
        }
      } catch (error) {
        console.error('Error in nearby search:', error)
      }
    }

    // URLバリデーションを完全廃止：httpで始まる文字列であれば、どんな形式でも処理を進める
    // 解析に失敗した場合は、優しいメッセージを返す

    if (!placeId) {
      console.error('Could not determine place ID after all attempts')
      console.error('Place info:', placeInfo)
      console.error('Expanded URL:', expandedUrl)
      
      // 最後の試み: URLから直接検索を試みる（Googleマップ特有のパス構造を解析）
      if (expandedUrl) {
        try {
          // Geminiに従って手動で修正
          /* 
          // Googleマップ特有のパス構造を解析: /place/店舗名/ の形式を優先的に抽出
          let possibleName: string | null = null
          
          // URL内に /place/ が含まれる場合、その直後のセグメントを店名として抽出
          const placeMatch = expandedUrl.match(/\/place\/([^/?]+)/)
          if (placeMatch) {
            const extracted = decodeURIComponent(placeMatch[1])
            // Place IDでない場合（日本語の店舗名など）のみ店名として扱う
            if (!isValidPlaceId(extracted) || extracted.startsWith('0x')) {
              possibleName = extracted
            }
          }
          
          // /place/ が見つからない場合、最後のスラッシュの後を見る（フォールバック）
          if (!possibleName) {
            const urlParts = expandedUrl.split('/')
            possibleName = urlParts[urlParts.length - 1]?.split('?')[0] || null
          }
          
          // URLの末尾が単なる数字（/0, /11, /13等）の場合、それを店名として扱わない（ガード強化）
          if (possibleName && /^\d+$/.test(possibleName)) {
            console.log('Skipping numeric-only URL segment:', possibleName)
            possibleName = null
          }
          
          // 店名が短すぎる場合（1文字以下、または数字のみ）もエラーを返す（誤った情報の登録を防ぐ）
          if (possibleName && (possibleName.length <= 1 || /^\d+$/.test(possibleName))) {
            console.log('Skipping too short or numeric-only name:', possibleName)
            possibleName = null
          }
          */
          // 修正後のコード：
          // URLから店名を抽出する際、単なる数字だけのセグメントは無視する
          let possibleName: string | null = null;
          const urlParts = expandedUrl.split('/');

          // 1. /place/店舗名/ の形式を優先的に探す
          const placeMatch = expandedUrl.match(/\/place\/([^/?]+)/);
          if (placeMatch) {
            const extracted = decodeURIComponent(placeMatch[1]);
            // Place IDでない、かつ数字のみでない場合のみ店名として採用
            if (!isValidPlaceId(extracted) && !/^\d+$/.test(extracted) && extracted.length > 1) {
              possibleName = extracted;
            }
          }

          // 2. /place/ が見つからない場合、最後のセグメントを見るが、数字のみなら捨てる
          if (!possibleName) {
            const lastPart = urlParts[urlParts.length - 1]?.split('?')[0] || '';
            if (lastPart && !/^\d+$/.test(lastPart) && lastPart.length > 1) {
              possibleName = lastPart;
            }
          }

          // 店名が数字だけ、あるいは無効な場合はログに残してスキップ
          if (!possibleName) {
            console.log('Valid name not found in URL. Skipping text search and proceeding to coordinate search.');
          }
          
          // URLから抽出した座標をlocationBiasとして使用（極めて厳格に：半径50m以内）
          const locationBias = placeInfo.lat && placeInfo.lng ? {
            circle: {
              center: {
                latitude: placeInfo.lat,
                longitude: placeInfo.lng,
              },
              radius: 50.0, // 50m以内に極めて厳格化（遠くの場所がヒットする可能性を排除）
            },
          } : undefined
          
          // 店名が抽出できない、または店名が短すぎる場合は、座標のみによるsearchNearbyを優先実行
          // ただし、Place IDが既に取得できている場合は実行しない
          if ((!possibleName || possibleName.length <= 1) && !placeId && locationBias) {
            console.log('No valid name extracted and no Place ID, attempting location-based search with coordinates:', placeInfo.lat, placeInfo.lng)
            const locationSearchResponse = await fetch(
              `https://places.googleapis.com/v1/places:searchNearby`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Goog-Api-Key': apiKey,
                  'X-Goog-FieldMask': 'places.id,places.displayName,places.location',
                  'Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                  'User-Agent': 'Mozilla/5.0 (compatible; Next.js Server)',
                },
                body: JSON.stringify({
                  includedTypes: ['restaurant', 'food', 'establishment', 'point_of_interest'],
                  maxResultCount: 10,
                  languageCode: 'ja',
                  locationRestriction: {
                    circle: {
                      center: {
                        latitude: placeInfo.lat!,
                        longitude: placeInfo.lng!,
                      },
                      radius: 10.0, // 10m以内に極めて厳格化
                    },
                  },
                }),
              }
            )
            
            if (locationSearchResponse.ok) {
              const locationSearchData = await locationSearchResponse.json()
              if (locationSearchData.places && locationSearchData.places.length > 0) {
                // 最も近い場所を選択
                let closestPlace = locationSearchData.places[0]
                let closestDistance = Infinity
                
                for (const place of locationSearchData.places) {
                  if (place.location) {
                    const placeLat = place.location.latitude
                    const placeLng = place.location.longitude
                    const distance = calculateDistance(placeInfo.lat!, placeInfo.lng!, placeLat, placeLng)
                    if (distance < closestDistance) {
                      closestDistance = distance
                      closestPlace = place
                    }
                  }
                }
                
                placeId = closestPlace.id
                console.log('Found place ID from location-based search (closest match, distance:', closestDistance.toFixed(2), 'm):', placeId)
              }
            }
          } else if (possibleName && possibleName.length > 1 && !placeId) {
            console.log('Attempting final search with:', possibleName, 'locationBias:', locationBias)
            const searchBody: any = {
              textQuery: decodeURIComponent(possibleName),
              maxResultCount: 1,
              languageCode: 'ja',
            }
            
            // 座標がある場合はlocationBiasを追加
            if (locationBias) {
              searchBody.locationBias = locationBias
            }
            
            const finalSearchResponse = await fetch(
              `https://places.googleapis.com/v1/places:searchText`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Goog-Api-Key': apiKey,
                  'X-Goog-FieldMask': 'places.id,places.displayName',
                  'Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                  'User-Agent': 'Mozilla/5.0 (compatible; Next.js Server)',
                },
                body: JSON.stringify(searchBody),
              }
            )

            if (finalSearchResponse.ok) {
              const finalSearchData = await finalSearchResponse.json()
              if (finalSearchData.places && finalSearchData.places.length > 0) {
                placeId = finalSearchData.places[0].id
                console.log('Found place ID from final search:', placeId)
              }
            } else {
              const errorData = await finalSearchResponse.json().catch(() => ({}))
              console.error('Final search failed:', errorData)
            }
          } else if (locationBias) {
            // 名前が抽出できなくても、座標があれば近くの店舗を検索
            console.log('Attempting location-based search with coordinates:', placeInfo.lat, placeInfo.lng)
            const locationSearchResponse = await fetch(
              `https://places.googleapis.com/v1/places:searchNearby`,
              {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Goog-Api-Key': apiKey,
                  'X-Goog-FieldMask': 'places.id,places.displayName',
                  'Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
                  'User-Agent': 'Mozilla/5.0 (compatible; Next.js Server)',
                },
                body: JSON.stringify({
                  includedTypes: ['restaurant', 'food', 'establishment', 'point_of_interest'],
                  maxResultCount: 1,
                  languageCode: 'ja',
                  locationRestriction: locationBias.circle,
                }),
              }
            )
            
            if (locationSearchResponse.ok) {
              const locationSearchData = await locationSearchResponse.json()
              if (locationSearchData.places && locationSearchData.places.length > 0) {
                placeId = locationSearchData.places[0].id
                console.log('Found place ID from location-based search:', placeId)
              }
            }
          }
        } catch (error) {
          console.error('Error in final search attempt:', error)
        }
      }

      if (!placeId) {
        // 解析に失敗した場合は、優しいメッセージを返す
        return NextResponse.json(
          { 
            error: 'Could not determine place ID', 
            details: 'このURLからは情報を自動取得できませんでした。店名を手入力してください。'
          },
          { status: 400 }
        )
      }
    }

    // Place Details API (New)で店舗情報を取得
    try {
      console.log('Fetching place details for placeId:', placeId)
      
      // 新しいPlaces API (New)を使用
      const fieldMask = [
        'id',
        'displayName',
        'formattedAddress',
        'location',
        'regularOpeningHours',
        'nationalPhoneNumber',
        'websiteUri',
        'addressComponents',
      ].join(',')

      const response = await fetch(
        `https://places.googleapis.com/v1/places/${placeId}?fields=${fieldMask}&languageCode=ja`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': fieldMask,
            'Accept-Language': 'ja',
            'Referer': process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
            'User-Agent': 'Mozilla/5.0 (compatible; Next.js Server)',
          },
        }
      )

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        console.error('Places API (New) error:', response.status, errorData)
        return NextResponse.json(
          { 
            error: 'Failed to fetch place details', 
            details: errorData.error?.message || `HTTP ${response.status}` 
          },
          { status: response.status }
        )
      }

      const place = await response.json()

      if (!place) {
        return NextResponse.json(
          { error: 'Place not found' },
          { status: 404 }
        )
      }

      // 住所コンポーネントから都道府県と市区町村を取得
      let prefecture = ''
      let cityArea = ''
      let address = place.formattedAddress || ''
      
      // 住所が「日本、」で始まる場合は削除
      if (address.startsWith('日本、')) {
        address = address.replace(/^日本、/, '')
      }

      if (place.addressComponents) {
        place.addressComponents.forEach((component: any) => {
          const types = component.types || []
          if (types.includes('administrative_area_level_1')) {
            prefecture = component.longText || ''
          }
          if (types.includes('locality') || types.includes('sublocality')) {
            cityArea = component.longText || ''
          }
        })
      }

      // 営業時間を取得（新しいAPIの形式）
      let openingHoursText = ''
      if (place.regularOpeningHours?.weekdayDescriptions) {
        openingHoursText = place.regularOpeningHours.weekdayDescriptions.join('\n')
      }

      // 緯度経度の取得
      const lat = place.location?.latitude || 0
      const lng = place.location?.longitude || 0

      const result = {
        name: place.displayName?.text || '',
        address: address,
        prefecture: prefecture,
        cityArea: cityArea,
        lat: lat,
        lng: lng,
        websiteUrl: place.websiteUri || '',
        phoneNumber: place.nationalPhoneNumber || '',
        openingHours: openingHoursText,
        url: expandedUrl,
      }

      console.log('Successfully fetched place data:', result.name)
      return NextResponse.json(result)
    } catch (error: any) {
      console.error('Error fetching place details:', error)
      // 解析に失敗した場合は、優しいメッセージを返す
      return NextResponse.json(
        { error: 'Failed to fetch place details', details: 'このURLからは情報を自動取得できませんでした。店名を手入力してください。' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Error in API route:', error)
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    )
  }
}


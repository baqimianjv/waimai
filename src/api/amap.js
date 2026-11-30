import { AMAP_KEY, AMAP_RADIUS } from '../config'
import { filterMockRestaurants } from '../mock/restaurants'

// H5 开发环境走 Vite 代理，其余端直接请求高德
// #ifdef H5
const BASE_URL = import.meta.env.DEV ? '/amap' : 'https://restapi.amap.com'
// #endif
// #ifndef H5
const BASE_URL = 'https://restapi.amap.com'
// #endif

export const isAmapConfigured = !!AMAP_KEY

const ERROR_MAP = {
  10001: '高德 Key 无效，请检查 src/config.js',
  10003: '高德接口调用量已超限，请明天再试',
  10009: 'Key 与平台不匹配，请申请「Web服务」类型的 Key',
  10010: '该 Key 受 IP 白名单限制',
  10044: '该 Key 没有周边搜索权限'
}

const COLORS = ['#ff7a45', '#ff4d4f', '#faad14', '#52c41a', '#1890ff', '#722ed1', '#eb2f96', '#13c2c2']

function colorFromName(name) {
  let hash = 0
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return COLORS[hash % COLORS.length]
}

function request(path, data) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + path,
      data,
      method: 'GET',
      timeout: 10000,
      success: (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`网络请求失败（${res.statusCode}）`))
          return
        }
        const body = res.data || {}
        if (body.status === '1') {
          resolve(body)
          return
        }
        reject(new Error(ERROR_MAP[body.infocode] || body.info || '高德接口返回错误'))
      },
      fail: (err) => {
        reject(new Error(err.errMsg || '网络异常，请检查网络连接'))
      }
    })
  })
}

function mapPoi(poi) {
  const biz = poi.biz_ext || {}
  const [lng, lat] = String(poi.location || '').split(',').map(Number)
  const rating = Number(biz.rating)
  const cost = Number(biz.cost)

  return {
    id: poi.id,
    name: poi.name || '未命名商家',
    type: poi.type ? poi.type.split(';')[0] : '美食',
    address: typeof poi.address === 'string' ? poi.address : '',
    distance: Number(poi.distance) || 0,
    tel: typeof poi.tel === 'string' ? poi.tel.split(';')[0] : '',
    rating: Number.isFinite(rating) ? rating : 0,
    cost: Number.isFinite(cost) ? cost : 0,
    latitude: lat,
    longitude: lng,
    color: colorFromName(poi.name || '')
  }
}

/**
 * 周边搜索餐饮 POI
 * @param {{ latitude:number, longitude:number, keywords?:string, radius?:number, page?:number, pageSize?:number }} options
 */
export async function searchAround(options) {
  const {
    latitude,
    longitude,
    keywords = '',
    radius = AMAP_RADIUS,
    page = 1,
    pageSize = 20,
    sortrule = 'distance'
  } = options

  // 没配置 Key：用演示数据，保证界面可用
  if (!AMAP_KEY) {
    const list = filterMockRestaurants(keywords)
    if (sortrule === 'weight') {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    }
    return { list, mock: true, count: list.length }
  }

  const data = {
    key: AMAP_KEY,
    location: `${longitude},${latitude}`,
    types: '050000', // 餐饮服务
    radius: String(radius),
    offset: String(Math.min(pageSize, 25)),
    page: String(page),
    extensions: 'all',
    sortrule
  }
  if (keywords) data.keywords = keywords

  const body = await request('/v3/place/around', data)
  const list = (body.pois || []).map(mapPoi)
  const count = Number(body.count)

  return { list, mock: false, count: Number.isFinite(count) ? count : list.length }
}

/**
 * IP 定位：设备定位失败时的兜底方案。
 * 精度只到城市级，但至少是用户所在的城市，而不是写死的默认城市。
 */
export async function locateByIP() {
  if (!AMAP_KEY) return null
  try {
    const body = await request('/v3/ip', { key: AMAP_KEY })
    const rect = body.rectangle
    if (typeof rect !== 'string' || !rect.includes(';')) return null

    const [leftTop, rightBottom] = rect.split(';')
    const [lng1, lat1] = leftTop.split(',').map(Number)
    const [lng2, lat2] = rightBottom.split(',').map(Number)
    if (![lng1, lat1, lng2, lat2].every(Number.isFinite)) return null

    return {
      latitude: (lat1 + lat2) / 2,
      longitude: (lng1 + lng2) / 2,
      city: body.city || body.province || ''
    }
  } catch (e) {
    console.warn('[amap] IP 定位失败:', e)
    return null
  }
}

/**
 * 地理编码：文字地址 → 坐标（手动定位用）
 */
export async function geocodeAddress(address) {
  if (!AMAP_KEY) return null
  try {
    const body = await request('/v3/geocode/geo', { key: AMAP_KEY, address })
    const geo = (body.geocodes || [])[0]
    if (!geo || typeof geo.location !== 'string') return null

    const [lng, lat] = geo.location.split(',').map(Number)
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null

    return {
      latitude: lat,
      longitude: lng,
      formattedAddress: geo.formatted_address || address
    }
  } catch (e) {
    console.warn('[amap] 地理编码失败:', e)
    return null
  }
}

/**
 * 逆地理编码：坐标 → 文字地址
 * 没有 Key 时返回空字符串，由调用方降级显示坐标。
 */
export async function reverseGeocode(latitude, longitude) {
  if (!AMAP_KEY) return ''
  try {
    const body = await request('/v3/geocode/regeo', {
      key: AMAP_KEY,
      location: `${longitude},${latitude}`
    })
    const regeocode = body.regeocode
    return regeocode && regeocode.formatted_address ? regeocode.formatted_address : ''
  } catch (e) {
    return ''
  }
}

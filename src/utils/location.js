/**
 * 获取当前位置。
 * 定位失败时不会抛错，而是返回默认坐标 + 具体失败原因，方便界面提示用户。
 */
const DEFAULT_LOCATION = {
  latitude: 39.90923,
  longitude: 116.397428
}

export function getLocation() {
  return new Promise((resolve) => {
    uni.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 5000,
      success: (res) => {
        resolve({
          latitude: res.latitude,
          longitude: res.longitude,
          accuracy: res.accuracy || 0,
          fallback: false,
          error: ''
        })
      },
      fail: (err) => {
        console.warn('[location] getLocation failed:', err)
        resolve({
          ...DEFAULT_LOCATION,
          fallback: true,
          error: (err && err.errMsg) || '未知原因'
        })
      }
    })
  })
}

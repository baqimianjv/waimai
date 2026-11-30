/**
 * 高德开放平台配置
 *
 * 申请步骤：
 * 1. 打开 https://console.amap.com/dev/key/app 注册并登录
 * 2. 完成实名认证（个人即可）
 * 3. 「应用管理 → 我的应用 → 创建新应用」
 * 4. 添加 Key，服务平台选择「Web服务」（不是 JS API）
 * 5. 把生成的 Key 填到下面，保存后重启 npm run dev:h5 即生效
 *
 * 注意：Web服务 Key 是免费的，个人开发者每天有几千次配额，够开发用。
 * 这个 Key 会出现在前端代码里，正式上线时建议改为由自己的后端转发请求。
 */
export const AMAP_KEY = 'cf0ec260984c9b3db1b362650c2ed933'

// 搜索半径（米），最大 50000
export const AMAP_RADIUS = 3000

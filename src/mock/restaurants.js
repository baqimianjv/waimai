/**
 * 演示数据：没有配置高德 Key 时用这些数据把界面跑通。
 * 填入 Key 后会自动切换为高德返回的真实商家。
 */
export const MOCK_RESTAURANTS = [
  {
    id: 'mock-1',
    name: '老北京炸酱面馆',
    type: '中餐厅',
    address: '建国路 88 号 SOHO 现代城 1 层',
    distance: 260,
    tel: '010-6500 1111',
    rating: 4.6,
    cost: 28,
    latitude: 39.9102,
    longitude: 116.4001,
    color: '#ff7a45'
  },
  {
    id: 'mock-2',
    name: '川味小厨',
    type: '川菜',
    address: '光华路 12 号院 3 号楼底商',
    distance: 480,
    tel: '010-6500 2222',
    rating: 4.5,
    cost: 45,
    latitude: 39.9085,
    longitude: 116.4055,
    color: '#ff4d4f'
  },
  {
    id: 'mock-3',
    name: '张记黄焖鸡米饭',
    type: '快餐',
    address: '朝阳北路 35 号',
    distance: 320,
    tel: '010-6500 3333',
    rating: 4.3,
    cost: 22,
    latitude: 39.9068,
    longitude: 116.3988,
    color: '#faad14'
  },
  {
    id: 'mock-4',
    name: '兰州牛肉拉面',
    type: '面馆',
    address: '东三环中路 39 号建外 SOHO B1',
    distance: 610,
    tel: '010-6500 4444',
    rating: 4.4,
    cost: 20,
    latitude: 39.9052,
    longitude: 116.4023,
    color: '#52c41a'
  },
  {
    id: 'mock-5',
    name: '海底捞火锅（朝阳店）',
    type: '火锅',
    address: '朝阳门外大街 18 号丰联广场 5 层',
    distance: 1200,
    tel: '010-6500 5555',
    rating: 4.8,
    cost: 110,
    latitude: 39.9156,
    longitude: 116.4071,
    color: '#eb2f96'
  },
  {
    id: 'mock-6',
    name: '木屋烧烤',
    type: '烧烤',
    address: '百子湾路 32 号院',
    distance: 1800,
    tel: '010-6500 6666',
    rating: 4.2,
    cost: 68,
    latitude: 39.8998,
    longitude: 116.4112,
    color: '#722ed1'
  },
  {
    id: 'mock-7',
    name: '沙县小吃',
    type: '快餐',
    address: '建国路 93 号万达广场 B1',
    distance: 420,
    tel: '010-6500 7777',
    rating: 4.0,
    cost: 18,
    latitude: 39.9091,
    longitude: 116.3942,
    color: '#13c2c2'
  },
  {
    id: 'mock-8',
    name: '吉野家（国贸店）',
    type: '快餐',
    address: '建国门外大街 1 号国贸商城 B1',
    distance: 860,
    tel: '010-6500 8888',
    rating: 4.1,
    cost: 32,
    latitude: 39.9086,
    longitude: 116.3975,
    color: '#fa8c16'
  },
  {
    id: 'mock-9',
    name: '蜜雪冰城',
    type: '甜品',
    address: '光华路 9 号世贸天阶 1 层',
    distance: 540,
    tel: '010-6500 9999',
    rating: 4.5,
    cost: 8,
    latitude: 39.9113,
    longitude: 116.4048,
    color: '#eb2f96'
  },
  {
    id: 'mock-10',
    name: '好利来（建国路店）',
    type: '烘焙',
    address: '建国路 87 号华贸中心 B1',
    distance: 730,
    tel: '010-6500 1010',
    rating: 4.7,
    cost: 35,
    latitude: 39.9079,
    longitude: 116.3997,
    color: '#1890ff'
  },
  {
    id: 'mock-11',
    name: '星巴克（国贸店）',
    type: '咖啡',
    address: '建国门外大街 1 号国贸商城 1 层',
    distance: 940,
    tel: '010-6500 1112',
    rating: 4.4,
    cost: 38,
    latitude: 39.9082,
    longitude: 116.3969,
    color: '#2f54eb'
  },
  {
    id: 'mock-12',
    name: '真功夫',
    type: '快餐',
    address: '朝阳北路 18 号',
    distance: 380,
    tel: '010-6500 1212',
    rating: 4.0,
    cost: 26,
    latitude: 39.9075,
    longitude: 116.4083,
    color: '#fa541c'
  }
]

export function filterMockRestaurants(keywords) {
  const kw = (keywords || '').trim()
  let list = MOCK_RESTAURANTS.slice()
  if (kw) {
    list = list.filter(item => item.name.includes(kw) || item.type.includes(kw))
  }
  return list.sort((a, b) => a.distance - b.distance)
}

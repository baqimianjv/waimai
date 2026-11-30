<template>
  <view class="page">
    <!-- 顶部：定位 + 搜索 -->
    <view class="hero">
      <view class="hero-deco deco-a"></view>
      <view class="hero-deco deco-b"></view>

      <view class="loc-row">
        <view class="loc-pill" @tap="toggleManual">
          <text class="loc-pin">📍</text>
          <text class="loc-text">{{ locationText }}</text>
          <text class="loc-caret">▾</text>
        </view>
        <text class="loc-action" @tap="relocate">{{ locating ? '定位中…' : '重新定位' }}</text>
      </view>

      <view class="hero-title-row">
        <text class="hero-title">今天想吃点什么？</text>
        <text class="hero-sub">附近好店 · 一屏直达</text>
      </view>

      <view class="search-box">
        <text class="search-icon">⌕</text>
        <input
          class="search-input"
          v-model="keywordInput"
          placeholder="搜索附近的店或美食"
          placeholder-class="search-placeholder"
          confirm-type="search"
          @confirm="onSearch"
        />
        <text v-if="keywordInput" class="search-clear" @tap="clearSearch">✕</text>
        <view class="search-btn" @tap="onSearch">搜索</view>
      </view>

      <view v-if="manualOpen" class="manual-box">
        <input
          class="manual-input"
          v-model="manualInput"
          placeholder="输入小区、街道或城市，如：望京SOHO"
          placeholder-class="search-placeholder"
          confirm-type="search"
          @confirm="applyManual"
        />
        <text class="manual-btn" @tap="applyManual">确定</text>
      </view>
    </view>

    <!-- 金刚区：分类快捷入口 + 大转盘 -->
    <view class="quick-card">
      <view
        v-for="c in categories"
        :key="c.value"
        class="quick-item"
        :class="{ active: activeCat === c.value }"
        @tap="selectCat(c.value)"
      >
        <view class="quick-icon" :style="{ background: c.bg }">{{ c.icon }}</view>
        <text class="quick-label">{{ c.label }}</text>
      </view>
      <view class="quick-item" @tap="openWheel">
        <view class="quick-icon quick-icon-wheel">🎡</view>
        <text class="quick-label">大转盘</text>
      </view>
    </view>

    <!-- 定位说明（仅定位异常时显示） -->
    <view v-if="locationNote" class="loc-note">
      <text class="loc-note-icon">ⓘ</text>
      <text class="loc-note-text">{{ locationNote }}</text>
    </view>

    <view class="list-head">
      <view class="list-head-left">
        <text class="list-title">{{ searchMode ? '搜索结果' : '附近外卖' }}</text>
        <text v-if="!anyLoading && !searchLoading" class="list-sub">
          {{ searchMode ? searchResults.length : totalCount }} 家 · {{ radiusKm }}km 内
        </text>
      </view>
      <view class="sort-tabs">
        <text
          class="sort-tab"
          :class="{ active: sortRule === 'distance' }"
          @tap="changeSort('distance')"
        >距离</text>
        <text
          class="sort-tab"
          :class="{ active: sortRule === 'weight' }"
          @tap="changeSort('weight')"
        >人气</text>
      </view>
    </view>

    <!-- 搜索结果 -->
    <view v-if="searchMode" class="zone">
      <view class="zone-head">
        <view class="zone-title-wrap">
          <text class="zone-icon-badge">🔍</text>
          <text class="zone-title">“{{ searchKeyword }}”</text>
          <text v-if="!searchLoading && !searchError" class="zone-count">{{ searchResults.length }} 家</text>
        </view>
        <text class="zone-cancel" @tap="clearSearch">返回附近</text>
      </view>

      <view v-if="searchLoading" class="zone-list">
        <view class="card" v-for="n in 3" :key="n">
          <view class="skel skel-logo"></view>
          <view class="card-body">
            <view class="skel skel-line" style="width: 60%"></view>
            <view class="skel skel-line" style="width: 38%"></view>
            <view class="skel skel-line" style="width: 86%"></view>
          </view>
        </view>
      </view>
      <view v-else-if="searchError" class="zone-state">
        <text class="state-emoji">😵</text>
        <text class="state-text">{{ searchError }}</text>
        <text class="state-btn" @tap="runSearch">重试</text>
      </view>
      <view v-else-if="!searchResults.length" class="zone-state">
        <text class="state-emoji">🍽️</text>
        <text class="state-text">附近没有找到相关商家</text>
      </view>
      <view v-else class="zone-list">
        <view class="card" v-for="item in searchResults" :key="item.id" @tap="openShop(item)">
          <view class="card-logo" :style="logoStyle(item)">{{ typeEmoji(item) }}</view>
          <view class="card-body">
            <view class="title-row">
              <text class="card-name">{{ item.name }}</text>
              <text class="card-dist">{{ formatDistance(item.distance) }}</text>
            </view>
            <view class="meta-row">
              <text v-if="item.rating" class="rating">★ {{ item.rating }}</text>
              <text v-if="item.cost" class="cost">人均 ¥{{ item.cost }}</text>
              <text class="tag">{{ item.type }}</text>
            </view>
            <view class="addr-row">
              <text class="addr-pin">📍</text>
              <text class="card-addr">{{ item.address || '地址暂无' }}</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 按分类分区的商家列表 -->
    <view v-else>
      <view v-if="!sections.length" class="zone">
        <view class="zone-state">
          <text class="state-emoji">🛰️</text>
          <text class="state-text">{{ locating ? '正在定位…' : '还没有定位成功，无法搜索附近商家' }}</text>
        </view>
      </view>

      <view v-for="s in visibleSections" :key="s.value" class="zone">
        <view class="zone-head">
          <view class="zone-title-wrap">
            <text class="zone-icon-badge">{{ s.icon }}</text>
            <text class="zone-title">{{ s.label }}</text>
            <text v-if="!s.loading && !s.error" class="zone-count">{{ s.count }} 家</text>
          </view>
          <text
            v-if="!s.loading && !s.error && s.count > compactLimit"
            class="zone-more"
            @tap="toggleExpand(s)"
          >{{ s.expanded ? '收起' : '查看全部 ›' }}</text>
        </view>

        <scroll-view v-if="s.loading" class="zone-scroll" scroll-x>
          <view class="mini-card skel-mini" v-for="n in 3" :key="n">
            <view class="skel skel-mini-logo"></view>
            <view class="skel skel-line" style="width: 82%"></view>
            <view class="skel skel-line" style="width: 55%"></view>
          </view>
        </scroll-view>
        <view v-else-if="s.error" class="zone-state">
          <text class="state-emoji">😵</text>
          <text class="state-text">{{ s.error }}</text>
          <text class="state-btn" @tap="loadSection(s)">重试</text>
        </view>
        <view v-else-if="!s.list.length" class="zone-state">
          <text class="state-emoji">🍽️</text>
          <text class="state-text">附近暂无{{ s.label }}商家</text>
        </view>

        <scroll-view v-else-if="!s.expanded" class="zone-scroll" scroll-x>
          <view
            class="mini-card"
            v-for="item in s.list.slice(0, compactLimit)"
            :key="item.id"
            @tap="openShop(item)"
          >
            <view class="mini-top">
              <view class="mini-logo" :style="logoStyle(item)">{{ typeEmoji(item) }}</view>
              <text class="mini-dist">{{ formatDistance(item.distance) }}</text>
            </view>
            <text class="mini-name">{{ item.name }}</text>
            <view class="mini-meta">
              <text v-if="item.rating" class="mini-rating">★ {{ item.rating }}</text>
              <text v-if="item.cost" class="mini-cost">¥{{ item.cost }}/人</text>
            </view>
            <text class="mini-addr">{{ item.address || '地址暂无' }}</text>
          </view>
        </scroll-view>

        <view v-else class="zone-list">
          <view class="card" v-for="item in s.list" :key="item.id" @tap="openShop(item)">
            <view class="card-logo" :style="logoStyle(item)">{{ typeEmoji(item) }}</view>
            <view class="card-body">
              <view class="title-row">
                <text class="card-name">{{ item.name }}</text>
                <text class="card-dist">{{ formatDistance(item.distance) }}</text>
              </view>
              <view class="meta-row">
                <text v-if="item.rating" class="rating">★ {{ item.rating }}</text>
                <text v-if="item.cost" class="cost">人均 ¥{{ item.cost }}</text>
                <text class="tag">{{ item.type }}</text>
              </view>
              <view class="addr-row">
                <text class="addr-pin">📍</text>
                <text class="card-addr">{{ item.address || '地址暂无' }}</text>
              </view>
            </view>
          </view>

          <view v-if="s.list.length < s.count" class="zone-more-btn" @tap="loadMore(s)">
            {{ s.loadingMore ? '加载中…' : `加载更多（${s.list.length}/${s.count} 家）` }}
          </view>
          <view v-else class="zone-all">— 已显示全部 {{ s.count }} 家 —</view>
          <view class="zone-range">{{ rangeText(s.list) }}</view>
        </view>
      </view>
    </view>

    <view v-if="isMock" class="mock-tip">
      <text class="mock-icon">💡</text>
      <text class="mock-text">当前为演示数据。在 src/config.js 填入高德「Web服务」Key 后，即可显示你手机附近的真实商家。</text>
    </view>
    <view class="footer-tip">{{ isMock ? '演示数据' : '商家数据来自高德地图' }}</view>

    <!-- 今天吃什么：先转分类，再转店家 -->
    <view v-if="wheelOpen" class="wheel-mask" @touchmove.self.prevent="noop" @tap="noop">
      <view class="wheel-panel" @tap.stop="noop">
        <view class="wheel-top">
          <text class="wheel-title">🎡 今天吃什么</text>
          <text class="wheel-close" @tap="closeWheel">✕</text>
        </view>

        <text class="wheel-tip">{{ wheelTip }}</text>

        <view class="wheel-wrap">
          <view class="wheel-pointer"></view>

          <view
            v-if="wheelStage === 'category'"
            class="wheel-disc"
            :style="{ transform: `rotate(${catRotation}deg)`, background: wheelBackground(wheelCategories.length) }"
          >
            <view
              v-for="(c, i) in wheelCategories"
              :key="c.value"
              class="slice-label"
              :style="sliceStyle(i, wheelCategories.length, catRotation, 'category')"
            >{{ c.label }}</view>
          </view>

          <view
            v-else
            class="wheel-disc"
            :style="{ transform: `rotate(${shopRotation}deg)`, background: wheelBackground(wheelShops.length) }"
          >
            <view
              v-for="(item, i) in wheelShops"
              :key="item.id"
              class="slice-label"
              :style="sliceStyle(i, wheelShops.length, shopRotation, 'shop')"
            >{{ shortName(item.name, labelChars(wheelShops.length)) }}</view>
          </view>

          <view class="wheel-hub" @tap="spinCurrent">
            <text class="hub-text">{{ hubText }}</text>
          </view>
        </view>

        <text v-if="wheelStage === 'shop' && pickedCat" class="picked-tip">
          {{ wheelPoolHint }}
        </text>

        <view v-if="wheelStage === 'result' && shopWinner" class="winner-card">
          <view class="winner-logo" :style="logoStyle(shopWinner)">{{ typeEmoji(shopWinner) }}</view>
          <view class="winner-body">
            <text class="winner-badge">🏆 就吃这家</text>
            <text class="winner-name">{{ shopWinner.name }}</text>
            <view class="winner-meta-row">
              <text class="winner-meta">{{ shopWinner.type }} · {{ formatDistance(shopWinner.distance) }}</text>
              <text v-if="shopWinner.rating" class="winner-rating">★ {{ shopWinner.rating }}</text>
            </view>
            <text class="winner-addr">{{ shopWinner.address || '地址暂无' }}</text>
          </view>
        </view>

        <view class="wheel-actions">
          <template v-if="wheelStage === 'result'">
            <view class="wheel-btn primary" @tap="goWinner">去这家</view>
            <view class="wheel-btn" @tap="respinShop">再转店</view>
            <view class="wheel-btn" @tap="resetWheel">重选分类</view>
          </template>
          <text v-else class="wheel-hint">{{ spinning ? '转盘转动中…' : '点中间「开始」转起来' }}</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getLocation } from '../../utils/location'
import { searchAround, reverseGeocode, locateByIP, geocodeAddress, isAmapConfigured } from '../../api/amap'
import { AMAP_RADIUS } from '../../config'

const PAGE_SIZE = 25
// 转盘上最多摆多少家店：扇区太多文字会挤成一团
const WHEEL_MAX_SHOPS = 10

const CATEGORIES = [
  { label: '全部', value: '', keywords: '', icon: '🍱', bg: '#fff1e8' },
  { label: '快餐', value: 'fast', keywords: '快餐', icon: '🍔', bg: '#fff3e0' },
  { label: '火锅', value: 'hotpot', keywords: '火锅', icon: '🍲', bg: '#ffe9e3' },
  { label: '烧烤', value: 'bbq', keywords: '烧烤', icon: '🍢', bg: '#ffefe1' },
  { label: '面食', value: 'noodle', keywords: '面馆', icon: '🍜', bg: '#fff6de' },
  { label: '甜品', value: 'dessert', keywords: '甜品', icon: '🍰', bg: '#ffe9f2' },
  { label: '咖啡', value: 'coffee', keywords: '咖啡', icon: '☕', bg: '#ececf9' }
]

// "全部"不是分区，只作为回到所有分区的入口
const SECTIONS = CATEGORIES.filter(c => c.value)

// 店名/类型 → emoji 图标（没有图片数据时也能有辨识度）
const TYPE_EMOJI = [
  [/火锅|串串|麻辣烫|冒菜/, '🍲'],
  [/烧烤|烤肉|烤串|烤鱼/, '🍢'],
  [/拉面|面馆|米线|米粉|粉店/, '🍜'],
  [/快餐|汉堡|炸鸡|便当/, '🍔'],
  [/披萨|比萨/, '🍕'],
  [/寿司|日料/, '🍣'],
  [/烘焙|蛋糕|面包|甜品|冰淇淋|雪糕/, '🍰'],
  [/咖啡|星巴克|瑞幸|库迪|奶茶|喜茶|奈雪|茶百道|蜜雪|饮品/, '☕'],
  [/川菜|湘菜|麻辣|辣/, '🌶'],
  [/小吃|粥|汤包|饺子|包子|馄饨/, '🥟'],
  [/中餐|家常|东北|粤菜|本帮|餐厅|菜馆|饭店/, '🥘']
]

function typeEmojiOf(item) {
  const text = `${(item && item.type) || ''} ${(item && item.name) || ''}`
  for (let i = 0; i < TYPE_EMOJI.length; i++) {
    if (TYPE_EMOJI[i][0].test(text)) return TYPE_EMOJI[i][1]
  }
  return '🍽'
}

// 把 #ff7a45 这类颜色转成浅色底
function hexToRgba(hex, alpha) {
  const h = String(hex || '').replace('#', '')
  if (h.length !== 6) return `rgba(255, 122, 61, ${alpha})`
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export default {
  data() {
    return {
      categories: CATEGORIES,
      activeCat: '',
      keywordInput: '',
      location: null,
      locationText: '正在定位…',
      locationNote: '',
      locating: false,
      accuracy: 0,
      manualOpen: false,
      manualInput: '',
      sections: [],
      compactLimit: 6,
      radiusKm: Math.round(AMAP_RADIUS / 1000),
      sortRule: 'distance',
      wheelOpen: false,
      wheelStage: 'category',
      wheelCategories: SECTIONS,
      catRotation: 0,
      shopRotation: 0,
      catSpinning: false,
      shopSpinning: false,
      wheelPreparing: false,
      pickedCat: null,
      wheelPoolCount: 0,
      wheelShops: [],
      shopWinner: null,
      spinTimer: null,
      searchMode: false,
      searchKeyword: '',
      searchLoading: false,
      searchError: '',
      searchResults: [],
      isMock: !isAmapConfigured
    }
  },
  computed: {
    sourceText() {
      return this.isMock ? '演示数据' : '高德地图'
    },
    visibleSections() {
      if (!this.activeCat) return this.sections
      return this.sections.filter(s => s.value === this.activeCat)
    },
    totalCount() {
      return this.sections.reduce((sum, s) => sum + s.list.length, 0)
    },
    anyLoading() {
      return this.sections.some(s => s.loading)
    },
    spinning() {
      return this.catSpinning || this.shopSpinning || this.wheelPreparing
    },
    wheelTip() {
      if (this.wheelStage === 'category') return '第一步：转出今天的大类'
      if (this.wheelStage === 'result') return '就决定是你了！'
      return '第二步：再转出一家店'
    },
    hubText() {
      if (this.spinning) return '…'
      if (this.wheelStage === 'result') return '再来'
      return '开始'
    },
    wheelPoolHint() {
      if (!this.pickedCat) return ''
      const total = this.wheelPoolCount
      const shown = this.wheelShops.length
      if (total > shown) {
        return `已转到「${this.pickedCat.label}」 · 从 ${total} 家中随机挑 ${shown} 家上盘`
      }
      return `已转到「${this.pickedCat.label}」 · 从 ${shown} 家中转一家`
    }
  },
  onLoad() {
    this.relocate()
  },
  onPullDownRefresh() {
    const task = this.searchMode ? this.runSearch() : this.loadSections()
    task.finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    async relocate() {
      if (this.locating) return
      this.locating = true
      this.locationNote = ''
      this.locationText = '正在定位…'

      const loc = await getLocation()

      if (!loc.fallback) {
        this.location = loc
        this.accuracy = loc.accuracy || 0
        this.locationText = '定位成功，正在获取地址…'
        const addr = await reverseGeocode(loc.latitude, loc.longitude)
        this.locationText = addr || `当前位置 ${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`
        if (this.accuracy > 500) {
          this.locationNote = `当前定位精度约 ${this.formatAccuracy(this.accuracy)}，结果可能不够准。可以点「手动定位」输入你的小区或街道来校准。`
        }
      } else {
        // 精确定位失败，尝试按网络（IP）定位到城市
        const ipLoc = await locateByIP()
        if (ipLoc) {
          this.location = ipLoc
          const addr = await reverseGeocode(ipLoc.latitude, ipLoc.longitude)
          this.locationText = addr || ipLoc.city || '网络定位位置'
          this.locationNote =
            '没拿到精确定位，已改用网络定位（只能定位到城市）。请检查：浏览器地址栏左侧的「位置」权限是否允许，以及 Windows 设置 → 隐私和安全性 → 位置 是否已开启。'
        } else {
          this.location = loc
          this.locationText = '定位失败，显示默认区域'
          this.locationNote = `定位失败：${loc.error}。请允许浏览器获取位置，并开启 Windows 的定位服务。`
        }
        uni.showToast({ title: '无法获取精确定位', icon: 'none' })
      }

      this.locating = false
      await this.loadSections()
    },

    // 每个分类单独搜索；串行请求，避免高德免费 Key 的 QPS 限制导致部分分类失败
    async loadSections() {
      if (!this.location) return

      this.searchMode = false
      this.sections = SECTIONS.map(c => ({
        ...c,
        list: [],
        count: 0,
        page: 1,
        loading: true,
        loadingMore: false,
        error: '',
        expanded: this.activeCat ? c.value === this.activeCat : false
      }))

      for (let i = 0; i < this.sections.length; i++) {
        await this.loadSection(this.sections[i])
        if (i < this.sections.length - 1) {
          // 给免费 Key 的 QPS 留出间隔
          await new Promise(resolve => setTimeout(resolve, 350))
        }
      }

      // 同一家店只保留在第一个命中的分区里
      const seen = new Set()
      this.sections.forEach(s => {
        s.list = s.list.filter(item => {
          if (seen.has(item.id)) return false
          seen.add(item.id)
          return true
        })
      })
    },

    async loadSection(section) {
      if (!this.location) return
      section.loading = true
      section.error = ''
      try {
        const { list, count } = await searchAround({
          latitude: this.location.latitude,
          longitude: this.location.longitude,
          keywords: section.keywords,
          page: 1,
          pageSize: PAGE_SIZE,
          sortrule: this.sortRule
        })
        section.list = list
        section.count = count
        section.page = 1
      } catch (e) {
        section.error = e.message || '加载失败'
        section.list = []
        section.count = 0
      } finally {
        section.loading = false
      }
    },

    // 在高德 3km 半径内继续翻页，逐步加载更远的商家
    async loadMore(section) {
      if (!this.location || section.loadingMore) return
      if (section.list.length >= section.count) return

      section.loadingMore = true
      try {
        const { list, count } = await searchAround({
          latitude: this.location.latitude,
          longitude: this.location.longitude,
          keywords: section.keywords,
          page: section.page + 1,
          pageSize: PAGE_SIZE,
          sortrule: this.sortRule
        })
        section.page += 1
        if (count) section.count = count
        if (!list.length) {
          // 接口没有更多数据了
          section.count = section.list.length
          return
        }
        const seen = new Set(section.list.map(item => item.id))
        section.list = section.list.concat(list.filter(item => !seen.has(item.id)))
      } catch (e) {
        uni.showToast({ title: e.message || '加载失败', icon: 'none' })
      } finally {
        section.loadingMore = false
      }
    },

    maxDistance(list) {
      return (list || []).reduce((max, item) => Math.max(max, item.distance || 0), 0)
    },

    rangeText(list) {
      const max = this.maxDistance(list)
      return max
        ? `最远 ${this.formatDistance(max)} · ${this.radiusKm}km 内`
        : `${this.radiusKm}km 内`
    },

    // 清空搜索，回到分类列表
    clearSearch() {
      this.keywordInput = ''
      this.searchKeyword = ''
      this.searchResults = []
      this.searchError = ''
      this.searchLoading = false
      this.searchMode = false
    },

    // 输入框搜索：切到单独的结果区，不参与分类分区
    async runSearch() {
      const kw = (this.keywordInput || '').trim()
      if (!kw) {
        this.searchMode = false
        return
      }

      this.searchMode = true
      this.searchKeyword = kw
      this.searchLoading = true
      this.searchError = ''
      this.searchResults = []

      try {
        if (!this.location) {
          this.searchError = '还没有定位成功'
          return
        }
        const { list } = await searchAround({
          latitude: this.location.latitude,
          longitude: this.location.longitude,
          keywords: kw,
          sortrule: this.sortRule
        })
        this.searchResults = list
      } catch (e) {
        this.searchError = e.message || '加载失败'
      } finally {
        this.searchLoading = false
      }
    },

    toggleExpand(section) {
      section.expanded = !section.expanded
    },

    toggleManual() {
      this.manualOpen = !this.manualOpen
    },

    async applyManual() {
      const keyword = (this.manualInput || '').trim()
      if (!keyword) {
        uni.showToast({ title: '请输入小区、街道或城市', icon: 'none' })
        return
      }
      uni.showLoading({ title: '定位中…', mask: true })
      const geo = await geocodeAddress(keyword)
      uni.hideLoading()

      if (!geo) {
        uni.showToast({ title: '没找到这个地址，换个说法试试', icon: 'none' })
        return
      }

      this.manualOpen = false
      this.location = geo
      this.accuracy = 0
      this.locationText = geo.formattedAddress || keyword
      this.locationNote = ''
      await this.loadSections()
      uni.showToast({ title: '已按手动位置搜索', icon: 'none' })
    },

    formatAccuracy(meters) {
      if (meters >= 1000) return `${(meters / 1000).toFixed(1)} 公里`
      return `${Math.round(meters)} 米`
    },

    selectCat(value) {
      this.activeCat = value
      this.keywordInput = ''
      this.searchMode = false
      // 选中某个分类时，直接展开该分类的全部商家
      this.sections.forEach(s => {
        s.expanded = value ? s.value === value : false
      })
    },

    onSearch() {
      this.activeCat = ''
      this.sections.forEach(s => {
        s.expanded = false
      })
      this.runSearch()
    },

    changeSort(rule) {
      if (this.sortRule === rule) return
      this.sortRule = rule
      if (this.searchMode) {
        this.runSearch()
      } else {
        this.loadSections()
      }
    },

    formatDistance(meters) {
      if (!meters) return ''
      return meters < 1000 ? `${meters}m` : `${(meters / 1000).toFixed(1)}km`
    },

    typeEmoji(item) {
      return typeEmojiOf(item)
    },

    logoStyle(item) {
      return { background: hexToRgba(item && item.color, 0.14) }
    },

    // ---------- 今天吃什么大转盘 ----------
    noop() {},

    clearSpinTimer() {
      if (this.spinTimer) {
        clearTimeout(this.spinTimer)
        this.spinTimer = null
      }
    },

    openWheel() {
      if (!this.location) {
        uni.showToast({ title: '请先定位', icon: 'none' })
        return
      }
      this.clearSpinTimer()
      this.wheelOpen = true
      this.wheelStage = 'category'
      this.pickedCat = null
      this.wheelPoolCount = 0
      this.wheelShops = []
      this.shopWinner = null
      this.catSpinning = false
      this.shopSpinning = false
      this.wheelPreparing = false
    },

    closeWheel() {
      this.clearSpinTimer()
      this.wheelOpen = false
      this.catSpinning = false
      this.shopSpinning = false
      this.wheelPreparing = false
    },

    spinCurrent() {
      if (this.spinning) return
      if (this.wheelStage === 'category') {
        this.spinCategory()
      } else if (this.wheelStage === 'shop') {
        this.spinShop()
      } else {
        this.respinShop()
      }
    },

    // 指针在正上方，rotated 后本地方向 targetLocal 会转到指针处
    rotationDelta(current, targetLocal) {
      const currentMod = ((current % 360) + 360) % 360
      const targetMod = ((360 - targetLocal) % 360 + 360) % 360
      let delta = targetMod - currentMod
      if (delta < 0) delta += 360
      return delta
    },

    spinCategory() {
      const n = this.wheelCategories.length
      if (!n) return

      const index = Math.floor(Math.random() * n)
      const seg = 360 / n
      const targetLocal = index * seg + seg * (0.3 + Math.random() * 0.4)
      this.catRotation += (5 + Math.floor(Math.random() * 2)) * 360 + this.rotationDelta(this.catRotation, targetLocal)
      this.catSpinning = true

      this.clearSpinTimer()
      this.spinTimer = setTimeout(async () => {
        this.catSpinning = false
        this.wheelPreparing = true
        this.pickedCat = this.wheelCategories[index]

        const section = this.sections.find(s => s.value === this.pickedCat.value)
        const ready = await this.ensureSectionReady(section)
        this.wheelPreparing = false
        if (!this.wheelOpen) return

        if (!ready) {
          uni.showToast({ title: `附近暂时没有${this.pickedCat.label}店家`, icon: 'none' })
          this.pickedCat = null
          return
        }

        this.wheelPoolCount = section.list.length
        this.wheelShops = this.pickWheelShops(section.list)
        this.shopWinner = null
        this.wheelStage = 'shop'
      }, 4100)
    },

    spinShop() {
      const n = this.wheelShops.length
      if (!n) return

      const index = Math.floor(Math.random() * n)
      const seg = 360 / n
      const targetLocal = index * seg + seg * (0.3 + Math.random() * 0.4)
      this.shopRotation += (5 + Math.floor(Math.random() * 2)) * 360 + this.rotationDelta(this.shopRotation, targetLocal)
      this.shopSpinning = true

      this.clearSpinTimer()
      this.spinTimer = setTimeout(() => {
        this.shopSpinning = false
        if (!this.wheelOpen) return
        this.shopWinner = this.wheelShops[index]
        this.wheelStage = 'result'
      }, 4100)
    },

    async ensureSectionReady(section) {
      if (!section) return false
      // 分类还在加载时等它完成，避免重复请求触发 QPS 限制
      for (let i = 0; i < 24 && section.loading; i++) {
        await new Promise(resolve => setTimeout(resolve, 250))
      }
      if (!section.list.length && this.location) {
        await this.loadSection(section)
      }
      return section.list.length > 0
    },

    pickWheelShops(list) {
      // 洗牌后取前 N 家：机会均等，且扇区数量可控，文字不会挤在一起
      const pool = (list || []).slice()
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const tmp = pool[i]
        pool[i] = pool[j]
        pool[j] = tmp
      }
      return pool.slice(0, WHEEL_MAX_SHOPS)
    },

    // 扇区越多，每个扇区能放的字越少
    labelChars(n) {
      if (n <= 6) return 6
      if (n <= 8) return 5
      return 4
    },

    shortName(name, maxChars = 8) {
      const text = name || ''
      if (text.length <= maxChars) return text
      return `${text.slice(0, maxChars - 1)}…`
    },

    respinShop() {
      if (!this.pickedCat) return
      const section = this.sections.find(s => s.value === this.pickedCat.value)
      if (!section || !section.list.length) {
        uni.showToast({ title: '暂时没有可转的店家', icon: 'none' })
        return
      }
      this.wheelPoolCount = section.list.length
      this.wheelShops = this.pickWheelShops(section.list)
      this.shopWinner = null
      this.shopSpinning = false
      this.wheelStage = 'shop'
      this.clearSpinTimer()
      setTimeout(() => {
        if (this.wheelOpen) this.spinShop()
      }, 80)
    },

    resetWheel() {
      this.clearSpinTimer()
      this.wheelStage = 'category'
      this.pickedCat = null
      this.wheelPoolCount = 0
      this.wheelShops = []
      this.shopWinner = null
      this.catSpinning = false
      this.shopSpinning = false
      this.wheelPreparing = false
    },

    goWinner() {
      if (this.shopWinner) this.openShop(this.shopWinner)
    },

    wheelBackground(n) {
      const colors = ['#ff7a3d', '#ffb020', '#52c41a', '#1890ff', '#722ed1', '#eb2f96', '#13c2c2', '#fa541c']
      const total = n || 1
      const seg = 360 / total
      const stops = []
      for (let i = 0; i < total; i++) {
        stops.push(`${colors[i % colors.length]} ${i * seg}deg ${(i + 1) * seg}deg`)
      }
      return `conic-gradient(from 0deg, ${stops.join(', ')})`
    },

    sliceStyle(index, total, rotation = 0, stage = 'shop') {
      const n = total || 1
      const seg = 360 / n
      const angle = index * seg + seg / 2
      // 内联样式里的 rpx 不一定会被转换，用 upx2px 先换算成 px
      const radiusPx = uni.upx2px(215)

      // 文字所在半径处的弦长决定可用宽度；单扇区时弦长公式退化，直接给整段
      const chordPx = n <= 2
        ? 2 * radiusPx
        : 2 * radiusPx * Math.sin((seg * Math.PI) / 360)
      const isCat = stage === 'category'
      const maxWidthPx = uni.upx2px(isCat ? 190 : 200)
      const widthPx = Math.max(
        uni.upx2px(60),
        Math.min(maxWidthPx, chordPx * 0.96)
      )

      // 字号随宽度和字数收缩，避免文字伸出扇区互相压住
      const chars = isCat ? 3 : this.labelChars(n)
      const maxFontRpx = isCat ? 26 : n <= 6 ? 22 : n <= 8 ? 20 : 18
      const fontPx = Math.max(
        10,
        Math.min(uni.upx2px(maxFontRpx), (widthPx - uni.upx2px(6)) / chars)
      )
      const linePx = Math.round(fontPx * 1.5)

      return {
        width: `${widthPx}px`,
        marginLeft: `${-widthPx / 2}px`,
        marginTop: `${-linePx / 2}px`,
        lineHeight: `${linePx}px`,
        fontSize: `${fontPx}px`,
        // 先摆到扇区中线，再反向抵消转盘角度：文字始终水平，转盘停下后不会倒过来
        transform: `rotate(${angle}deg) translateY(-${radiusPx}px) rotate(${-(angle + rotation)}deg)`
      }
    },

    openShop(item) {
      if (!item.latitude || !item.longitude) {
        uni.showToast({ title: '该商家暂无位置信息', icon: 'none' })
        return
      }
      uni.openLocation({
        latitude: item.latitude,
        longitude: item.longitude,
        name: item.name,
        address: item.address || '',
        fail: () => uni.showToast({ title: '无法打开地图', icon: 'none' })
      })
    }
  }
}
</script>

<style>
.page {
  min-height: 100vh;
  background: #f5f6f8;
  padding-bottom: 40rpx;
}

.hero {
  position: relative;
  overflow: hidden;
  background: linear-gradient(180deg, #ff6a3a 0%, #ff3d2e 100%);
  padding: 24rpx 28rpx 104rpx;
  border-radius: 0 0 40rpx 40rpx;
}

.hero-deco {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.09);
  pointer-events: none;
}

.deco-a {
  width: 360rpx;
  height: 360rpx;
  right: -120rpx;
  top: -140rpx;
}

.deco-b {
  width: 200rpx;
  height: 200rpx;
  left: -80rpx;
  bottom: -60rpx;
  background: rgba(255, 255, 255, 0.06);
}

.loc-row {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  margin-bottom: 26rpx;
}

.loc-pill {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 72%;
  background: rgba(255, 255, 255, 0.18);
  border: 1rpx solid rgba(255, 255, 255, 0.28);
  border-radius: 999rpx;
  padding: 10rpx 20rpx;
}

.loc-pin {
  font-size: 22rpx;
  margin-right: 8rpx;
}

.loc-text {
  flex: 1;
  min-width: 0;
  color: #ffffff;
  font-size: 24rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.loc-caret {
  color: rgba(255, 255, 255, 0.8);
  font-size: 20rpx;
  margin-left: 8rpx;
}

.loc-action {
  flex-shrink: 0;
  color: rgba(255, 255, 255, 0.92);
  font-size: 22rpx;
  margin-left: auto;
  padding: 10rpx 0 10rpx 20rpx;
}

.hero-title-row {
  position: relative;
  z-index: 2;
  margin: 0 4rpx 26rpx;
}

.hero-title {
  display: block;
  font-size: 44rpx;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 1rpx;
}

.hero-sub {
  display: block;
  margin-top: 8rpx;
  font-size: 22rpx;
  color: rgba(255, 255, 255, 0.75);
}

.manual-box {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  margin-top: 16rpx;
  background: #ffffff;
  border-radius: 24rpx;
  padding: 8rpx 8rpx 8rpx 24rpx;
  box-shadow: 0 14rpx 30rpx rgba(150, 30, 15, 0.18);
}

.manual-input {
  flex: 1;
  min-width: 0;
  font-size: 26rpx;
  height: 60rpx;
  color: #1f2329;
}

.manual-btn {
  flex-shrink: 0;
  background: #fff1ec;
  color: #ff4d2d;
  font-weight: 600;
  font-size: 24rpx;
  padding: 14rpx 30rpx;
  border-radius: 18rpx;
}

.search-box {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  background: #ffffff;
  border-radius: 999rpx;
  padding: 10rpx 10rpx 10rpx 28rpx;
  box-shadow: 0 14rpx 30rpx rgba(150, 30, 15, 0.18);
}

.search-icon {
  color: #b7bcc4;
  font-size: 36rpx;
  margin-right: 12rpx;
}

.search-input {
  flex: 1;
  min-width: 0;
  font-size: 28rpx;
  height: 64rpx;
  color: #1f2329;
}

.search-placeholder {
  color: #b7bcc4;
}

.search-clear {
  flex-shrink: 0;
  color: #c1c5cc;
  font-size: 24rpx;
  padding: 8rpx 14rpx;
}

.search-btn {
  flex-shrink: 0;
  background: linear-gradient(135deg, #ff7a3d 0%, #ff3d2e 100%);
  color: #ffffff;
  font-size: 26rpx;
  font-weight: 600;
  padding: 16rpx 34rpx;
  border-radius: 999rpx;
}

/* 金刚区 */
.quick-card {
  position: relative;
  z-index: 3;
  display: flex;
  flex-wrap: wrap;
  margin: -60rpx 24rpx 0;
  padding: 28rpx 8rpx 16rpx;
  background: #ffffff;
  border-radius: 32rpx;
  box-shadow: 0 14rpx 36rpx rgba(31, 35, 41, 0.09);
}

.quick-item {
  width: 25%;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 6rpx 0 14rpx;
}

.quick-icon {
  width: 88rpx;
  height: 88rpx;
  border-radius: 28rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 42rpx;
  line-height: 1;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.quick-icon-wheel {
  background: linear-gradient(135deg, #f1e7ff 0%, #ffe8f1 100%);
}

.quick-item.active .quick-icon {
  box-shadow: inset 0 0 0 3rpx #ff4d2d;
  transform: scale(1.04);
}

.quick-label {
  margin-top: 12rpx;
  font-size: 24rpx;
  color: #4b5058;
}

.quick-item.active .quick-label {
  color: #ff3d2e;
  font-weight: 700;
}

.loc-note {
  display: flex;
  align-items: flex-start;
  margin: 20rpx 24rpx 0;
  padding: 20rpx 24rpx;
  background: #fff8e8;
  border: 1rpx solid #ffe9bf;
  color: #9a6a12;
  font-size: 23rpx;
  line-height: 1.6;
  border-radius: 20rpx;
}

.loc-note-icon {
  flex-shrink: 0;
  font-size: 24rpx;
  margin-right: 10rpx;
}

.loc-note-text {
  flex: 1;
  min-width: 0;
}

.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 34rpx 28rpx 18rpx;
}

.list-head-left {
  display: flex;
  align-items: baseline;
  min-width: 0;
}

.list-title {
  font-size: 36rpx;
  font-weight: 700;
  color: #1f2329;
  letter-spacing: 0.5rpx;
}

.list-sub {
  font-size: 22rpx;
  color: #9aa0a8;
  margin-left: 12rpx;
}

.sort-tabs {
  display: flex;
  flex-shrink: 0;
  background: #eceef1;
  border-radius: 999rpx;
  padding: 4rpx;
}

.sort-tab {
  font-size: 22rpx;
  color: #6b7078;
  padding: 8rpx 22rpx;
  border-radius: 999rpx;
}

.sort-tab.active {
  background: #ffffff;
  color: #ff3d2e;
  font-weight: 700;
  box-shadow: 0 4rpx 10rpx rgba(31, 35, 41, 0.08);
}

.zone {
  background: #ffffff;
  border-radius: 28rpx;
  margin: 0 24rpx 20rpx;
  padding: 24rpx 0 10rpx;
  overflow: hidden;
  box-shadow: 0 8rpx 24rpx rgba(31, 35, 41, 0.045);
}

.zone-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24rpx 18rpx;
}

.zone-title-wrap {
  display: flex;
  align-items: center;
  min-width: 0;
}

.zone-icon-badge {
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  background: #f5f6f8;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 30rpx;
  line-height: 1;
  margin-right: 12rpx;
  flex-shrink: 0;
}

.zone-title {
  font-size: 30rpx;
  font-weight: 700;
  color: #23272e;
}

.zone-count {
  font-size: 22rpx;
  color: #a0a5ad;
  margin-left: 10rpx;
}

.zone-more {
  flex-shrink: 0;
  font-size: 24rpx;
  color: #ff5a36;
  margin-left: 16rpx;
}

.zone-cancel {
  flex-shrink: 0;
  font-size: 24rpx;
  color: #8a8f99;
  margin-left: 16rpx;
}

.zone-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 34rpx 24rpx 46rpx;
}

.state-emoji {
  font-size: 54rpx;
  line-height: 1;
  margin-bottom: 14rpx;
}

.state-text {
  font-size: 24rpx;
  color: #9aa0a8;
  line-height: 1.6;
  text-align: center;
}

.state-btn {
  margin-top: 18rpx;
  color: #ff4d2d;
  background: #fff1ec;
  font-size: 24rpx;
  padding: 12rpx 38rpx;
  border-radius: 999rpx;
}

.zone-scroll {
  white-space: nowrap;
  padding: 0 24rpx 18rpx;
  box-sizing: border-box;
}

.mini-card {
  display: inline-block;
  vertical-align: top;
  white-space: normal;
  width: 240rpx;
  margin-right: 18rpx;
  background: linear-gradient(180deg, #fbfbfc 0%, #f6f7f9 100%);
  border: 1rpx solid #f1f2f4;
  border-radius: 24rpx;
  padding: 20rpx;
  box-sizing: border-box;
}

.mini-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14rpx;
}

.mini-logo {
  width: 72rpx;
  height: 72rpx;
  border-radius: 20rpx;
  font-size: 36rpx;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mini-dist {
  font-size: 20rpx;
  color: #9aa0a8;
  background: #ffffff;
  padding: 2rpx 12rpx;
  border-radius: 999rpx;
}

.mini-name {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  font-size: 26rpx;
  font-weight: 600;
  color: #23272e;
  line-height: 1.35;
  height: 70rpx;
}

.mini-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8rpx;
  font-size: 20rpx;
}

.mini-rating {
  color: #ff8a00;
  font-weight: 600;
}

.mini-cost {
  color: #8a8f99;
}

.mini-addr {
  display: block;
  margin-top: 8rpx;
  font-size: 20rpx;
  color: #a0a5ad;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.zone-list {
  padding: 0 24rpx;
}

.zone-more-btn {
  width: 340rpx;
  margin: 8rpx auto 18rpx;
  text-align: center;
  font-size: 24rpx;
  font-weight: 600;
  color: #ff5a36;
  background: #fff1ec;
  border-radius: 999rpx;
  padding: 14rpx 0;
}

.zone-all {
  text-align: center;
  font-size: 22rpx;
  color: #b0b5bd;
  padding: 6rpx 0 12rpx;
}

.zone-range {
  text-align: center;
  font-size: 20rpx;
  color: #c1c5cc;
  padding-bottom: 14rpx;
}

/* 骨架屏 */
.skel {
  background: linear-gradient(90deg, #f1f2f4 25%, #f7f8fa 37%, #f1f2f4 63%);
  background-size: 400% 100%;
  animation: skel-shimmer 1.4s ease infinite;
  border-radius: 8rpx;
}

@keyframes skel-shimmer {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}

.skel-logo {
  width: 104rpx;
  height: 104rpx;
  border-radius: 26rpx;
  flex-shrink: 0;
  margin-right: 22rpx;
}

.skel-line {
  height: 22rpx;
  margin-bottom: 14rpx;
  border-radius: 6rpx;
}

.skel-mini-logo {
  width: 72rpx;
  height: 72rpx;
  border-radius: 20rpx;
  margin-bottom: 18rpx;
}

.card {
  display: flex;
  background: #fafbfc;
  border: 1rpx solid #f1f2f4;
  border-radius: 24rpx;
  padding: 24rpx;
  margin-bottom: 16rpx;
}

.card-logo {
  width: 104rpx;
  height: 104rpx;
  border-radius: 26rpx;
  font-size: 46rpx;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 22rpx;
  flex-shrink: 0;
}

.card-body {
  flex: 1;
  min-width: 0;
}

.title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-name {
  flex: 1;
  min-width: 0;
  font-size: 30rpx;
  font-weight: 700;
  color: #1f2329;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.card-dist {
  flex-shrink: 0;
  margin-left: 16rpx;
  font-size: 21rpx;
  color: #ff5a36;
  background: #fff1ec;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
}

.meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 12rpx;
}

.rating {
  font-size: 22rpx;
  color: #ff8a00;
  font-weight: 600;
  margin-right: 14rpx;
}

.cost {
  font-size: 22rpx;
  color: #8a8f99;
  margin-right: 14rpx;
}

.tag {
  font-size: 20rpx;
  color: #6b7078;
  background: #eef0f3;
  padding: 3rpx 12rpx;
  border-radius: 8rpx;
}

.addr-row {
  display: flex;
  align-items: center;
  margin-top: 10rpx;
  min-width: 0;
}

.addr-pin {
  flex-shrink: 0;
  font-size: 20rpx;
  margin-right: 6rpx;
}

.card-addr {
  flex: 1;
  min-width: 0;
  font-size: 22rpx;
  color: #9aa0a8;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.mock-tip {
  display: flex;
  align-items: flex-start;
  margin: 8rpx 24rpx 0;
  padding: 20rpx 24rpx;
  background: #fff8e8;
  border: 1rpx solid #ffe9bf;
  border-radius: 20rpx;
  font-size: 22rpx;
  color: #9a6a12;
  line-height: 1.6;
}

.mock-icon {
  flex-shrink: 0;
  margin-right: 10rpx;
}

.mock-text {
  flex: 1;
  min-width: 0;
}

.footer-tip {
  text-align: center;
  font-size: 22rpx;
  color: #b8bdc5;
  padding: 32rpx 0 12rpx;
}

/* 大转盘弹层 */
.wheel-mask {
  position: fixed;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 999;
  background: rgba(22, 17, 14, 0.66);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24rpx;
  box-sizing: border-box;
}

.wheel-panel {
  width: 100%;
  max-height: 94vh;
  background: linear-gradient(180deg, #fff7ef 0%, #ffffff 45%);
  border-radius: 40rpx;
  padding: 30rpx 24rpx 26rpx;
  box-sizing: border-box;
  overflow-y: auto;
  box-shadow: 0 30rpx 80rpx rgba(60, 20, 5, 0.28);
}

.wheel-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.wheel-title {
  font-size: 36rpx;
  font-weight: 800;
  color: #2a1d18;
  letter-spacing: 0.5rpx;
}

.wheel-close {
  width: 52rpx;
  height: 52rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
  color: #a99c95;
  background: #f4efeb;
  border-radius: 50%;
}

.wheel-tip {
  display: block;
  text-align: center;
  font-size: 24rpx;
  color: #a0826f;
  margin-top: 14rpx;
}

.wheel-wrap {
  position: relative;
  width: 620rpx;
  height: 620rpx;
  margin: 28rpx auto 8rpx;
}

.wheel-pointer {
  position: absolute;
  top: -8rpx;
  left: 50%;
  margin-left: -24rpx;
  width: 0;
  height: 0;
  border-left: 24rpx solid transparent;
  border-right: 24rpx solid transparent;
  border-top: 56rpx solid #ff3b2f;
  z-index: 9;
  filter: drop-shadow(0 8rpx 10rpx rgba(255, 59, 47, 0.35));
}

.wheel-disc {
  width: 620rpx;
  height: 620rpx;
  border-radius: 50%;
  position: relative;
  transition: transform 4s cubic-bezier(0.12, 0.78, 0.16, 1);
  box-shadow: inset 0 0 0 16rpx #ffffff, 0 18rpx 44rpx rgba(255, 92, 54, 0.22);
}

.slice-label {
  position: absolute;
  left: 50%;
  top: 50%;
  /* 宽度、字号、位置和反向旋转都由 sliceStyle 内联设置 */
  text-align: center;
  color: #ffffff;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  /* 和转盘同节奏：文字反向旋转，旋转过程中保持水平，停下后不会倒过来 */
  transition: transform 4s cubic-bezier(0.12, 0.78, 0.16, 1);
}

.wheel-hub {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 156rpx;
  height: 156rpx;
  margin-left: -78rpx;
  margin-top: -78rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff7a3d 0%, #ff3d2e 100%);
  box-shadow: 0 12rpx 28rpx rgba(255, 61, 46, 0.38), inset 0 0 0 6rpx rgba(255, 255, 255, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 6;
}

.hub-text {
  font-size: 30rpx;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 2rpx;
}

.picked-tip {
  display: block;
  text-align: center;
  font-size: 23rpx;
  color: #d2552f;
  margin-top: 10rpx;
}

.winner-card {
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, #fff3e6 0%, #fffaf4 100%);
  border: 1rpx solid #ffe2c6;
  border-radius: 24rpx;
  padding: 22rpx;
  margin-top: 20rpx;
  box-shadow: 0 8rpx 20rpx rgba(255, 122, 61, 0.08);
}

.winner-logo {
  width: 92rpx;
  height: 92rpx;
  border-radius: 22rpx;
  font-size: 42rpx;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 18rpx;
  flex-shrink: 0;
}

.winner-body {
  flex: 1;
  min-width: 0;
}

.winner-badge {
  display: inline-block;
  font-size: 20rpx;
  color: #ff6a2b;
  background: #fff0e4;
  border-radius: 8rpx;
  padding: 2rpx 10rpx;
  margin-bottom: 6rpx;
}

.winner-name {
  display: block;
  font-size: 30rpx;
  font-weight: 700;
  color: #2a1d18;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.winner-meta-row {
  display: flex;
  align-items: center;
  margin-top: 6rpx;
}

.winner-meta {
  font-size: 22rpx;
  color: #a0806f;
}

.winner-rating {
  font-size: 22rpx;
  color: #ff8a00;
  font-weight: 600;
  margin-left: 12rpx;
}

.winner-addr {
  display: block;
  font-size: 21rpx;
  color: #b09a8c;
  margin-top: 6rpx;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.wheel-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 24rpx;
}

.wheel-btn {
  margin: 6rpx 10rpx;
  padding: 16rpx 36rpx;
  border-radius: 999rpx;
  border: 1rpx solid #ffd4c6;
  background: #ffffff;
  color: #ff4d2d;
  font-size: 25rpx;
  font-weight: 600;
  box-shadow: 0 6rpx 16rpx rgba(255, 92, 54, 0.08);
}

.wheel-btn.primary {
  background: linear-gradient(135deg, #ff7a3d 0%, #ff3d2e 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 12rpx 24rpx rgba(255, 61, 46, 0.3);
}

.wheel-hint {
  font-size: 22rpx;
  color: #b8aca5;
}
</style>

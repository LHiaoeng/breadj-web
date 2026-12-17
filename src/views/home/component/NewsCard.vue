<script setup lang="ts">
import { computed, h, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { Empty, useBreakpoint } from 'antdv-next'
import type { ListyRef } from 'antdv-next'
import {
    ArrowsAltOutlined,
    ExportOutlined,
    EyeOutlined,
    FireOutlined,
    InfoCircleOutlined,
    MessageOutlined,
    ReloadOutlined,
    StarFilled,
    VerticalAlignTopOutlined
} from '@antdv-next/icons'
import IconFont from '@/components/common/IconFont'
import getWeiboHot from '@/api/news/weibo'
import { getBilibiliHot } from '@/api/news/bilibili'
import { getDouyinHot } from '@/api/news/douyin'
import getZhihuHot from '@/api/news/zhihu'
import { getDoubanMovieHot } from '@/api/news/douban'
import { useMainLayoutStore } from '@/store/modules/MainLayoutStore'
import { storeToRefs } from 'pinia'
import getLolAnnouncementNews from '@/api/news/lol'
import { getMythicShopV2 } from '@/api/lol/mythicShop'
import { useRouter } from 'vue-router'
import {
    formatMythicShopDataForNewsCard,
    goToMythicShop,
    getItemTagConfig
} from '@/views/lol/mythicShop/helpers'
import getHupuLolNews from '@/api/news/hupu'
import {
    buildProxyImageUrl,
    collectDoubanFilterTags,
    formatCompactCount,
    formatCompactZhihuHot,
    formatDisplayDate,
    getDoubanScoreClass,
    getDoubanTags,
    getItemHref,
    hasDetailPreview,
    hasDoubanTag
} from './newsCardHelpers'

const mainLayoutStore = useMainLayoutStore()
const router = useRouter()

const { isShowNewsCard } = storeToRefs(mainLayoutStore)

// 抽象新闻平台配置
const newsPlatforms = [
    {
        key: 'lol',
        tab: 'LOL公告',
        icon: 'icon-lol1',
        fetchMethod: getLolAnnouncementNews
    },
    {
        key: 'lolMythicShop',
        tab: 'LOL神话商店',
        icon: 'icon-lol1',
        fetchMethod: getMythicShopV2
    },
    {
        key: 'hupuLolNews',
        tab: '虎扑LOL热榜',
        icon: 'icon-lol1',
        fetchMethod: getHupuLolNews
    },
    {
        key: 'weibo',
        tab: '微博热搜',
        icon: 'icon-weibo1',
        fetchMethod: getWeiboHot
    },
    {
        key: 'bilibili',
        tab: 'bilibili热搜',
        icon: 'icon-bzhan',
        fetchMethod: getBilibiliHot
    },
    {
        key: 'douyin',
        tab: '抖音热点榜',
        icon: 'icon-douyin',
        fetchMethod: getDouyinHot
    },
    {
        key: 'zhihu',
        tab: '知乎热榜',
        icon: 'icon-zhihu',
        fetchMethod: getZhihuHot
    },
    {
        key: 'doubanMovie',
        tab: '豆瓣电影',
        icon: 'icon-doubanwang',
        fetchMethod: getDoubanMovieHot
    }
]

const screens = useBreakpoint()
const isMobile = computed(() => !screens.value.md)
const isDesktop = computed(() => Boolean(screens.value.lg))

// 区分触屏/无 hover 设备（手机、iPad、平板）与桌面键鼠设备，避免平板端无法触发 hover Popover
const isTouchDevice = ref(false)
let touchMediaQuery: MediaQueryList | null = null
const updateTouchCapability = () => {
    isTouchDevice.value = Boolean(touchMediaQuery?.matches)
}

const useSheetPreview = computed(() => isMobile.value || isTouchDevice.value)
const selectedDoubanTag = ref('')
const doubanFilterTags = computed(() =>
    collectDoubanFilterTags(contentList.doubanMovie || [])
)
const showDoubanFilterBar = computed(
    () => key.value === 'doubanMovie' && doubanFilterTags.value.length > 1
)
const listHeight = computed(() => {
    const baseHeight = isMobile.value ? 156 : 140
    if (!showDoubanFilterBar.value) return baseHeight
    return baseHeight - (isMobile.value ? 34 : 30)
})
const listyStyles = computed(() => ({
    item: {
        paddingBlock: isMobile.value ? '7px' : '6px',
        paddingInline: isMobile.value ? '10px' : '14px'
    }
}))

const listyRef = ref<ListyRef | null>(null)

const backTop = () => {
    listyRef.value?.scrollTo({ top: 0 })
}

// 动态生成 tabList
const tabList = newsPlatforms.map((platform) => ({
    key: platform.key,
    label: platform.tab,
    icon: h(IconFont, { type: platform.icon })
}))

const contentList = reactive<Record<string, any[]>>({})
const brokenCovers = reactive<Record<string, boolean>>({})

const key = ref(newsPlatforms[0].key)
const loading = ref(false)
let requestSeq = 0
const simpleEmptyImage = Empty.PRESENTED_IMAGE_SIMPLE

const previewOpen = ref(false)
const previewItem = ref<any>(null)

watch(useSheetPreview, (useSheet) => {
    if (!useSheet) {
        previewOpen.value = false
    }
})

const currentPlatformLabel = computed(
    () => newsPlatforms.find((p) => p.key === key.value)?.tab || '资讯'
)

watch(doubanFilterTags, (tags) => {
    if (selectedDoubanTag.value && !tags.includes(selectedDoubanTag.value)) {
        selectedDoubanTag.value = ''
    }
})

const selectDoubanTag = (tag: string) => {
    selectedDoubanTag.value = selectedDoubanTag.value === tag ? '' : tag
    backTop()
}

const currentItems = computed(() => {
    const rawList = contentList[key.value] || []
    let list =
        key.value === 'lolMythicShop' ? rawList.filter((entry) => entry.type === 'item') : rawList
    if (key.value === 'doubanMovie' && selectedDoubanTag.value) {
        list = list.filter((entry) => hasDoubanTag(entry, selectedDoubanTag.value))
    }
    return list.map((item, idx) => ({
        ...item,
        _rank: idx + 1
    }))
})

const getRowKey = (item: any, index: number) => item.anchorId || item.id || item.url || index

const getRankClass = (rank: number) => {
    if (rank === 1) return 'rank-top-1'
    if (rank === 2) return 'rank-top-2'
    if (rank === 3) return 'rank-top-3'
    return ''
}

const getCoverProxyUrl = (cover?: string) => {
    if (!cover || brokenCovers[cover]) return ''
    return buildProxyImageUrl(cover)
}

const handleCoverError = (cover?: string) => {
    if (cover) {
        brokenCovers[cover] = true
    }
}

const openMobilePreview = (item: any) => {
    previewItem.value = item
    previewOpen.value = true
}

const isHotSearchTab = (tabKey: string) =>
    tabKey === 'weibo' || tabKey === 'bilibili' || tabKey === 'douyin'

/**
 * 新闻类型数据存放
 * 有5种样式,
 * 1 news 默认, 分配给新闻/娱乐/纯其他
 * 2 inform 公告 分配给官方及下列
 * 3 event 赛事 分配给赛事及下列
 * 4 amusement 娱乐 ->分配给视频及下列
 * 5 tutorial 教学 ->分配给教学及下列
 * 若资讯里出现视频标签,也就是去往视频中心的,就默认使用video.
 * */
const lolTagIdsTagsKey: Record<string, { n_tag: string; n_class: string; c_tag: string }> = {
    ndefault: { n_tag: '默认', n_class: 'news', c_tag: '新闻' },
    video: { n_tag: '带视频id', n_class: 'amusement', c_tag: '视频' },
    1253: { n_tag: '视频', n_class: 'amusement', c_tag: '视频' },
    1254: { n_tag: '视频-娱乐', n_class: 'amusement', c_tag: '视频' },
    1255: { n_tag: '视频-娱乐-主播视频', n_class: 'amusement', c_tag: '视频' },
    1256: { n_tag: '视频-娱乐-精彩操作', n_class: 'amusement', c_tag: '视频' },
    1257: { n_tag: '视频-娱乐-欢乐搞笑', n_class: 'amusement', c_tag: '视频' },
    1258: { n_tag: '视频-娱乐-同人动画', n_class: 'amusement', c_tag: '视频' },
    1259: { n_tag: '视频-娱乐-其他', n_class: 'amusement', c_tag: '视频' },
    1260: { n_tag: '视频-赛事', n_class: 'amusement', c_tag: '视频' },
    1261: { n_tag: '视频-赛事-比赛集锦', n_class: 'amusement', c_tag: '视频' },
    1262: { n_tag: '视频-赛事-人物采访', n_class: 'amusement', c_tag: '视频' },
    1263: { n_tag: '视频-赛事-分析评论', n_class: 'amusement', c_tag: '视频' },
    1264: { n_tag: '视频-赛事-其他', n_class: 'amusement', c_tag: '视频' },
    1496: { n_tag: '视频-赛事-全场回顾', n_class: 'amusement', c_tag: '视频' },
    1265: { n_tag: '视频-教学', n_class: 'amusement', c_tag: '视频' },
    1266: { n_tag: '视频-教学-外服抢先看', n_class: 'amusement', c_tag: '视频' },
    1267: { n_tag: '视频-教学-玩法教学', n_class: 'amusement', c_tag: '视频' },
    1268: { n_tag: '视频-教学-版本解读', n_class: 'amusement', c_tag: '视频' },
    1269: { n_tag: '视频-教学-其他', n_class: 'amusement', c_tag: '视频' },
    1270: { n_tag: '视频-官方', n_class: 'amusement', c_tag: '视频' },
    1271: { n_tag: '视频-官方-CG动画', n_class: 'amusement', c_tag: '视频' },
    1272: { n_tag: '视频-官方-音乐作品', n_class: 'amusement', c_tag: '视频' },
    1273: { n_tag: '视频-官方-英雄', n_class: 'amusement', c_tag: '视频' },
    1274: { n_tag: '视频-官方-皮肤', n_class: 'amusement', c_tag: '视频' },
    1275: { n_tag: '视频-官方-开发者基地', n_class: 'amusement', c_tag: '视频' },
    1276: { n_tag: '视频-官方-其他', n_class: 'amusement', c_tag: '视频' },
    1278: { n_tag: '娱乐趣闻', n_class: 'news', c_tag: '娱乐' },
    1279: { n_tag: '娱乐与趣闻', n_class: 'news', c_tag: '娱乐' },
    1280: { n_tag: '赛事', n_class: 'event', c_tag: '赛事' },
    1281: { n_tag: '赛事-国内赛事', n_class: 'event', c_tag: '赛事' },
    1282: { n_tag: '赛事-其他赛区', n_class: 'event', c_tag: '赛事' },
    1283: { n_tag: '赛事-国际赛事', n_class: 'event', c_tag: '赛事' },
    1284: { n_tag: '赛事-其他', n_class: 'event', c_tag: '赛事' },
    1285: { n_tag: '教学', n_class: 'tutorial', c_tag: '教学' },
    1286: { n_tag: '教学-英雄教学', n_class: 'tutorial', c_tag: '教学' },
    1287: { n_tag: '教学-综合攻略', n_class: 'tutorial', c_tag: '教学' },
    1288: { n_tag: '教学-版本解读', n_class: 'tutorial', c_tag: '教学' },
    1289: { n_tag: '教学-外服快讯', n_class: 'tutorial', c_tag: '教学' },
    1290: { n_tag: '教学-其他', n_class: 'tutorial', c_tag: '教学' },
    1291: { n_tag: '官方', n_class: 'inform', c_tag: '官方' },
    1292: { n_tag: '官方-公告', n_class: 'inform', c_tag: '公告' },
    1293: { n_tag: '官方-新闻', n_class: 'inform', c_tag: '新闻' },
    1294: { n_tag: '官方-其他', n_class: 'inform', c_tag: '其他' },
    1334: { n_tag: '官方-版本', n_class: 'inform', c_tag: '版本' },
    1569: { n_tag: '官方-论坛', n_class: 'inform', c_tag: '论坛' },
    1295: { n_tag: '其他', n_class: 'news', c_tag: '其他' },
    1934: { n_tag: '掌盟', n_class: 'news', c_tag: '新闻' },
    1938: { n_tag: '掌盟-图文', n_class: 'news', c_tag: '新闻' },
    1940: { n_tag: '掌盟-教学', n_class: 'tutorial', c_tag: '教学' },
    1939: { n_tag: '掌盟-视频', n_class: 'amusement', c_tag: '视频' },
    1941: { n_tag: '掌盟-教学', n_class: 'amusement', c_tag: '视频' },
    1942: { n_tag: '掌盟-娱乐', n_class: 'amusement', c_tag: '视频' }
}

const getItemTags = (categoryType: string, isChromas?: string) => {
    return getItemTagConfig(categoryType, isChromas)
}

const getLolTagColor = (tag?: string) => {
    if (tag === '视频') return 'orange'
    if (tag === '新闻') return 'green'
    if (tag === '赛事') return 'purple'
    if (tag === '教学') return 'cyan'
    return 'blue'
}

// 通用的新闻获取方法
const fetchNews = async (platformKey: string) => {
    const platform = newsPlatforms.find((p) => p.key === platformKey)
    if (!platform) return

    requestSeq += 1
    const currentSeq = requestSeq
    if (key.value === platformKey) {
        loading.value = true
    }
    try {
        const ret = await platform.fetchMethod()
        if (currentSeq !== requestSeq) return

        let nextItems: any[] = []
        if (platformKey === 'lol' && Array.isArray(ret.data)) {
            nextItems = ret.data.map((tempOne) => {
                let backKey = lolTagIdsTagsKey.ndefault

                if (tempOne.vid) {
                    backKey = lolTagIdsTagsKey.video
                } else if (tempOne.tagIds) {
                    const sTagIdsArray = tempOne.tagIds.split(',')
                    for (let i2 = sTagIdsArray.length - 1; i2 >= 0; i2 -= 1) {
                        const temp = lolTagIdsTagsKey[sTagIdsArray[i2]]
                        if (temp) {
                            backKey = temp
                            break
                        }
                    }
                }

                const newItem = {
                    ...tempOne,
                    tag: backKey.c_tag
                }

                if (backKey.c_tag === '视频') {
                    const videoPageUrl = `//lol.qq.com/v/v2/detail.shtml?docid=${tempOne.id}`
                    newItem.url = videoPageUrl
                    newItem.mobileUrl = videoPageUrl
                }

                return newItem
            })
        } else if (platformKey === 'lolMythicShop') {
            nextItems = formatMythicShopDataForNewsCard(ret.data as any)
        } else {
            nextItems = Array.isArray(ret.data) ? ret.data : []
        }

        if (currentSeq === requestSeq) {
            contentList[platformKey] = nextItems
        }
    } finally {
        if (currentSeq === requestSeq) {
            loading.value = false
        }
    }
}

const refreshNew = () => {
    fetchNews(key.value)
    backTop()
}

const onTabChange = (value: string, type: string) => {
    if (type === 'key') {
        key.value = value
    }
    previewOpen.value = false

    if (!contentList[value] || contentList[value].length === 0) {
        fetchNews(value)
    }

    backTop()
}

onMounted(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        touchMediaQuery = window.matchMedia('(hover: none), (pointer: coarse)')
        updateTouchCapability()
        touchMediaQuery.addEventListener?.('change', updateTouchCapability)
    }
    fetchNews(key.value)
})

onBeforeUnmount(() => {
    touchMediaQuery?.removeEventListener?.('change', updateTouchCapability)
})
</script>

<template>
    <div v-if="isShowNewsCard" class="news-card">
        <a-card
            variant="borderless"
            class="news-card-inner"
            :tab-list="tabList"
            :active-tab-key="key"
            :styles="{ body: { padding: 0, position: 'relative' } }"
            size="small"
            @tabChange="(tabKey) => onTabChange(tabKey, 'key')"
        >
            <template #tabBarExtraContent>
                <a-space :size="2" class="news-card-actions">
                    <a-button
                        v-if="key === 'lolMythicShop'"
                        type="text"
                        size="small"
                        title="打开神话商店页面"
                        aria-label="打开神话商店页面"
                        @click="goToMythicShop('', router)"
                    >
                        <ArrowsAltOutlined />
                    </a-button>
                    <a-button
                        type="text"
                        size="small"
                        title="刷新"
                        aria-label="刷新"
                        @click="refreshNew"
                    >
                        <ReloadOutlined :spin="loading" />
                    </a-button>
                    <a-button
                        type="text"
                        size="small"
                        title="回到顶部"
                        aria-label="回到顶部"
                        @click="backTop"
                    >
                        <VerticalAlignTopOutlined />
                    </a-button>
                </a-space>
            </template>

            <div
                v-if="showDoubanFilterBar"
                class="news-filter-bar"
                role="toolbar"
                aria-label="豆瓣电影标签筛选"
            >
                <button
                    type="button"
                    class="filter-chip"
                    :class="{ 'is-active': !selectedDoubanTag }"
                    :aria-pressed="!selectedDoubanTag"
                    @click="selectDoubanTag('')"
                >
                    全部
                </button>
                <button
                    v-for="tag in doubanFilterTags"
                    :key="tag"
                    type="button"
                    class="filter-chip"
                    :class="{ 'is-active': selectedDoubanTag === tag }"
                    :aria-pressed="selectedDoubanTag === tag"
                    @click="selectDoubanTag(tag)"
                >
                    {{ tag }}
                </button>
            </div>

            <div
                v-if="loading && currentItems.length === 0"
                class="news-skeleton"
                :style="{ height: `${listHeight}px` }"
                aria-busy="true"
                aria-label="正在加载资讯"
            >
                <div v-for="n in 3" :key="n" class="news-skeleton-row">
                    <span class="skeleton-rank" />
                    <span class="skeleton-title" :class="`w-${n}`" />
                    <span class="skeleton-meta" />
                </div>
            </div>
            <a-empty
                v-else-if="!loading && currentItems.length === 0"
                :image="simpleEmptyImage"
                description="暂无资讯数据"
                class="news-empty"
            />
            <a-listy
                v-else
                ref="listyRef"
                :key="key"
                :items="currentItems"
                :row-key="getRowKey"
                :height="listHeight"
                :styles="listyStyles"
            >
                <template #itemRender="item">
                    <!-- LOL神话商店 -->
                    <a-flex
                        v-if="key === 'lolMythicShop'"
                        align="center"
                        justify="space-between"
                        gap="small"
                        class="news-row"
                    >
                        <a-flex align="center" class="item-content">
                            <span class="rank" :class="getRankClass(item._rank)">{{
                                item._rank
                            }}</span>
                            <a-tag
                                class="news-tag"
                                :color="
                                    item.groupName === '每日轮换'
                                        ? 'orange'
                                        : item.groupName === '每周轮换'
                                        ? 'green'
                                        : item.groupName === '每双周轮换'
                                        ? 'purple'
                                        : 'blue'
                                "
                            >
                                {{
                                    isMobile
                                        ? (item.groupName || '').replace('轮换', '')
                                        : item.groupName
                                }}
                            </a-tag>
                            <template v-if="!isMobile">
                                <a-tag
                                    v-for="(tag, tagIndex) in getItemTags(
                                        item.categoryType,
                                        item.isChromas
                                    )"
                                    :key="tagIndex"
                                    class="news-tag"
                                    :color="tag.color"
                                >
                                    {{ tag.text }}
                                </a-tag>
                            </template>
                            <a
                                href="javascript:void(0)"
                                class="news-title-link"
                                :title="item.title"
                                @click.prevent="goToMythicShop(item.anchorId, router)"
                            >
                                {{ item.title }}
                            </a>
                        </a-flex>
                        <a-space :size="isMobile ? 6 : 10" class="news-item-actions">
                            <span class="meta-item mythic-price" :title="`${item.price}神话精粹`">
                                <span class="icon">
                                    <img
                                        class="lolMythicEssence"
                                        src="https://oss.breadj.com/lol/currency/icons/mythic.svg"
                                        :alt="`${item.price}神话精粹`"
                                    />
                                </span>
                                <span>{{ item.price }}</span>
                            </span>
                            <span v-if="!isMobile" class="meta-item"
                                >剩余 {{ item.timeUntilRefresh }}</span
                            >
                        </a-space>
                    </a-flex>

                    <!-- 通用热点行（豆瓣电影 / 知乎 / 微博 / B站 / 抖音 / LOL公告 / 虎扑LOL） -->
                    <a-flex
                        v-else
                        align="center"
                        justify="space-between"
                        gap="small"
                        class="news-row"
                    >
                        <a-flex align="center" class="item-content">
                            <span class="rank" :class="getRankClass(item._rank)">{{
                                item._rank
                            }}</span>

                            <!-- LOL公告标签 -->
                            <a-tag
                                v-if="key === 'lol' && item.tag"
                                class="news-tag"
                                :color="getLolTagColor(item.tag)"
                            >
                                {{ item.tag }}
                            </a-tag>

                            <!-- 豆瓣电影状态标签（行内限量展示避免挤压片名，完整标签在详情卡查看） -->
                            <template v-if="key === 'doubanMovie' && item.tagIds">
                                <a-tag
                                    v-for="(tag, tagIdx) in getDoubanTags(item.tagIds).slice(
                                        0,
                                        isMobile ? 1 : 2
                                    )"
                                    :key="tagIdx"
                                    class="news-tag"
                                    :color="tag.color"
                                >
                                    {{ tag.text }}
                                </a-tag>
                            </template>

                            <!-- 键鼠桌面端：支持 hover + focus 富媒体 Popover -->
                            <a-popover
                                v-if="!useSheetPreview && hasDetailPreview(key, item)"
                                :trigger="['hover', 'focus']"
                                :mouse-enter-delay="0.2"
                                placement="topLeft"
                                :styles="{
                                    root: { maxWidth: 'min(420px, calc(100vw - 24px))' },
                                    container: { maxHeight: '320px', overflow: 'auto' }
                                }"
                            >
                                <template #content>
                                    <!-- 豆瓣电影富媒体卡 -->
                                    <div v-if="key === 'doubanMovie'" class="preview-movie">
                                        <img
                                            v-if="getCoverProxyUrl(item.cover)"
                                            class="preview-poster"
                                            :src="getCoverProxyUrl(item.cover)"
                                            :alt="item.title"
                                            loading="lazy"
                                            @error="handleCoverError(item.cover)"
                                        />
                                        <div class="preview-body">
                                            <div class="preview-title">{{ item.title }}</div>
                                            <div class="preview-meta-row">
                                                <span
                                                    v-if="item.num"
                                                    class="douban-score-pill"
                                                    :class="getDoubanScoreClass(item.num)"
                                                >
                                                    <StarFilled />
                                                    <span>{{ item.num }}</span>
                                                </span>
                                                <span v-if="item.replies" class="preview-sub-meta">
                                                    {{ item.replies }}
                                                </span>
                                                <a-tag
                                                    v-for="(tag, idx) in getDoubanTags(item.tagIds)"
                                                    :key="idx"
                                                    class="news-tag"
                                                    :color="tag.color"
                                                >
                                                    {{ tag.text }}
                                                </a-tag>
                                            </div>
                                            <p v-if="item.excerpt" class="preview-excerpt">
                                                {{ item.excerpt }}
                                            </p>
                                        </div>
                                    </div>

                                    <!-- 知乎 / LOL公告 / 虎扑LOL 富媒体卡 -->
                                    <div v-else class="preview-rich">
                                        <img
                                            v-if="getCoverProxyUrl(item.cover)"
                                            class="preview-banner"
                                            :src="getCoverProxyUrl(item.cover)"
                                            :alt="item.title"
                                            loading="lazy"
                                            @error="handleCoverError(item.cover)"
                                        />
                                        <div class="preview-title">{{ item.title }}</div>
                                        <div class="preview-meta-row">
                                            <span v-if="item.author" class="preview-sub-meta">
                                                {{ item.author }}
                                            </span>
                                            <span v-if="item.replies" class="preview-sub-meta">
                                                <MessageOutlined v-if="key === 'hupuLolNews'" />
                                                {{
                                                    key === 'hupuLolNews'
                                                        ? `${item.replies} 回复`
                                                        : item.replies
                                                }}
                                            </span>
                                            <span
                                                v-if="formatCompactCount(item.num)"
                                                class="preview-sub-meta"
                                            >
                                                {{
                                                    key === 'hupuLolNews' || key === 'lol'
                                                        ? `${formatCompactCount(item.num)} 浏览`
                                                        : formatCompactCount(item.num)
                                                }}
                                            </span>
                                            <span v-if="item.timestamp" class="preview-sub-meta">
                                                {{ formatDisplayDate(item.timestamp) }}
                                            </span>
                                        </div>
                                        <p v-if="item.excerpt" class="preview-excerpt">
                                            {{ item.excerpt }}
                                        </p>
                                    </div>
                                </template>
                                <a
                                    class="news-title-link"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    :href="getItemHref(item, false)"
                                    :title="item.title"
                                >
                                    {{ item.title }}
                                </a>
                            </a-popover>

                            <!-- 移动端或无富预览条目：直接链接 -->
                            <a
                                v-else
                                class="news-title-link"
                                target="_blank"
                                rel="noopener noreferrer"
                                :href="getItemHref(item, isMobile)"
                                :title="item.title"
                            >
                                {{ item.title }}
                            </a>

                            <span
                                v-if="buildProxyImageUrl(item.extra?.icon?.url)"
                                class="hot-badge-icon"
                                :class="key"
                            >
                                <img :src="buildProxyImageUrl(item.extra?.icon?.url)" alt="" />
                            </span>
                        </a-flex>

                        <!-- 右侧指标区（按平台定制 + 移动端精简） -->
                        <a-space :size="isMobile ? 4 : 8" class="news-item-actions">
                            <!-- 豆瓣电影：星标分级评分 + 桌面端评价人数 -->
                            <template v-if="key === 'doubanMovie'">
                                <span
                                    v-if="item.num"
                                    class="douban-score-pill"
                                    :class="getDoubanScoreClass(item.num)"
                                >
                                    <StarFilled />
                                    <span>{{ item.num }}</span>
                                </span>
                                <span v-if="isDesktop && item.replies" class="meta-item">
                                    {{ item.replies }}
                                </span>
                            </template>

                            <!-- 知乎热榜：热度 -->
                            <template v-else-if="key === 'zhihu'">
                                <span
                                    v-if="item.num"
                                    class="meta-item"
                                    :class="{ 'hot-top': item._rank <= 3 }"
                                >
                                    <FireOutlined class="meta-icon" />
                                    <span>{{ formatCompactZhihuHot(item.num, isMobile) }}</span>
                                </span>
                            </template>

                            <!-- 微博 / B站 / 抖音：格式化紧凑热度 -->
                            <template v-else-if="isHotSearchTab(key)">
                                <span
                                    v-if="formatCompactCount(item.num)"
                                    class="meta-item"
                                    :class="{ 'hot-top': item._rank <= 3 }"
                                >
                                    <FireOutlined class="meta-icon" />
                                    <span>{{ formatCompactCount(item.num) }}</span>
                                </span>
                            </template>

                            <!-- 虎扑LOL热榜：回复数 + 桌面端浏览量与日期 -->
                            <template v-else-if="key === 'hupuLolNews'">
                                <span v-if="item.replies" class="meta-item" title="回复数">
                                    <MessageOutlined class="meta-icon" />
                                    <span>{{ item.replies }}</span>
                                </span>
                                <span
                                    v-if="!isMobile && formatCompactCount(item.num)"
                                    class="meta-item"
                                    title="浏览量"
                                >
                                    <EyeOutlined class="meta-icon" />
                                    <span>{{ formatCompactCount(item.num) }}</span>
                                </span>
                                <span v-if="isDesktop && item.timestamp" class="meta-item">
                                    {{ formatDisplayDate(item.timestamp) }}
                                </span>
                            </template>

                            <!-- LOL公告：桌面端浏览量 + 日期（移动端短日期） -->
                            <template v-else-if="key === 'lol'">
                                <span
                                    v-if="isDesktop && formatCompactCount(item.num)"
                                    class="meta-item"
                                    title="浏览量"
                                >
                                    <EyeOutlined class="meta-icon" />
                                    <span>{{ formatCompactCount(item.num) }}</span>
                                </span>
                                <span v-if="item.timestamp" class="meta-item">
                                    {{ formatDisplayDate(item.timestamp, isMobile) }}
                                </span>
                            </template>

                            <!-- 触屏/小屏设备（手机、iPad/平板）详情抽屉按钮 -->
                            <a-button
                                v-if="useSheetPreview && hasDetailPreview(key, item)"
                                type="text"
                                size="small"
                                class="mobile-preview-btn"
                                aria-label="查看详情"
                                @click.stop="openMobilePreview(item)"
                            >
                                <InfoCircleOutlined />
                            </a-button>
                        </a-space>
                    </a-flex>
                </template>
            </a-listy>
        </a-card>

        <!-- 触屏/小屏底部详情抽屉（手机全宽、平板居中，替代无 hover 的 Popover） -->
        <a-drawer
            v-if="useSheetPreview"
            v-model:open="previewOpen"
            placement="bottom"
            height="auto"
            :title="currentPlatformLabel"
            :styles="{
                wrapper: { maxHeight: '78dvh' },
                content: { borderRadius: '16px 16px 0 0' },
                header: { padding: '12px 16px' },
                body: { padding: '14px 16px calc(16px + env(safe-area-inset-bottom, 0px))' }
            }"
        >
            <div v-if="previewItem" class="mobile-sheet-content">
                <div v-if="key === 'doubanMovie'" class="preview-movie">
                    <img
                        v-if="getCoverProxyUrl(previewItem.cover)"
                        class="preview-poster is-mobile"
                        :src="getCoverProxyUrl(previewItem.cover)"
                        :alt="previewItem.title"
                        @error="handleCoverError(previewItem.cover)"
                    />
                    <div class="preview-body">
                        <div class="preview-title is-mobile">{{ previewItem.title }}</div>
                        <div class="preview-meta-row">
                            <span
                                v-if="previewItem.num"
                                class="douban-score-pill"
                                :class="getDoubanScoreClass(previewItem.num)"
                            >
                                <StarFilled />
                                <span>{{ previewItem.num }}</span>
                            </span>
                            <span v-if="previewItem.replies" class="preview-sub-meta">
                                {{ previewItem.replies }}
                            </span>
                        </div>
                        <div
                            v-if="getDoubanTags(previewItem.tagIds).length"
                            class="preview-meta-row"
                        >
                            <a-tag
                                v-for="(tag, idx) in getDoubanTags(previewItem.tagIds)"
                                :key="idx"
                                class="news-tag"
                                :color="tag.color"
                            >
                                {{ tag.text }}
                            </a-tag>
                        </div>
                    </div>
                </div>
                <div v-else class="preview-rich">
                    <img
                        v-if="getCoverProxyUrl(previewItem.cover)"
                        class="preview-banner is-mobile"
                        :src="getCoverProxyUrl(previewItem.cover)"
                        :alt="previewItem.title"
                        @error="handleCoverError(previewItem.cover)"
                    />
                    <div class="preview-title is-mobile">{{ previewItem.title }}</div>
                    <div class="preview-meta-row">
                        <span v-if="previewItem.author" class="preview-sub-meta">
                            {{ previewItem.author }}
                        </span>
                        <span v-if="previewItem.replies" class="preview-sub-meta">
                            {{
                                key === 'hupuLolNews'
                                    ? `${previewItem.replies} 回复`
                                    : previewItem.replies
                            }}
                        </span>
                        <span
                            v-if="formatCompactCount(previewItem.num)"
                            class="preview-sub-meta"
                        >
                            {{
                                key === 'hupuLolNews' || key === 'lol'
                                    ? `${formatCompactCount(previewItem.num)} 浏览`
                                    : formatCompactCount(previewItem.num)
                            }}
                        </span>
                        <span v-if="previewItem.timestamp" class="preview-sub-meta">
                            {{ formatDisplayDate(previewItem.timestamp) }}
                        </span>
                    </div>
                </div>

                <p v-if="previewItem.excerpt" class="preview-excerpt is-mobile">
                    {{ previewItem.excerpt }}
                </p>

                <a-button
                    v-if="getItemHref(previewItem, isMobile)"
                    type="primary"
                    block
                    class="mobile-sheet-cta"
                    :href="getItemHref(previewItem, isMobile)"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <template #icon><ExportOutlined /></template>
                    前往查看原文
                </a-button>
            </div>
        </a-drawer>
    </div>
</template>

<style scoped lang="scss">
.news-card {
    .news-card-inner {
        background: var(--colorBgContainer);
        border: 1px solid var(--colorBorderSecondary);
        border-radius: calc(var(--borderRadiusLG, 8) * 1px);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
        backdrop-filter: blur(12px) saturate(140%);

        :deep(.ant-card-head) {
            min-height: 42px;
            padding-inline: 14px;
            border-bottom-color: var(--colorBorderSecondary);
        }

        :deep(.ant-card-head-tabs) {
            margin-bottom: -1px;

            > .ant-tabs-nav {
                margin-bottom: 0;

                &::before {
                    display: none;
                }
            }
        }

        :deep(.ant-tabs-tab) {
            padding-block: 10px;
            font-size: 13px;
        }
    }

    .news-card-actions {
        flex-shrink: 0;
    }

    .news-filter-bar {
        display: flex;
        gap: 6px;
        align-items: center;
        height: 30px;
        padding: 0 22px 0 14px;
        overflow-x: auto;
        border-bottom: 1px solid var(--colorBorderSecondary);
        mask-image: linear-gradient(to right, #000 0, #000 calc(100% - 20px), transparent 100%);
        -webkit-mask-image: linear-gradient(
            to right,
            #000 0,
            #000 calc(100% - 20px),
            transparent 100%
        );
        scrollbar-width: none;

        &::-webkit-scrollbar {
            display: none;
        }

        .filter-chip {
            flex-shrink: 0;
            height: 20px;
            padding: 0 8px;
            color: var(--colorTextSecondary);
            font-size: 11px;
            line-height: 18px;
            white-space: nowrap;
            background: transparent;
            border: 1px solid var(--colorBorderSecondary);
            border-radius: 999px;
            cursor: pointer;
            transition: color 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
            touch-action: manipulation;
            -webkit-tap-highlight-color: transparent;

            &:hover {
                color: var(--primaryColor);
                border-color: var(--primaryColor);
            }

            &:focus-visible {
                outline: 2px solid var(--primaryColor);
                outline-offset: 1px;
            }

            &.is-active {
                color: #fff;
                background: var(--primaryColor);
                border-color: var(--primaryColor);
            }
        }
    }

    .news-skeleton {
        display: flex;
        flex-direction: column;
        justify-content: space-around;
        padding: 4px 14px;
        overflow: hidden;

        .news-skeleton-row {
            display: flex;
            gap: 8px;
            align-items: center;
        }

        .skeleton-rank,
        .skeleton-title,
        .skeleton-meta {
            display: inline-block;
            background: var(--colorFillTertiary, rgba(140, 140, 140, 0.16));
            border-radius: 4px;
            animation: news-skeleton-pulse 1.4s ease-in-out infinite;
        }

        .skeleton-rank {
            flex-shrink: 0;
            width: 20px;
            height: 20px;
        }

        .skeleton-title {
            height: 14px;

            &.w-1 {
                width: 62%;
            }

            &.w-2 {
                width: 48%;
            }

            &.w-3 {
                width: 56%;
            }
        }

        .skeleton-meta {
            flex-shrink: 0;
            width: 48px;
            height: 14px;
            margin-inline-start: auto;
        }
    }

    .news-empty {
        margin-block: 24px;
    }

    .news-row {
        min-width: 0;
    }

    .item-content {
        flex: 1;
        gap: 6px;
        min-width: 0;

        .rank {
            display: inline-flex;
            flex-shrink: 0;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
            color: var(--colorTextSecondary);
            font-weight: 600;
            font-size: 12px;
            font-variant-numeric: tabular-nums;
            border-radius: 5px;

            &.rank-top-1 {
                color: #ff4d4f;
                background: rgba(255, 77, 79, 0.12);
            }

            &.rank-top-2 {
                color: #fa8c16;
                background: rgba(250, 140, 22, 0.14);
            }

            &.rank-top-3 {
                color: #d48806;
                background: rgba(250, 173, 20, 0.16);
            }
        }

        .news-title-link {
            flex: 0 1 auto;
            min-width: 0;
            overflow: hidden;
            color: var(--colorText);
            font-size: 13px;
            line-height: 1.45;
            white-space: nowrap;
            text-overflow: ellipsis;
            cursor: pointer;
            transition: color 0.18s ease, opacity 0.15s ease;
            -webkit-tap-highlight-color: transparent;

            &:hover {
                color: var(--primaryColor);
            }

            &:active {
                opacity: 0.72;
            }

            &:focus-visible {
                border-radius: 4px;
                outline: 2px solid var(--primaryColor);
                outline-offset: 2px;
            }
        }

        .hot-badge-icon {
            display: inline-flex;
            flex-shrink: 0;
            align-items: center;
            height: 16px;

            img {
                display: block;
                width: auto;
                height: 100%;
                object-fit: contain;
            }
        }
    }

    .news-item-actions {
        flex-shrink: 0;
        color: var(--colorTextSecondary);
        font-size: 12px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;

        .meta-item {
            display: inline-flex;
            gap: 3px;
            align-items: center;

            &.hot-top {
                color: #fa8c16;
                font-weight: 500;
            }
        }

        .meta-icon {
            font-size: 11px;
            opacity: 0.85;
        }

        .mythic-price {
            color: var(--colorText);
            font-weight: 500;
        }

        .icon {
            display: inline-flex;
            align-items: center;
            height: 15px;

            img {
                display: block;
                height: 100%;
            }
        }

        .mobile-preview-btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 30px;
            height: 30px;
            padding: 0;
            color: var(--colorTextSecondary);
            touch-action: manipulation;
            -webkit-tap-highlight-color: transparent;
        }
    }
}

.news-tag {
    flex-shrink: 0;
    margin-inline-end: 0;
    padding-inline: 6px;
    font-size: 11px;
    line-height: 18px;
}

.douban-score-pill {
    display: inline-flex;
    flex-shrink: 0;
    gap: 3px;
    align-items: center;
    padding: 1px 6px;
    font-weight: 600;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    line-height: 18px;
    border-radius: 999px;

    &.score-high {
        color: #fa8c16;
        background: rgba(250, 140, 22, 0.14);
    }

    &.score-mid {
        color: #d48806;
        background: rgba(250, 173, 20, 0.14);
    }

    &.score-low {
        color: var(--colorTextSecondary);
        background: rgba(140, 140, 140, 0.12);
    }
}

.preview-movie {
    display: flex;
    gap: 12px;
    align-items: flex-start;

    .preview-poster {
        flex-shrink: 0;
        width: 64px;
        height: 92px;
        object-fit: cover;
        border-radius: 6px;

        &.is-mobile {
            width: 76px;
            height: 108px;
        }
    }

    .preview-body {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
    }
}

.preview-rich {
    display: flex;
    flex-direction: column;
    gap: 8px;

    .preview-banner {
        width: 100%;
        max-height: 132px;
        object-fit: cover;
        border-radius: 6px;

        &.is-mobile {
            max-height: 168px;
        }
    }
}

.preview-title {
    color: var(--colorText);
    font-weight: 600;
    font-size: 14px;
    line-height: 1.4;

    &.is-mobile {
        font-size: 15px;
    }
}

.preview-meta-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
}

.preview-sub-meta {
    display: inline-flex;
    gap: 3px;
    align-items: center;
    color: var(--colorTextSecondary);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
}

.preview-excerpt {
    margin: 0;
    color: var(--colorTextSecondary);
    font-size: 12px;
    line-height: 1.6;
    word-break: break-word;

    &.is-mobile {
        margin-top: 10px;
        font-size: 13px;
    }
}

.mobile-sheet-content {
    display: flex;
    flex-direction: column;
    max-width: 560px;
    margin-inline: auto;

    .mobile-sheet-cta {
        margin-top: 14px;
    }
}

@keyframes news-skeleton-pulse {
    0%,
    100% {
        opacity: 0.45;
    }

    50% {
        opacity: 0.9;
    }
}

@media (prefers-reduced-motion: reduce) {
    .news-card .item-content .news-title-link,
    .news-card .news-filter-bar .filter-chip {
        transition: none;
    }

    .news-card .news-skeleton .skeleton-rank,
    .news-card .news-skeleton .skeleton-title,
    .news-card .news-skeleton .skeleton-meta {
        animation: none;
    }
}

@media (max-width: 767px) {
    .news-card {
        .news-card-inner {
            :deep(.ant-card-head) {
                min-height: 38px;
                padding-inline: 10px;
            }

            :deep(.ant-tabs-tab) {
                padding-block: 8px;
                padding-inline: 2px;
                font-size: 12px;
            }

            :deep(.ant-tabs-tab + .ant-tabs-tab) {
                margin-inline-start: 14px;
            }
        }

        .news-filter-bar {
            height: 34px;
            padding: 0 20px 0 10px;

            .filter-chip {
                height: 24px;
                padding: 0 10px;
                font-size: 12px;
                line-height: 22px;
            }
        }

        .news-skeleton {
            padding: 4px 10px;
        }

        .news-row {
            flex-wrap: nowrap;
            gap: 6px;
        }

        .item-content {
            flex: 1 1 auto;
            gap: 5px;
            min-width: 0;

            .rank {
                width: 18px;
                height: 18px;
                font-size: 11px;
            }

            .news-tag {
                padding-inline: 4px;
                font-size: 10px;
                line-height: 16px;
            }

            .news-title-link {
                font-size: 13px;
            }
        }

        .news-item-actions {
            font-size: 11px;
        }
    }
}
</style>

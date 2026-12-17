import dayjs from 'dayjs'

export interface TagBadge {
    text: string
    color: string
}

const DOUBAN_TAG_COLOR_MAP: Record<string, string> = {
    实时热门: 'volcano',
    热门: 'geekblue',
    新片榜: 'magenta',
    新片: 'orange',
    可播: 'green',
    可购票: 'blue'
}

const DOUBAN_TAG_ORDER = ['实时热门', '热门', '新片榜', '新片', '可播', '可购票']

export const normalizeImageUrl = (rawUrl?: string): string => {
    const trimmed = (rawUrl || '').trim()
    if (!trimmed) return ''
    if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
        return trimmed
    }
    if (trimmed.startsWith('//')) {
        return `https:${trimmed}`
    }
    return ''
}

export const buildProxyImageUrl = (rawUrl?: string): string => {
    const normalized = normalizeImageUrl(rawUrl)
    if (!normalized) return ''
    return `/rest/proxy/proxy-image?url=${encodeURIComponent(normalized)}`
}

export const getItemHref = (item: any, isMobile: boolean): string => {
    if (!item) return ''
    const preferred = isMobile ? item.mobileUrl || item.url : item.url || item.mobileUrl
    return (preferred || '').trim()
}

export const formatCompactCount = (raw?: string | number): string => {
    if (raw === null || raw === undefined) return ''
    const text = String(raw).trim()
    if (!text) return ''
    if (!/^\d+(\.\d+)?$/.test(text)) {
        return text
    }
    const num = Number(text)
    if (!Number.isFinite(num) || num <= 0) return ''
    if (num >= 100000000) {
        return `${(num / 100000000).toFixed(1)}亿`
    }
    if (num >= 10000) {
        return `${(num / 10000).toFixed(1)}万`
    }
    return String(Math.round(num))
}

export const formatCompactZhihuHot = (raw?: string, isMobile = false): string => {
    const text = (raw || '').trim()
    if (!text) return ''
    if (!isMobile) return text
    return text.replace(/\s*热度$/, '').replace(/\s+/g, '')
}

export const parseDoubanScore = (raw?: string): number | null => {
    if (!raw) return null
    const match = String(raw).match(/(\d+(?:\.\d+)?)/)
    if (!match) return null
    const val = Number(match[1])
    if (!Number.isFinite(val) || val <= 0 || val > 10) return null
    return val
}

export const getDoubanScoreClass = (raw?: string): string => {
    const score = parseDoubanScore(raw)
    if (score === null) return ''
    if (score >= 8.0) return 'score-high'
    if (score >= 7.0) return 'score-mid'
    return 'score-low'
}

export const getDoubanTags = (tagIds?: string): TagBadge[] => {
    if (!tagIds) return []
    return tagIds
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((text) => ({
            text,
            color: DOUBAN_TAG_COLOR_MAP[text] || 'default'
        }))
}

export const collectDoubanFilterTags = (items: any[]): string[] => {
    const tagSet = new Set<string>()
    items.forEach((item) => {
        getDoubanTags(item?.tagIds).forEach((tag) => {
            tagSet.add(tag.text)
        })
    })
    const ordered: string[] = []
    DOUBAN_TAG_ORDER.forEach((tag) => {
        if (tagSet.has(tag)) {
            ordered.push(tag)
            tagSet.delete(tag)
        }
    })
    tagSet.forEach((extra) => ordered.push(extra))
    return ordered
}

export const hasDoubanTag = (item: any, targetTag: string): boolean => {
    if (!targetTag) return true
    return getDoubanTags(item?.tagIds).some((tag) => tag.text === targetTag)
}

export const formatDisplayDate = (timestamp?: number, compact = false): string => {
    if (!timestamp) return ''
    const ms = timestamp > 1e12 ? timestamp : timestamp * 1000
    const d = dayjs(ms)
    if (!d.isValid()) return ''
    return d.format(compact ? 'MM-DD' : 'YYYY-MM-DD')
}

export const hasDetailPreview = (platformKey: string, item: any): boolean => {
    if (!item || platformKey === 'lolMythicShop') return false
    if (platformKey === 'doubanMovie') {
        return Boolean(item.cover || item.excerpt || item.replies || item.tagIds)
    }
    if (platformKey === 'zhihu') {
        return Boolean(item.excerpt || item.cover || item.replies)
    }
    if (platformKey === 'lol') {
        return Boolean(item.cover || item.author)
    }
    if (platformKey === 'hupuLolNews') {
        return Boolean(item.author || item.replies || item.num)
    }
    return Boolean(item.excerpt || item.cover)
}

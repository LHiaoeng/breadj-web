export type PrestigeChromaCategoryType = 'NEW' | 'ALL' | 'CATEGORY'

export interface PrestigeChromaCategory {
    id: string
    name: string
    type: PrestigeChromaCategoryType
    count: number
    showBadge: boolean
}

export interface PrestigeChromaRelation {
    id: number
    name: string
    engName?: string | null
    description?: string | null
    engDescription?: string | null
}

export interface PrestigeChromaItem {
    id: number
    gameVer?: string | null
    rank?: number | null
    heroId: number
    heroName: string
    heroNameEng?: string | null
    skinId: number
    instanceId: string
    itemName: string
    itemNameEng?: string | null
    description?: string | null
    descriptionEng?: string | null
    colors: string[]
    sourceSkinId?: number | null
    sourceSkinInstanceId?: string | null
    sourceSkinName?: string | null
    sourceSkinNameEng?: string | null
    categoryId?: string | null
    categoryName?: string | null
    tagId?: string | null
    tagImgUrl?: string | null
    isNew: boolean
    thumbnailUrl: string
    mediumUrl: string
    previewUrl: string
    jumpUrl?: string | null
    startDate?: string | null
    startTime?: string | null
    skinLineIds: number[]
    universeIds: number[]
}

export interface PrestigeChromaCatalog {
    total: number
    categories: PrestigeChromaCategory[]
    skinLines: PrestigeChromaRelation[]
    universes: PrestigeChromaRelation[]
    items: PrestigeChromaItem[]
}

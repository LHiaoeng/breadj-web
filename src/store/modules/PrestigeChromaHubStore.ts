import { defineStore } from 'pinia'
import type {
    PrestigeChromaCatalog,
    PrestigeChromaItem,
    PrestigeChromaRelation
} from '@/types/lol/prestige-chroma.d'

export interface PrestigeChromaHubState extends Omit<PrestigeChromaCatalog, 'total'> {
    loading: boolean
    sortType:
        | 'new'
        | 'old'
        | 'heroDesc'
        | 'heroAsc'
        | 'heroIdAsc'
        | 'heroIdDesc'
        | 'skinLineDesc'
        | 'skinLineAsc'
        | 'universeDesc'
        | 'universeAsc'
    selectedCids: string[]
    newChromaOnly: boolean
    searchKeyword: string
}

type ChromaGroup = [number, PrestigeChromaItem[]]

const compareRank = (a: PrestigeChromaItem, b: PrestigeChromaItem, descending: boolean) => {
    const skinIdOrder = b.skinId - a.skinId
    if (a.rank == null) return b.rank == null ? skinIdOrder : 1
    if (b.rank == null) return -1
    return (descending ? b.rank - a.rank : a.rank - b.rank) || skinIdOrder
}

const resolveRelations = (ids: number[], relations: Map<number, PrestigeChromaRelation>) =>
    ids.map((id) => relations.get(id)).filter((relation) => relation !== undefined)

const groupChromas = (
    items: PrestigeChromaItem[],
    // eslint-disable-next-line no-unused-vars
    getIds: (item: PrestigeChromaItem) => number[]
) => {
    const groups = new Map<number, PrestigeChromaItem[]>()
    items.forEach((item) => {
        getIds(item).forEach((id) => {
            const group = groups.get(id)
            if (group) group.push(item)
            else groups.set(id, [item])
        })
    })
    groups.forEach((group) => group.sort((a, b) => compareRank(a, b, true)))
    return groups
}

const usePrestigeChromaHubStore = defineStore('PrestigeChromaStore', {
    state: (): PrestigeChromaHubState => ({
        items: [],
        categories: [],
        skinLines: [],
        universes: [],
        loading: false,
        sortType: 'new',
        selectedCids: [],
        newChromaOnly: false,
        searchKeyword: ''
    }),
    getters: {
        categoryOptions: (state) =>
            state.categories
                .filter((category) => category.type === 'CATEGORY')
                .map(({ name, id, count }) => ({ label: name, value: id, count })),

        skinLineMap: (state) => new Map(state.skinLines.map((entry) => [entry.id, entry])),
        universeMap: (state) => new Map(state.universes.map((entry) => [entry.id, entry])),

        filteredPrestigeChromas(state): PrestigeChromaItem[] {
            let result = state.items

            if (state.selectedCids.length > 0) {
                result = result.filter(
                    (item) =>
                        item.categoryId != null && state.selectedCids.includes(item.categoryId)
                )
            }

            if (state.newChromaOnly) {
                result = result.filter((item) => item.isNew === true)
            }

            const keyword = state.searchKeyword.trim().toLowerCase()
            if (keyword) {
                const matches = (name?: string | null) => name?.toLowerCase().includes(keyword)
                result = result.filter(
                    (item) =>
                        matches(item.itemName) ||
                        matches(item.heroName) ||
                        item.skinLineIds.some((id) => matches(this.skinLineMap.get(id)?.name)) ||
                        item.universeIds.some((id) => matches(this.universeMap.get(id)?.name))
                )
            }

            return result
        },

        sortedPrestigeChromas(state): PrestigeChromaItem[] {
            const items = this.filteredPrestigeChromas
            if (state.sortType === 'new' || state.sortType === 'old') {
                const descending = state.sortType === 'new'
                return [...items].sort((a, b) => compareRank(a, b, descending))
            }
            return items
        },

        groupedByHero(): Map<number, PrestigeChromaItem[]> {
            return groupChromas(this.filteredPrestigeChromas, (item) => [item.heroId])
        },

        sortedByHeroCount(state): ChromaGroup[] {
            const direction = state.sortType === 'heroAsc' ? 1 : -1
            return Array.from<ChromaGroup>(this.groupedByHero).sort(
                ([idA, itemsA], [idB, itemsB]) =>
                    direction * (itemsA.length - itemsB.length) || idA - idB
            )
        },

        sortedByHeroId(state): ChromaGroup[] {
            const direction = state.sortType === 'heroIdDesc' ? -1 : 1
            return Array.from<ChromaGroup>(this.groupedByHero).sort(
                ([idA], [idB]) => direction * (idA - idB)
            )
        },

        groupedBySkinLine(): Map<number, PrestigeChromaItem[]> {
            return groupChromas(this.filteredPrestigeChromas, (item) => item.skinLineIds)
        },

        sortedBySkinLine(state): ChromaGroup[] {
            const direction = state.sortType === 'skinLineAsc' ? 1 : -1
            return Array.from<ChromaGroup>(this.groupedBySkinLine).sort(
                ([, itemsA], [, itemsB]) => direction * (itemsA.length - itemsB.length)
            )
        },

        groupedByUniverse(): Map<number, PrestigeChromaItem[]> {
            return groupChromas(this.filteredPrestigeChromas, (item) => item.universeIds)
        },

        sortedByUniverse(state): ChromaGroup[] {
            const direction = state.sortType === 'universeAsc' ? 1 : -1
            return Array.from<ChromaGroup>(this.groupedByUniverse).sort(
                ([, itemsA], [, itemsB]) => direction * (itemsA.length - itemsB.length)
            )
        }
    },
    actions: {
        setCatalog({ items, categories, skinLines, universes }: PrestigeChromaCatalog) {
            this.$patch({ items, categories, skinLines, universes })
            this.setSelectedCids(this.selectedCids)
        },

        getSkinLines(item: PrestigeChromaItem) {
            return resolveRelations(item.skinLineIds, this.skinLineMap)
        },

        getUniverses(item: PrestigeChromaItem) {
            return resolveRelations(item.universeIds, this.universeMap)
        },

        setLoading(loading: boolean) {
            this.loading = loading
        },

        setSortType(sortType: PrestigeChromaHubState['sortType']) {
            this.sortType = sortType
        },

        setSelectedCids(categoryIds: string[]) {
            const selected = this.categoryOptions
                .filter(({ value }) => categoryIds.includes(value))
                .map(({ value }) => value)
            this.selectedCids = selected.length === this.categoryOptions.length ? [] : selected
        },

        setNewChromaOnly(newChromaOnly: boolean) {
            this.newChromaOnly = newChromaOnly
        },

        setSearchKeyword(keyword: string) {
            this.searchKeyword = keyword
        }
    },
    persist: {
        storage: localStorage,
        paths: ['sortType', 'selectedCids', 'newChromaOnly', 'searchKeyword']
    }
})

export default usePrestigeChromaHubStore

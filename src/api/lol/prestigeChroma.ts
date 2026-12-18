import request from '@/utils/request'
import type { ApiResponse } from '@/utils/request'
import type { PrestigeChromaCatalog } from '@/types/lol/prestige-chroma.d'

export default function getList(): Promise<ApiResponse<PrestigeChromaCatalog>> {
    return request.get('/lol/prestige-chromas/v2')
}

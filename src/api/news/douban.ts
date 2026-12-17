import request, { ApiResponse } from '@/utils/request'
import { newsResponse } from '@/api/news/index'

const getDoubanMovieHot = async (): Promise<ApiResponse<newsResponse[]>> => {
    return request.get('/news/getDoubanMovieNews')
}

export { getDoubanMovieHot }
export default getDoubanMovieHot

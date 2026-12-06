/**
 * 官网资源中心公开接口
 * GET /api/public/website-resources
 * GET /api/public/website-resources/:category
 */
import request from '@/utils/request'

/**
 * 资源中心首页：四类各返回 previewLimit 条 + 分类计数 + 热门标签
 * @param {{ sort?: string, keyword?: string, tag?: string, previewLimit?: number }} [params]
 */
export const getWebsiteResourcesOverview = (params = {}) => {
  return request({
    url: '/public/website-resources',
    method: 'get',
    params,
  })
}

/**
 * 某一类分页列表（查看更多）
 * @param {'videos'|'docs'|'camera'|'styles'} category
 * @param {{ sort?: string, keyword?: string, tag?: string, page?: number, pageSize?: number }} [params]
 */
export const getWebsiteResourcesByCategory = (category, params = {}) => {
  return request({
    url: `/public/website-resources/${category}`,
    method: 'get',
    params,
  })
}

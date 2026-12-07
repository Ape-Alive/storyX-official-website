/**
 * 官网开放文档公开接口
 */
import request from '@/utils/request'

/** 导航树：顶级 Tab + 分类 + 文档元数据（无正文） */
export const getOpenDocsBootstrap = () =>
  request({
    url: '/public/open-docs',
    method: 'get',
  })

/** 文档列表（无正文） */
export const getOpenDocsList = (params = {}) =>
  request({
    url: '/public/open-docs/documents',
    method: 'get',
    params,
  })

/** 文档详情（含正文） */
export const getOpenDocDetail = (id) =>
  request({
    url: `/public/open-docs/documents/${id}`,
    method: 'get',
  })

/** 资源中心文案与静态配置（列表数据来自公开 API） */
import { BANNER_IMAGE } from '@/config/cdn'

export const resourceHero = {
  eyebrow: '资源中心',
  title: '资源中心',
  desc: '海量教程、实用资源，助你更高效地创作精彩内容',
  banner: BANNER_IMAGE,
}

export const resourceSortTabs = [
  { id: 'featured', label: '精选推荐' },
  { id: 'latest', label: '最新发布' },
  { id: 'popular', label: '最受欢迎' },
]

/** 侧栏分类骨架（count 由接口回填） */
export const resourceCategorySkeleton = [
  { id: 'all', label: '全部资源', icon: 'grid', count: 0 },
  { id: 'videos', label: '教程视频', icon: 'video', count: 0 },
  { id: 'docs', label: '使用文档', icon: 'doc', count: 0 },
  { id: 'camera', label: '运镜库', icon: 'camera', count: 0 },
  { id: 'styles', label: '风格库', icon: 'style', count: 0 },
]

export const resourcePromo = {
  title: '新手福利',
  desc: '领取创作起步礼包，更快上手绘火全流程',
  cta: { label: '立即领取', to: '/pricing' },
}

export const resourceCta = {
  title: '把故事交给流程，把风格留给自己',
  desc: '作品留在本地，数据不上云',
  primary: { label: '开始创作', to: '/pricing' },
  secondary: { label: '了解制作流程', to: '/workflow' },
}

/** @deprecated 旧版优势文案，保留导出以免外部引用断裂 */
export const advantageCards = []
export const advantages = []
export const comparisons = []
export const faqHero = { title: '常见问题', desc: '' }
export const faqs = []

/** 资源中心文案与列表配置 */
import { BANNER_IMAGE, HOME_STORY_POSTER, WORKFLOW_IMAGES } from '@/config/cdn'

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

export const resourceCategories = [
  { id: 'all', label: '全部资源', icon: 'grid', count: 128 },
  { id: 'videos', label: '教程视频', icon: 'video', count: 32 },
  { id: 'docs', label: '使用文档', icon: 'doc', count: 28 },
  { id: 'camera', label: '运镜库', icon: 'camera', count: 34 },
  { id: 'styles', label: '风格库', icon: 'style', count: 34 },
]

export const resourceHotTags = [
  '新手入门',
  '分镜技巧',
  '角色一致性',
  '古风',
  '赛博朋克',
  '运镜参考',
  '配音',
  '短剧',
]

export const resourcePromo = {
  title: '新手福利',
  desc: '领取创作起步礼包，更快上手绘火全流程',
  cta: { label: '立即领取', to: '/pricing' },
}

export const tutorialVideos = [
  {
    id: 'v1',
    title: '新手入门：10 分钟掌握绘火基础操作',
    duration: '12:30',
    views: '2.3万',
    likes: '1.2千',
    cover: WORKFLOW_IMAGES.storyWriting,
    tag: '新手入门',
  },
  {
    id: 'v2',
    title: '分镜技巧：如何设计有张力的镜头语言',
    duration: '18:45',
    views: '1.8万',
    likes: '956',
    cover: WORKFLOW_IMAGES.storyboard,
    tag: '分镜技巧',
  },
  {
    id: 'v3',
    title: '角色一致性：保持角色形象稳定的秘诀',
    duration: '15:20',
    views: '3.1万',
    likes: '2.1千',
    cover: WORKFLOW_IMAGES.assetCreation,
    tag: '角色一致性',
  },
  {
    id: 'v4',
    title: '高效工作流：从小说到成片的完整流程',
    duration: '25:10',
    views: '4.5万',
    likes: '3.2千',
    cover: WORKFLOW_IMAGES.composePreview,
    tag: '工作流',
  },
]

export const docResources = [
  {
    id: 'd1',
    title: '快速入门指南',
    desc: '从安装到完成第一个项目',
    icon: 'rocket',
  },
  {
    id: 'd2',
    title: '功能详解手册',
    desc: '全面了解每个功能模块',
    icon: 'book',
  },
  {
    id: 'd3',
    title: 'API 接口文档',
    desc: '开发者集成指南',
    icon: 'code',
  },
  {
    id: 'd4',
    title: '常见问题 FAQ',
    desc: '解答你的疑惑',
    icon: 'help',
  },
]

export const cameraMoves = [
  { id: 'c1', label: '推镜', cover: WORKFLOW_IMAGES.visualDirection },
  { id: 'c2', label: '特写', cover: WORKFLOW_IMAGES.avGeneration },
  { id: 'c3', label: '航拍', cover: HOME_STORY_POSTER },
  { id: 'c4', label: '环绕', cover: WORKFLOW_IMAGES.composePreview },
]

export const styleLibrary = [
  { id: 's1', label: '二次元', cover: WORKFLOW_IMAGES.assetCreation },
  { id: 's2', label: '古风美人', cover: WORKFLOW_IMAGES.storyWriting },
  { id: 's3', label: '赛博朋克', cover: WORKFLOW_IMAGES.visualDirection },
  { id: 's4', label: '电影感', cover: WORKFLOW_IMAGES.storyboard },
]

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

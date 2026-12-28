/** 统一媒体 CDN */
export const CDN_BASE = 'https://cdn.huihuoai.com'

export const cdnUrl = (path) =>
  `${CDN_BASE}/${String(path).replace(/^\/+/, '')}`

/** 页面 Hero 背景图 */
export const BANNER_IMAGE = cdnUrl(
  'images/avatar/054507226b1d4b3aac3701a4661282cd.webp',
)

/** 制作流程页阶段配图（原 public/images/*.webp） */
export const WORKFLOW_IMAGES = {
  storyWriting:
    'https://img.naixiai.cn/2026/12/28/Generated-Image-2-0aea3195-62bb-4e02-81ae-df84a5d848fe.webp',
  visualDirection:
    'https://img.naixiai.cn/2026/12/28/Generated-Image-13-bcec93f9-48c9-4d75-b0e2-0d2eca7dbb51.webp',
  storyboard:
    'https://img.naixiai.cn/2026/12/28/Generated-Image-2-9c8960fd-2dd4-44b9-b33c-80ef160b3f17.webp',
  assetCreation:
    'https://img.naixiai.cn/2026/12/28/ee939d4881ea4ce7ae53352e873e5cd2.webp',
  avGeneration:
    'https://img.naixiai.cn/2026/12/28/d9d8e5608bb9426aa190906d66ab8818.webp',
  composePreview: '/images/story/seg-04.webp',
  drawCanvas:
    'https://img.naixiai.cn/2026/12/28/4649510673224c878ffabe210a9214d0.webp',
  intelligentVoice:
    'https://img.naixiai.cn/2026/12/28/8f5bab63dbc642c8ae0f56e648fa225c.webp',
}

/** 首页故事封面（视频地址单独放在 homeStoryVideo.js，按需动态加载） */
export const HOME_STORY_POSTER = cdnUrl(
  'images/cover/b5895546d6cf45059aec103133f32b52.jpg',
)

/** @deprecated 请用 HOME_STORY_POSTER；视频源见 homeStoryVideo.js */
export const HOME_STORY_MEDIA = {
  poster: HOME_STORY_POSTER,
}

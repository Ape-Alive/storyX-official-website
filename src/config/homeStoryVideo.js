/**
 * 首页故事视频源（单独 chunk，仅在非劫持浏览器动态 import）
 * 不要把 .mp4/.webm 写进首包，避免夸克等扫描地址并拉起播放器
 *
 * 片源托管于 img.naixiai.cn（HTTPS）。
 * 跨域 fetch Blob 依赖 CDN CORS；若无 CORS，播放器会回退为 <video> 直链。
 */
export const homeStoryVideoSources = [
  {
    src: 'https://img.naixiai.cn/2026/12/10/huihuoai-one.mp4',
    type: 'video/mp4',
  },
  {
    src: 'https://img.naixiai.cn/2026/12/11/huihuoai-1.mp4',
    type: 'video/mp4',
  },
  {
    src: 'https://img.naixiai.cn/2026/12/11/huihuoai-2.mp4',
    type: 'video/mp4',
  },
  {
    src: 'https://img.naixiai.cn/2026/12/12/huihuoai-3.mp4',
    type: 'video/mp4',
  },
  {
    src: 'https://img.naixiai.cn/2026/12/12/huihuoai-4.mp4',
    type: 'video/mp4',
  },
  {
    src: 'https://img.naixiai.cn/2026/12/12/huihuoai-5.mp4',
    type: 'video/mp4',
  },
]

/** 兼容旧调用 */
export const resolveHomeStoryMediaUrl = (src) => src

/** 段落索引 → 视频索引（超过片源数量时落在最后一段） */
export const homeStoryVideoIndexForSegment = (segmentIndex, totalVideos = homeStoryVideoSources.length) => {
  if (!totalVideos) return 0
  const i = Number(segmentIndex) || 0
  return Math.min(Math.max(0, i), totalVideos - 1)
}

/**
 * 首页故事视频源（单独 chunk，仅在非劫持浏览器动态 import）
 * 不要把 .mp4/.webm 写进首包，避免夸克等扫描地址并拉起播放器
 *
 * 使用同源路径 /media-story/*：
 * - 开发：vite proxy → media.huihuoai.cn
 * - 生产：nginx 反代同一路径
 * 这样 fetch→Blob 不受 CORS 限制，跳段可真正秒切。
 */
export const homeStoryVideoSources = [
  {
    src: '/media-story/huihuoai-one.mp4',
    type: 'video/mp4',
  },
  {
    src: '/media-story/huihuoai-1.mp4',
    type: 'video/mp4',
  },
  {
    src: '/media-story/huihuoai-2.mp4',
    type: 'video/mp4',
  },
  {
    src: '/media-story/huihuoai-3.mp4',
    type: 'video/mp4',
  },
  {
    src: '/media-story/huihuoai-4.mp4',
    type: 'video/mp4',
  },
  {
    src: '/media-story/huihuoai-5.mp4',
    type: 'video/mp4',
  },
]

/** 兼容旧调用：同源路径无需升 https */
export const resolveHomeStoryMediaUrl = (src) => src

/** 段落索引 → 视频索引（超过片源数量时落在最后一段） */
export const homeStoryVideoIndexForSegment = (segmentIndex, totalVideos = homeStoryVideoSources.length) => {
  if (!totalVideos) return 0
  const i = Number(segmentIndex) || 0
  return Math.min(Math.max(0, i), totalVideos - 1)
}

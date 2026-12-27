/**
 * 官网桌面安装包公开接口
 */
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'

/** 拉取各安装包类型当前已发布的最高版本及下载链接 */
export async function getPublicAppReleases() {
  const response = await fetch(`${baseURL}/public/app-releases`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  if (!response.ok) {
    throw new Error(`加载安装包版本失败 (${response.status})`)
  }
  const payload = await response.json()
  if (!payload?.success) {
    throw new Error(payload?.message || '加载安装包版本失败')
  }
  return payload.data || null
}

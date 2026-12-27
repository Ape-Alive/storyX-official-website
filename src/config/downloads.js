/**
 * 桌面端应用下载配置
 *
 * 官网只使用后台 `/api/public/app-releases` 返回的已发布版本与下载链接。
 * 接口失败时不再回退本地旧安装包，避免绕过后台上下架。
 */
import { getPublicAppReleases } from '@/api/appReleases'

let remoteCatalog = null
let catalogStatus = 'idle'
let catalogPromise = null

/**
 * @typedef {'mac-arm64' | 'mac-x64' | 'windows-x64' | 'windows-arm64'} AppDownloadId
 * @typedef {{
 *   id: AppDownloadId
 *   os: 'mac' | 'windows'
 *   arch: 'arm64' | 'x64'
 *   label: string
 *   shortLabel: string
 *   badge: string
 *   url: string
 *   available: boolean
 *   version?: string
 *   status?: 'loading' | 'ready' | 'error' | 'unavailable'
 *   releaseNotes?: string
 * }} AppDownloadInfo
 */

/** @type {Record<AppDownloadId, Omit<AppDownloadInfo, 'url' | 'available'>>} */
export const appDownloads = {
  'mac-arm64': {
    id: 'mac-arm64',
    os: 'mac',
    arch: 'arm64',
    label: '下载 macOS 应用（Apple Silicon）',
    shortLabel: '下载应用',
    badge: 'Mac M',
  },
  'mac-x64': {
    id: 'mac-x64',
    os: 'mac',
    arch: 'x64',
    label: '下载 macOS 应用（Intel）',
    shortLabel: '下载应用',
    badge: 'Mac Intel',
  },
  'windows-x64': {
    id: 'windows-x64',
    os: 'windows',
    arch: 'x64',
    label: '下载 Windows 应用',
    shortLabel: '下载应用',
    badge: 'Win',
  },
  'windows-arm64': {
    id: 'windows-arm64',
    os: 'windows',
    arch: 'arm64',
    label: '下载 Windows 应用（ARM）',
    shortLabel: '下载应用',
    badge: 'Win ARM',
  },
}

const isSafeDownloadUrl = (url) => {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * @returns {'mac' | 'windows'}
 */
export const detectDesktopOs = () => {
  if (typeof navigator === 'undefined') return 'windows'
  const ua = navigator.userAgent.toLowerCase()
  const platform = (
    navigator.userAgentData?.platform ||
    navigator.platform ||
    ''
  ).toLowerCase()

  if (platform.includes('mac') || ua.includes('mac os') || ua.includes('macintosh')) {
    return 'mac'
  }
  if (platform.includes('win') || ua.includes('windows')) {
    return 'windows'
  }
  return 'windows'
}

/** @deprecated 使用 detectDesktopOs */
export const detectDesktopPlatform = () => detectDesktopOs()

/**
 * 同步推断 CPU 架构（尽量准确；Mac 上 platform 常伪报 MacIntel）
 * @param {'mac' | 'windows'} [os]
 * @returns {'arm64' | 'x64'}
 */
export const detectCpuArch = (os = detectDesktopOs()) => {
  if (typeof navigator === 'undefined') {
    return os === 'mac' ? 'arm64' : 'x64'
  }

  const ua = navigator.userAgent || ''
  const platform = navigator.platform || ''

  if (/aarch64|arm64|Apple Silicon/i.test(ua) || /arm64/i.test(platform)) {
    return 'arm64'
  }
  if (/Win64|WOW64|x86_64|x64/i.test(ua) && !/arm/i.test(ua)) {
    return 'x64'
  }

  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl')
    const ext = gl?.getExtension('WEBGL_debug_renderer_info')
    if (ext && gl) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      if (/Apple\s+M\d|Apple GPU/i.test(renderer)) return 'arm64'
      if (/Intel|AMD|NVIDIA/i.test(renderer) && os === 'mac') return 'x64'
    }
  } catch (_) {
    /* ignore */
  }

  return os === 'mac' ? 'arm64' : 'x64'
}

/**
 * 异步读取 Client Hints 架构（更准），失败则回退同步推断
 * @param {'mac' | 'windows'} [os]
 * @returns {Promise<'arm64' | 'x64'>}
 */
export const detectCpuArchAsync = async (os = detectDesktopOs()) => {
  try {
    if (navigator.userAgentData?.getHighEntropyValues) {
      const { architecture } = await navigator.userAgentData.getHighEntropyValues([
        'architecture',
      ])
      if (architecture && /arm/i.test(architecture)) return 'arm64'
      if (architecture && /x86|x64|amd64/i.test(architecture)) return 'x64'
    }
  } catch (_) {
    /* ignore */
  }
  return detectCpuArch(os)
}

const pendingDownload = (base) => ({
  ...base,
  url: '',
  available: false,
  version: '',
  status: catalogStatus === 'error' ? 'error' : 'loading',
  label: catalogStatus === 'error' ? '下载信息获取失败' : '正在获取下载信息',
  shortLabel: catalogStatus === 'error' ? '下载应用' : '下载应用',
})

const applyRemoteItem = (base, item) => {
  if (!item || !item.available || !isSafeDownloadUrl(item.downloadUrl)) {
    return {
      ...base,
      url: '',
      available: false,
      version: item?.version || '',
      status: 'unavailable',
      label: item?.version ? `${base.label} v${item.version}` : base.label,
      shortLabel: item?.version ? `下载 ${item.version}` : base.shortLabel,
      releaseNotes: item?.releaseNotes || '',
    }
  }

  const version = item.version || ''
  return {
    ...base,
    version,
    url: item.downloadUrl,
    available: true,
    status: 'ready',
    label: version ? `${base.label} v${version}` : base.label,
    shortLabel: version ? `下载 ${version}` : base.shortLabel,
    releaseNotes: item.releaseNotes || '',
  }
}

/**
 * @param {'mac' | 'windows'} os
 * @param {'arm64' | 'x64'} arch
 * @returns {AppDownloadInfo}
 */
export const resolveAppDownload = (os, arch) => {
  const id = /** @type {AppDownloadId} */ (`${os}-${arch}`)
  const base = appDownloads[id] || (os === 'mac' ? appDownloads['mac-arm64'] : appDownloads['windows-x64'])
  if (catalogStatus !== 'ready' || !remoteCatalog?.items) {
    return pendingDownload(base)
  }
  const item = remoteCatalog.items.find((entry) => entry.id === base.id)
  return applyRemoteItem(base, item)
}

export const loadAppReleaseCatalog = async ({ force = false } = {}) => {
  if (!force && catalogPromise) return catalogPromise
  catalogStatus = catalogStatus === 'ready' ? 'ready' : 'loading'
  catalogPromise = (async () => {
    try {
      const data = await getPublicAppReleases()
      if (data && Array.isArray(data.items)) {
        remoteCatalog = data
        catalogStatus = 'ready'
      } else {
        remoteCatalog = null
        catalogStatus = 'error'
      }
    } catch (_) {
      remoteCatalog = null
      catalogStatus = 'error'
    }
    return remoteCatalog
  })()
  return catalogPromise
}

/** 同步解析当前环境对应的安装包；目录未就绪时返回不可下载状态 */
export const getCurrentAppDownload = () => {
  const os = detectDesktopOs()
  const arch = detectCpuArch(os)
  return resolveAppDownload(os, arch)
}

/** 先拉取后台目录，再解析当前环境安装包 */
export const getCurrentAppDownloadAsync = async ({ refresh = false } = {}) => {
  const os = detectDesktopOs()
  const [arch] = await Promise.all([
    detectCpuArchAsync(os),
    loadAppReleaseCatalog({ force: refresh }),
  ])
  return resolveAppDownload(os, arch)
}

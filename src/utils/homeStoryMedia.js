/**
 * 首页故事媒体控制器
 *
 * 设计目标：任意跳段不卡
 * 1. 同源地址（/media-story/*）避免 CORS / 混合内容
 * 2. 双缓冲：备路加载好再切，当前画面不黑屏
 * 3. Blob 缓存：整段进内存后跳段零网络
 * 4. 串行预取 + 跳段插队，避免 5 路并行打满带宽
 */

import { applyInlineVideoAttrs } from '@/utils/video'

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const waitVideoReady = (video, { minReadyState = 2, timeoutMs = 12000 } = {}) =>
  new Promise((resolve) => {
    if (!video) {
      resolve(false)
      return
    }
    let settled = false
    const done = (ok) => {
      if (settled) return
      settled = true
      video.removeEventListener('loadeddata', onReady)
      video.removeEventListener('canplay', onReady)
      video.removeEventListener('canplaythrough', onReady)
      video.removeEventListener('error', onError)
      clearTimeout(timer)
      resolve(ok)
    }
    const okNow = () => video.readyState >= minReadyState
    const onReady = () => {
      if (okNow()) done(true)
    }
    const onError = () => done(false)
    if (okNow()) {
      done(true)
      return
    }
    video.addEventListener('loadeddata', onReady)
    video.addEventListener('canplay', onReady)
    video.addEventListener('canplaythrough', onReady)
    video.addEventListener('error', onError)
    const timer = setTimeout(() => done(okNow()), timeoutMs)
  })

export function createHomeStoryMediaController() {
  /** @type {{ src: string, type?: string }[]} */
  let playlist = []
  /** @type {(HTMLVideoElement|null)[]} */
  const buffers = [null, null]
  let activeBuf = 0
  let activeClip = -1

  /** index → blob: URL */
  const blobUrls = new Map()
  /** index → Promise<string> */
  const jobs = new Map()
  /** index → AbortController */
  const abortControllers = new Map()
  /** 预取队列（视频下标）——本交互改为「只加载当前段」，默认不后台预热 */
  let warmQueue = []
  let warmRunning = false
  let preferIndex = -1
  let disposed = false

  const bindBuffer = (el, index) => {
    if (!el) return
    buffers[index] = el
    applyInlineVideoAttrs(el)
    el.muted = true
    el.playsInline = true
    el.preload = 'auto'
  }

  const getActiveVideo = () => buffers[activeBuf] || null

  const getStandbyIndex = () => (activeBuf === 0 ? 1 : 0)

  const clipIndexForSegment = (segmentIndex) => {
    if (!playlist.length) return 0
    const i = Number(segmentIndex) || 0
    return Math.min(Math.max(0, i), playlist.length - 1)
  }

  const remoteUrl = (clipIndex) => playlist[clipIndex]?.src || ''

  const revokeBlob = (clipIndex) => {
    const prev = blobUrls.get(clipIndex)
    if (!prev) return
    try {
      URL.revokeObjectURL(prev)
    } catch (_) {
      /* ignore */
    }
    blobUrls.delete(clipIndex)
  }

  /** 中止指定片段拉取（切段时丢掉未完成下载） */
  const abortClipFetch = (clipIndex) => {
    const ac = abortControllers.get(clipIndex)
    if (ac) {
      try {
        ac.abort()
      } catch (_) {
        /* ignore */
      }
      abortControllers.delete(clipIndex)
    }
    jobs.delete(clipIndex)
  }

  /**
   * 切段：停掉所有进行中的下载与预热，清空缓冲；默认释放其它段 blob，只保留当前段
   * @param {number} [keepIndex] 保留的片段下标；-1 表示全部清掉
   */
  const cancelLoadsExcept = (keepIndex = -1) => {
    warmQueue = []
    preferIndex = -1
    const indices = new Set([
      ...abortControllers.keys(),
      ...jobs.keys(),
      ...blobUrls.keys(),
    ])
    indices.forEach((i) => {
      if (i === keepIndex) return
      abortClipFetch(i)
      revokeBlob(i)
    })
    // 清空视频元素，避免上一段画面 / ended 误触发
    buffers.forEach((v) => {
      if (!v) return
      try {
        v.pause()
        v.removeAttribute('src')
        // 不调用 load()，减少 emptied/ended 连带触发
      } catch (_) {
        /* ignore */
      }
    })
    if (keepIndex < 0) activeClip = -1
  }

  /**
   * 拉取可播地址：优先 Blob（秒切），失败回退同源/远程 URL
   * @param {number} clipIndex
   * @param {{ onProgress?: (ratio: number) => void, signal?: AbortSignal }} [opts]
   */
  const ensurePlayableUrl = (clipIndex, { onProgress, signal } = {}) => {
    if (disposed) return Promise.resolve('')
    if (blobUrls.has(clipIndex)) {
      onProgress?.(1)
      return Promise.resolve(blobUrls.get(clipIndex))
    }
    if (jobs.has(clipIndex)) return jobs.get(clipIndex)

    const src = remoteUrl(clipIndex)
    if (!src) return Promise.resolve('')

    const ac = new AbortController()
    abortControllers.set(clipIndex, ac)
    if (signal) {
      if (signal.aborted) {
        ac.abort()
      } else {
        signal.addEventListener('abort', () => ac.abort(), { once: true })
      }
    }

    /** @type {Promise<string>} */
    let job
    job = (async () => {
      try {
        const res = await fetch(src, {
          mode: 'cors',
          credentials: 'omit',
          cache: 'default',
          signal: ac.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)

        const total = Number(res.headers.get('content-length') || 0)
        let blob
        if (res.body && res.body.getReader) {
          const reader = res.body.getReader()
          const chunks = []
          let received = 0
          while (true) {
            if (ac.signal.aborted) {
              try {
                await reader.cancel()
              } catch (_) {
                /* ignore */
              }
              throw new DOMException('Aborted', 'AbortError')
            }
            const { done, value } = await reader.read()
            if (done) break
            chunks.push(value)
            received += value.byteLength
            if (total > 0) onProgress?.(Math.min(0.99, received / total))
            else onProgress?.(Math.min(0.9, received / (8 * 1024 * 1024)))
          }
          blob = new Blob(chunks, { type: playlist[clipIndex]?.type || 'video/mp4' })
        } else {
          blob = await res.blob()
        }
        onProgress?.(1)

        if (disposed || ac.signal.aborted) return ''
        revokeBlob(clipIndex)
        const obj = URL.createObjectURL(blob)
        blobUrls.set(clipIndex, obj)
        return obj
      } catch (err) {
        if (err?.name === 'AbortError' || ac.signal.aborted) {
          return ''
        }
        // 失败则回退直链，让 video 自己边下边播
        onProgress?.(1)
        return src
      } finally {
        if (abortControllers.get(clipIndex) === ac) {
          abortControllers.delete(clipIndex)
        }
      }
    })().finally(() => {
      // 避免 abort 后新 job 被旧 finally 误删
      if (jobs.get(clipIndex) === job) jobs.delete(clipIndex)
    })

    jobs.set(clipIndex, job)
    return job
  }

  const mountOnBuffer = async (bufIndex, url, { muted = true } = {}) => {
    const video = buffers[bufIndex]
    if (!video || !url) return false
    applyInlineVideoAttrs(video)
    video.muted = muted
    video.preload = 'auto'

    if (video.src !== url && video.getAttribute('src') !== url) {
      video.src = url
      try {
        video.load()
      } catch (_) {
        /* ignore */
      }
    }

    const ok = await waitVideoReady(video, { minReadyState: 2, timeoutMs: 15000 })
    try {
      if (Math.abs((video.currentTime || 0) - 0) > 0.05) video.currentTime = 0
    } catch (_) {
      /* ignore */
    }
    return ok
  }

  /**
   * 进页：只准备第 1 段（可边下边播），尽快可进入
   */
  const prepareFirst = async ({ onProgress } = {}) => {
    if (!playlist.length || !buffers[0]) return false
    activeBuf = 0
    activeClip = 0

    // 先挂同源 URL 快速出画，同时后台把整段打成 Blob
    const progressive = remoteUrl(0)
    const mounted = await mountOnBuffer(0, progressive, { muted: true })
    onProgress?.(0.55)

    // 不阻塞进页：后台升级 blob
    ensurePlayableUrl(0, {
      onProgress: (r) => onProgress?.(0.55 + r * 0.4),
    }).then(async (url) => {
      if (disposed || activeClip !== 0) return
      if (!url || url === progressive) return
      // 仅当仍停在开头附近时升级，避免打断已播放进度
      const v = buffers[activeBuf]
      if (v && (v.currentTime || 0) < 0.35) {
        const wasPaused = v.paused
        await mountOnBuffer(activeBuf, url, { muted: v.muted })
        if (!wasPaused) {
          const p = v.play()
          if (p?.catch) p.catch(() => {})
        }
      }
    })

    onProgress?.(mounted ? 0.92 : 0.7)
    return mounted || (buffers[0]?.readyState || 0) >= 2
  }

  const pumpWarm = async () => {
    if (warmRunning || disposed) return
    warmRunning = true
    try {
      while (!disposed) {
        let next = -1
        if (preferIndex >= 0) {
          next = preferIndex
          preferIndex = -1
        } else if (warmQueue.length) {
          next = warmQueue.shift()
        } else {
          break
        }
        if (blobUrls.has(next)) continue
        await ensurePlayableUrl(next)
        // 让出主线程，避免卡 UI
        await wait(16)
      }
    } finally {
      warmRunning = false
      if (!disposed && (preferIndex >= 0 || warmQueue.length)) {
        pumpWarm()
      }
    }
  }

  /** 后台串行预热其余片段；跳段可插队 */
  const startBackgroundWarm = () => {
    if (disposed || playlist.length <= 1) return
    const rest = []
    for (let i = 1; i < playlist.length; i += 1) {
      if (!blobUrls.has(i)) rest.push(i)
    }
    // 邻段优先：2,3,... 再回头；实际 playlist 已按序
    warmQueue = rest.filter((i) => !warmQueue.includes(i))
    pumpWarm()
  }

  const prioritize = (clipIndex) => {
    if (clipIndex < 0 || clipIndex >= playlist.length) return
    preferIndex = clipIndex
    warmQueue = warmQueue.filter((i) => i !== clipIndex)
    pumpWarm()
  }

  /**
   * 切到指定片段：备路装载 → 就绪后交换显示并播放
   * 有 Blob 用 Blob；否则先挂同源 URL 边下边播，同时插队打 Blob
   * @returns {Promise<HTMLVideoElement|null>}
   */
  const switchToClip = async (
    segmentIndex,
    { muted = true, fromStart = true, autoplay = true } = {},
  ) => {
    if (disposed || !playlist.length) return null
    const clipIndex = clipIndexForSegment(segmentIndex)

    // 同一缓冲已在播同一段：只 seek
    const active = buffers[activeBuf]
    if (clipIndex === activeClip && active && active.getAttribute('src')) {
      if (fromStart) {
        try {
          active.currentTime = 0
        } catch (_) {
          /* ignore */
        }
      }
      active.muted = muted
      if (!autoplay) {
        try {
          active.pause()
        } catch (_) {
          /* ignore */
        }
      }
      return active
    }

    const standby = getStandbyIndex()
    // 只使用已缓存 blob 或同源直链；不在这里偷偷开后台下载（避免无进度 / 抢带宽）
    const url = blobUrls.get(clipIndex) || remoteUrl(clipIndex)
    if (!url) return null

    const ok = await mountOnBuffer(standby, url, { muted })
    if (!ok && !buffers[standby]) return null

    const next = buffers[standby]
    if (!next) return null
    if (fromStart) {
      try {
        next.currentTime = 0
      } catch (_) {
        /* ignore */
      }
    }
    next.muted = muted

    if (autoplay) {
      // 先 play 备路，成功后再切可见层，避免黑帧
      try {
        const p = next.play()
        if (p?.then) await p.catch(() => {})
      } catch (_) {
        /* ignore */
      }
    } else {
      try {
        next.pause()
      } catch (_) {
        /* ignore */
      }
    }

    if (active && active !== next) {
      try {
        active.pause()
      } catch (_) {
        /* ignore */
      }
    }

    activeBuf = standby
    activeClip = clipIndex
    return next
  }

  const pauseActive = () => {
    const v = getActiveVideo()
    if (!v) return
    try {
      v.pause()
    } catch (_) {
      /* ignore */
    }
  }

  const setMuted = (muted) => {
    buffers.forEach((v) => {
      if (v) v.muted = muted
    })
  }

  const setPlaylist = (list) => {
    playlist = Array.isArray(list) ? list : []
  }

  const dispose = () => {
    disposed = true
    warmQueue = []
    preferIndex = -1
    abortControllers.forEach((ac) => {
      try {
        ac.abort()
      } catch (_) {
        /* ignore */
      }
    })
    abortControllers.clear()
    jobs.clear()
    buffers.forEach((v) => {
      if (!v) return
      try {
        v.pause()
        v.removeAttribute('src')
        v.load()
      } catch (_) {
        /* ignore */
      }
    })
    buffers[0] = null
    buffers[1] = null
    blobUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url)
      } catch (_) {
        /* ignore */
      }
    })
    blobUrls.clear()
  }

  return {
    bindBuffer,
    getActiveVideo,
    getActiveBufferIndex: () => activeBuf,
    clipIndexForSegment,
    setPlaylist,
    prepareFirst,
    startBackgroundWarm,
    prioritize,
    cancelLoadsExcept,
    switchToClip,
    pauseActive,
    setMuted,
    ensurePlayableUrl,
    dispose,
    get playlistLength() {
      return playlist.length
    },
  }
}

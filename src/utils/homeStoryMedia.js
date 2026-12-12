/**
 * 首页故事媒体控制器
 *
 * 设计目标：任意跳段不卡
 * 1. 支持同源 /media-story/* 或 HTTPS CDN 直链
 * 2. 双缓冲：备路加载好再切，当前画面不黑屏
 * 3. Blob 缓存：整段进内存后跳段零网络（需 CORS；失败则回退直链）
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

  const isVideoContentType = (ct = '') => {
    const t = String(ct).toLowerCase()
    if (!t) return false
    if (t.includes('text/html')) return false
    if (t.includes('application/json')) return false
    return (
      t.includes('video/') ||
      t.includes('octet-stream') ||
      t.includes('mp4') ||
      t.includes('webm')
    )
  }

  /**
   * 探测片段是否真是视频（生产若未配 /media-story 反代，会落到 SPA 的 text/html）
   * @returns {Promise<boolean>}
   */
  const probeClip = async (clipIndex, { signal } = {}) => {
    if (disposed) return false
    if (blobUrls.has(clipIndex)) return true
    const src = remoteUrl(clipIndex)
    if (!src) return false

    const ac = new AbortController()
    abortControllers.set(clipIndex, ac)
    if (signal) {
      if (signal.aborted) ac.abort()
      else signal.addEventListener('abort', () => ac.abort(), { once: true })
    }

    const isAbsoluteHttp = /^https?:\/\//i.test(src)

    try {
      const res = await fetch(src, {
        method: 'GET',
        headers: { Range: 'bytes=0-1' },
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        signal: ac.signal,
      })
      if (!(res.ok || res.status === 206)) {
        // CDN 无 CORS 时 opaque/失败：绝对地址仍可由 <video> 直链播放
        return isAbsoluteHttp
      }
      const ct = res.headers.get('content-type') || ''
      // 读一点点 body，尽快释放连接
      try {
        await res.arrayBuffer()
      } catch (_) {
        /* ignore */
      }
      if (isVideoContentType(ct)) return true
      // 少数网关 Range 不带类型但 206：再试 HEAD
      if (res.status === 206 && !ct) return true
      // 跨域拿到响应但类型不明时，绝对地址仍尝试直链
      return isAbsoluteHttp
    } catch (err) {
      if (err?.name === 'AbortError' || ac.signal.aborted) return false
      // CORS / 网络错误：绝对 HTTPS 片源交给 <video> 直链
      return isAbsoluteHttp
    } finally {
      if (abortControllers.get(clipIndex) === ac) {
        abortControllers.delete(clipIndex)
      }
    }
  }

  /**
   * 拉取可播地址：优先已有 Blob；否则返回同源直链供边下边播（不再强依赖整段下载）
   * 若强制 blob：校验 Content-Type，避免把 SPA HTML 当成 mp4
   * @param {number} clipIndex
   * @param {{ onProgress?: (ratio: number) => void, signal?: AbortSignal, preferBlob?: boolean }} [opts]
   */
  const ensurePlayableUrl = (clipIndex, { onProgress, signal, preferBlob = false } = {}) => {
    if (disposed) return Promise.resolve('')
    if (blobUrls.has(clipIndex)) {
      onProgress?.(1)
      return Promise.resolve(blobUrls.get(clipIndex))
    }

    const src = remoteUrl(clipIndex)
    if (!src) return Promise.resolve('')

    // 默认边下边播：立刻返回直链，由 <video> 自己缓冲
    if (!preferBlob) {
      onProgress?.(1)
      return Promise.resolve(src)
    }

    if (jobs.has(clipIndex)) return jobs.get(clipIndex)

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

        const ct = res.headers.get('content-type') || ''
        if (!isVideoContentType(ct)) {
          throw new Error(`Not a video: ${ct || 'unknown'}`)
        }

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
        // 极小「视频」多半是 HTML 误判
        if (blob.size < 1024) throw new Error('Video too small')
        revokeBlob(clipIndex)
        const obj = URL.createObjectURL(blob)
        blobUrls.set(clipIndex, obj)
        return obj
      } catch (err) {
        if (err?.name === 'AbortError' || ac.signal.aborted) {
          return ''
        }
        // 失败回退直链
        onProgress?.(1)
        return src
      } finally {
        if (abortControllers.get(clipIndex) === ac) {
          abortControllers.delete(clipIndex)
        }
      }
    })().finally(() => {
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
   * 进页：只探测第 1 段是否可访问，尽快结束加载层
   * （片源若 moov 在文件尾，挂 video 直链会一直等不到 canplay，不能在进页阶段硬等）
   */
  const prepareFirst = async ({ onProgress } = {}) => {
    if (!playlist.length || !buffers[0]) return false
    activeBuf = 0
    activeClip = -1

    onProgress?.(0.35)
    const playable = await probeClip(0)
    onProgress?.(playable ? 0.92 : 0.6)
    return playable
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
    probeClip,
    ensurePlayableUrl,
    remoteUrl,
    dispose,
    get playlistLength() {
      return playlist.length
    },
  }
}

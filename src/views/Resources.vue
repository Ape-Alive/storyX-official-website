<template>
  <div class="resources-page">
    <section
      class="resources-hero"
      :style="{ '--hero-banner': `url('${hero.banner}')` }"
    >
      <div class="resources-hero__inner">
        <p class="resources-hero__eyebrow">{{ hero.eyebrow }}</p>
        <h1 class="resources-hero__title">{{ hero.title }}</h1>
        <p class="resources-hero__desc">{{ hero.desc }}</p>

        <form class="resources-search" @submit.prevent="onSearch">
          <span class="resources-search__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="1.8" />
              <path d="M16.5 16.5L21 21" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </span>
          <input
            v-model.trim="keyword"
            class="resources-search__input"
            type="search"
            placeholder="搜索教程、文档、运镜、风格…"
            aria-label="搜索资源"
          />
          <button class="resources-search__btn" type="submit">搜索</button>
        </form>
      </div>
    </section>

    <div class="resources-body">
      <aside class="resources-side" aria-label="资源分类">
        <nav class="resources-cats">
          <button
            v-for="cat in categories"
            :key="cat.id"
            type="button"
            class="resources-cat"
            :class="{ 'is-active': activeCategory === cat.id }"
            @click="onCategoryClick(cat)"
          >
            <span class="resources-cat__icon" aria-hidden="true">
              <svg v-if="cat.icon === 'grid'" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.6" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.6" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.6" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" stroke-width="1.6" />
              </svg>
              <svg v-else-if="cat.icon === 'video'" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="5" width="14" height="14" rx="2" stroke="currentColor" stroke-width="1.6" />
                <path d="M17 10l4-2v8l-4-2v-4z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
              </svg>
              <svg v-else-if="cat.icon === 'doc'" viewBox="0 0 24 24" fill="none">
                <path d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" stroke="currentColor" stroke-width="1.6" />
                <path d="M14 3v5h5M8 12h8M8 16h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
              <svg v-else-if="cat.icon === 'camera'" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="13" r="3.5" stroke="currentColor" stroke-width="1.6" />
                <path d="M4 9h3l1.5-2h7L17 9h3v10H4V9z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
              </svg>
              <svg v-else viewBox="0 0 24 24" fill="none">
                <path d="M12 3l2.4 4.9L20 9.2l-4 3.9.9 5.4L12 16.8 7.1 18.5l.9-5.4-4-3.9 5.6-1.3L12 3z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
              </svg>
            </span>
            <span class="resources-cat__label">{{ cat.label }}</span>
            <span class="resources-cat__count">{{ cat.count }}</span>
          </button>
        </nav>

        <div class="resources-tags">
          <p class="resources-tags__title">热门标签</p>
          <div class="resources-tags__list">
            <button
              v-for="tag in hotTags"
              :key="tag"
              type="button"
              class="resources-tag"
              :class="{ 'is-active': activeTag === tag }"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
        </div>

        <div class="resources-promo">
          <p class="resources-promo__title">{{ promo.title }}</p>
          <p class="resources-promo__desc">{{ promo.desc }}</p>
          <router-link :to="promo.cta.to" class="resources-promo__btn">
            {{ promo.cta.label }} →
          </router-link>
        </div>
      </aside>

      <main class="resources-main">
        <div
          v-if="activeCategory === 'all'"
          class="resources-sort"
          role="tablist"
          aria-label="资源排序"
        >
          <button
            v-for="tab in sortTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="resources-sort__tab"
            :class="{ 'is-active': activeSort === tab.id }"
            :aria-selected="activeSort === tab.id"
            @click="activeSort = tab.id"
          >
            {{ tab.label }}
          </button>
        </div>

        <p v-if="loading" class="resources-loading">加载中…</p>

        <template v-else>
          <section
            v-if="showSection('videos')"
            class="resources-section"
            aria-labelledby="resources-videos-title"
          >
            <div class="resources-section__head">
              <div>
                <h2 id="resources-videos-title" class="resources-section__title">教程视频</h2>
                <p class="resources-section__desc">从入门到进阶，系统掌握绘火创作能力</p>
              </div>
              <button
                v-if="activeCategory === 'all'"
                type="button"
                class="resources-section__more"
                @click="activeCategory = 'videos'"
              >
                查看更多 →
              </button>
            </div>
            <div class="resources-video-grid">
              <article
                v-for="item in videos"
                :key="item.id"
                class="resources-video"
                role="button"
                tabindex="0"
                @click="openVideoPlayer(item)"
                @keydown.enter.prevent="openVideoPlayer(item)"
                @keydown.space.prevent="openVideoPlayer(item)"
              >
                <div class="resources-video__cover">
                  <img
                    v-if="item.cover"
                    :src="item.cover"
                    :alt="item.title"
                    loading="lazy"
                  />
                  <div v-else class="resources-video__placeholder" aria-hidden="true" />
                  <span class="resources-video__play" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5.5v13l11-6.5L8 5.5z" />
                    </svg>
                  </span>
                  <span v-if="item.duration" class="resources-video__duration">{{ item.duration }}</span>
                </div>
                <h3 class="resources-video__title">{{ item.title }}</h3>
                <p class="resources-video__meta">
                  <span>{{ item.views }} 播放</span>
                </p>
              </article>
            </div>
            <p v-if="!videos.length" class="resources-empty">暂无匹配的教程视频</p>
          </section>

          <section
            v-if="showSection('docs')"
            class="resources-section"
            aria-labelledby="resources-docs-title"
          >
            <div class="resources-section__head">
              <div>
                <h2 id="resources-docs-title" class="resources-section__title">使用文档</h2>
                <p class="resources-section__desc">功能说明与上手指南，随时查阅</p>
              </div>
              <button
                v-if="activeCategory === 'all'"
                type="button"
                class="resources-section__more"
                @click="goOpenDocs"
              >
                查看更多 →
              </button>
            </div>
            <div class="resources-doc-grid">
              <article
                v-for="item in docs"
                :key="item.id"
                class="resources-doc"
                role="link"
                tabindex="0"
                @click="openDoc(item)"
                @keydown.enter.prevent="openDoc(item)"
              >
                <span class="resources-doc__icon" aria-hidden="true">
                  <svg v-if="item.icon === 'rocket'" viewBox="0 0 24 24" fill="none">
                    <path d="M12 3c3 2 5 5.5 5 9.5 0 2-.5 3.5-1.2 4.8L14 21h-4l-1.8-3.7C7.5 15.5 7 14 7 12.5 7 8.5 9 5 12 3z" stroke="currentColor" stroke-width="1.6" />
                    <path d="M10 14c-.8.8-2.2 1.2-3.5 1.2.2-1.2.6-2.4 1.3-3.2M14 14c.8.8 2.2 1.2 3.5 1.2-.2-1.2-.6-2.4-1.3-3.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                  </svg>
                  <svg v-else-if="item.icon === 'book'" viewBox="0 0 24 24" fill="none">
                    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5z" stroke="currentColor" stroke-width="1.6" />
                    <path d="M8 7h8M8 11h8M8 15h5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
                  </svg>
                  <svg v-else-if="item.icon === 'code'" viewBox="0 0 24 24" fill="none">
                    <path d="M9 8L5 12l4 4M15 8l4 4-4 4M13 6l-2 12" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                  <svg v-else viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6" />
                    <path d="M12 10.5v6M12 7.5h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                  </svg>
                </span>
                <div class="resources-doc__body">
                  <h3 class="resources-doc__title">{{ item.title }}</h3>
                  <p class="resources-doc__desc">{{ item.desc }}</p>
                </div>
                <span class="resources-doc__arrow" aria-hidden="true">→</span>
              </article>
            </div>
            <p v-if="!docs.length" class="resources-empty">暂无匹配的文档</p>
          </section>

          <section
            v-if="showSection('camera')"
            class="resources-section"
            aria-labelledby="resources-camera-title"
          >
            <div class="resources-section__head">
              <div>
                <h2 id="resources-camera-title" class="resources-section__title">运镜库</h2>
                <p class="resources-section__desc">常用镜头运动参考，快速套用到分镜</p>
              </div>
              <button
                v-if="activeCategory === 'all'"
                type="button"
                class="resources-section__more"
                @click="activeCategory = 'camera'"
              >
                查看更多 →
              </button>
            </div>
            <div class="resources-thumb-grid">
              <article
                v-for="item in camera"
                :key="item.id"
                class="resources-thumb"
              >
                <div class="resources-thumb__cover">
                  <video
                    v-if="item.isVideo"
                    :src="item.cover"
                    muted
                    loop
                    playsinline
                    preload="metadata"
                    @mouseenter="($event) => $event.target.play?.()"
                    @mouseleave="($event) => { $event.target.pause?.(); $event.target.currentTime = 0 }"
                  />
                  <img v-else :src="item.cover" :alt="item.label" loading="lazy" />
                </div>
                <p class="resources-thumb__label">{{ item.label }}</p>
              </article>
            </div>
            <p v-if="!camera.length" class="resources-empty">暂无匹配的运镜</p>
          </section>

          <section
            v-if="showSection('styles')"
            class="resources-section"
            aria-labelledby="resources-styles-title"
          >
            <div class="resources-section__head">
              <div>
                <h2 id="resources-styles-title" class="resources-section__title">风格库</h2>
                <p class="resources-section__desc">多样视觉风格，找到故事气质</p>
              </div>
              <button
                v-if="activeCategory === 'all'"
                type="button"
                class="resources-section__more"
                @click="activeCategory = 'styles'"
              >
                查看更多 →
              </button>
            </div>
            <div class="resources-thumb-grid">
              <article
                v-for="item in styles"
                :key="item.id"
                class="resources-thumb"
              >
                <div class="resources-thumb__cover">
                  <img :src="item.cover" :alt="item.label" loading="lazy" />
                </div>
                <p class="resources-thumb__label">{{ item.label }}</p>
              </article>
            </div>
            <p v-if="!styles.length" class="resources-empty">暂无匹配的风格</p>
          </section>
        </template>
      </main>
    </div>

    <Teleport to="body">
      <div
        v-if="playerVisible"
        class="resources-player-overlay"
        role="dialog"
        aria-modal="true"
        :aria-label="playerTitle || '视频播放'"
        @click.self="closeVideoPlayer"
      >
        <div class="resources-player">
          <div class="resources-player__bar">
            <p class="resources-player__title">{{ playerTitle }}</p>
            <button
              type="button"
              class="resources-player__close"
              aria-label="关闭"
              @click="closeVideoPlayer"
            >
              ×
            </button>
          </div>
          <div class="resources-player__frame">
            <iframe
              v-if="playerMode === 'iframe' && playerSrc"
              :src="playerSrc"
              allow="fullscreen; accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              referrerpolicy="strict-origin-when-cross-origin"
              title="video-player"
            />
            <video
              v-else-if="playerMode === 'video' && playerSrc"
              :src="playerSrc"
              controls
              autoplay
              playsinline
            />
            <p v-else class="resources-player__empty">暂无法播放该视频</p>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  getWebsiteResourcesOverview,
  getWebsiteResourcesByCategory,
} from '@/api/resources'
import {
  resourceHero,
  resourceSortTabs,
  resourceCategorySkeleton,
  resourcePromo,
} from '@/config/resources'
import { WORKFLOW_IMAGES } from '@/config/cdn'

const router = useRouter()
const hero = resourceHero
const sortTabs = resourceSortTabs
const promo = resourcePromo
const FALLBACK_COVER = WORKFLOW_IMAGES.composePreview

const keyword = ref('')
const query = ref('')
const activeCategory = ref('all')
const activeSort = ref('featured')
const activeTag = ref('')
const loading = ref(false)

const categories = ref(resourceCategorySkeleton.map((c) => ({ ...c })))
const hotTags = ref([])
const videos = ref([])
const docs = ref([])
const camera = ref([])
const styles = ref([])

const playerVisible = ref(false)
const playerTitle = ref('')
const playerSrc = ref('')
const playerMode = ref('') // iframe | video

let requestSeq = 0

const showSection = (id) => activeCategory.value === 'all' || activeCategory.value === id

const formatCount = (n) => {
  const num = Number(n) || 0
  if (num >= 10000) return `${(num / 10000).toFixed(num >= 100000 ? 0 : 1)}万`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}千`
  return String(num)
}

const isVideoUrl = (url) =>
  /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(String(url || ''))

const decodeEntities = (str) => {
  let out = String(str || '')
  for (let i = 0; i < 3; i += 1) {
    const next = out
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#0*39;/g, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
    if (next === out) break
    out = next
  }
  return out
}

const extractEmbedSrc = (raw) => {
  const text = decodeEntities(raw).trim()
  if (!text) return null
  if (/<iframe/i.test(text)) {
    const m = text.match(/\ssrc\s*=\s*(["'])(.*?)\1/i) || text.match(/\ssrc\s*=\s*([^\s>]+)/i)
    let src = decodeEntities(m?.[2] || m?.[1] || '').trim()
    if (!src) return null
    if (src.startsWith('//')) src = `https:${src}`
    try {
      const u = new URL(src)
      if (u.protocol === 'http:') u.protocol = 'https:'
      if (u.protocol !== 'https:') return null
      return u.toString()
    } catch {
      return null
    }
  }
  if (/^https:\/\//i.test(text)) return text
  if (text.startsWith('//')) return `https:${text}`
  return null
}

const pickDocIcon = (item) => {
  const hay = `${item.format || ''} ${item.structureName || ''} ${item.title || ''}`.toLowerCase()
  if (/api|开发|接口/.test(hay)) return 'code'
  if (/入门|快速|新手|起步/.test(hay)) return 'rocket'
  if (/faq|问题|帮助/.test(hay)) return 'help'
  return 'book'
}

const mapVideo = (item) => {
  const embedSrc = item.embedSrc || extractEmbedSrc(item.videoUrl)
  return {
    id: item.id,
    title: item.title,
    duration: item.duration || '',
    views: formatCount(item.playCount),
    // 无封面时不套用无关业务图，留给占位层
    cover: item.coverUrl || '',
    embedSrc,
    videoUrl: item.videoUrl || '',
  }
}

const openVideoPlayer = (item) => {
  const src = item.embedSrc || extractEmbedSrc(item.videoUrl)
  if (!src) return
  playerTitle.value = item.title || '视频播放'
  playerSrc.value = src
  playerMode.value = isVideoUrl(src) ? 'video' : 'iframe'
  playerVisible.value = true
  document.body.style.overflow = 'hidden'
}

const closeVideoPlayer = () => {
  playerVisible.value = false
  playerSrc.value = ''
  playerMode.value = ''
  playerTitle.value = ''
  document.body.style.overflow = ''
}

const onEscClose = (e) => {
  if (e.key === 'Escape' && playerVisible.value) closeVideoPlayer()
}

const mapDoc = (item) => ({
  id: item.id,
  title: item.title,
  desc: item.summary || item.structureName || '',
  icon: pickDocIcon(item),
})

const goOpenDocs = () => {
  router.push({ name: 'OpenDocs' })
}

/** 侧栏「使用文档」跳转开放文档（开发文档）页，其余分类仍页内筛选 */
const onCategoryClick = (cat) => {
  if (cat?.id === 'docs') {
    goOpenDocs()
    return
  }
  activeCategory.value = cat.id
}

const openDoc = (item) => {
  if (!item?.id) {
    goOpenDocs()
    return
  }
  router.push({ name: 'OpenDocs', query: { doc: item.id } })
}

const mapCamera = (item) => {
  const cover = item.previewUrl || FALLBACK_COVER
  return {
    id: item.id,
    label: item.tagLabel || item.name,
    cover,
    isVideo: isVideoUrl(cover),
  }
}

const mapStyle = (item) => ({
  id: item.id,
  label: item.name,
  cover: item.coverUrl || FALLBACK_COVER,
})

const categoryTotalsReady = ref(false)

const applyCategoryTotals = (list) => {
  if (!Array.isArray(list) || !list.length) return
  // 侧栏数字只采用「全量上架数」，首次写入后不再随筛选条件改动
  if (categoryTotalsReady.value) return
  const byId = new Map(list.map((c) => [c.id, c]))
  categories.value = resourceCategorySkeleton.map((base) => {
    const hit = byId.get(base.id)
    return {
      ...base,
      label: hit?.label || base.label,
      icon: hit?.icon || base.icon,
      count: hit?.count ?? 0,
    }
  })
  categoryTotalsReady.value = true
}

const clearLists = () => {
  videos.value = []
  docs.value = []
  camera.value = []
  styles.value = []
}

const loadOverview = async () => {
  const seq = ++requestSeq
  loading.value = true
  try {
    const res = await getWebsiteResourcesOverview({
      sort: activeSort.value,
      keyword: query.value || undefined,
      tag: activeTag.value || undefined,
      previewLimit: 4,
    })
    if (seq !== requestSeq) return
    if (res?.success && res.data) {
      applyCategoryTotals(res.data.categories)
      hotTags.value = (res.data.hotTags || []).map((t) => t.name).filter(Boolean)
      videos.value = (res.data.sections?.videos?.items || []).map(mapVideo)
      docs.value = (res.data.sections?.docs?.items || []).map(mapDoc)
      camera.value = (res.data.sections?.camera?.items || []).map(mapCamera)
      styles.value = (res.data.sections?.styles?.items || []).map(mapStyle)
    } else {
      clearLists()
    }
  } catch {
    if (seq !== requestSeq) return
    clearLists()
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

const loadCategory = async (category) => {
  const seq = ++requestSeq
  loading.value = true
  clearLists()
  try {
    // 分类/查看更多无排序 Tab，固定按最新拉取，避免仍沿用「精选」过滤导致列表变少
    const res = await getWebsiteResourcesByCategory(category, {
      sort: 'latest',
      keyword: query.value || undefined,
      tag: activeTag.value || undefined,
      page: 1,
      pageSize: 50,
    })
    if (seq !== requestSeq) return
    const items = res?.success && res.data ? res.data.items || [] : []
    if (category === 'videos') videos.value = items.map(mapVideo)
    if (category === 'docs') docs.value = items.map(mapDoc)
    if (category === 'camera') camera.value = items.map(mapCamera)
    if (category === 'styles') styles.value = items.map(mapStyle)
  } catch {
    if (seq !== requestSeq) return
    clearLists()
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

const reload = () => {
  if (activeCategory.value === 'all') loadOverview()
  else loadCategory(activeCategory.value)
}

const onSearch = () => {
  query.value = keyword.value
  activeCategory.value = 'all'
}

const toggleTag = (tag) => {
  activeTag.value = activeTag.value === tag ? '' : tag
  activeCategory.value = 'all'
}

watch([activeSort, query, activeTag, activeCategory], reload)
onMounted(() => {
  reload()
  window.addEventListener('keydown', onEscClose)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onEscClose)
  document.body.style.overflow = ''
})
</script>

<style scoped>
.resources-page {
  min-height: 100vh;
  background:
    radial-gradient(ellipse at 12% 0%, rgba(17, 17, 17, 0.05), transparent 42%),
    radial-gradient(ellipse at 88% 18%, rgba(82, 82, 82, 0.05), transparent 46%),
    #f5f5f4;
  color: #1c1917;
  padding: 0 0 56px;
}

.resources-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  width: 100%;
  margin: 0 0 40px;
  padding: 82px 28px 41px;
  text-align: center;
  background:
    linear-gradient(180deg, rgba(250, 247, 242, 0.42), rgba(250, 247, 242, 0.62)),
    var(--hero-banner) center / cover no-repeat;
}

.resources-hero__inner {
  max-width: 760px;
  margin: 0 auto;
}

.resources-hero__eyebrow {
  margin: 0 0 12px;
  font-family: 'Inter', sans-serif;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(28, 25, 23, 0.55);
}

.resources-hero__title {
  margin: 0 0 14px;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
  font-size: clamp(36px, 5vw, 52px);
  font-weight: 500;
  letter-spacing: -0.03em;
  line-height: 1.15;
  color: #1c1917;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.35);
}

.resources-hero__desc {
  margin: 0 auto 28px;
  max-width: 560px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 16px;
  line-height: 1.7;
  color: rgba(28, 25, 23, 0.72);
}

.resources-search {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 640px;
  margin: 0 auto;
  padding: 8px 8px 8px 18px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.88);
  border: 1px solid rgba(28, 25, 23, 0.08);
  box-shadow: 0 10px 30px rgba(28, 25, 23, 0.06);
}

.resources-search__icon {
  display: inline-flex;
  width: 18px;
  height: 18px;
  color: rgba(28, 25, 23, 0.45);
  flex-shrink: 0;
}

.resources-search__icon svg {
  width: 100%;
  height: 100%;
}

.resources-search__input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  color: #1c1917;
}

.resources-search__input::placeholder {
  color: rgba(28, 25, 23, 0.4);
}

.resources-search__btn {
  flex-shrink: 0;
  border: 0;
  border-radius: 999px;
  padding: 10px 20px;
  background: #2f2a27;
  color: #faf7f2;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.resources-search__btn:hover {
  opacity: 0.9;
}

.resources-body {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 28px;
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}

.resources-side {
  position: sticky;
  top: 80px;
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.resources-cats {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.resources-cat {
  display: grid;
  grid-template-columns: 20px 1fr auto;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  color: rgba(28, 25, 23, 0.72);
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease;
}

.resources-cat:hover {
  background: rgba(28, 25, 23, 0.04);
}

.resources-cat.is-active {
  background: rgba(28, 25, 23, 0.07);
  color: #1c1917;
  font-weight: 600;
}

.resources-cat__icon {
  display: inline-flex;
  width: 18px;
  height: 18px;
}

.resources-cat__icon svg {
  width: 100%;
  height: 100%;
}

.resources-cat__count {
  font-size: 12px;
  color: rgba(28, 25, 23, 0.4);
}

.resources-tags__title {
  margin: 0 0 10px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  font-weight: 600;
  color: rgba(28, 25, 23, 0.7);
}

.resources-tags__list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.resources-tag {
  border: 1px solid rgba(28, 25, 23, 0.1);
  background: rgba(255, 255, 255, 0.55);
  color: rgba(28, 25, 23, 0.72);
  border-radius: 999px;
  padding: 6px 12px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 12px;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}

.resources-tag:hover,
.resources-tag.is-active {
  background: #2f2a27;
  border-color: #2f2a27;
  color: #faf7f2;
}

.resources-promo {
  padding: 18px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(28, 25, 23, 0.07);
}

.resources-promo__title {
  margin: 0 0 8px;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
  font-size: 16px;
  font-weight: 600;
}

.resources-promo__desc {
  margin: 0 0 14px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  line-height: 1.6;
  color: rgba(28, 25, 23, 0.58);
}

.resources-promo__btn {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  font-weight: 600;
  color: #2f2a27;
}

.resources-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 36px;
}

.resources-sort {
  display: flex;
  gap: 22px;
  border-bottom: 1px solid rgba(28, 25, 23, 0.08);
}

.resources-sort__tab {
  position: relative;
  border: 0;
  background: transparent;
  padding: 0 0 12px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  color: rgba(28, 25, 23, 0.45);
  cursor: pointer;
}

.resources-sort__tab.is-active {
  color: #1c1917;
  font-weight: 600;
}

.resources-sort__tab.is-active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: #2f2a27;
  border-radius: 999px;
}

.resources-section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
}

.resources-section__title {
  margin: 0 0 6px;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
  font-size: 22px;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.resources-section__desc {
  margin: 0;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.55);
}

.resources-section__more {
  border: 0;
  background: transparent;
  color: rgba(28, 25, 23, 0.55);
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}

.resources-section__more:hover {
  color: #1c1917;
}

.resources-video-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.resources-video {
  min-width: 0;
  cursor: pointer;
}

.resources-video:focus-visible {
  outline: 2px solid rgba(47, 42, 39, 0.45);
  outline-offset: 4px;
  border-radius: 12px;
}

.resources-video__cover {
  position: relative;
  overflow: hidden;
  border-radius: 14px;
  aspect-ratio: 16 / 10;
  background: rgba(28, 25, 23, 0.06);
  margin-bottom: 10px;
}

.resources-video__cover img,
.resources-video__placeholder {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.35s ease;
}

.resources-video__placeholder {
  background:
    radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.16), transparent 45%),
    linear-gradient(145deg, #3f3a36, #1c1917);
}

.resources-video:hover .resources-video__cover img {
  transform: scale(1.04);
}

.resources-video__play {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  pointer-events: none;
}

.resources-video__play svg {
  width: 44px;
  height: 44px;
  padding: 12px 10px 12px 14px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s ease, background 0.2s ease;
}

.resources-video:hover .resources-video__play svg {
  transform: scale(1.06);
  background: rgba(0, 0, 0, 0.68);
}

.resources-video__duration {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 3px 7px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.62);
  color: #fff;
  font-family: 'Inter', sans-serif;
  font-size: 11px;
}

.resources-video__title {
  margin: 0 0 6px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.resources-video__meta {
  margin: 0;
  display: flex;
  gap: 12px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 12px;
  color: rgba(28, 25, 23, 0.45);
}

.resources-doc-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.resources-doc {
  display: grid;
  grid-template-columns: 36px 1fr auto;
  gap: 12px;
  align-items: center;
  padding: 16px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid rgba(28, 25, 23, 0.06);
  cursor: pointer;
  transition: transform 0.2s ease, background 0.2s ease;
}

.resources-doc:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.85);
}

.resources-doc__icon {
  display: inline-flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: rgba(28, 25, 23, 0.06);
  color: #2f2a27;
}

.resources-doc__icon svg {
  width: 18px;
  height: 18px;
}

.resources-doc__title {
  margin: 0 0 4px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  font-weight: 600;
}

.resources-doc__desc {
  margin: 0;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 12px;
  color: rgba(28, 25, 23, 0.5);
}

.resources-doc__arrow {
  color: rgba(28, 25, 23, 0.35);
  font-size: 14px;
}

.resources-thumb-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.resources-thumb__cover {
  overflow: hidden;
  border-radius: 14px;
  aspect-ratio: 4 / 5;
  background: rgba(28, 25, 23, 0.06);
  margin-bottom: 14px;
}

.resources-thumb__cover img,
.resources-thumb__cover video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.35s ease;
}

.resources-thumb:hover .resources-thumb__cover img,
.resources-thumb:hover .resources-thumb__cover video {
  transform: scale(1.04);
}

.resources-loading {
  margin: 24px 0;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  color: rgba(28, 25, 23, 0.45);
}

.resources-thumb__label {
  margin: 0;
  padding-bottom: 8px;
  text-align: center;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  font-weight: 600;
  line-height: 1.5;
}

.resources-empty {
  margin: 8px 0 0;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.45);
}

@media (max-width: 1100px) {
  .resources-video-grid,
  .resources-doc-grid,
  .resources-thumb-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .resources-page {
    padding: 0 0 40px;
  }

  .resources-hero {
    margin-bottom: 24px;
    padding: 68px 16px 25px;
  }

  .resources-body {
    grid-template-columns: 1fr;
    padding: 0 16px;
    gap: 20px;
  }

  .resources-side {
    position: static;
    gap: 16px;
  }

  .resources-cats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .resources-promo {
    display: none;
  }

  .resources-section__head {
    align-items: flex-start;
  }
}

@media (max-width: 560px) {
  .resources-search {
    padding: 6px 6px 6px 14px;
  }

  .resources-search__btn {
    padding: 9px 14px;
  }

  .resources-cats {
    grid-template-columns: 1fr;
  }

  .resources-video-grid,
  .resources-doc-grid,
  .resources-thumb-grid {
    grid-template-columns: 1fr;
  }

  .resources-doc {
    grid-template-columns: 36px 1fr;
  }

  .resources-doc__arrow {
    display: none;
  }
}
</style>

<style>
.resources-player-overlay {
  position: fixed;
  inset: 0;
  z-index: 4000;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(12, 10, 9, 0.62);
  backdrop-filter: blur(6px);
}

.resources-player {
  width: min(920px, 100%);
  border-radius: 16px;
  overflow: hidden;
  background: #111;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
}

.resources-player__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  background: #1a1a1a;
}

.resources-player__title {
  margin: 0;
  min-width: 0;
  color: #f5f5f4;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.resources-player__close {
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  color: #f5f5f4;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.resources-player__close:hover {
  background: rgba(255, 255, 255, 0.16);
}

.resources-player__frame {
  position: relative;
  aspect-ratio: 16 / 9;
  background: #000;
}

.resources-player__frame iframe,
.resources-player__frame video {
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}

.resources-player__empty {
  margin: 0;
  height: 100%;
  display: grid;
  place-items: center;
  color: rgba(245, 245, 244, 0.7);
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
}

@media (max-width: 720px) {
  .resources-player-overlay {
    padding: 12px;
  }
}
</style>

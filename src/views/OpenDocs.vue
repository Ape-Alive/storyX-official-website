<template>
  <div class="open-docs" :class="{ 'is-mobile': isMobile }">
    <div class="open-docs__tabs-bar">
      <div class="open-docs__tabs" role="tablist" aria-label="文档频道">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          class="open-docs__tab"
          :class="{ 'is-active': activeTabId === tab.id }"
          :aria-selected="activeTabId === tab.id"
          @click="selectTab(tab.id)"
        >
          {{ tab.name }}
        </button>
        <p v-if="!loading && !tabs.length" class="open-docs__tabs-empty">暂无文档频道</p>
      </div>
      <button
        v-if="isMobile"
        type="button"
        class="open-docs__catalog-btn"
        aria-label="打开目录"
        :aria-expanded="mobileNavOpen"
        aria-controls="open-docs-side"
        @click="openMobileNav"
      >
        <svg class="open-docs__catalog-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 7h14M5 12h14M5 17h10" />
        </svg>
      </button>
    </div>

    <div class="open-docs__body">
      <div class="open-docs__nav" :class="{ 'is-open': mobileNavOpen }">
        <button
          v-if="isMobile && mobileNavOpen"
          type="button"
          class="open-docs__sheet-mask"
          aria-label="关闭目录"
          @click="closeMobileNav"
        />
        <aside
          v-show="!isMobile || mobileNavOpen"
          id="open-docs-side"
          class="open-docs__side"
          aria-label="文档分类"
        >
          <div v-if="isMobile" class="open-docs__sheet-head">
            <p class="open-docs__sheet-title">选择目录</p>
            <button type="button" class="open-docs__sheet-close" @click="closeMobileNav">
              关闭
            </button>
          </div>
          <div v-if="loading" class="open-docs__hint">加载中…</div>
          <template v-else-if="sideGroups.length">
            <div
              v-for="group in sideGroups"
              :key="group.id"
              class="open-docs__group"
              :class="{ 'is-open': isGroupOpen(group.id) }"
            >
              <button
                v-if="isMobile"
                type="button"
                class="open-docs__group-toggle"
                :aria-expanded="isGroupOpen(group.id)"
                @click="toggleGroup(group.id)"
              >
                <span>{{ group.name }}</span>
                <span class="open-docs__group-chevron" aria-hidden="true" />
              </button>
              <p v-else class="open-docs__group-title">{{ group.name }}</p>
              <div v-show="isGroupOpen(group.id)" class="open-docs__group-body">
                <button
                  v-for="doc in group.documents"
                  :key="doc.id"
                  type="button"
                  class="open-docs__nav-item"
                  :class="{ 'is-active': activeDocId === doc.id }"
                  @click="selectDoc(doc.id)"
                >
                  {{ doc.title }}
                </button>
                <template v-if="group.children?.length">
                  <div
                    v-for="child in group.children"
                    :key="child.id"
                    class="open-docs__subgroup"
                  >
                    <p class="open-docs__subgroup-title">{{ child.name }}</p>
                    <button
                      v-for="doc in child.documents"
                      :key="doc.id"
                      type="button"
                      class="open-docs__nav-item"
                      :class="{ 'is-active': activeDocId === doc.id }"
                      @click="selectDoc(doc.id)"
                    >
                      {{ doc.title }}
                    </button>
                    <p
                      v-if="!child.documents?.length"
                      class="open-docs__nav-empty"
                    >
                      暂无文档
                    </p>
                  </div>
                </template>
                <p
                  v-if="!group.documents?.length && !group.children?.length"
                  class="open-docs__nav-empty"
                >
                  暂无文档
                </p>
              </div>
            </div>
          </template>
          <p v-else class="open-docs__hint">该频道下暂无分类</p>
        </aside>
      </div>

      <main class="open-docs__main">
        <div v-if="docLoading" class="open-docs__hint">加载正文…</div>
        <template v-else-if="currentDoc">
          <div class="open-docs__article-head">
            <div>
              <h1 class="open-docs__title">{{ currentDoc.title }}</h1>
              <p v-if="currentDoc.structureName" class="open-docs__meta">
                {{ currentDoc.structureName }}
              </p>
            </div>
            <button type="button" class="open-docs__copy" @click="copyPage">
              复制页面
            </button>
          </div>
          <div class="open-docs__content" v-html="renderedHtml" />
        </template>
        <p v-else class="open-docs__hint">请选择文档查看内容</p>
      </main>

      <aside v-if="toc.length" class="open-docs__toc" aria-label="本页目录">
        <p class="open-docs__toc-title">在此页面</p>
        <a
          v-for="item in toc"
          :key="item.id"
          class="open-docs__toc-link"
          :class="{ 'is-h3': item.level === 3 }"
          :href="`#${item.id}`"
          @click.prevent="scrollToHeading(item.id)"
        >
          {{ item.text }}
        </a>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getOpenDocsBootstrap, getOpenDocDetail } from '@/api/openDocs'
import {
  renderDocContent,
  extractToc,
  injectHeadingIds,
} from '@/utils/renderDocContent'
import { useDevice } from '@/utils/device'

const route = useRoute()
const router = useRouter()
const { isMobile } = useDevice()

const loading = ref(false)
const docLoading = ref(false)
const tabs = ref([])
const activeTabId = ref('')
const activeDocId = ref('')
const currentDoc = ref(null)
const renderedHtml = ref('')
const toc = ref([])
const mobileNavOpen = ref(false)
const openGroupId = ref('')

let docSeq = 0

const activeTab = computed(() => tabs.value.find((t) => t.id === activeTabId.value) || null)

const sideGroups = computed(() => {
  const tab = activeTab.value
  if (!tab) return []
  // 顶级 Tab 的直接子节点作为侧栏分组；若无子节点，则用 Tab 自身文档
  if (tab.children?.length) return tab.children
  return [
    {
      id: tab.id,
      name: tab.name,
      documents: tab.documents || [],
      children: [],
    },
  ]
})

const collectDocs = (nodes, bag = []) => {
  ;(nodes || []).forEach((n) => {
    ;(n.documents || []).forEach((d) => bag.push(d))
    if (n.children?.length) collectDocs(n.children, bag)
  })
  return bag
}

const firstDocIdInTab = (tab) => {
  if (!tab) return ''
  const own = tab.documents?.[0]?.id
  if (own) return own
  const nested = collectDocs(tab.children || [])
  return nested[0]?.id || ''
}

const findGroupIdForDoc = (docId) => {
  if (!docId) return sideGroups.value[0]?.id || ''
  for (const group of sideGroups.value) {
    if ((group.documents || []).some((d) => d.id === docId)) return group.id
    for (const child of group.children || []) {
      if ((child.documents || []).some((d) => d.id === docId)) return group.id
    }
  }
  return sideGroups.value[0]?.id || ''
}

const isGroupOpen = (groupId) => !isMobile.value || openGroupId.value === groupId

const syncOpenGroup = (docId = activeDocId.value) => {
  openGroupId.value = findGroupIdForDoc(docId)
}

const openMobileNav = () => {
  syncOpenGroup()
  mobileNavOpen.value = true
}

const closeMobileNav = () => {
  mobileNavOpen.value = false
}

const onMobileNavKeydown = (event) => {
  if (event.key === 'Escape' && mobileNavOpen.value) closeMobileNav()
}

const toggleGroup = (groupId) => {
  openGroupId.value = openGroupId.value === groupId ? '' : groupId
}

const syncQuery = (tabId, docId) => {
  const query = {}
  if (tabId) query.tab = tabId
  if (docId) query.doc = docId
  router.replace({ name: 'OpenDocs', query }).catch(() => {})
}

const selectTab = (tabId) => {
  if (!tabId || tabId === activeTabId.value) return
  activeTabId.value = tabId
  const nextDoc = firstDocIdInTab(tabs.value.find((t) => t.id === tabId))
  activeDocId.value = nextDoc
  syncQuery(tabId, nextDoc)
  mobileNavOpen.value = false
  syncOpenGroup(nextDoc)
  if (nextDoc) loadDoc(nextDoc)
  else {
    currentDoc.value = null
    renderedHtml.value = ''
    toc.value = []
  }
}

const selectDoc = (docId) => {
  if (!docId) return
  activeDocId.value = docId
  syncQuery(activeTabId.value, docId)
  syncOpenGroup(docId)
  if (isMobile.value) mobileNavOpen.value = false
  loadDoc(docId)
}

const loadDoc = async (id) => {
  const seq = ++docSeq
  docLoading.value = true
  try {
    const res = await getOpenDocDetail(id)
    if (seq !== docSeq) return
    if (res?.success && res.data) {
      currentDoc.value = res.data
      const html = renderDocContent(res.data)
      const headings = extractToc(html)
      toc.value = headings
      // injectHeadingIds 后再走一遍消毒（id 为我们生成的安全值）
      renderedHtml.value = renderDocContent({
        format: 'html',
        content: injectHeadingIds(html, headings),
      })
    } else {
      currentDoc.value = null
      renderedHtml.value = ''
      toc.value = []
    }
  } catch {
    if (seq !== docSeq) return
    currentDoc.value = null
    renderedHtml.value = ''
    toc.value = []
  } finally {
    if (seq === docSeq) docLoading.value = false
  }
}

const findTabIdForDoc = (docId) => {
  for (const tab of tabs.value) {
    if ((tab.documents || []).some((d) => d.id === docId)) return tab.id
    const nested = collectDocs(tab.children || [])
    if (nested.some((d) => d.id === docId)) return tab.id
  }
  return ''
}

const bootstrap = async () => {
  loading.value = true
  try {
    const res = await getOpenDocsBootstrap()
    tabs.value = res?.success && Array.isArray(res.data?.tabs) ? res.data.tabs : []

    const qTab = String(route.query.tab || '')
    const qDoc = String(route.query.doc || '')
    let tabId = qTab && tabs.value.some((t) => t.id === qTab) ? qTab : tabs.value[0]?.id || ''
    let docId = qDoc || ''

    if (docId) {
      const owner = findTabIdForDoc(docId)
      if (owner) tabId = owner
      else docId = ''
    }
    if (!docId) docId = firstDocIdInTab(tabs.value.find((t) => t.id === tabId))

    activeTabId.value = tabId
    activeDocId.value = docId
    syncQuery(tabId, docId)
    syncOpenGroup(docId)
    if (docId) await loadDoc(docId)
  } catch {
    tabs.value = []
  } finally {
    loading.value = false
  }
}

const scrollToHeading = (id) => {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const copyPage = async () => {
  const text = currentDoc.value?.content || currentDoc.value?.title || ''
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制到剪贴板')
  } catch {
    ElMessage.error('复制失败')
  }
}

watch(
  () => [route.query.tab, route.query.doc],
  ([tab, doc]) => {
    if (tab && tab !== activeTabId.value && tabs.value.some((t) => t.id === tab)) {
      activeTabId.value = String(tab)
    }
    if (doc && doc !== activeDocId.value) {
      activeDocId.value = String(doc)
      syncOpenGroup(String(doc))
      loadDoc(String(doc))
    }
  },
)

watch(isMobile, (mobile) => {
  mobileNavOpen.value = false
  if (mobile) syncOpenGroup()
})

watch(mobileNavOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

onMounted(() => {
  window.addEventListener('keydown', onMobileNavKeydown)
  bootstrap()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onMobileNavKeydown)
  document.body.style.overflow = ''
})
</script>

<style scoped>
.open-docs {
  min-height: 100vh;
  padding-top: 80px;
  background: #fafaf9;
  color: #1c1917;
}

.open-docs__tabs-bar {
  position: sticky;
  top: 80px;
  z-index: 20;
  display: flex;
  align-items: center;
  border-bottom: 1px solid rgba(28, 25, 23, 0.08);
  background: rgba(250, 250, 249, 0.92);
  backdrop-filter: blur(8px);
}

/* 与下方内容区同宽同左右边距，使 Tab 左缘与侧栏对齐 */
.open-docs__tabs {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 28px;
  display: flex;
  align-items: center;
  gap: 4px;
  overflow-x: auto;
  flex: 1;
  min-width: 0;
}

.open-docs__tab {
  flex-shrink: 0;
  border: 0;
  background: transparent;
  padding: 14px 16px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 14px;
  font-weight: 500;
  color: rgba(28, 25, 23, 0.55);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}

/* 首个 Tab 文字与侧栏「开始使用」左缘对齐 */
.open-docs__tab:first-of-type {
  padding-left: 0;
}

.open-docs__tab.is-active {
  color: #1c1917;
  border-bottom-color: #1c1917;
}

.open-docs__tabs-empty {
  margin: 12px 0;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.45);
}

.open-docs__body {
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px 28px 64px;
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr) 200px;
  gap: 28px;
  align-items: start;
}

.open-docs__nav {
  display: contents;
}

.open-docs__side,
.open-docs__toc {
  position: sticky;
  top: 140px;
  max-height: calc(100vh - 160px);
  overflow: auto;
}

.open-docs__group + .open-docs__group {
  margin-top: 18px;
}

.open-docs__group-body {
  display: block;
}

.open-docs__group-title {
  margin: 0 0 10px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.01em;
  color: #1c1917;
  text-transform: none;
}

.open-docs__subgroup {
  margin: 8px 0 8px 8px;
}

.open-docs__subgroup-title {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(28, 25, 23, 0.55);
}

.open-docs__nav-item {
  display: block;
  width: 100%;
  text-align: left;
  border: 0;
  border-radius: 8px;
  background: transparent;
  padding: 8px 10px;
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.72);
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.open-docs__nav-item:hover {
  background: rgba(28, 25, 23, 0.04);
}

.open-docs__nav-item.is-active {
  background: rgba(28, 25, 23, 0.07);
  color: #1c1917;
  font-weight: 600;
}

.open-docs__nav-empty,
.open-docs__hint {
  margin: 6px 0;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.4);
}

.open-docs__main {
  min-width: 0;
  background: transparent;
  border: 0;
  border-radius: 0;
  padding: 8px 8px 40px;
  box-shadow: none;
}

.open-docs__article-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.open-docs__title {
  margin: 0 0 6px;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
  font-size: clamp(26px, 3vw, 34px);
  font-weight: 560;
  letter-spacing: -0.03em;
  line-height: 1.2;
}

.open-docs__meta {
  margin: 0;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.45);
}

.open-docs__copy {
  flex-shrink: 0;
  border: 1px solid rgba(28, 25, 23, 0.12);
  border-radius: 999px;
  background: #fff;
  padding: 8px 14px;
  font-size: 12px;
  font-weight: 600;
  color: rgba(28, 25, 23, 0.7);
  cursor: pointer;
}

.open-docs__copy:hover {
  border-color: rgba(28, 25, 23, 0.24);
  color: #1c1917;
}

.open-docs__content {
  font-family: 'Inter', 'PingFang SC', sans-serif;
  font-size: 15px;
  line-height: 1.75;
  color: rgba(28, 25, 23, 0.86);
}

.open-docs__content :deep(h2),
.open-docs__content :deep(h3) {
  margin: 1.6em 0 0.6em;
  scroll-margin-top: 140px;
  font-family: 'Space Grotesk', 'PingFang SC', sans-serif;
  letter-spacing: -0.02em;
  color: #1c1917;
}

.open-docs__content :deep(h2) {
  font-size: 22px;
}

.open-docs__content :deep(h3) {
  font-size: 18px;
}

.open-docs__content :deep(p) {
  margin: 0 0 1em;
}

.open-docs__content :deep(ul),
.open-docs__content :deep(ol) {
  margin: 0 0 1em;
  padding-left: 1.3em;
}

.open-docs__content :deep(code) {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.9em;
  background: rgba(28, 25, 23, 0.06);
  padding: 0.1em 0.35em;
  border-radius: 4px;
}

.open-docs__content :deep(pre) {
  overflow: auto;
  padding: 14px 16px;
  border-radius: 10px;
  background: #1c1917;
  color: #f5f5f4;
  margin: 0 0 1.2em;
}

.open-docs__content :deep(pre code) {
  background: transparent;
  padding: 0;
  color: inherit;
}

.open-docs__content :deep(table) {
  width: 100%;
  border-collapse: collapse;
  margin: 0 0 1.2em;
  font-size: 14px;
}

.open-docs__content :deep(th),
.open-docs__content :deep(td) {
  border: 1px solid rgba(28, 25, 23, 0.1);
  padding: 10px 12px;
  text-align: left;
}

.open-docs__content :deep(th) {
  background: rgba(28, 25, 23, 0.03);
}

.open-docs__content :deep(a) {
  color: #1c1917;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.open-docs__content :deep(.doc-plain) {
  white-space: pre-wrap;
  background: rgba(28, 25, 23, 0.03);
  color: inherit;
}

.open-docs__toc-title {
  margin: 0 0 10px;
  font-size: 12px;
  font-weight: 700;
  color: rgba(28, 25, 23, 0.45);
}

.open-docs__toc-link {
  display: block;
  padding: 5px 0;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.62);
  text-decoration: none;
  line-height: 1.4;
}

.open-docs__toc-link.is-h3 {
  padding-left: 12px;
  font-size: 12px;
}

.open-docs__toc-link:hover {
  color: #1c1917;
}

@media (max-width: 1100px) {
  .open-docs__body {
    grid-template-columns: 200px minmax(0, 1fr);
  }

  .open-docs__toc {
    display: none;
  }
}

.open-docs.is-mobile {
  padding-top: 80px;
  padding-bottom: 76px;
}

.open-docs.is-mobile .open-docs__tabs-bar {
  top: 80px;
  min-height: 52px;
  padding: 8px 12px 8px 0;
}

.open-docs.is-mobile .open-docs__tabs {
  padding: 0 12px 0 16px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}

.open-docs.is-mobile .open-docs__tabs::-webkit-scrollbar {
  display: none;
}

.open-docs__catalog-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin: 0;
  border: 1px solid rgba(28, 25, 23, 0.1);
  border-radius: 9px;
  background: #fff;
  color: #1c1917;
  cursor: pointer;
}

.open-docs__catalog-btn:active {
  background: rgba(28, 25, 23, 0.04);
}

.open-docs__catalog-icon {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.8;
  stroke-linecap: round;
}

.open-docs.is-mobile .open-docs__tab {
  padding: 8px 12px;
  font-size: 13px;
}

.open-docs.is-mobile .open-docs__body {
  grid-template-columns: 1fr;
  gap: 14px;
  padding: 12px 16px 48px;
}

.open-docs.is-mobile .open-docs__nav {
  display: none;
}

.open-docs.is-mobile .open-docs__nav.is-open {
  display: block;
  position: fixed;
  inset: 0;
  z-index: 320;
}

.open-docs__sheet-mask {
  position: absolute;
  inset: 0;
  border: 0;
  background: rgba(28, 25, 23, 0.38);
  cursor: pointer;
}

.open-docs.is-mobile .open-docs__group-chevron {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-right: 1.6px solid rgba(28, 25, 23, 0.55);
  border-bottom: 1.6px solid rgba(28, 25, 23, 0.55);
  transform: rotate(45deg);
  transition: transform 0.18s ease;
}

.open-docs.is-mobile .open-docs__side {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  top: auto;
  max-height: min(78vh, 640px);
  overflow: auto;
  padding: 8px 12px 20px;
  border: 0;
  border-radius: 18px 18px 0 0;
  background: #fff;
  box-shadow: 0 -12px 32px rgba(28, 25, 23, 0.12);
}

.open-docs__sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 4px 12px;
}

.open-docs__sheet-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #1c1917;
}

.open-docs__sheet-close {
  border: 1px solid rgba(28, 25, 23, 0.1);
  border-radius: 999px;
  background: #fff;
  padding: 6px 12px;
  font-size: 12px;
  font-weight: 700;
  color: rgba(28, 25, 23, 0.7);
  cursor: pointer;
}

.open-docs.is-mobile .open-docs__group + .open-docs__group {
  margin-top: 4px;
}

.open-docs.is-mobile .open-docs__group-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  border: 0;
  border-radius: 10px;
  background: transparent;
  padding: 11px 10px;
  font-size: 14px;
  font-weight: 700;
  color: #1c1917;
  cursor: pointer;
}

.open-docs.is-mobile .open-docs__group.is-open .open-docs__group-toggle {
  background: rgba(28, 25, 23, 0.04);
}

.open-docs.is-mobile .open-docs__group.is-open .open-docs__group-chevron {
  transform: rotate(225deg);
  margin-top: 3px;
}

.open-docs.is-mobile .open-docs__group-body {
  padding: 2px 0 6px;
}

.open-docs.is-mobile .open-docs__nav-item {
  padding: 9px 12px;
  font-size: 13px;
}

.open-docs.is-mobile .open-docs__main {
  padding: 4px 0 28px;
}

.open-docs.is-mobile .open-docs__article-head {
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.open-docs.is-mobile .open-docs__title {
  font-size: 22px;
}

.open-docs.is-mobile .open-docs__copy {
  padding: 7px 12px;
}

.open-docs.is-mobile .open-docs__toc {
  display: none;
}
</style>

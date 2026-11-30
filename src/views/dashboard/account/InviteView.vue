<template>
  <div class="invite-view" :class="{ 'is-mobile': isMobile }" v-loading="loading">
    <header class="invite-header">
      <div class="invite-header__left">
        <h2 class="invite-title">
          客户端邀请
          <span
            class="invite-badge"
            :class="{
              'is-active': inviteOpened,
              'is-muted': invite && !inviteOpened,
            }"
          >
            {{ inviteStatusBadge }}
          </span>
        </h2>
        <p v-if="!isMobile" class="invite-desc">查看您的分销身份、邀请码与邀请奖励策略。</p>
      </div>
      <button type="button" class="refresh-btn" :disabled="loading" @click="refreshInvite">
        刷新
      </button>
    </header>

    <div v-if="!loading && error && !invite" class="invite-error">{{ error }}</div>

    <template v-else-if="!loading && invite">
      <div class="invite-grid">
        <div class="invite-card">
          <div class="invite-card__label">分销身份</div>
          <div class="invite-card__value">
            {{ invite.distributorLevel?.name || '未设置等级' }}
          </div>
          <div class="invite-card__sub">
            <template v-if="invite.distributorLevel?.code">
              等级码：{{ invite.distributorLevel.code }}
            </template>
            <template v-else>开通分销后可获得邀请奖励</template>
          </div>
          <p v-if="invite.distributorLevel?.description" class="invite-card__desc">
            {{ invite.distributorLevel.description }}
          </p>
        </div>

        <div class="invite-card">
          <div class="invite-card__label">我的邀请码</div>
          <div class="invite-code-row">
            <span class="invite-code">{{ invite.inviteCode || '—' }}</span>
            <button
              type="button"
              class="copy-btn"
              :disabled="!invite.inviteCode"
              @click="copyCode"
            >
              复制
            </button>
          </div>
          <div class="invite-card__sub">分享给新用户注册时填写</div>
        </div>

        <div class="invite-card">
          <div class="invite-card__label">邀请数据</div>
          <div class="invite-stats">
            <div>
              <div class="invite-stat-num">{{ invite.stats?.inviteeCount ?? 0 }}</div>
              <div class="invite-stat-label">已邀请</div>
            </div>
            <div>
              <div class="invite-stat-num">{{ invite.stats?.rewardCount ?? 0 }}</div>
              <div class="invite-stat-label">奖励次数</div>
            </div>
            <div>
              <div class="invite-stat-num">{{ formatQuota(invite.stats?.rewardQuotaTotal) }}</div>
              <div class="invite-stat-label">累计积分</div>
            </div>
          </div>
        </div>
      </div>

      <section class="invite-strategy">
        <div class="invite-strategy__head">
          <h3 class="invite-strategy__title">邀请奖励策略</h3>
          <span class="invite-strategy__hint">被邀请人付费后，按策略向您发放积分</span>
        </div>
        <div v-if="!(invite.rewardStrategies || []).length" class="invite-empty">
          当前等级暂无生效的邀请奖励策略
        </div>
        <div v-else class="invite-strategy-list">
          <div
            v-for="s in invite.rewardStrategies"
            :key="s.id || s.name"
            class="strategy-item"
          >
            <div class="strategy-item__main">
              <div class="strategy-item__name">{{ s.name }}</div>
              <div class="strategy-item__meta">
                <span v-if="s.appliesToAllLevels">适用全部等级</span>
                <span v-else>适用：{{ s.level?.name || '指定等级' }}</span>
                <span class="dot">·</span>
                <span v-if="s.appliesToAllPackages">全部套餐</span>
                <span v-else>
                  {{
                    (s.packages || [])
                      .map((p) => p.displayName || p.name)
                      .filter(Boolean)
                      .join('、') || '指定套餐'
                  }}
                </span>
                <template v-if="s.stackWithActivation">
                  <span class="dot">·</span>
                  <span>可与激活码叠加</span>
                </template>
              </div>
              <p v-if="s.description" class="strategy-item__desc">{{ s.description }}</p>
            </div>
            <div class="strategy-item__reward">
              <div class="strategy-item__reward-num">+{{ formatQuota(s.rewardQuota) }}</div>
              <div class="strategy-item__reward-label">积分 / 次</div>
            </div>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { showSuccessToast, showFailToast } from 'vant'
import { getMyInvite } from '@/api/invite'
import { formatQuota } from '@/composables/useMyActivePackages'
import { useDevice } from '@/utils/device'
import { useDashboardPageBoot } from '@/composables/useDashboardPageBoot'

const props = defineProps({
  embedded: {
    type: Boolean,
    default: false,
  },
})

const { isMobile } = useDevice()
const { runPageBoot } = useDashboardPageBoot()

const invite = ref(null)
const loading = ref(false)
const error = ref('')

const inviteOpened = computed(() => {
  const info = invite.value
  if (!info) return false
  if (info.isDistributor === true) return true
  if (info.distributorStatus === 'active') return true
  return false
})

const inviteStatusBadge = computed(() => {
  if (loading.value) return 'LOADING'
  if (error.value && !invite.value) return '加载失败'
  if (!invite.value) return '未加载'
  if (invite.value.distributorStatusLabel) return invite.value.distributorStatusLabel
  if (invite.value.distributorStatus === 'disabled') return '已停用'
  return inviteOpened.value ? '已开通' : '未开通'
})

/** 对齐客户端 userStore.refreshInvite → GET /user/invite/me */
const loadInvite = async ({ silent = true } = {}) => {
  loading.value = true
  error.value = ''
  try {
    const response = await getMyInvite()
    if (response?.success) {
      invite.value = response.data || null
      error.value = ''
    } else if (response?.data) {
      invite.value = response.data
      error.value = ''
    } else {
      error.value = response?.message || '加载邀请信息失败'
    }
  } catch (err) {
    console.error('加载邀请信息失败:', err)
    error.value = err?.message || '邀请信息加载失败'
    if (!silent) {
      if (isMobile.value) showFailToast(error.value)
      else ElMessage.error(error.value)
    }
  } finally {
    loading.value = false
  }
}

const refreshInvite = async () => {
  await loadInvite({ silent: false })
  if (!error.value && invite.value) {
    if (isMobile.value) showSuccessToast('邀请信息已刷新')
    else ElMessage.success('邀请信息已刷新')
  }
}

const notifySuccess = (msg) => {
  if (isMobile.value) showSuccessToast(msg)
  else ElMessage.success(msg)
}

const copyCode = async () => {
  const code = invite.value?.inviteCode
  if (!code) return
  try {
    await navigator.clipboard.writeText(code)
    notifySuccess('已复制邀请码')
  } catch {
    if (isMobile.value) showFailToast('复制失败')
    else ElMessage.error('复制失败')
  }
}

onMounted(() => {
  if (props.embedded) {
    loadInvite({ silent: true })
    return
  }
  runPageBoot(() => loadInvite({ silent: true }))
})
</script>

<style scoped>
.invite-view {
  color: #1c1917;
}

.invite-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.invite-title {
  margin: 0 0 4px;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.02em;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.invite-desc {
  margin: 0;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.55);
}

.invite-badge {
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(28, 25, 23, 0.06);
  color: rgba(28, 25, 23, 0.55);
}

.invite-badge.is-active {
  background: rgba(22, 163, 74, 0.12);
  color: #15803d;
}

.invite-badge.is-muted {
  background: rgba(28, 25, 23, 0.06);
  color: rgba(28, 25, 23, 0.55);
}

.refresh-btn,
.copy-btn {
  border: 1px solid rgba(28, 25, 23, 0.12);
  border-radius: 8px;
  background: rgba(28, 25, 23, 0.04);
  padding: 7px 12px;
  font-size: 13px;
  font-weight: 650;
  cursor: pointer;
  color: #1c1917;
}

.refresh-btn:disabled,
.copy-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.invite-error {
  padding: 16px;
  border-radius: 10px;
  background: rgba(161, 98, 7, 0.08);
  color: #a16207;
  font-size: 14px;
}

.invite-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin-bottom: 20px;
}

@media (min-width: 900px) {
  .invite-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.invite-card {
  padding: 16px;
  border: 1px solid rgba(28, 25, 23, 0.1);
  border-radius: 12px;
  background: var(--bg-card, #f2f1ed);
}

.invite-card__label {
  font-size: 12px;
  font-weight: 700;
  color: rgba(28, 25, 23, 0.45);
  margin-bottom: 8px;
}

.invite-card__value {
  font-size: 18px;
  font-weight: 800;
}

.invite-card__sub {
  margin-top: 6px;
  font-size: 12px;
  color: rgba(28, 25, 23, 0.5);
}

.invite-card__desc {
  margin: 10px 0 0;
  font-size: 13px;
  color: rgba(28, 25, 23, 0.55);
  line-height: 1.5;
}

.invite-code-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.invite-code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.invite-stats {
  display: flex;
  gap: 16px;
  margin-top: 4px;
}

.invite-stat-num {
  font-size: 18px;
  font-weight: 800;
}

.invite-stat-label {
  margin-top: 2px;
  font-size: 12px;
  color: rgba(28, 25, 23, 0.5);
}

.invite-strategy {
  border: 1px solid rgba(28, 25, 23, 0.1);
  border-radius: 12px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.35);
}

.invite-strategy__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 8px 12px;
  margin-bottom: 12px;
}

.invite-strategy__title {
  margin: 0;
  font-size: 15px;
  font-weight: 750;
}

.invite-strategy__hint,
.invite-empty {
  font-size: 12px;
  color: rgba(28, 25, 23, 0.5);
}

.invite-strategy-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.strategy-item {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  padding: 14px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.55);
  border: 1px solid rgba(28, 25, 23, 0.08);
}

.strategy-item__main {
  min-width: 0;
}

.strategy-item__name {
  font-size: 15px;
  font-weight: 700;
}

.strategy-item__meta {
  margin-top: 4px;
  font-size: 12px;
  color: rgba(28, 25, 23, 0.55);
}

.strategy-item__meta .dot {
  margin: 0 6px;
  color: rgba(28, 25, 23, 0.25);
}

.strategy-item__desc {
  margin: 8px 0 0;
  font-size: 12px;
  color: rgba(28, 25, 23, 0.5);
  line-height: 1.45;
}

.strategy-item__reward {
  text-align: right;
  flex-shrink: 0;
}

.strategy-item__reward-num {
  font-size: 18px;
  font-weight: 800;
}

.strategy-item__reward-label {
  margin-top: 2px;
  font-size: 11px;
  color: rgba(28, 25, 23, 0.5);
}

@media (max-width: 640px) {
  .strategy-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .strategy-item__reward {
    text-align: left;
  }

  .invite-view.is-mobile .invite-title {
    font-size: 18px;
  }
}
</style>

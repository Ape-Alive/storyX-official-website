<template>
  <div class="account-page" :class="{ 'is-mobile': isMobile }">
    <!-- 顶部资料卡 -->
    <section id="profile" class="profile-banner card">
      <div class="profile-banner__left">
        <div class="profile-banner__avatar">{{ userInitials }}</div>
        <div class="profile-banner__meta">
          <div class="profile-banner__name-row">
            <span class="profile-banner__name">{{ displayName }}</span>
            <span v-if="hasActivePackage" class="vip-badge">VIP</span>
          </div>
          <div class="profile-banner__email">{{ displayEmail }}</div>
          <div v-if="userId" class="profile-banner__id">
            <span>ID: {{ userIdRevealed ? userId : maskedUserId }}</span>
            <button type="button" class="btn-ghost btn-ghost--sm" @click="copyUserId">复制</button>
          </div>
        </div>
      </div>
    </section>

    <div class="account-stats">
      <button type="button" class="account-stat" @click="scrollTo('packages')">
        <span class="account-stat__icon">
          <el-icon :size="18"><Box /></el-icon>
        </span>
        <span class="account-stat__body">
          <span class="account-stat__label">我的套餐</span>
          <span class="account-stat__value">
            {{ currentPackageSummary }}
            <span class="account-stat__chevron" aria-hidden="true">›</span>
          </span>
        </span>
      </button>
      <div class="account-stat">
        <span class="account-stat__icon">
          <el-icon :size="18"><Coin /></el-icon>
        </span>
        <span class="account-stat__body">
          <span class="account-stat__label">剩余积分</span>
          <span class="account-stat__value account-stat__value--lg">{{ remainingQuotaText }}</span>
        </span>
      </div>
      <button type="button" class="account-stat" @click="goUsage">
        <span class="account-stat__icon">
          <el-icon :size="18"><TrendCharts /></el-icon>
        </span>
        <span class="account-stat__body">
          <span class="account-stat__label">历史使用积分</span>
          <span class="account-stat__value account-stat__value--lg">{{ usedQuotaText }}</span>
        </span>
      </button>
    </div>

    <div class="account-grid">
      <!-- 左栏 -->
      <div class="account-col account-col--side">
        <section id="invite" class="card invite-panel">
          <div class="card-head">
            <div class="card-head__title">
              <el-icon :size="18"><Present /></el-icon>
              <span>客户端邀请</span>
              <span
                class="invite-badge"
                :class="{
                  'is-active': inviteOpened,
                  'is-muted': invite && !inviteOpened,
                }"
              >
                {{ inviteStatusBadge }}
              </span>
            </div>
            <button
              type="button"
              class="btn-ghost btn-ghost--sm"
              :disabled="inviteLoading"
              @click="refreshInvite"
            >
              刷新
            </button>
          </div>

          <div class="card-scroll">
          <div v-if="inviteLoading" class="card-loading">正在加载邀请信息…</div>
          <div v-else-if="inviteError && !invite" class="alert alert--warn">{{ inviteError }}</div>
          <div v-else-if="invite" class="invite-body">
            <div class="invite-mini-grid">
              <div class="invite-mini">
                <div class="invite-mini__label">分销身份</div>
                <div class="invite-mini__value">
                  {{ invite.distributorLevel?.name || '未设置等级' }}
                </div>
                <div class="invite-mini__sub">
                  <template v-if="invite.distributorLevel?.code">
                    等级码：{{ invite.distributorLevel.code }}
                  </template>
                  <template v-else>开通分销后可获得邀请奖励</template>
                </div>
                <p
                  v-if="invite.distributorLevel?.description"
                  class="invite-mini__desc"
                >
                  {{ invite.distributorLevel.description }}
                </p>
              </div>

              <div class="invite-mini">
                <div class="invite-mini__label">我的邀请码</div>
                <div class="invite-code-block__row">
                  <span class="invite-code">{{ invite.inviteCode || '—' }}</span>
                  <button
                    type="button"
                    class="btn-ghost btn-ghost--sm"
                    :disabled="!invite.inviteCode"
                    @click="copyInviteCode"
                  >
                    复制
                  </button>
                </div>
                <div class="invite-mini__sub">分享给新用户注册时填写</div>
              </div>

              <div class="invite-mini">
                <div class="invite-mini__label">邀请数据</div>
                <div class="invite-stats">
                  <div>
                    <div class="invite-stats__num">{{ invite.stats?.inviteeCount ?? 0 }}</div>
                    <div class="invite-stats__label">已邀请</div>
                  </div>
                  <div>
                    <div class="invite-stats__num">{{ invite.stats?.rewardCount ?? 0 }}</div>
                    <div class="invite-stats__label">奖励次数</div>
                  </div>
                  <div>
                    <div class="invite-stats__num">{{ formatQuota(invite.stats?.rewardQuotaTotal) }}</div>
                    <div class="invite-stats__label">累计积分</div>
                  </div>
                </div>
              </div>
            </div>

            <div class="invite-strategy">
              <div class="invite-strategy__head">
                <div class="invite-strategy__title">邀请奖励策略</div>
                <div class="invite-strategy__hint">被邀请人付费后，按策略向您发放积分</div>
              </div>
              <div v-if="!(invite.rewardStrategies || []).length" class="invite-empty">
                当前等级暂无生效的邀请奖励策略
              </div>
              <div
                v-for="s in invite.rewardStrategies || []"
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
          </div>
          </div>
        </section>
      </div>

      <!-- 右栏 -->
      <div class="account-col account-col--main">
        <section id="packages" class="card packages-card">
          <div class="card-head">
            <div class="card-head__title">
              <el-icon :size="18"><Box /></el-icon>
              <span>我的套餐</span>
            </div>
            <button type="button" class="btn-primary" @click="goPlans">去续费 / 购买</button>
          </div>

          <div class="card-scroll">
            <div v-if="packagesLoading" class="card-loading">加载中…</div>
            <div v-else-if="packages.length === 0" class="card-empty">
              暂无已购套餐
              <button type="button" class="card-link" @click="goPlans">去购买会员计划</button>
            </div>
            <div v-else class="pkg-list">
              <div v-for="pkg in previewPackages" :key="pkg.id" class="pkg-row">
                <div class="pkg-row__icon">
                  <el-icon :size="18"><Clock /></el-icon>
                </div>
                <div class="pkg-row__main">
                  <div class="pkg-row__title-row">
                    <span class="pkg-row__name">{{ pkg.name }}</span>
                    <span :class="['status-pill', `is-${pkg.statusKey}`]">{{ pkg.statusLabel }}</span>
                  </div>
                  <div class="pkg-row__meta">{{ pkg.metaLine }}</div>
                  <div v-if="pkg.unavailableReason" class="pkg-row__reason">{{ pkg.unavailableReason }}</div>
                </div>
                <div class="pkg-row__quota">
                  <div class="pkg-row__quota-label">积分</div>
                  <div class="pkg-row__quota-value">{{ pkg.quotaText }}</div>
                </div>
              </div>
            </div>
          </div>
          <button
            v-if="packagesTotal > previewPackages.length"
            type="button"
            class="card-link"
            @click="openPackagesDialog"
          >
            更多套餐
          </button>
        </section>

        <section id="contact" class="card support-card">
          <div class="support-card__panel">
            <div class="support-card__icon">
              <el-icon :size="28"><Headset /></el-icon>
            </div>
            <h3 class="support-card__title">技术支持</h3>
            <p class="support-card__desc">
              如果您在制片过程中遇到技术难题或需要定制化的企业解决方案，请随时联系我们的专家团队。
            </p>
            <a class="support-card__email" href="mailto:huihuo@huihuomedia.cn">
              <el-icon :size="16"><Message /></el-icon>
              huihuo@huihuomedia.cn
            </a>
            <div class="support-card__sla">服务可用率 99.9% / SLA 已激活</div>
          </div>

          <form class="support-form" @submit.prevent="handleSubmit">
            <div class="form-row">
              <div class="form-field">
                <label>您的姓名</label>
                <input v-model="form.name" placeholder="姓名 / 昵称" />
              </div>
              <div class="form-field">
                <label>邮箱地址</label>
                <input v-model="form.email" type="email" placeholder="name@domain.com" />
              </div>
            </div>
            <div class="form-field">
              <label>手机号码</label>
              <input v-model="form.phone" type="tel" maxlength="11" placeholder="请输入手机号" />
            </div>
            <div class="form-field">
              <label>咨询详情</label>
              <textarea v-model="form.content" rows="4" placeholder="请详细描述您的需求或遇到的技术问题..." />
            </div>
            <button type="submit" class="btn-primary btn-primary--block" :disabled="submitting">
              {{ submitting ? '提交中…' : '提交咨询' }}
            </button>
          </form>
        </section>
      </div>
    </div>

    <section id="orders" class="card orders-card">
      <div class="card-head">
        <div class="card-head__title">
          <el-icon :size="18"><Tickets /></el-icon>
          <span>财务订单</span>
        </div>
      </div>

      <div class="card-scroll">
        <div v-if="ordersLoading" class="card-loading">加载中…</div>
        <div v-else-if="previewOrders.length === 0" class="card-empty">暂无订单记录</div>
        <div v-else class="order-list">
          <div v-for="order in previewOrders" :key="order.id" class="order-row">
            <div class="order-row__icon">
              <el-icon :size="18"><Clock /></el-icon>
            </div>
            <div class="order-row__main">
              <div class="order-row__title">{{ order.title }}</div>
              <div class="order-row__meta">{{ order.meta }}</div>
            </div>
            <div class="order-row__right">
              <div class="order-row__amount">¥{{ order.amount }}</div>
              <span :class="['status-pill', `is-${order.status}`]">{{ order.statusLabel }}</span>
            </div>
          </div>
        </div>
      </div>
      <button
        v-if="ordersTotal > previewOrders.length"
        type="button"
        class="card-link"
        @click="openOrdersDialog"
      >
        更多订单
      </button>
    </section>

    <el-dialog
      v-model="packagesDialog.visible"
      title="我的套餐"
      width="640px"
      align-center
      destroy-on-close
      class="account-list-dialog"
    >
      <div v-loading="packagesDialog.loading" class="account-dialog-body">
        <div v-if="!packagesDialog.loading && packagesDialog.list.length === 0" class="card-empty">
          暂无已购套餐
        </div>
        <div v-else class="pkg-list">
          <div v-for="pkg in packagesDialog.list" :key="pkg.id" class="pkg-row">
            <div class="pkg-row__icon">
              <el-icon :size="18"><Clock /></el-icon>
            </div>
            <div class="pkg-row__main">
              <div class="pkg-row__title-row">
                <span class="pkg-row__name">{{ pkg.name }}</span>
                <span :class="['status-pill', `is-${pkg.statusKey}`]">{{ pkg.statusLabel }}</span>
              </div>
              <div class="pkg-row__meta">{{ pkg.metaLine }}</div>
              <div v-if="pkg.unavailableReason" class="pkg-row__reason">{{ pkg.unavailableReason }}</div>
            </div>
            <div class="pkg-row__quota">
              <div class="pkg-row__quota-label">积分</div>
              <div class="pkg-row__quota-value">{{ pkg.quotaText }}</div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="packagesDialog.total > packagesDialog.pageSize" class="account-dialog-pager">
        <el-pagination
          v-model:current-page="packagesDialog.page"
          :page-size="packagesDialog.pageSize"
          :total="packagesDialog.total"
          layout="prev, pager, next"
          @current-change="loadPackagesDialog"
        />
      </div>
    </el-dialog>

    <el-dialog
      v-model="ordersDialog.visible"
      title="财务订单"
      width="640px"
      align-center
      destroy-on-close
      class="account-list-dialog"
    >
      <div v-loading="ordersDialog.loading" class="account-dialog-body">
        <div v-if="!ordersDialog.loading && ordersDialog.list.length === 0" class="card-empty">
          暂无订单记录
        </div>
        <div v-else class="order-list">
          <div v-for="order in ordersDialog.list" :key="order.id" class="order-row">
            <div class="order-row__icon">
              <el-icon :size="18"><Clock /></el-icon>
            </div>
            <div class="order-row__main">
              <div class="order-row__title">{{ order.title }}</div>
              <div class="order-row__meta">{{ order.meta }}</div>
            </div>
            <div class="order-row__right">
              <div class="order-row__amount">¥{{ order.amount }}</div>
              <span :class="['status-pill', `is-${order.status}`]">{{ order.statusLabel }}</span>
            </div>
          </div>
        </div>
      </div>
      <div v-if="ordersDialog.total > ordersDialog.pageSize" class="account-dialog-pager">
        <el-pagination
          v-model:current-page="ordersDialog.page"
          :page-size="ordersDialog.pageSize"
          :total="ordersDialog.total"
          layout="prev, pager, next"
          @current-change="loadOrdersDialog"
        />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { showSuccessToast, showFailToast } from 'vant'
import {
  Present,
  Tickets,
  Clock,
  Box,
  Headset,
  Message,
  Coin,
  TrendCharts,
} from '@element-plus/icons-vue'
import { getUserInfo } from '@/utils/storage'
import { useDevice } from '@/utils/device'
import { useDashboardPageBoot } from '@/composables/useDashboardPageBoot'
import { getMyPackages } from '@/api/pricing'
import { getMyOrders } from '@/api/order'
import { getMyInvite } from '@/api/invite'
import { getDashboardStats } from '@/api/usage'
import { submitFeedback } from '@/api/feedback'
import { formatCompactQuota, formatQuota, isUnlimitedQuota, resolveAvailableQuota } from '@/composables/useMyActivePackages'
import { formatDashboardNumber } from '@/config/dashboardStats'

const route = useRoute()
const router = useRouter()
const { isMobile } = useDevice()
const { runPageBoot } = useDashboardPageBoot()

const user = computed(() => getUserInfo() || {})
const displayEmail = computed(() => user.value.email || '—')
const displayName = computed(() => {
  if (user.value.name) return user.value.name
  const email = user.value.email || ''
  return email.split('@')[0] || '用户'
})
const userId = computed(() => user.value.id || user.value.userId || '')
const userInitials = computed(() => {
  const email = user.value.email || 'U'
  return (email.split('@')[0] || 'U').substring(0, 2).toUpperCase()
})
const maskedUserId = computed(() => {
  const id = userId.value
  if (!id || id.length < 8) return '••••••••'
  return `${id.slice(0, 4)}••••${id.slice(-4)}`
})
const userIdRevealed = ref(false)

const PACKAGE_PREVIEW_LIMIT = 2
const ORDER_PREVIEW_LIMIT = 3

const packages = ref([])
const packagesLoading = ref(false)
const packagesTotal = ref(0)
const previewPackages = computed(() => packages.value.slice(0, PACKAGE_PREVIEW_LIMIT))
const hasActivePackage = computed(() => packages.value.some((p) => p.statusKey === 'active'))
const currentPackageSummary = computed(() => {
  const active = packages.value.find((p) => p.statusKey === 'active')
  if (!active) return '未开通'
  return `${active.name} · ${active.statusLabel}`
})
const remainingQuotaText = computed(() => {
  const active = packages.value.filter((p) => p.statusKey === 'active')
  if (!active.length) return '—'
  if (active.some((p) => p.unlimited)) return '无限'
  const sum = active.reduce((acc, p) => acc + (Number(p.remaining) || 0), 0)
  return formatCompactQuota(sum)
})
const usedQuotaText = computed(() => {
  if (dashboardStats.value == null) return '—'
  return formatDashboardNumber(dashboardStats.value.totalConsumedPoints ?? 0)
})
const dashboardStats = ref(null)

const orders = ref([])
const ordersLoading = ref(false)
const ordersTotal = ref(0)
const previewOrders = computed(() => orders.value.slice(0, ORDER_PREVIEW_LIMIT))

const packagesDialog = reactive({
  visible: false,
  loading: false,
  list: [],
  page: 1,
  pageSize: 8,
  total: 0,
})

const ordersDialog = reactive({
  visible: false,
  loading: false,
  list: [],
  page: 1,
  pageSize: 8,
  total: 0,
})

const invite = ref(null)
const inviteLoading = ref(false)
const inviteError = ref('')

/** 兼容旧版 invite/me（可能没有 isDistributor） */
const inviteOpened = computed(() => {
  const info = invite.value
  if (!info) return false
  if (info.isDistributor === true) return true
  if (info.distributorStatus === 'active') return true
  return false
})

const inviteStatusBadge = computed(() => {
  if (inviteLoading.value) return 'LOADING'
  if (inviteError.value && !invite.value) return '加载失败'
  if (!invite.value) return '未加载'
  if (invite.value.distributorStatusLabel) return invite.value.distributorStatusLabel
  if (invite.value.distributorStatus === 'disabled') return '已停用'
  return inviteOpened.value ? '已开通' : '未开通'
})

const submitting = ref(false)
const form = reactive({
  name: '',
  email: '',
  phone: '',
  content: '',
})

const STATUS_LABEL = {
  active: '使用中',
  expired: '已过期',
  no_quota: '积分用尽',
  inactive: '已禁用',
  not_started: '未开始',
  pending: '待支付',
  paid: '已支付',
  cancelled: '已取消',
  refunded: '已退款',
}

const formatDate = (value) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const formatDateTime = (value) => {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return String(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const formatAmount = (value) => {
  const n = Number(value)
  if (!Number.isFinite(n)) return value ?? '--'
  return n.toFixed(2)
}

const transformPackage = (item) => {
  const pkg = item.package || {}
  const statusKey = item.status || 'inactive'
  const unlimited = isUnlimitedQuota(pkg.quota)
  const info = item.quotaInfo || {}
  const total = unlimited ? null : Number(info.total) || 0
  const used = unlimited ? null : Number(info.used) || 0
  const remaining = unlimited
    ? null
    : resolveAvailableQuota(info, total, used)
  const start = formatDate(item.startedAt)
  const end = item.expiresAt ? formatDate(item.expiresAt) : '永久'
  return {
    id: item.id,
    name: pkg.displayName || pkg.name || '未知套餐',
    statusKey,
    statusLabel: STATUS_LABEL[statusKey] || statusKey,
    unavailableReason: item.unavailableReason || '',
    unlimited,
    remaining,
    quotaText: unlimited ? '无限积分' : `剩余 ${formatCompactQuota(remaining)}`,
    metaLine: start ? `有效期 ${start} ~ ${end}` : `有效期至 ${end}`,
  }
}

const transformOrder = (order) => ({
  id: order.id,
  title: order.package?.displayName || order.package?.name || order.description || '套餐订单',
  meta: `${order.orderNo || ''} · ${formatDateTime(order.createdAt)}`.replace(/^ · /, ''),
  amount: formatAmount(order.finalAmount ?? order.amount),
  status: order.status || '',
  statusLabel: STATUS_LABEL[order.status] || order.status || '-',
})

const loadPackages = async () => {
  packagesLoading.value = true
  try {
    const response = await getMyPackages({ activeOnly: false, page: 1, pageSize: 50 })
    packages.value =
      response.success && Array.isArray(response.data)
        ? response.data.map(transformPackage)
        : []
    packagesTotal.value = response.pagination?.total ?? packages.value.length
  } catch (error) {
    console.error(error)
    packages.value = []
    packagesTotal.value = 0
  } finally {
    packagesLoading.value = false
  }
}

const loadOrders = async () => {
  ordersLoading.value = true
  try {
    const response = await getMyOrders({ page: 1, pageSize: 10 })
    if (response.success) {
      const list = Array.isArray(response.data) ? response.data : []
      orders.value = list.map(transformOrder)
      ordersTotal.value = response.pagination?.total ?? list.length
    } else {
      orders.value = []
      ordersTotal.value = 0
    }
  } catch (error) {
    console.error(error)
    orders.value = []
    ordersTotal.value = 0
  } finally {
    ordersLoading.value = false
  }
}

const loadPackagesDialog = async (page = packagesDialog.page) => {
  packagesDialog.page = page
  packagesDialog.loading = true
  try {
    const response = await getMyPackages({
      activeOnly: false,
      page: packagesDialog.page,
      pageSize: packagesDialog.pageSize,
    })
    packagesDialog.list =
      response.success && Array.isArray(response.data)
        ? response.data.map(transformPackage)
        : []
    packagesDialog.total = response.pagination?.total ?? packagesDialog.list.length
  } catch (error) {
    console.error(error)
    packagesDialog.list = []
    packagesDialog.total = 0
  } finally {
    packagesDialog.loading = false
  }
}

const loadOrdersDialog = async (page = ordersDialog.page) => {
  ordersDialog.page = page
  ordersDialog.loading = true
  try {
    const response = await getMyOrders({
      page: ordersDialog.page,
      pageSize: ordersDialog.pageSize,
    })
    if (response.success) {
      const list = Array.isArray(response.data) ? response.data : []
      ordersDialog.list = list.map(transformOrder)
      ordersDialog.total = response.pagination?.total ?? list.length
    } else {
      ordersDialog.list = []
      ordersDialog.total = 0
    }
  } catch (error) {
    console.error(error)
    ordersDialog.list = []
    ordersDialog.total = 0
  } finally {
    ordersDialog.loading = false
  }
}

const openPackagesDialog = async () => {
  packagesDialog.visible = true
  packagesDialog.page = 1
  await loadPackagesDialog(1)
}

const openOrdersDialog = async () => {
  ordersDialog.visible = true
  ordersDialog.page = 1
  await loadOrdersDialog(1)
}

/** 对齐客户端：GET /user/invite/me，成功即写入 invite 数据 */
const loadInvite = async ({ silent = true } = {}) => {
  inviteLoading.value = true
  inviteError.value = ''
  try {
    const response = await getMyInvite()
    if (response?.success) {
      invite.value = response.data || null
      inviteError.value = ''
    } else if (response?.data) {
      // 兼容非标准包装，仍尽量展示邀请数据
      invite.value = response.data
      inviteError.value = ''
    } else {
      inviteError.value = response?.message || '加载邀请信息失败'
    }
  } catch (error) {
    inviteError.value = error?.message || '邀请信息加载失败'
    if (!silent) {
      if (isMobile.value) showFailToast(inviteError.value)
      else ElMessage.error(inviteError.value)
    }
  } finally {
    inviteLoading.value = false
  }
}

const refreshInvite = async () => {
  await loadInvite({ silent: false })
  if (!inviteError.value && invite.value) {
    if (isMobile.value) showSuccessToast('邀请信息已刷新')
    else ElMessage.success('邀请信息已刷新')
  }
}

const loadDashboardStats = async () => {
  try {
    const response = await getDashboardStats()
    dashboardStats.value = response?.success ? response.data || {} : {}
  } catch (error) {
    console.error(error)
    dashboardStats.value = {}
  }
}

const goPlans = () => router.push('/dashboard/plans')
const goUsage = () => router.push('/dashboard/usage')

const scrollTo = (id) => {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const notifySuccess = (msg) => {
  if (isMobile.value) showSuccessToast(msg)
  else ElMessage.success(msg)
}
const notifyFail = (msg) => {
  if (isMobile.value) showFailToast(msg)
  else ElMessage.warning(msg)
}

const copyText = async (text, okMsg) => {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    notifySuccess(okMsg)
  } catch {
    notifyFail('复制失败')
  }
}

const copyUserId = () => {
  userIdRevealed.value = true
  copyText(userId.value, '已复制用户 ID')
}
const copyInviteCode = () => copyText(invite.value?.inviteCode, '已复制邀请码')

const handleSubmit = async () => {
  if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.content.trim()) {
    notifyFail('请完整填写表单')
    return
  }
  if (!/.+@.+\..+/.test(form.email.trim())) {
    notifyFail('邮箱格式不正确')
    return
  }
  if (!/^1\d{10}$/.test(form.phone.trim())) {
    notifyFail('手机号格式不正确')
    return
  }
  submitting.value = true
  try {
    const response = await submitFeedback({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      content: form.content.trim(),
    })
    if (response.success) {
      notifySuccess('已提交，我们会尽快联系您')
      form.name = ''
      form.email = ''
      form.phone = ''
      form.content = ''
    } else {
      notifyFail(response.message || '提交失败')
    }
  } catch (error) {
    notifyFail(error?.message || '提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

const scrollToHash = () => {
  const hash = (route.hash || '').replace(/^#/, '')
  if (!hash) return
  nextTick(() => scrollTo(hash))
}

onMounted(() => {
  const stored = getUserInfo() || {}
  if (stored.name) form.name = stored.name
  if (stored.email) form.email = stored.email

  runPageBoot(() =>
    Promise.allSettled([loadPackages(), loadOrders(), loadInvite(), loadDashboardStats()]),
  ).then(() => scrollToHash())
})

watch(() => route.hash, scrollToHash)
</script>

<style scoped>
.account-page {
  --ink: var(--surface-ink);
  --muted: var(--surface-muted);
  --line: var(--surface-line);
  --card: var(--surface-card);
  --soft: var(--surface-soft);
  --warn: #a16207;
  --warn-bg: rgba(161, 98, 7, 0.1);

  width: 100%;
  max-width: 1100px;
  color: var(--ink);
}

.card {
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: var(--shadow-sm);
  scroll-margin-top: 88px;
}

.account-grid .card:not(.support-card) {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.account-grid .support-card {
  display: grid;
}

.card-head,
.card-link {
  flex-shrink: 0;
}

.invite-panel {
  max-height: none;
}

.orders-card {
  display: flex;
  flex-direction: column;
  max-height: 420px;
  margin-top: 16px;
  overflow: hidden;
}

.account-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 16px;
  padding: 16px 18px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--card);
  box-shadow: var(--shadow-sm);
}

.account-stat {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 4px 8px;
  border: none;
  background: transparent;
  color: inherit;
  text-align: left;
  font: inherit;
}

button.account-stat {
  cursor: pointer;
}

.account-stat__icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--soft);
  color: var(--muted);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.account-stat__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.account-stat__label {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.account-stat__value {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  font-weight: 750;
  color: var(--ink);
}

.account-stat__value--lg {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: -0.03em;
}

.account-stat__chevron {
  color: var(--muted);
  font-size: 16px;
  line-height: 1;
}

.packages-card {
  max-height: 360px;
}

.support-card {
  max-height: 520px;
}

.card-scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.card-head__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 750;
}

.card-loading,
.card-empty {
  padding: 20px 0;
  text-align: center;
  color: var(--muted);
  font-size: 13px;
}

.card-link {
  display: block;
  margin: 12px 0 0 auto;
  border: none;
  background: transparent;
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.profile-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
  padding: 22px 24px;
  background:
    radial-gradient(ellipse 80% 120% at 100% 0%, var(--surface-chip), transparent 55%),
    var(--surface-panel);
  border-color: var(--surface-line);
}

.profile-banner.card {
  background:
    radial-gradient(ellipse 80% 120% at 100% 0%, var(--surface-chip), transparent 55%),
    var(--surface-panel);
}

.profile-banner__left {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.profile-banner__avatar {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: var(--accent-color);
  color: var(--accent-contrast);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: 700;
  flex-shrink: 0;
}

.profile-banner__name-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.profile-banner__name {
  font-size: 20px;
  font-weight: 800;
}

.vip-badge {
  display: inline-flex;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--accent-color);
  color: var(--accent-contrast);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.04em;
}

.profile-banner__email,
.profile-banner__id {
  margin-top: 4px;
  font-size: 13px;
  color: var(--muted);
  word-break: break-all;
}

.profile-banner__id {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.account-grid {
  display: grid;
  grid-template-columns: minmax(280px, 0.9fr) minmax(0, 1.4fr);
  gap: 16px;
  align-items: stretch;
}

.account-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

.account-col--side {
  position: relative;
  min-height: 0;
}

.account-col--side .invite-panel {
  position: absolute;
  inset: 0;
}

.invite-badge {
  margin-left: 6px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: var(--surface-chip);
  color: var(--muted);
}

.invite-badge.is-active {
  background: rgba(22, 163, 74, 0.12);
  color: #15803d;
}

.invite-badge.is-muted {
  background: var(--surface-chip);
  color: var(--muted);
}

.invite-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.invite-mini-grid {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.invite-mini {
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-soft);
}

.invite-mini__label {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
  margin-bottom: 6px;
}

.invite-mini__value {
  font-size: 16px;
  font-weight: 800;
}

.invite-mini__sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
}

.invite-mini__desc {
  margin: 8px 0 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.45;
}

.alert {
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.45;
  margin-bottom: 12px;
}

.alert--warn {
  background: var(--warn-bg);
  color: var(--warn);
}

.invite-code-block__row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.invite-code {
  font-size: 18px;
  font-weight: 800;
  letter-spacing: 0.06em;
  font-family: 'Space Grotesk', ui-monospace, monospace;
}

.invite-stats {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.invite-stats__num {
  font-size: 16px;
  font-weight: 800;
}

.invite-stats__label {
  margin-top: 2px;
  font-size: 11px;
  color: var(--muted);
}

.invite-strategy {
  padding: 12px 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--surface-soft);
}

.invite-strategy__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px 10px;
  margin-bottom: 8px;
}

.invite-strategy__title {
  font-size: 13px;
  font-weight: 750;
}

.invite-strategy__hint,
.invite-empty {
  font-size: 12px;
  color: var(--muted);
}

.strategy-item {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 10px 0;
  border-top: 1px solid var(--surface-line);
}

.strategy-item:first-of-type {
  border-top: none;
}

.strategy-item__main {
  min-width: 0;
}

.strategy-item__name {
  font-size: 13px;
  font-weight: 750;
}

.strategy-item__meta {
  margin-top: 3px;
  font-size: 12px;
  color: var(--muted);
}

.strategy-item__meta .dot {
  margin: 0 5px;
  color: var(--surface-faint);
}

.strategy-item__desc {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.4;
}

.strategy-item__reward {
  text-align: right;
  flex-shrink: 0;
}

.strategy-item__reward-num {
  font-size: 16px;
  font-weight: 800;
  color: var(--surface-ink);
}

.strategy-item__reward-label {
  margin-top: 2px;
  font-size: 11px;
  color: var(--muted);
}

.order-list,
.pkg-list {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.order-row,
.pkg-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 0;
  border-top: 1px solid var(--line);
}

.order-row:first-child,
.pkg-row:first-child {
  border-top: none;
  padding-top: 4px;
}

.order-row__icon,
.pkg-row__icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--soft);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--surface-muted);
}

.order-row__main,
.pkg-row__main {
  flex: 1;
  min-width: 0;
}

.order-row__title,
.pkg-row__name {
  font-size: 14px;
  font-weight: 750;
}

.order-row__meta,
.pkg-row__meta {
  margin-top: 4px;
  font-size: 12px;
  color: var(--muted);
  line-height: 1.4;
}

.pkg-row__title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.pkg-row__reason {
  margin-top: 4px;
  font-size: 12px;
  color: var(--warn);
}

.order-row__right,
.pkg-row__quota {
  text-align: right;
  flex-shrink: 0;
}

.order-row__amount,
.pkg-row__quota-value {
  font-size: 15px;
  font-weight: 800;
}

.pkg-row__quota-label {
  font-size: 11px;
  color: var(--muted);
  font-weight: 650;
}

.status-pill {
  display: inline-flex;
  margin-top: 4px;
  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  background: var(--surface-chip);
  color: var(--surface-muted);
}

.status-pill.is-active,
.status-pill.is-paid {
  background: var(--surface-chip);
  color: var(--surface-ink);
}

.status-pill.is-pending {
  background: var(--warn-bg);
  color: var(--warn);
}

.status-pill.is-expired,
.status-pill.is-inactive,
.status-pill.is-cancelled,
.status-pill.is-refunded {
  color: var(--surface-faint);
}

.status-pill.is-no_quota {
  background: var(--warn-bg);
  color: var(--warn);
}

.support-card {
  display: grid;
  grid-template-columns: minmax(200px, 0.85fr) minmax(0, 1.15fr);
  gap: 0;
  padding: 0;
  overflow: auto;
  align-items: stretch;
  height: auto;
}

.support-card__panel {
  padding: 22px 20px;
  background:
    radial-gradient(ellipse 80% 120% at 100% 0%, var(--surface-chip), transparent 55%),
    var(--surface-panel);
  color: var(--ink);
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.support-card__icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: var(--surface-chip);
  color: var(--ink);
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 14px;
}

.support-card__title {
  margin: 0 0 8px;
  font-size: 18px;
  font-weight: 800;
  color: var(--ink);
}

.support-card__desc {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--muted);
}

.support-card__email {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  text-decoration: none;
}

.support-card__email:hover {
  text-decoration: underline;
}

.support-card__sla {
  margin-top: auto;
  padding-top: 14px;
  font-size: 11px;
  color: var(--muted);
}

.support-form {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-sizing: border-box;
  background: var(--surface-soft);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-field label {
  font-size: 12px;
  font-weight: 700;
  color: var(--muted);
}

.form-field input,
.form-field textarea {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px 12px;
  font-size: 14px;
  color: var(--ink);
  background: var(--bg-secondary);
  outline: none;
  font-family: inherit;
  box-sizing: border-box;
}

.form-field input:focus,
.form-field textarea:focus {
  border-color: var(--accent-color);
}

.form-field textarea {
  resize: vertical;
  min-height: 96px;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 9px 16px;
  border: none;
  border-radius: 999px;
  background: var(--accent-color);
  color: var(--accent-contrast);
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}

.btn-primary:hover:not(:disabled) {
  background: var(--surface-ink);
  color: var(--surface-card);
}

.btn-primary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.btn-primary--block {
  width: 100%;
  border-radius: 10px;
  min-height: 42px;
  margin-top: auto;
}

.btn-ghost {
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--soft);
  color: var(--ink);
  font-size: 12px;
  font-weight: 650;
  cursor: pointer;
  padding: 6px 10px;
}

.btn-ghost--sm {
  padding: 3px 8px;
  font-size: 11px;
}

.btn-ghost:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 960px) {
  .account-grid {
    grid-template-columns: 1fr;
  }

  .account-col--side {
    position: static;
  }

  .account-col--side .invite-panel {
    position: static;
    max-height: 520px;
  }

  .account-stats {
    grid-template-columns: 1fr;
  }

  .support-card {
    grid-template-columns: 1fr;
  }

  .profile-banner {
    flex-direction: column;
    align-items: flex-start;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .support-card__panel {
    border-right: none;
    border-bottom: 1px solid var(--line);
  }

  .card {
    scroll-margin-top: 72px;
  }
}

.account-page.is-mobile .profile-banner__avatar {
  width: 60px;
  height: 60px;
  font-size: 17px;
}

.account-page.is-mobile .pkg-row {
  flex-wrap: wrap;
}

.account-page.is-mobile .pkg-row__quota {
  width: 100%;
  text-align: left;
  padding-left: 48px;
}
</style>

<style>
.account-list-dialog.el-dialog {
  --el-dialog-bg-color: var(--bg-secondary);
  background: var(--bg-secondary) !important;
  border: 1px solid var(--border-color);
  border-radius: 16px;
}

.account-list-dialog .el-dialog__title {
  color: var(--text-primary);
  font-weight: 700;
}

.account-list-dialog .el-dialog__headerbtn .el-dialog__close {
  color: var(--text-secondary);
}

.account-list-dialog .el-dialog__body {
  color: var(--text-primary);
  padding-top: 8px;
}
.account-dialog-body {
  max-height: min(60vh, 520px);
  overflow-y: auto;
  min-height: 120px;
}

.account-dialog-pager {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}
</style>

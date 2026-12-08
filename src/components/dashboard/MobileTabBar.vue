<template>
  <Teleport to="body">
    <van-tabbar
      :model-value="active"
      fixed
      safe-area-inset-bottom
      :active-color="activeColor"
      :inactive-color="inactiveColor"
      :z-index="300"
      class="dashboard-vant-tabbar"
      :class="{ 'is-dark': isDark }"
    >
      <van-tabbar-item
        v-for="(item, index) in navItems"
        :key="item.id"
        :name="index"
        :to="item.path"
        :icon="item.vantIcon"
      >
        {{ item.shortLabel }}
      </van-tabbar-item>
    </van-tabbar>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { mobileNavItems, isDashboardNavActive } from '@/config/dashboardNav'
import { useThemeStore } from '@/stores/modules/theme'
import { storeToRefs } from 'pinia'

const route = useRoute()
const navItems = mobileNavItems
const themeStore = useThemeStore()
const { isDark } = storeToRefs(themeStore)

const active = computed(() =>
  navItems.findIndex((item) => isDashboardNavActive(route.path, item.path)),
)

const activeColor = computed(() =>
  isDark.value ? '#f5f5f4' : '#111111',
)

const inactiveColor = computed(() =>
  isDark.value ? 'rgba(245, 245, 244, 0.45)' : 'rgba(28, 25, 23, 0.38)',
)
</script>

<style scoped>
.dashboard-vant-tabbar {
  z-index: 300;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(250, 247, 242, 0.96);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-top: 1px solid rgba(28, 25, 23, 0.08);
  box-shadow: 0 -8px 28px rgba(28, 25, 23, 0.06);
  --van-tabbar-item-active-color: #111111;
  --van-tabbar-item-text-color: rgba(28, 25, 23, 0.38);
  --van-tabbar-background: transparent;
}

.dashboard-vant-tabbar.is-dark {
  background: rgba(13, 13, 13, 0.96);
  border-top-color: rgba(255, 255, 255, 0.1);
  box-shadow: 0 -10px 32px rgba(0, 0, 0, 0.4);
  --van-tabbar-item-active-color: #f5f5f4;
  --van-tabbar-item-text-color: rgba(245, 245, 244, 0.45);
}

.dashboard-vant-tabbar :deep(.van-tabbar-item--active) {
  font-weight: 700;
}

.dashboard-vant-tabbar :deep(.van-tabbar-item--active .van-tabbar-item__text) {
  position: relative;
}

.dashboard-vant-tabbar :deep(.van-tabbar-item--active .van-tabbar-item__text)::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -6px;
  width: 16px;
  height: 2px;
  border-radius: 999px;
  background: currentColor;
  transform: translateX(-50%);
}
</style>

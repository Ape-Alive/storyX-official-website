<template>
  <van-tabbar
    :model-value="active"
    safe-area-inset-bottom
    active-color="#111111"
    inactive-color="rgba(28, 25, 23, 0.38)"
    class="dashboard-vant-tabbar"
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
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { mobileNavItems, isDashboardNavActive } from '@/config/dashboardNav'

const route = useRoute()
const navItems = mobileNavItems

const active = computed(() =>
  navItems.findIndex((item) => isDashboardNavActive(route.path, item.path)),
)
</script>

<style scoped>
.dashboard-vant-tabbar {
  z-index: 200;
  --van-tabbar-item-active-color: #111111;
  --van-tabbar-item-text-color: rgba(28, 25, 23, 0.38);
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
  background: #111111;
  transform: translateX(-50%);
}
</style>

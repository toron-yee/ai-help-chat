<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import { APP_NAME } from '@/config/app'

defineProps<{
  title: string | null
  conversationCount: number
  connectionReady: boolean
}>()

const emit = defineEmits<{
  openMenu: []
  rename: []
  delete: []
}>()
</script>

<template>
  <header class="header">
    <div class="header__left">
      <button class="header__icon-button header__mobile-button" type="button" @click="emit('openMenu')">
        <AppIcon name="menu" :size="20" />
      </button>
      <div class="header__logo" aria-hidden="true">
        <AppIcon name="messageSquare" :size="22" />
      </div>
      <div class="header__copy">
        <div class="header__eyebrow">{{ APP_NAME }}</div>
        <h1>{{ title ?? '选一个历史会话，或者直接开始新对话' }}</h1>
      </div>
    </div>

    <div class="header__right">
      <div class="header__status" :class="connectionReady ? 'header__status--ready' : 'header__status--warning'">
        <span class="status-dot" />
        {{ connectionReady ? `已连接 · ${conversationCount} 个会话` : '未登录' }}
      </div>
      <button v-if="title" class="header__action" type="button" @click="emit('rename')">
        <AppIcon name="edit" :size="16" />
        <span>重命名</span>
      </button>
      <button v-if="title" class="header__action header__action--danger" type="button" @click="emit('delete')">
        <AppIcon name="trash" :size="16" />
        <span>归档</span>
      </button>
    </div>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 76px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(218, 225, 238, 0.9);
  background: rgba(255, 255, 255, 0.72);
  padding: 16px 24px;
  backdrop-filter: blur(12px);
}

.header__left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.header__logo {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 16px;
  background: linear-gradient(135deg, #165dff, #36cfc9);
  color: #fff;
  box-shadow: 0 18px 36px rgba(22, 93, 255, 0.18);
}

.header__copy {
  min-width: 0;
}

.header__eyebrow {
  margin-bottom: 4px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #86909c;
}

.header h1 {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 22px;
  font-weight: 700;
  color: #1d2129;
}

.header__right {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}

.header__status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border-radius: 999px;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 700;
}

.header__status--ready {
  background: rgba(22, 93, 255, 0.09);
  color: #165dff;
}

.header__status--warning {
  background: rgba(255, 125, 69, 0.14);
  color: #ad4f16;
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: currentColor;
}

.header__icon-button,
.header__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 42px;
  border-radius: 14px;
  background: rgba(233, 238, 250, 0.8);
  color: #1d2129;
  padding: 0 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 0.2s ease,
    background-color 0.2s ease;
}

.header__icon-button:hover,
.header__action:hover {
  transform: translateY(-1px);
  background: rgba(222, 230, 246, 0.95);
}

.header__action--danger {
  background: rgba(255, 236, 232, 0.92);
  color: #d74733;
}

.header__action--danger:hover {
  background: rgba(255, 226, 219, 1);
}

.header__mobile-button {
  display: none;
}

@media (max-width: 992px) {
  .header {
    padding: 16px;
  }

  .header__mobile-button {
    display: inline-flex;
  }
}

@media (max-width: 768px) {
  .header {
    align-items: flex-start;
    flex-direction: column;
  }

  .header__right {
    width: 100%;
  }

  .header h1 {
    font-size: 20px;
  }
}
</style>

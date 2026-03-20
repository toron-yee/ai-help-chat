<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import { APP_NAME, APP_TAGLINE } from '@/config/app'
import type { AiConversation, AuthUser } from '@/types/ai'

const props = defineProps<{
  conversations: AiConversation[]
  activeConversationId: string | null
  currentUser: AuthUser | null
  userAvatarUrl: string
  isOpen: boolean
  loading: boolean
  isAuthenticated: boolean
}>()

const emit = defineEmits<{
  close: []
  newConversation: []
  selectConversation: [id: string]
  togglePinConversation: [id: string, pinned: boolean]
  renameConversation: [id: string, title: string]
  deleteConversation: [id: string, title: string]
  openProfile: []
  openAuth: []
  refresh: []
  logout: []
}>()

const userMenuOpen = ref(false)

const userTitle = computed(
  () => props.currentUser?.nickname || props.currentUser?.username || '点击登录',
)

const userSubtitle = computed(() => {
  if (!props.isAuthenticated) {
    return '登录后显示你的头像和账户信息'
  }

  if (!props.currentUser) {
    return '正在同步账户信息...'
  }

  return props.currentUser.email || props.currentUser.username
})

const userInitial = computed(() => {
  const source = props.currentUser?.nickname?.trim() || props.currentUser?.username?.trim() || 'U'
  return Array.from(source)[0]?.toUpperCase() || 'U'
})

watch(
  () => props.isAuthenticated,
  (value) => {
    if (!value) {
      userMenuOpen.value = false
    }
  },
)

watch(
  () => props.isOpen,
  (value) => {
    if (!value) {
      userMenuOpen.value = false
    }
  },
)

function formatRelativeTime(value: string | null) {
  if (!value) {
    return '刚刚'
  }

  const target = new Date(value)
  const diff = Date.now() - target.getTime()
  const minutes = Math.max(1, Math.floor(diff / 60000))
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 60) {
    return `${minutes} 分钟前`
  }

  if (hours < 24) {
    return `${hours} 小时前`
  }

  if (days < 7) {
    return `${days} 天前`
  }

  return target.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
  })
}

function handleConversationSelect(id: string) {
  emit('selectConversation', id)
  emit('close')
}

function handleTogglePinConversation(id: string, pinned: boolean) {
  emit('togglePinConversation', id, pinned)
}

function handleProfileTrigger() {
  if (!props.isAuthenticated) {
    emit('openAuth')
    return
  }

  userMenuOpen.value = !userMenuOpen.value
}

function handleOpenProfile() {
  userMenuOpen.value = false
  emit('openProfile')
}

function handleRefresh() {
  userMenuOpen.value = false
  emit('refresh')
}

function handleLogout() {
  userMenuOpen.value = false
  emit('logout')
}
</script>

<template>
  <Transition name="sidebar-overlay">
    <div v-if="isOpen" class="sidebar-overlay" @click="emit('close')" />
  </Transition>

  <aside class="sidebar" :class="{ 'sidebar--open': isOpen }">
    <div class="sidebar__top">
      <div class="sidebar__brand">
        <div class="sidebar__brand-mark">
          <AppIcon name="messageSquare" :size="18" />
        </div>
        <div class="sidebar__brand-copy">
          <div class="sidebar__brand-name">{{ APP_NAME }}</div>
          <p>
            {{ APP_TAGLINE }}
          </p>
        </div>
        <button class="sidebar__close" type="button" @click="emit('close')">
          <AppIcon name="x" :size="18" />
        </button>
      </div>

      <button class="sidebar__create" type="button" @click="emit('newConversation')">
        <AppIcon name="plus" :size="18" />
        <span>新建对话</span>
      </button>
    </div>

    <div class="sidebar__history">
      <div class="sidebar__section-head">
        <span>最近会话</span>
        <button class="sidebar__refresh" type="button" @click="emit('refresh')">
          <AppIcon name="refresh" :size="16" />
        </button>
      </div>

      <div class="sidebar__list">
        <div v-if="loading" class="sidebar__empty">
          会话列表加载中···
        </div>
        <div v-else-if="!conversations.length" class="sidebar__empty">
          还没有历史记录···
        </div>

        <button
          v-for="item in conversations"
          :key="item.id"
          class="sidebar__item"
          :class="{ 'sidebar__item--active': item.id === activeConversationId }"
          type="button"
          @click="handleConversationSelect(item.id)"
        >
          <div class="sidebar__item-copy">
            <div class="sidebar__item-title">
              <strong>{{ item.title || '未命名会话' }}</strong>
              <span v-if="item.isPinned" class="sidebar__item-pin-badge">置顶</span>
            </div>
            <p>{{ item.lastMessagePreview || '这个会话还没有内容。' }}</p>
            <span>{{ formatRelativeTime(item.lastMessageAt) }}</span>
          </div>
          <div class="sidebar__item-actions">
            <button
              type="button"
              :title="item.isPinned ? '取消置顶' : '置顶会话'"
              :class="{ 'sidebar__item-actions-button--active': item.isPinned }"
              @click.stop="handleTogglePinConversation(item.id, item.isPinned)"
            >
              <AppIcon name="pin" :size="15" />
            </button>
            <button
              type="button"
              title="重命名"
              @click.stop="emit('renameConversation', item.id, item.title)"
            >
              <AppIcon name="edit" :size="15" />
            </button>
            <button
              type="button"
              title="归档"
              @click.stop="emit('deleteConversation', item.id, item.title)"
            >
              <AppIcon name="trash" :size="15" />
            </button>
          </div>
        </button>
      </div>
    </div>

    <div class="sidebar__footer">
      <button class="sidebar__profile" type="button" @click="handleProfileTrigger">
        <div class="sidebar__avatar">
          <img v-if="userAvatarUrl" :src="userAvatarUrl" alt="用户头像" />
          <span v-else>{{ userInitial }}</span>
        </div>
        <div class="sidebar__profile-copy">
          <strong>{{ userTitle }}</strong>
          <span>{{ userSubtitle }}</span>
        </div>
        <!-- <AppIcon v-if="isAuthenticated" name="chevronDown" :size="16" /> -->
      </button>

      <Transition name="menu-fade">
        <div v-if="isAuthenticated && userMenuOpen" class="sidebar__menu">
          <button type="button" @click="handleOpenProfile">
            <AppIcon name="user" :size="16" />
            <span>个人资料</span>
          </button>
          <button type="button" @click="handleRefresh">
            <AppIcon name="refresh" :size="16" />
            <span>刷新数据</span>
          </button>
          <button type="button" @click="handleLogout">
            <AppIcon name="logOut" :size="16" />
            <span>退出登录</span>
          </button>
        </div>
      </Transition>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-overlay-enter-active,
.sidebar-overlay-leave-active,
.menu-fade-enter-active,
.menu-fade-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.sidebar-overlay-enter-from,
.sidebar-overlay-leave-to,
.menu-fade-enter-from,
.menu-fade-leave-to {
  opacity: 0;
}

.sidebar-overlay {
  position: fixed;
  inset: 0;
  z-index: 29;
  background: rgba(8, 13, 28, 0.4);
  backdrop-filter: blur(6px);
}

.sidebar {
  position: relative;
  z-index: 30;
  display: flex;
  width: 312px;
  min-height: 100vh;
  flex-shrink: 0;
  flex-direction: column;
  border-right: 1px solid rgba(218, 225, 238, 0.9);
  background:
    linear-gradient(180deg, rgba(247, 249, 255, 0.95), rgba(241, 244, 252, 0.98)),
    #f2f3f5;
  padding: 18px 16px 16px;
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.6);
}

.sidebar__top {
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 18px;
}

.sidebar__brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.sidebar__brand-mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 16px;
  background: linear-gradient(135deg, #165dff, #36cfc9);
  color: #fff;
  box-shadow: 0 18px 36px rgba(22, 93, 255, 0.18);
}

.sidebar__brand-copy {
  min-width: 0;
  flex: 1;
}

.sidebar__brand-name {
  font-size: 18px;
  font-weight: 800;
  color: #1d2129;
}

.sidebar__brand-copy p {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: #86909c;
}

.sidebar__close {
  display: none;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: rgba(225, 231, 244, 0.9);
  color: #4e5969;
  cursor: pointer;
}

.sidebar__create,
.sidebar__refresh,
.sidebar__item-actions button,
.sidebar__profile,
.sidebar__menu button {
  transition:
    transform 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.sidebar__create {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 48px;
  border-radius: 16px;
  background: linear-gradient(135deg, #165dff, #3b82f6);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 20px 34px rgba(22, 93, 255, 0.18);
}

.sidebar__create:hover,
.sidebar__refresh:hover,
.sidebar__item-actions button:hover,
.sidebar__profile:hover,
.sidebar__menu button:hover {
  transform: translateY(-1px);
}

.sidebar__history {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.sidebar__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  padding: 0 4px;
}

.sidebar__section-head span {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #86909c;
}

.sidebar__refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 12px;
  background: rgba(231, 236, 247, 0.9);
  color: #4e5969;
  cursor: pointer;
}

.sidebar__list {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  margin: 0 -4px;
  padding: 2px 4px 4px;
}

.sidebar__empty {
  display: grid;
  place-items: center;
  min-height: 160px;
  border: 1px dashed rgba(139, 152, 180, 0.28);
  border-radius: 18px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.7);
  font-size: 13px;
  line-height: 1.7;
  text-align: center;
  color: #86909c;
}

.sidebar__item {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 12px;
  width: 100%;
  border-radius: 18px;
  background: transparent;
  padding: 14px;
  text-align: left;
  cursor: pointer;
}

.sidebar__item + .sidebar__item {
  margin-top: 6px;
}

.sidebar__item:hover,
.sidebar__item--active {
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 14px 28px rgba(24, 39, 75, 0.08);
}

.sidebar__item-copy {
  min-width: 0;
  flex: 1;
}

.sidebar__item-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.sidebar__item-copy strong {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  font-weight: 700;
  color: #1d2129;
}

.sidebar__item-pin-badge {
  flex-shrink: 0;
  border-radius: 999px;
  background: rgba(22, 93, 255, 0.1);
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 700;
  color: #165dff;
}

.sidebar__item-copy p {
  margin: 6px 0 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  color: #4e5969;
}

.sidebar__item-copy span {
  font-size: 12px;
  color: #86909c;
}

.sidebar__item-actions {
  display: flex;
  gap: 6px;
  opacity: 0;
}

.sidebar__item:hover .sidebar__item-actions,
.sidebar__item--active .sidebar__item-actions {
  opacity: 1;
}

.sidebar__item-actions button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 12px;
  background: rgba(237, 242, 252, 0.92);
  color: #4e5969;
  cursor: pointer;
}

.sidebar__item-actions-button--active {
  background: rgba(22, 93, 255, 0.14) !important;
  color: #165dff !important;
}

.sidebar__footer {
  position: relative;
  margin-top: auto;
  padding-top: 14px;
}

.sidebar__footer::before {
  content: '';
  position: absolute;
  top: 0;
  left: 8px;
  right: 8px;
  height: 1px;
  background: rgba(218, 225, 238, 0.9);
}

.sidebar__profile {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.94);
  padding: 12px 14px;
  cursor: pointer;
  box-shadow: 0 18px 30px rgba(24, 39, 75, 0.08);
}

.sidebar__avatar {
  display: grid;
  place-items: center;
  overflow: hidden;
  width: 42px;
  height: 42px;
  border-radius: 16px;
  background: linear-gradient(135deg, #165dff, #36cfc9);
  font-size: 14px;
  font-weight: 800;
  color: #fff;
}

.sidebar__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.sidebar__profile-copy {
  min-width: 0;
  flex: 1;
}

.sidebar__profile-copy strong,
.sidebar__profile-copy span {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sidebar__profile-copy strong {
  font-size: 14px;
  color: #1d2129;
}

.sidebar__profile-copy span {
  margin-top: 4px;
  font-size: 12px;
  color: #86909c;
}

.sidebar__menu {
  position: absolute;
  right: 0;
  bottom: calc(100% + 12px);
  left: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid rgba(220, 227, 240, 0.92);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.98);
  padding: 10px;
  box-shadow: 0 24px 44px rgba(18, 28, 58, 0.15);
}

.sidebar__menu button {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  border-radius: 14px;
  background: transparent;
  padding: 11px 12px;
  font-size: 14px;
  font-weight: 600;
  color: #1d2129;
  cursor: pointer;
}

.sidebar__menu button:hover {
  background: rgba(238, 243, 252, 0.96);
}

@media (max-width: 992px) {
  .sidebar {
    position: fixed;
    inset: 0 auto 0 0;
    width: min(312px, 86vw);
    transform: translateX(-100%);
    transition: transform 0.26s ease;
  }

  .sidebar--open {
    transform: translateX(0);
  }

  .sidebar__close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
}
</style>

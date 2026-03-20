<script setup lang="ts">
import { computed, ref } from 'vue'
import AuthModal from '@/components/AuthModal.vue'
import BaseModal from '@/components/BaseModal.vue'
import ChatContextModal from '@/components/ChatContextModal.vue'
import ChatHeader from '@/components/ChatHeader.vue'
import ChatWindow from '@/components/ChatWindow.vue'
import ProfileEditorModal from '@/components/ProfileEditorModal.vue'
import SidebarPanel from '@/components/SidebarPanel.vue'
import { useAiChat } from '@/composables/useAiChat'
import { resolveAssetUrl } from '@/services/ai-api'
import type {
  AiConversation,
  ChatContextPayload,
  ChatContextSection,
  ChatMessage,
  LoginPayload,
  ProfilePayload,
  RegisterPayload,
} from '@/types/ai'

const {
  apiConfig,
  currentUser,
  conversations,
  activeConversationId,
  activeConversation,
  messages,
  profile,
  bootstrapping,
  loadingCurrentUser,
  loadingConversations,
  loadingMessages,
  loadingProfile,
  sending,
  authenticating,
  sendingCode,
  mutatingConversation,
  deletingMessageId,
  savingProfile,
  lastError,
  profileError,
  authError,
  authNotice,
  profileMissing,
  isAuthenticated,
  profileReady,
  bootstrap,
  login,
  register,
  sendVerificationCode,
  logout,
  prepareNewConversation,
  selectConversation,
  renameConversation,
  saveConversationContext,
  archiveConversation,
  toggleConversationPin,
  deleteMessage,
  sendMessage,
  saveProfile,
} = useAiChat()

const CHAT_CONTEXT_DRAFT_STORAGE_KEY = 'ai-help-chat:draft-chat-context'

const isSidebarOpen = ref(false)
const draftMessage = ref('')
const isProfileOpen = ref(false)
const isChatContextOpen = ref(false)
const isAuthOpen = ref(false)
const isRenameOpen = ref(false)
const isDeleteOpen = ref(false)
const isDeleteMessageOpen = ref(false)
const renameConversationId = ref<string | null>(null)
const renameValue = ref('')
const deleteTarget = ref<{ id: string; title: string } | null>(null)
const deleteMessageTarget = ref<ChatMessage | null>(null)
const chatContextSection = ref<ChatContextSection>('target')
const draftChatContext = ref<ChatContextPayload>(loadDraftChatContext())

const profileForm = ref<ProfilePayload>({
  name: '',
  gender: '',
  age: null,
  personality: '',
  hobbies: '',
  occupation: '',
  remarks: '',
})

const bannerMessage = computed(() => authError.value || profileError.value || lastError.value)

const userAvatarUrl = computed(() =>
  currentUser.value?.avatar ? resolveAssetUrl(apiConfig, currentUser.value.avatar) : '',
)

const orderedConversations = computed(() =>
  [...conversations.value].sort((left, right) => {
    if (left.isPinned !== right.isPinned) {
      return left.isPinned ? -1 : 1
    }

    const leftPinnedAt = left.pinnedAt ? new Date(left.pinnedAt).getTime() : 0
    const rightPinnedAt = right.pinnedAt ? new Date(right.pinnedAt).getTime() : 0

    if (leftPinnedAt !== rightPinnedAt) {
      return rightPinnedAt - leftPinnedAt
    }

    const leftLastMessageAt = left.lastMessageAt ? new Date(left.lastMessageAt).getTime() : 0
    const rightLastMessageAt = right.lastMessageAt ? new Date(right.lastMessageAt).getTime() : 0

    return rightLastMessageAt - leftLastMessageAt
  }),
)

const currentChatContext = computed(() =>
  activeConversation.value ? extractChatContext(activeConversation.value) : draftChatContext.value,
)

bootstrap()

function normalizeChatContext(payload: ChatContextPayload): ChatContextPayload {
  return {
    targetName: payload.targetName?.trim() || undefined,
    targetGender: payload.targetGender?.trim() || undefined,
    targetIntro: payload.targetIntro?.trim() || undefined,
    relationship: payload.relationship?.trim() || undefined,
    chatAtmosphere: payload.chatAtmosphere?.trim() || undefined,
    toneTemplate: payload.toneTemplate?.trim() || undefined,
    goalDirection: payload.goalDirection?.trim() || undefined,
  }
}

function extractChatContext(conversation: AiConversation): ChatContextPayload {
  return normalizeChatContext({
    targetName: conversation.targetName,
    targetGender: conversation.targetGender,
    targetIntro: conversation.targetIntro,
    relationship: conversation.relationship,
    chatAtmosphere: conversation.chatAtmosphere,
    toneTemplate: conversation.toneTemplate,
    goalDirection: conversation.goalDirection,
  })
}

function loadDraftChatContext(): ChatContextPayload {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const raw = window.localStorage.getItem(CHAT_CONTEXT_DRAFT_STORAGE_KEY)
    if (!raw) {
      return {}
    }

    return normalizeChatContext(JSON.parse(raw) as ChatContextPayload)
  } catch {
    return {}
  }
}

function persistDraftChatContext(payload: ChatContextPayload) {
  const normalized = normalizeChatContext(payload)
  draftChatContext.value = normalized

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(CHAT_CONTEXT_DRAFT_STORAGE_KEY, JSON.stringify(normalized))
  }
}

function resetDraftChatContext() {
  persistDraftChatContext({})
}

function openAuth() {
  isAuthOpen.value = true
}

function openProfile() {
  if (!isAuthenticated.value) {
    openAuth()
    return
  }

  profileForm.value = {
    name: profile.value?.name ?? '',
    gender: profile.value?.gender ?? '',
    age: profile.value?.age ?? null,
    personality: profile.value?.personality ?? '',
    hobbies: profile.value?.hobbies ?? '',
    occupation: profile.value?.occupation ?? '',
    remarks: profile.value?.remarks ?? '',
  }
  isProfileOpen.value = true
}

function openChatContext(section: ChatContextSection) {
  chatContextSection.value = section
  isChatContextOpen.value = true
}

async function handleLogin(payload: LoginPayload) {
  await login(payload)
  isAuthOpen.value = false
}

async function handleRegister(payload: RegisterPayload) {
  await register(payload)
  isAuthOpen.value = false
}

async function handleSendCode(email: string) {
  await sendVerificationCode(email)
}

async function handleSaveProfile(payload: ProfilePayload) {
  await saveProfile(payload)
  isProfileOpen.value = false
}

async function handleSaveChatContext(payload: ChatContextPayload) {
  const normalized = normalizeChatContext(payload)

  if (activeConversationId.value) {
    await saveConversationContext(activeConversationId.value, normalized)
  } else {
    persistDraftChatContext(normalized)
  }

  isChatContextOpen.value = false
}

function handleCreateConversation() {
  if (!isAuthenticated.value) {
    openAuth()
    return
  }

  prepareNewConversation()
  resetDraftChatContext()
  draftMessage.value = ''
  isSidebarOpen.value = false
}

function promptRenameConversation(id: string, title: string) {
  renameConversationId.value = id
  renameValue.value = title
  isRenameOpen.value = true
}

async function handleRenameSubmit() {
  if (!renameConversationId.value) {
    return
  }

  await renameConversation(renameConversationId.value, renameValue.value)
  isRenameOpen.value = false
  renameConversationId.value = null
  renameValue.value = ''
}

function promptDeleteConversation(id: string, title: string) {
  deleteTarget.value = { id, title }
  isDeleteOpen.value = true
}

async function handleDeleteConfirm() {
  if (!deleteTarget.value) {
    return
  }

  await archiveConversation(deleteTarget.value.id)
  isDeleteOpen.value = false
  deleteTarget.value = null
}

function promptDeleteMessage(message: ChatMessage) {
  deleteMessageTarget.value = message
  isDeleteMessageOpen.value = true
}

async function handleDeleteMessageConfirm() {
  if (!deleteMessageTarget.value) {
    return
  }

  await deleteMessage(deleteMessageTarget.value.id)
  isDeleteMessageOpen.value = false
  deleteMessageTarget.value = null
}

async function handleSend() {
  const content = draftMessage.value.trim()
  if (!content) {
    return
  }

  if (!isAuthenticated.value) {
    openAuth()
    return
  }

  if (!profileReady.value) {
    openProfile()
    return
  }

  draftMessage.value = ''

  try {
    await sendMessage(content, currentChatContext.value)
  } catch {
    draftMessage.value = content
  }
}

async function handleLogout() {
  await logout()
  isSidebarOpen.value = false
}

async function handleToggleConversationPin(id: string, pinned: boolean) {
  await toggleConversationPin(id, pinned)
}
</script>

<template>
  <div class="app-shell">
    <SidebarPanel
      :conversations="orderedConversations"
      :active-conversation-id="activeConversationId"
      :current-user="currentUser"
      :user-avatar-url="userAvatarUrl"
      :is-open="isSidebarOpen"
      :loading="bootstrapping || loadingConversations || loadingCurrentUser"
      :is-authenticated="isAuthenticated"
      @close="isSidebarOpen = false"
      @new-conversation="handleCreateConversation"
      @select-conversation="selectConversation"
      @toggle-pin-conversation="handleToggleConversationPin"
      @rename-conversation="promptRenameConversation"
      @delete-conversation="promptDeleteConversation"
      @open-profile="openProfile"
      @open-auth="openAuth"
      @refresh="bootstrap"
      @logout="handleLogout"
    />

    <main class="app-main">
      <ChatHeader
        :title="activeConversation?.title ?? null"
        :conversation-count="orderedConversations.length"
        :connection-ready="isAuthenticated"
        @open-menu="isSidebarOpen = true"
        @rename="
          activeConversation &&
          promptRenameConversation(activeConversation.id, activeConversation.title)
        "
        @delete="
          activeConversation &&
          promptDeleteConversation(activeConversation.id, activeConversation.title)
        "
      />

      <div v-if="bannerMessage" class="app-banner">
        <div class="app-banner__title">当前状态提醒</div>
        <p>{{ bannerMessage }}</p>
      </div>

      <ChatWindow
        :conversation-id="activeConversationId"
        :messages="messages"
        :loading="bootstrapping || loadingMessages"
        :is-typing="sending"
        :draft-message="draftMessage"
        :has-token="isAuthenticated"
        :profile-ready="profileReady"
        :profile-missing="profileMissing"
        :sending="sending"
        :deleting-message-id="deletingMessageId"
        :chat-context="currentChatContext"
        @update:draft-message="draftMessage = $event"
        @send="handleSend"
        @delete-message="promptDeleteMessage"
        @open-context="openChatContext"
        @open-profile="openProfile"
        @open-auth="openAuth"
        @new-conversation="handleCreateConversation"
      />
    </main>

    <AuthModal
      :open="isAuthOpen"
      :loading="authenticating"
      :sending-code="sendingCode"
      :error="authError"
      :notice="authNotice"
      @close="isAuthOpen = false"
      @login="handleLogin"
      @register="handleRegister"
      @send-code="handleSendCode"
    />

    <ProfileEditorModal
      :open="isProfileOpen"
      :loading="savingProfile || loadingProfile"
      :profile-missing="profileMissing"
      :model-value="profileForm"
      @close="isProfileOpen = false"
      @save="handleSaveProfile"
    />

    <ChatContextModal
      :open="isChatContextOpen"
      :loading="mutatingConversation"
      :section="chatContextSection"
      :model-value="currentChatContext"
      @close="isChatContextOpen = false"
      @save="handleSaveChatContext"
    />

    <BaseModal
      :open="isRenameOpen"
      title="重命名会话"
      confirm-text="确认"
      :loading="mutatingConversation"
      @close="isRenameOpen = false"
      @confirm="handleRenameSubmit"
    >
      <div class="modal-stack">
        <label class="modal-label" for="conversation-title">新的会话标题</label>
        <input
          id="conversation-title"
          v-model="renameValue"
          class="modal-input"
          type="text"
          maxlength="100"
          placeholder="比如：周末计划整理"
          @keydown.enter.prevent="handleRenameSubmit"
        />
      </div>
    </BaseModal>

    <BaseModal
      :open="isDeleteOpen"
      title="归档这个会话？"
      description="注意，归档后它会先从当前列表里消失了。"
      confirm-text="归档"
      confirm-variant="danger"
      :loading="mutatingConversation"
      @close="isDeleteOpen = false"
      @confirm="handleDeleteConfirm"
    >
      <div class="modal-stack">
        <p class="modal-text">当前会话：{{ deleteTarget?.title ?? '未命名会话' }}</p>
      </div>
    </BaseModal>

    <BaseModal
      :open="isDeleteMessageOpen"
      title="删除这条消息？"
      description="注意，删掉后当前会话里的这条内容就没了。"
      confirm-text="删除"
      confirm-variant="danger"
      :loading="Boolean(deletingMessageId)"
      @close="isDeleteMessageOpen = false"
      @confirm="handleDeleteMessageConfirm"
    >
      <div class="modal-stack">
        <p class="modal-text">{{ deleteMessageTarget?.content ?? '这条消息内容为空。' }}</p>
      </div>
    </BaseModal>
  </div>
</template>

<style scoped>
.app-shell {
  display: flex;
  height: 100vh;
  overflow: hidden;
  color: #1d2129;
}

.app-main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.app-banner {
  flex-shrink: 0;
  margin: 16px 24px 0;
  border: 1px solid rgba(245, 63, 63, 0.18);
  border-radius: 18px;
  background:
    linear-gradient(135deg, rgba(255, 236, 232, 0.96), rgba(255, 255, 255, 0.92)),
    #fff;
  padding: 14px 18px;
  color: #87271f;
  box-shadow: 0 16px 40px rgba(161, 58, 45, 0.08);
}

.app-banner__title {
  margin-bottom: 4px;
  font-size: 14px;
  font-weight: 700;
}

.app-banner p {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
}

.modal-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.modal-label {
  font-size: 14px;
  font-weight: 600;
  color: #1d2129;
}

.modal-input {
  width: 100%;
  border: 1px solid rgba(139, 152, 180, 0.28);
  border-radius: 14px;
  background: rgba(247, 249, 255, 0.92);
  padding: 13px 16px;
  font-size: 15px;
  color: #1d2129;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.modal-input:focus {
  outline: none;
  border-color: rgba(22, 93, 255, 0.45);
  box-shadow: 0 0 0 4px rgba(22, 93, 255, 0.12);
}

.modal-text {
  margin: 0;
  font-size: 14px;
  line-height: 1.7;
  color: #4e5969;
}

@media (max-width: 992px) {
  .app-shell {
    position: relative;
  }
}

@media (max-width: 768px) {
  .app-banner {
    margin: 12px 16px 0;
    padding: 12px 14px;
  }
}
</style>

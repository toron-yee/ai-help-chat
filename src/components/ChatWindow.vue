<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import type { ChatContextPayload, ChatContextSection, ChatMessage } from '@/types/ai'

const props = defineProps<{
  conversationId: string | null
  messages: ChatMessage[]
  loading: boolean
  isTyping: boolean
  draftMessage: string
  hasToken: boolean
  profileReady: boolean
  profileMissing: boolean
  sending: boolean
  deletingMessageId: string | null
  chatContext: ChatContextPayload
}>()

const emit = defineEmits<{
  'update:draft-message': [value: string]
  send: []
  'delete-message': [message: ChatMessage]
  'open-context': [section: ChatContextSection]
  openProfile: []
  openAuth: []
  newConversation: []
}>()

const messagesEndRef = ref<HTMLElement | null>(null)
const copiedMessageId = ref<string | null>(null)
let copiedTimer: number | null = null

const showAuthNotice = computed(() => !props.hasToken)
const showProfileNotice = computed(() => props.hasToken && props.profileMissing && !props.profileReady)
const showStatusNotice = computed(() => showAuthNotice.value || showProfileNotice.value)

const canSend = computed(
  () =>
    props.draftMessage.trim().length > 0 &&
    props.hasToken &&
    props.profileReady &&
    !props.loading &&
    !props.sending,
)

watch(
  () => [props.messages.length, props.isTyping, props.loading],
  async () => {
    await nextTick()
    messagesEndRef.value?.scrollIntoView({ behavior: 'auto', block: 'end' })
  },
)

function updateDraft(value: string) {
  emit('update:draft-message', value)
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    emit('send')
  }
}

function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function handleCopyMessage(message: ChatMessage) {
  const content = message.content.trim()
  if (!content) {
    return
  }

  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(content)
  } else {
    const textarea = document.createElement('textarea')
    textarea.value = content
    textarea.setAttribute('readonly', 'true')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
  }

  copiedMessageId.value = message.id
  if (copiedTimer !== null) {
    window.clearTimeout(copiedTimer)
  }

  copiedTimer = window.setTimeout(() => {
    if (copiedMessageId.value === message.id) {
      copiedMessageId.value = null
    }
  }, 1600)
}

function handleDeleteMessage(message: ChatMessage) {
  emit('delete-message', message)
}

function handleStatusAction() {
  if (showAuthNotice.value) {
    emit('openAuth')
    return
  }

  emit('openProfile')
}

function handleOpenContext(section: ChatContextSection) {
  emit('open-context', section)
}

function hasContextValue(section: ChatContextSection) {
  if (section === 'target') {
    return Boolean(
      props.chatContext.targetName ||
        props.chatContext.targetGender ||
        props.chatContext.targetIntro ||
        props.chatContext.relationship,
    )
  }

  if (section === 'atmosphere') {
    return Boolean(props.chatContext.chatAtmosphere)
  }

  if (section === 'tone') {
    return Boolean(props.chatContext.toneTemplate)
  }

  return Boolean(props.chatContext.goalDirection)
}
</script>

<template>
  <section class="chat-window">
    <div v-if="showStatusNotice" class="chat-window__status-layer">
      <div class="chat-window__status-shell">
        <div
          class="chat-window__notice"
          :class="showAuthNotice ? 'chat-window__notice--warning' : 'chat-window__notice--info'"
        >
          <div>
            <strong>{{ showAuthNotice ? '先登录再聊' : '还缺个人资料' }}</strong>
            <p>
              {{
                showAuthNotice
                  ? '未登录时，消息发送、历史记录和头像信息都不会真正接上你的账户。'
                  : '后端生成回复前会先读取 ai-profile/me，这里没补齐时就得先把资料补上。'
              }}
            </p>
          </div>
          <button type="button" @click="handleStatusAction">
            {{ showAuthNotice ? '去登录' : '去完善资料' }}
          </button>
        </div>
      </div>
    </div>

    <div class="chat-window__body" :class="{ 'chat-window__body--with-status': showStatusNotice }">
      <div v-if="loading" class="chat-window__empty">
        <div class="chat-window__empty-mark">AI</div>
        <h2>正在同步会话内容</h2>
        <p>先别急，消息历史正在从接口里往这边搬。</p>
      </div>

      <template v-else>
        <div v-if="!conversationId && !messages.length" class="chat-window__empty">
          <div class="chat-window__empty-mark">AI</div>
          <h2>输入您的消息</h2>
          <p>和喜欢的人不知道怎么聊天？不知道说什么话题？<br>把他/她的消息复制发送给我，我将扮演你的身份，解决的。</p>
        </div>

        <div v-else class="chat-window__messages">
          <article
            v-for="message in messages"
            :key="message.id"
            class="message-row"
            :class="message.role === 'user' ? 'message-row--user' : 'message-row--assistant'"
          >
            <div class="message-bubble">
              <div v-if="message.role === 'assistant'" class="message-bubble__label">AI</div>
              <div class="message-bubble__content">
                <p>{{ message.content }}</p>
              </div>
              <div class="message-bubble__meta">
                <div class="message-bubble__time">
                  {{ formatTime(message.createdAt) }}
                  <span v-if="message.optimistic"> · 发送中</span>
                </div>
                <div class="message-bubble__actions">
                  <button
                    type="button"
                    :title="copiedMessageId === message.id ? '已复制' : '复制'"
                    :aria-label="copiedMessageId === message.id ? '已复制' : '复制'"
                    :class="{ 'message-bubble__action--active': copiedMessageId === message.id }"
                    @click="handleCopyMessage(message)"
                  >
                    <AppIcon name="copy" :size="14" />
                  </button>
                  <button
                    type="button"
                    class="message-bubble__action message-bubble__action--danger"
                    title="删除"
                    aria-label="删除"
                    :disabled="message.optimistic || deletingMessageId === message.id"
                    @click="handleDeleteMessage(message)"
                  >
                    <AppIcon name="trash" :size="14" />
                  </button>
                </div>
              </div>
            </div>
          </article>

          <article v-if="isTyping" class="message-row message-row--assistant">
            <div class="message-bubble">
              <div class="message-bubble__label">AI</div>
              <div class="message-bubble__content message-bubble__content--typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          </article>

          <div ref="messagesEndRef" />
        </div>
      </template>
    </div>

    <div class="chat-window__composer-wrap">
      <div class="chat-window__composer">
        <div class="chat-window__input-row">
          <textarea
            :value="draftMessage"
            class="chat-window__textarea"
            rows="3"
            placeholder="来发送消息吧~"
            :disabled="!hasToken || sending"
            @input="updateDraft(($event.target as HTMLTextAreaElement).value)"
            @keydown="handleKeydown"
          />
          <button class="chat-window__send" type="button" :disabled="!canSend" @click="emit('send')">
            <AppIcon name="send" :size="18" />
          </button>
        </div>

        <div class="chat-window__actions">
          <button
            class="display-chip"
            :class="{ 'display-chip--active': hasContextValue('target') }"
            type="button"
            @click="handleOpenContext('target')"
          >
            <AppIcon name="user" :size="16" />
            <span>对方信息</span>
          </button>
          <button
            class="display-chip"
            :class="{ 'display-chip--active': hasContextValue('atmosphere') }"
            type="button"
            @click="handleOpenContext('atmosphere')"
          >
            <AppIcon name="sparkles" :size="16" />
            <span>聊天氛围</span>
          </button>
          <button
            class="display-chip"
            :class="{ 'display-chip--active': hasContextValue('tone') }"
            type="button"
            @click="handleOpenContext('tone')"
          >
            <AppIcon name="fileText" :size="16" />
            <span>语气模板</span>
          </button>
          <button
            class="display-chip"
            :class="{ 'display-chip--active': hasContextValue('goal') }"
            type="button"
            @click="handleOpenContext('goal')"
          >
            <AppIcon name="target" :size="16" />
            <span>目标方向</span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.chat-window {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  overflow: hidden;
}

.chat-window__status-layer {
  pointer-events: none;
  position: absolute;
  top: 20px;
  left: 24px;
  right: 24px;
  z-index: 3;
}

.chat-window__status-shell {
  width: min(860px, 100%);
  margin: 0 auto;
}

.chat-window__body {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  padding: 20px 24px 12px;
}

.chat-window__body--with-status {
  padding-top: 116px;
}

.chat-window__messages {
  width: min(860px, 100%);
  margin-left: auto;
  margin-right: auto;
  padding-bottom: 12px;
}

.chat-window__empty,
.chat-window__notice {
  width: 100%;
  margin-left: auto;
  margin-right: auto;
}

.chat-window__empty {
  display: grid;
  justify-items: center;
  gap: 12px;
  min-height: 100%;
  align-content: center;
  padding: 48px 24px;
  text-align: center;
}

.chat-window__empty-mark {
  display: grid;
  place-items: center;
  width: 72px;
  height: 72px;
  border-radius: 24px;
  background: linear-gradient(135deg, rgba(22, 93, 255, 0.9), rgba(54, 207, 201, 0.88));
  font-size: 26px;
  font-weight: 800;
  color: #fff;
  box-shadow: 0 20px 42px rgba(22, 93, 255, 0.2);
}

.chat-window__empty h2 {
  margin: 0;
  font-size: 30px;
  font-weight: 800;
  color: #1d2129;
}

.chat-window__empty p {
  max-width: 560px;
  margin: 0;
  font-size: 15px;
  line-height: 1.8;
  color: #4e5969;
}

.chat-window__notice {
  pointer-events: auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border-radius: 22px;
  padding: 16px 18px;
  box-shadow: 0 18px 36px rgba(20, 34, 66, 0.08);
  backdrop-filter: blur(12px);
}

.chat-window__notice strong {
  display: block;
  margin-bottom: 4px;
  font-size: 15px;
  color: #1d2129;
}

.chat-window__notice p {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: #4e5969;
}

.chat-window__notice button {
  flex-shrink: 0;
  border-radius: 14px;
  padding: 10px 14px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.chat-window__notice--warning {
  background: linear-gradient(135deg, rgba(255, 244, 229, 0.98), rgba(255, 255, 255, 0.92));
}

.chat-window__notice--warning button {
  background: rgba(255, 125, 69, 0.15);
  color: #b5531f;
}

.chat-window__notice--info {
  background: linear-gradient(135deg, rgba(232, 243, 255, 0.98), rgba(255, 255, 255, 0.92));
}

.chat-window__notice--info button {
  background: rgba(22, 93, 255, 0.12);
  color: #165dff;
}

.message-row {
  display: flex;
  margin-bottom: 36px;
}

.message-row--assistant {
  justify-content: flex-start;
}

.message-row--user {
  justify-content: flex-end;
}

.message-bubble {
  position: relative;
  display: inline-flex;
  max-width: min(74%, 640px);
  flex-direction: column;
  align-items: flex-start;
}

.message-bubble::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  height: 14px;
}

.message-row--user .message-bubble {
  align-items: flex-end;
}

.message-bubble__label {
  margin: 0 0 4px 12px;
  font-size: 11px;
  font-weight: 700;
  color: #86909c;
}

.message-bubble__content {
  width: fit-content;
  max-width: 100%;
  border-radius: 24px;
  padding: 14px 16px;
  box-shadow: 0 18px 36px rgba(24, 39, 75, 0.06);
}

.message-row--assistant .message-bubble__content {
  border-top-left-radius: 8px;
  border: 1px solid rgba(202, 212, 232, 0.9);
  background: linear-gradient(180deg, rgba(231, 237, 248, 0.98), rgba(223, 231, 245, 0.96));
  color: #1d2129;
}

.message-row--user .message-bubble__content {
  border-top-right-radius: 8px;
  background: linear-gradient(135deg, #165dff, #3b82f6);
  color: #fff;
}

.message-bubble__content p {
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 15px;
  line-height: 1.8;
}

.message-bubble__time {
  font-size: 11px;
  color: #86909c;
  white-space: nowrap;
}

.message-bubble__meta {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-width: max-content;
  opacity: 0;
  transform: translateY(-4px);
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
  pointer-events: none;
}

.message-row:hover .message-bubble__meta,
.message-row:focus-within .message-bubble__meta {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

.message-row--user .message-bubble__meta {
  left: auto;
  right: 0;
  justify-content: flex-end;
}

.message-bubble__actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.message-bubble__actions button {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(214, 222, 238, 0.9);
  padding: 5px;
  color: #4e5969;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.message-bubble__actions button:hover {
  border-color: rgba(22, 93, 255, 0.28);
  background: rgba(255, 255, 255, 0.98);
  color: #165dff;
  transform: translateY(-1px);
}

.message-bubble__action--active {
  border-color: rgba(22, 93, 255, 0.28) !important;
  background: rgba(232, 243, 255, 0.98) !important;
  color: #165dff !important;
}

.message-bubble__actions button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
  transform: none;
}

.message-bubble__action--danger:hover {
  border-color: rgba(245, 63, 63, 0.26) !important;
  color: #cb2634 !important;
}

.message-bubble__content--typing {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.message-bubble__content--typing span {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #7b879d;
  animation: bounce 1s infinite ease-in-out;
}

.message-bubble__content--typing span:nth-child(2) {
  animation-delay: 0.15s;
}

.message-bubble__content--typing span:nth-child(3) {
  animation-delay: 0.3s;
}

.chat-window__composer-wrap {
  flex-shrink: 0;
  padding: 0 24px 24px;
  background:
    linear-gradient(180deg, rgba(244, 247, 252, 0), rgba(244, 247, 252, 0.88) 24%, rgba(244, 247, 252, 0.98)),
    transparent;
}

.chat-window__composer {
  width: min(860px, 100%);
  margin: 0 auto;
  border: 1px solid rgba(220, 227, 240, 0.8);
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.92);
  padding: 16px;
  box-shadow: 0 28px 50px rgba(20, 34, 66, 0.08);
  backdrop-filter: blur(12px);
}

.chat-window__input-row {
  display: flex;
  align-items: flex-end;
  gap: 12px;
}

.chat-window__textarea {
  min-height: 96px;
  flex: 1;
  resize: none;
  border: 1px solid rgba(220, 227, 240, 0.9);
  border-radius: 22px;
  background: rgba(248, 250, 255, 0.96);
  padding: 16px 18px;
  font: inherit;
  line-height: 1.7;
  color: #1d2129;
  outline: none;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.chat-window__textarea:focus {
  border-color: rgba(22, 93, 255, 0.45);
  box-shadow: 0 0 0 4px rgba(22, 93, 255, 0.12);
}

.chat-window__send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 18px;
  background: linear-gradient(135deg, #165dff, #3b82f6);
  color: #fff;
  cursor: pointer;
  box-shadow: 0 18px 34px rgba(22, 93, 255, 0.2);
}

.chat-window__send:disabled {
  background: rgba(225, 231, 244, 1);
  color: #86909c;
  cursor: not-allowed;
  box-shadow: none;
}

.chat-window__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.display-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  border: 1px solid rgba(220, 227, 240, 0.95);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.96);
  padding: 0 14px;
  font-size: 14px;
  font-weight: 700;
  color: #1d2129;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease,
    transform 0.2s ease;
}

.display-chip:hover {
  border-color: rgba(22, 93, 255, 0.24);
  background: rgba(243, 247, 255, 0.98);
  color: #165dff;
  transform: translateY(-1px);
}

.display-chip--active {
  border-color: rgba(22, 93, 255, 0.24);
  background: rgba(232, 243, 255, 0.98);
  color: #165dff;
}

@keyframes bounce {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.6;
  }

  40% {
    transform: translateY(-4px);
    opacity: 1;
  }
}

@media (max-width: 768px) {
  .chat-window__status-layer {
    top: 16px;
    left: 16px;
    right: 16px;
  }

  .chat-window__body {
    padding: 16px 16px 10px;
  }

  .chat-window__body--with-status {
    padding-top: 146px;
  }

  .chat-window__composer-wrap {
    padding: 0 16px 16px;
  }

  .chat-window__composer {
    padding: 14px;
  }

  .chat-window__input-row {
    align-items: stretch;
    flex-direction: column;
  }

  .chat-window__send {
    width: 100%;
  }

  .chat-window__notice {
    align-items: flex-start;
    flex-direction: column;
  }

  .message-bubble {
    width: min(88%, 100%);
  }

  .message-bubble__meta {
    opacity: 1;
    transform: none;
    pointer-events: auto;
  }

  .message-bubble__actions button {
    padding: 6px;
  }

  .chat-window__empty {
    padding: 32px 12px;
  }

  .chat-window__empty h2 {
    font-size: 24px;
  }
}
</style>

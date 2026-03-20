import { computed, reactive, ref } from 'vue'
import {
  ApiRequestError,
  aiApi,
  applyAuthTokens,
  clearAuthTokens,
  loadApiConfig,
  saveApiConfig,
} from '@/services/ai-api'
import type {
  AiConversation,
  AiProfile,
  ApiConfig,
  AuthUser,
  ChatContextPayload,
  ChatMessage,
  LoginPayload,
  ProfilePayload,
  RegisterPayload,
} from '@/types/ai'

export function useAiChat() {
  const initialConfig = loadApiConfig()
  const apiConfig = reactive<ApiConfig>({
    baseUrl: initialConfig.baseUrl,
    accessToken: initialConfig.accessToken,
    refreshToken: initialConfig.refreshToken,
  })

  const currentUser = ref<AuthUser | null>(null)
  const conversations = ref<AiConversation[]>([])
  const activeConversationId = ref<string | null>(null)
  const messages = ref<ChatMessage[]>([])
  const profile = ref<AiProfile | null>(null)
  const bootstrapping = ref(true)
  const loadingCurrentUser = ref(false)
  const loadingConversations = ref(false)
  const loadingMessages = ref(false)
  const loadingProfile = ref(false)
  const sending = ref(false)
  const authenticating = ref(false)
  const sendingCode = ref(false)
  const mutatingConversation = ref(false)
  const deletingMessageId = ref<string | null>(null)
  const savingProfile = ref(false)
  const lastError = ref('')
  const profileError = ref('')
  const authError = ref('')
  const authNotice = ref('')
  const profileMissing = ref(false)

  let messageRequestId = 0

  const hasAccessToken = computed(() => Boolean(apiConfig.accessToken.trim()))
  const isAuthenticated = computed(() => Boolean(currentUser.value && apiConfig.accessToken.trim()))
  const profileReady = computed(() => Boolean(profile.value))
  const activeConversation = computed(
    () => conversations.value.find((item) => item.id === activeConversationId.value) ?? null,
  )

  function sleep(ms: number) {
    return new Promise((resolve) => {
      setTimeout(resolve, ms)
    })
  }

  function getAssistantMessageDelay(index: number, content: string) {
    const baseDelay = index === 0 ? 180 : 260
    const contentFactor = Math.min(220, Math.floor(content.trim().length / 18) * 40)
    return baseDelay + contentFactor
  }

  async function bootstrap() {
    bootstrapping.value = true
    lastError.value = ''
    profileError.value = ''
    authError.value = ''
    profileMissing.value = false

    if (!hasAccessToken.value) {
      currentUser.value = null
      conversations.value = []
      messages.value = []
      profile.value = null
      activeConversationId.value = null
      bootstrapping.value = false
      return
    }

    await loadCurrentUser()

    if (!currentUser.value) {
      conversations.value = []
      messages.value = []
      profile.value = null
      activeConversationId.value = null
      bootstrapping.value = false
      return
    }

    await Promise.allSettled([loadProfile(), loadConversations(true)])
    bootstrapping.value = false
  }

  async function saveConfigAndReload(next: ApiConfig) {
    apiConfig.baseUrl = next.baseUrl.trim()
    apiConfig.accessToken = next.accessToken.trim()
    apiConfig.refreshToken = next.refreshToken.trim()
    saveApiConfig(apiConfig)
    await bootstrap()
  }

  async function login(payload: LoginPayload) {
    authenticating.value = true
    authError.value = ''

    try {
      const result = await aiApi.login(apiConfig, payload)
      applyAuthTokens(apiConfig, result)
      currentUser.value = result.user
      authNotice.value = `欢迎回来，${result.user.nickname || result.user.username}`
      await bootstrap()
    } catch (error) {
      authError.value = normalizeError(error)
      throw error
    } finally {
      authenticating.value = false
    }
  }

  async function register(payload: RegisterPayload) {
    authenticating.value = true
    authError.value = ''

    try {
      const result = await aiApi.register(apiConfig, payload)
      applyAuthTokens(apiConfig, result)
      currentUser.value = result.user
      authNotice.value = `注册成功，${result.user.nickname || result.user.username}，这回是真的登录上了。`
      await bootstrap()
    } catch (error) {
      authError.value = normalizeError(error)
      throw error
    } finally {
      authenticating.value = false
    }
  }

  async function sendVerificationCode(email: string) {
    sendingCode.value = true
    authError.value = ''
    authNotice.value = ''

    try {
      await aiApi.sendVerificationCode(apiConfig, { email })
      authNotice.value = '验证码已发送，去邮箱里看一眼；如果没看到，顺手检查一下垃圾箱。'
    } catch (error) {
      authError.value = normalizeError(error)
      throw error
    } finally {
      sendingCode.value = false
    }
  }

  async function logout() {
    try {
      if (hasAccessToken.value) {
        await aiApi.logout(apiConfig)
      }
    } catch {
      // Ignore logout API failures and clear local state anyway.
    } finally {
      clearToken()
    }
  }

  function clearToken() {
    clearAuthTokens(apiConfig)
    currentUser.value = null
    conversations.value = []
    messages.value = []
    profile.value = null
    activeConversationId.value = null
    authNotice.value = ''
  }

  async function loadCurrentUser() {
    loadingCurrentUser.value = true
    authError.value = ''

    try {
      currentUser.value = await aiApi.getCurrentUser(apiConfig)
    } catch (error) {
      currentUser.value = null
      clearAuthTokens(apiConfig)
      authError.value = normalizeError(error)
    } finally {
      loadingCurrentUser.value = false
    }
  }

  async function loadProfile() {
    loadingProfile.value = true
    profileError.value = ''

    try {
      profile.value = await aiApi.getProfile(apiConfig)
      profileMissing.value = false
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 404) {
        profile.value = null
        profileMissing.value = true
        return
      }

      profileError.value = normalizeError(error)
    } finally {
      loadingProfile.value = false
    }
  }

  async function loadConversations(preserveActive: boolean) {
    loadingConversations.value = true

    try {
      const result = await aiApi.getConversations(apiConfig)
      conversations.value = result.data

      const preferredId = preserveActive ? activeConversationId.value : null
      const hasPreferred = preferredId
        ? conversations.value.some((item) => item.id === preferredId)
        : false
      const nextActiveId = hasPreferred ? preferredId : conversations.value[0]?.id ?? null
      const shouldReloadMessages =
        nextActiveId !== activeConversationId.value ||
        (nextActiveId !== null && messages.value.length === 0)

      activeConversationId.value = nextActiveId

      if (!nextActiveId) {
        messages.value = []
      } else if (shouldReloadMessages) {
        await loadMessages(nextActiveId)
      }
    } catch (error) {
      lastError.value = normalizeError(error)
    } finally {
      loadingConversations.value = false
    }
  }

  async function loadMessages(conversationId: string) {
    const currentRequestId = ++messageRequestId
    loadingMessages.value = true

    try {
      const result = await aiApi.getMessages(apiConfig, conversationId)
      if (currentRequestId !== messageRequestId) {
        return
      }

      messages.value = result.data
    } catch (error) {
      if (currentRequestId !== messageRequestId) {
        return
      }

      lastError.value = normalizeError(error)
      messages.value = []
    } finally {
      if (currentRequestId === messageRequestId) {
        loadingMessages.value = false
      }
    }
  }

  async function selectConversation(conversationId: string) {
    if (conversationId === activeConversationId.value) {
      return
    }

    activeConversationId.value = conversationId
    await loadMessages(conversationId)
  }

  async function createConversation() {
    if (!ensureAuthenticated()) {
      return
    }

    mutatingConversation.value = true
    lastError.value = ''

    try {
      const created = await aiApi.createConversation(apiConfig)
      conversations.value = [created, ...conversations.value.filter((item) => item.id !== created.id)]
      activeConversationId.value = created.id
      messages.value = []
    } catch (error) {
      lastError.value = normalizeError(error)
    } finally {
      mutatingConversation.value = false
    }
  }

  function prepareNewConversation() {
    activeConversationId.value = null
    messages.value = []
    lastError.value = ''
  }

  async function renameConversation(id: string, title: string) {
    if (!ensureAuthenticated()) {
      return
    }

    mutatingConversation.value = true
    lastError.value = ''

    try {
      const updated = await aiApi.renameConversation(apiConfig, id, title)
      conversations.value = conversations.value.map((item) => (item.id === id ? updated : item))
    } catch (error) {
      lastError.value = normalizeError(error)
      throw error
    } finally {
      mutatingConversation.value = false
    }
  }

  async function saveConversationContext(id: string, payload: ChatContextPayload) {
    if (!ensureAuthenticated()) {
      return
    }

    mutatingConversation.value = true
    lastError.value = ''

    try {
      const updated = await aiApi.updateConversation(apiConfig, id, payload)
      conversations.value = conversations.value.map((item) => (item.id === id ? updated : item))
    } catch (error) {
      lastError.value = normalizeError(error)
      throw error
    } finally {
      mutatingConversation.value = false
    }
  }

  async function archiveConversation(id: string) {
    if (!ensureAuthenticated()) {
      return
    }

    mutatingConversation.value = true
    lastError.value = ''

    try {
      await aiApi.archiveConversation(apiConfig, id)
      conversations.value = conversations.value.filter((item) => item.id !== id)

      if (activeConversationId.value === id) {
        const nextConversation = conversations.value[0] ?? null
        activeConversationId.value = nextConversation?.id ?? null

        if (nextConversation) {
          await loadMessages(nextConversation.id)
        } else {
          messages.value = []
        }
      }
    } catch (error) {
      lastError.value = normalizeError(error)
      throw error
    } finally {
      mutatingConversation.value = false
    }
  }

  async function toggleConversationPin(id: string, pinned: boolean) {
    if (!ensureAuthenticated()) {
      return
    }

    mutatingConversation.value = true
    lastError.value = ''

    try {
      const updated = pinned
        ? await aiApi.unpinConversation(apiConfig, id)
        : await aiApi.pinConversation(apiConfig, id)

      conversations.value = conversations.value.map((item) => (item.id === id ? updated : item))
    } catch (error) {
      lastError.value = normalizeError(error)
      throw error
    } finally {
      mutatingConversation.value = false
    }
  }

  async function sendMessage(content: string, chatContext?: ChatContextPayload) {
    if (!ensureAuthenticated()) {
      return
    }

    if (!profileReady.value) {
      lastError.value = '请先完善 AI 分身资料，再让后端生成回复。'
      return
    }

    const normalized = content.trim()
    if (!normalized) {
      return
    }

    const snapshot = [...messages.value]
    const temporaryConversationId = activeConversationId.value ?? 'pending'
    const optimisticMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      conversationId: temporaryConversationId,
      userId: currentUser.value?.id ?? 'temp',
      role: 'user',
      content: normalized,
      createdAt: new Date().toISOString(),
      optimistic: true,
    }

    messages.value = activeConversationId.value ? [...snapshot, optimisticMessage] : [optimisticMessage]
    sending.value = true
    lastError.value = ''

    try {
      const result = await aiApi.generateReply(apiConfig, {
        conversationId: activeConversationId.value ?? undefined,
        userMessage: normalized,
        chatContext,
      })

      const confirmedUserMessage: ChatMessage = {
        ...optimisticMessage,
        conversationId: result.conversationId,
        optimistic: false,
      }

      activeConversationId.value = result.conversationId
      messages.value = [...snapshot, confirmedUserMessage]
      conversations.value = [
        result.conversation,
        ...conversations.value.filter((item) => item.id !== result.conversationId),
      ]

      for (const [index, assistantMessage] of result.messages.entries()) {
        await sleep(getAssistantMessageDelay(index, assistantMessage.content))
        messages.value = [...messages.value, assistantMessage]
      }
    } catch (error) {
      messages.value = snapshot
      lastError.value = normalizeError(error)
      throw error
    } finally {
      sending.value = false
    }
  }

  async function deleteMessage(messageId: string) {
    if (!ensureAuthenticated()) {
      return
    }

    const messageSnapshot = [...messages.value]
    const conversationSnapshot = [...conversations.value]
    deletingMessageId.value = messageId
    lastError.value = ''
    messages.value = messages.value.filter((item) => item.id !== messageId)

    try {
      const result = await aiApi.deleteMessage(apiConfig, messageId)

      if (result.conversation) {
        conversations.value = conversations.value.map((item) =>
          item.id === result.conversation?.id ? result.conversation : item,
        )
      }
    } catch (error) {
      messages.value = messageSnapshot
      conversations.value = conversationSnapshot
      lastError.value = normalizeError(error)
      throw error
    } finally {
      deletingMessageId.value = null
    }
  }

  async function saveProfile(payload: ProfilePayload) {
    if (!ensureAuthenticated()) {
      return
    }

    savingProfile.value = true
    profileError.value = ''

    try {
      profile.value = await aiApi.saveProfile(apiConfig, payload, Boolean(profile.value))
      profileMissing.value = false
    } catch (error) {
      profileError.value = normalizeError(error)
      throw error
    } finally {
      savingProfile.value = false
    }
  }

  function ensureAuthenticated() {
    if (isAuthenticated.value) {
      return true
    }

    lastError.value = '你现在还没登录，先把账号登上，不然这些需要鉴权的接口不会理你。'
    return false
  }

  function normalizeError(error: unknown) {
    if (error instanceof ApiRequestError) {
      return error.message
    }

    if (error instanceof Error) {
      return error.message
    }

    return '出了点未知问题，接口没有按预期返回。'
  }

  return {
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
    hasAccessToken,
    isAuthenticated,
    profileReady,
    bootstrap,
    saveConfigAndReload,
    login,
    register,
    sendVerificationCode,
    logout,
    clearToken,
    createConversation,
    prepareNewConversation,
    selectConversation,
    renameConversation,
    saveConversationContext,
    archiveConversation,
    toggleConversationPin,
    sendMessage,
    deleteMessage,
    saveProfile,
  }
}

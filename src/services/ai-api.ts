import type {
  AiConversation,
  AiProfile,
  ApiConfig,
  ApiEnvelope,
  AuthResult,
  AuthTokens,
  AuthUser,
  ChatMessage,
  CreateAiReplyPayload,
  DeleteChatMessageResult,
  GenerateReplyResult,
  LoginPayload,
  PagedResult,
  ProfilePayload,
  RegisterPayload,
  SendCodePayload,
  UpdateConversationPayload,
} from '@/types/ai'

export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://10.4.45.192:3000/api'

const API_CONFIG_STORAGE_KEY = 'ai-help-chat:api-config'

let refreshPromise: Promise<void> | null = null

export class ApiRequestError extends Error {
  code: number

  constructor(message: string, code: number = 500) {
    super(message)
    this.name = 'ApiRequestError'
    this.code = code
  }
}

export function loadApiConfig(): ApiConfig {
  const fallback = {
    baseUrl: normalizeBaseUrl(DEFAULT_API_BASE_URL),
    accessToken: '',
    refreshToken: '',
  }

  if (typeof window === 'undefined') {
    return fallback
  }

  try {
    const raw = localStorage.getItem(API_CONFIG_STORAGE_KEY)
    if (!raw) {
      return fallback
    }

    const parsed = JSON.parse(raw) as Partial<ApiConfig>
    return {
      baseUrl: normalizeBaseUrl(parsed.baseUrl || fallback.baseUrl),
      accessToken: parsed.accessToken?.trim() || '',
      refreshToken: parsed.refreshToken?.trim() || '',
    }
  } catch {
    return fallback
  }
}

export function saveApiConfig(config: ApiConfig) {
  if (typeof window === 'undefined') {
    return
  }

  localStorage.setItem(
    API_CONFIG_STORAGE_KEY,
    JSON.stringify({
      baseUrl: normalizeBaseUrl(config.baseUrl),
      accessToken: config.accessToken.trim(),
      refreshToken: config.refreshToken.trim(),
    }),
  )
}

export function applyAuthTokens(config: ApiConfig, tokens: AuthTokens) {
  config.accessToken = tokens.accessToken.trim()
  config.refreshToken = tokens.refreshToken.trim()
  saveApiConfig(config)
}

export function clearAuthTokens(config: ApiConfig) {
  config.accessToken = ''
  config.refreshToken = ''
  saveApiConfig(config)
}

async function parseEnvelope<T>(response: Response) {
  let payload: ApiEnvelope<T>

  try {
    payload = (await response.json()) as ApiEnvelope<T>
  } catch {
    throw new ApiRequestError(`接口没有返回 JSON，状态码 ${response.status}`)
  }

  return payload
}

async function refreshAuthToken(config: ApiConfig) {
  if (!config.refreshToken.trim()) {
    throw new ApiRequestError('登录状态已过期，请重新登录。', 401)
  }

  if (!refreshPromise) {
    refreshPromise = (async () => {
      const response = await fetch(`${normalizeBaseUrl(config.baseUrl)}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refreshToken: config.refreshToken.trim(),
        }),
      })

      const payload = await parseEnvelope<AuthTokens>(response)

      if (!response.ok || !payload.success || !payload.data) {
        clearAuthTokens(config)
        throw new ApiRequestError(payload.message || '刷新登录态失败，请重新登录。', payload.code || 401)
      }

      applyAuthTokens(config, payload.data)
    })().finally(() => {
      refreshPromise = null
    })
  }

  return refreshPromise
}

async function request<T>(
  config: ApiConfig,
  path: string,
  init?: RequestInit,
  allowRefresh: boolean = true,
) {
  const baseUrl = normalizeBaseUrl(config.baseUrl)
  const url = `${baseUrl}${path.startsWith('/') ? path : `/${path}`}`
  const headers = new Headers(init?.headers)

  if (!headers.has('Content-Type') && init?.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  if (config.accessToken.trim()) {
    headers.set('Authorization', `Bearer ${config.accessToken.trim()}`)
  }

  const response = await fetch(url, {
    ...init,
    headers,
  })

  const payload = await parseEnvelope<T>(response)

  if (
    allowRefresh &&
    (response.status === 401 || payload.code === 401) &&
    config.refreshToken.trim()
  ) {
    await refreshAuthToken(config)
    return request<T>(config, path, init, false)
  }

  if (!response.ok || !payload.success) {
    throw new ApiRequestError(payload.message || '请求失败', payload.code || response.status)
  }

  return payload.data as T
}

function normalizeBaseUrl(value: string) {
  const normalized = value.trim() || DEFAULT_API_BASE_URL
  return normalized.replace(/\/+$/, '')
}

export function resolveAssetUrl(config: ApiConfig, url: string) {
  if (!url) {
    return ''
  }

  if (/^https?:\/\//i.test(url)) {
    return url
  }

  const rootUrl = normalizeBaseUrl(config.baseUrl).replace(/\/api$/, '')
  return `${rootUrl}${url.startsWith('/') ? url : `/${url}`}`
}

export const aiApi = {
  login(config: ApiConfig, payload: LoginPayload) {
    return request<AuthResult>(
      config,
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false,
    )
  },

  register(config: ApiConfig, payload: RegisterPayload) {
    return request<AuthResult>(
      config,
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false,
    )
  },

  sendVerificationCode(config: ApiConfig, payload: SendCodePayload) {
    return request<null>(
      config,
      '/auth/send-code',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false,
    )
  },

  logout(config: ApiConfig) {
    return request<null>(
      config,
      '/auth/logout',
      {
        method: 'POST',
      },
      false,
    )
  },

  getCurrentUser(config: ApiConfig) {
    return request<AuthUser>(config, '/user/me/info')
  },

  getConversations(config: ApiConfig) {
    return request<PagedResult<AiConversation>>(config, '/ai-conversation?page=1&pageSize=50')
  },

  createConversation(config: ApiConfig) {
    return request<AiConversation>(config, '/ai-conversation', {
      method: 'POST',
      body: JSON.stringify({}),
    })
  },

  updateConversation(config: ApiConfig, id: string, payload: UpdateConversationPayload) {
    return request<AiConversation>(config, `/ai-conversation/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },

  renameConversation(config: ApiConfig, id: string, title: string) {
    return this.updateConversation(config, id, { title })
  },

  archiveConversation(config: ApiConfig, id: string) {
    return request<AiConversation>(config, `/ai-conversation/${id}`, {
      method: 'DELETE',
    })
  },

  pinConversation(config: ApiConfig, id: string) {
    return request<AiConversation>(config, `/ai-conversation/${id}/pin`, {
      method: 'POST',
    })
  },

  unpinConversation(config: ApiConfig, id: string) {
    return request<AiConversation>(config, `/ai-conversation/${id}/unpin`, {
      method: 'POST',
    })
  },

  getMessages(config: ApiConfig, conversationId: string) {
    return request<PagedResult<ChatMessage>>(
      config,
      `/ai-message/conversation/${conversationId}?page=1&pageSize=100`,
    )
  },

  deleteMessage(config: ApiConfig, id: string) {
    return request<DeleteChatMessageResult>(config, `/ai-message/${id}`, {
      method: 'DELETE',
    })
  },

  generateReply(config: ApiConfig, payload: CreateAiReplyPayload) {
    return request<GenerateReplyResult>(config, '/ai-reply/generate', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },

  getProfile(config: ApiConfig) {
    return request<AiProfile>(config, '/ai-profile/me')
  },

  saveProfile(config: ApiConfig, payload: ProfilePayload, exists: boolean) {
    return request<AiProfile>(config, '/ai-profile/me', {
      method: exists ? 'PATCH' : 'POST',
      body: JSON.stringify(payload),
    })
  },
}

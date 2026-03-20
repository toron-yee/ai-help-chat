export interface ApiEnvelope<T> {
  code: number
  success: boolean
  message: string
  data: T | null
}

export interface ApiConfig {
  baseUrl: string
  accessToken: string
  refreshToken: string
}

export type ChatContextSection = 'target' | 'atmosphere' | 'tone' | 'goal'

export interface ChatContextPayload {
  targetName?: string
  targetGender?: string
  targetIntro?: string
  relationship?: string
  chatAtmosphere?: string
  toneTemplate?: string
  goalDirection?: string
}

export interface PagedResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  includeArchived?: boolean
  archivedOnly?: boolean
}

export interface AiConversation extends ChatContextPayload {
  id: string
  userId: string
  title: string
  lastMessagePreview: string
  lastMessageAt: string | null
  isPinned: boolean
  pinnedAt: string | null
  isArchived: boolean
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export type AiMessageRole = 'user' | 'assistant'

export interface ChatMessage {
  id: string
  userId: string
  conversationId: string
  role: AiMessageRole
  content: string
  createdAt: string
  optimistic?: boolean
}

export interface DeleteChatMessageResult {
  messageId: string
  conversation: AiConversation | null
}

export interface AiProfile {
  id: string
  userId: string
  name: string
  gender: string | null
  age: number | null
  personality: string | null
  speakingStyle: string | null
  hobbies: string | null
  occupation: string | null
  remarks: string | null
  createdAt: string
  updatedAt: string
}

export interface UserStats {
  topicCount: number
  commentCount: number
  topicLikeCount: number
  commentLikeCount: number
}

export interface AuthUser {
  id: string
  email: string
  username: string
  nickname: string
  avatar: string
  website: string
  intro: string
  role: number
  createdAt: string
  updatedAt: string
  stats?: UserStats | null
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResult extends AuthTokens {
  user: AuthUser
}

export interface LoginPayload {
  email?: string
  username?: string
  password: string
}

export interface RegisterPayload {
  email: string
  code: string
  username: string
  password: string
  nickname: string
  avatar?: string
  website?: string
  intro?: string
}

export interface SendCodePayload {
  email: string
}

export interface CreateAiReplyPayload {
  conversationId?: string
  conversationTitle?: string
  userMessage: string
  chatContext?: ChatContextPayload
}

export interface GenerateReplyResult {
  conversationId: string
  conversationTitle: string
  conversation: AiConversation
  createdNewConversation: boolean
  content: string
  parts: string[]
  messages: ChatMessage[]
}

export interface ProfilePayload {
  name: string
  gender?: string
  age?: number | null
  personality?: string
  speakingStyle?: string
  hobbies?: string
  occupation?: string
  remarks?: string
}

export interface UpdateConversationPayload extends ChatContextPayload {
  title?: string
}

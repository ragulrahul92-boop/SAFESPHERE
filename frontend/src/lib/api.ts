// Central API client for the PhishGuard frontend.
// Every request goes to the API Gateway (never directly to a microservice),
// per the architecture: frontend -> API Gateway -> {auth,phishing,history}-service.

const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8080'

const TOKEN_KEY = 'phishguard.jwt'
const USER_KEY = 'phishguard.user'

export interface AuthUser {
  id: string | number
  name: string
  email: string
  role: string
  phone?: string
  department?: string
  status?: string
  riskLevel?: string
  mfaEnabled?: boolean
  lastLogin?: string
  profilePictureUrl?: string
}

export interface UserData {
  id: string
  name: string
  email: string
  role: string
  phone?: string
  department?: string
  status?: string
  riskLevel?: string
  mfaEnabled?: boolean
  lastLogin?: string
  createdAt?: string
  updatedAt?: string
  profilePictureUrl?: string
}

export interface AuthResponse {
  token: string
  tokenType: string
  user: AuthUser
}

export interface DetectResult {
  url: string
  result: 'SAFE' | 'SUSPICIOUS' | 'PHISHING'
  riskScore: number
  confidence: number
  reasons: string[]
  recommendation: string
  scannedAt: string
}

export interface HistoryEntry {
  id: number
  scannedUrl: string
  result: 'SAFE' | 'SUSPICIOUS' | 'PHISHING'
  riskScore: number
  confidence: number
  reasons: string[]
  recommendation: string
  scanType?: 'URL' | 'EMAIL'
  modelUsed?: string
  scannedAt: string
}

interface ApiErrorBody {
  timestamp?: string
  status?: number
  message?: string
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// ---- token/session storage ----------------------------------------------

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredToken(): string | null {
  return getToken()
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY)
  return raw ? (JSON.parse(raw) as AuthUser) : null
}

function storeSession(auth: AuthResponse) {
  localStorage.setItem(TOKEN_KEY, auth.token)
  localStorage.setItem(USER_KEY, JSON.stringify(auth.user))
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function isLoggedIn(): boolean {
  return !!getToken()
}

// ---- low-level request helper --------------------------------------------

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth: boolean = false
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  }

  if (auth) {
    const token = getToken()
    if (!token) {
      throw new ApiError(401, 'You must be signed in to do this.')
    }
    headers['Authorization'] = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch (networkErr) {
    throw new ApiError(0, 'Could not reach the server. Is the API Gateway running?')
  }

  if (response.status === 204) {
    return undefined as unknown as T
  }

  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    // No JSON body (e.g. plain 401 from an intermediary) - fall through.
  }

  if (!response.ok) {
    const errBody = (body ?? {}) as ApiErrorBody
    const message =
      errBody.message ||
      (response.status === 401
        ? 'Your session has expired. Please sign in again.'
        : `Request failed (${response.status})`)

    if (response.status === 401) {
      clearSession()
    }
    throw new ApiError(response.status, message)
  }

  return body as T
}

// ---- auth-service ----------------------------------------------------------

export async function registerUser(name: string, email: string, password: string) {
  return request<AuthUser>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })
}

export async function loginUser(email: string, password: string) {
  const auth = await request<AuthResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  storeSession(auth)
  return auth
}

export async function fetchProfile() {
  return request<AuthUser>('/api/auth/profile', { method: 'GET' }, true)
}

export async function updateProfile(name: string, email: string, department?: string, phone?: string) {
  const updatedUser = await request<AuthUser>('/api/auth/profile', {
    method: 'PUT',
    body: JSON.stringify({ name, email, department, phone }),
  }, true)
  // Update localStorage session user
  localStorage.setItem(USER_KEY, JSON.stringify(updatedUser))
  return updatedUser
}

export function logout() {
  clearSession()
}

// ---- phishing-service --------------------------------------------------

export async function detectUrl(url: string) {
  return request<DetectResult>(
    '/api/phishing/detect',
    { method: 'POST', body: JSON.stringify({ url }) },
    true
  )
}

export interface EmailDetectResult {
  sender: string
  replyTo: string
  subject: string
  riskScore: number
  prediction: string
  confidence: string
  attachments: string[]
  embeddedLinks: string[]
  urgencyWords: string[]
  grammarScore: string
  suspiciousKeywords: string[]
  spf: boolean
  dkim: boolean
  attachmentAnalysis: string
  recommendedAction: string
  modelUsed?: string
  scannedAt: string
}

export async function detectEmail(emailContent: string) {
  return request<EmailDetectResult>(
    '/api/phishing/detect-email',
    { method: 'POST', body: JSON.stringify({ emailContent }) },
    true
  )
}

// ---- history-service -----------------------------------------------------

export async function getHistory(scanType?: string) {
  const query = scanType ? `?scanType=${encodeURIComponent(scanType)}` : ''
  return request<HistoryEntry[]>(`/api/history${query}`, { method: 'GET' }, true)
}

export async function getHistoryById(id: number) {
  return request<HistoryEntry>(`/api/history/${id}`, { method: 'GET' }, true)
}

export async function deleteHistoryEntry(id: number) {
  return request<void>(`/api/history/${id}`, { method: 'DELETE' }, true)
}

// ---- dashboard-service ----------------------------------------------------

export interface AdminDashboardData {
  totalUsers: number
  totalCampaigns: number
  trainingCompletion: string
  highRiskEmployees: number
  urlStats: { month: string; scans: number; phishing: number }[]
  deptData: { dept: string; risk: number; completion: number }[]
  recentActivities: { type: string; desc: string; user: string; time: string; color: string }[]
}

export interface EmpDashboardData {
  securityScore: string
  totalUrlScans: number
  totalEmailScans: number
  highRiskDetections: number
  safeDetections: number
  rfModelAccuracy: string
  emailDetectionAccuracy: string
  riskPie: { name: string; value: number; color: string }[]
  monthlyTrend: { month: string; urls: number; emails: number }[]
  phishingUrls: number
  suspiciousUrls: number
  phishingEmails: number
  suspiciousEmails: number
  recentURLs: { url: string; risk: number; status: string; time: string }[]
  recentEmails: { sender: string; subject: string; risk: number; status: string; time: string }[]
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
  return request<AdminDashboardData>('/api/dashboard/admin/overview', { method: 'GET' }, true)
}

export async function fetchEmpDashboard(): Promise<EmpDashboardData> {
  return request<EmpDashboardData>('/api/dashboard/employee/overview', { method: 'GET' }, true)
}

export interface CampaignItem {
  id?: string
  name: string
  status: string
  dept: string
  sent: number
  template: string
  subject?: string
  messageBody?: string
  startDate?: string
  endDate?: string
}

export interface CampaignAssignmentItem {
  id: string
  campaignId: string
  campaignName: string
  userId?: string
  userEmail: string
  userName: string
  department: string
  status: string
  response: string
  template?: string
  subject?: string
  messageBody?: string
  assignedAt?: string
  openedAt?: string
  respondedAt?: string
  clickedAt?: string
  reportedAt?: string
}

export interface EmployeeAssignmentDetailItem {
  id: string
  name: string
  email: string
  dept: string
  status: string
  opened: boolean
  response: string
  time: string
}

export async function fetchCampaigns(): Promise<CampaignItem[]> {
  return request<CampaignItem[]>('/api/dashboard/campaigns', { method: 'GET' }, true)
}

export async function createCampaign(campaign: Partial<CampaignItem>): Promise<CampaignItem> {
  return request<CampaignItem>('/api/dashboard/campaigns', {
    method: 'POST',
    body: JSON.stringify(campaign),
  }, true)
}

export async function stopCampaign(id: string): Promise<CampaignItem> {
  return request<CampaignItem>(`/api/dashboard/campaigns/${id}/stop`, {
    method: 'POST',
  }, true)
}

export async function fetchMyCampaigns(): Promise<CampaignAssignmentItem[]> {
  return request<CampaignAssignmentItem[]>('/api/dashboard/campaigns/my-campaigns', { method: 'GET' }, true)
}

export async function openCampaignAssignment(assignmentId: string): Promise<CampaignAssignmentItem> {
  return request<CampaignAssignmentItem>(`/api/dashboard/campaigns/assignments/${assignmentId}/open`, {
    method: 'POST',
  }, true)
}

export async function respondToCampaignAssignment(assignmentId: string, action: 'REPORTED' | 'CLICKED' | 'IGNORED'): Promise<{ success: boolean; action: string; message: string; assignment: CampaignAssignmentItem }> {
  return request<{ success: boolean; action: string; message: string; assignment: CampaignAssignmentItem }>(`/api/dashboard/campaigns/assignments/${assignmentId}/respond`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  }, true)
}

export async function fetchCampaignAssignments(campaignId: string): Promise<CampaignAssignmentItem[]> {
  return request<CampaignAssignmentItem[]>(`/api/dashboard/campaigns/${campaignId}/assignments`, { method: 'GET' }, true)
}

export interface CampaignResultsData {
  campaignId?: string
  campaignName: string
  status: string
  sent: number
  opened: number
  clicked: number
  reported: number
  ignored: number
  deptResults: { dept: string; clicked: number; reported: number; ignored: number }[]
  topEmployees: { name: string; dept: string; action: string; avatar: string }[]
  employeeAssignments?: EmployeeAssignmentDetailItem[]
  campaignDuration?: string
  avgTimeToClick?: string
  susceptibilityRate?: string
  awarenessImprovement?: string
}

export async function fetchCampaignResults(name?: string): Promise<CampaignResultsData> {
  const query = name ? `?name=${encodeURIComponent(name)}` : ''
  return request<CampaignResultsData>(`/api/dashboard/campaigns/results${query}`, { method: 'GET' }, true)
}

// ---- Training Progress API (MongoDB backend) ------------------------------

export interface TrainingProgressResponse {
  userEmail: string
  completedLessons: Record<string, number[]>
  quizScores: Record<string, number>
  overallProgress: number
  completedCoursesCount: number
  certificatesEarned: number
}

export async function fetchTrainingProgress(): Promise<TrainingProgressResponse> {
  return request<TrainingProgressResponse>('/api/dashboard/training/progress', { method: 'GET' }, true)
}

export async function markLessonComplete(courseId: number, lessonIndex: number, quizScore?: number): Promise<TrainingProgressResponse> {
  return request<TrainingProgressResponse>('/api/dashboard/training/complete', {
    method: 'POST',
    body: JSON.stringify({ courseId, lessonIndex, quizScore }),
  }, true)
}

// ---- User Management API (MongoDB backend) --------------------------------

export async function fetchUsers(): Promise<UserData[]> {
  return request<UserData[]>('/api/auth/users', { method: 'GET' }, true)
}

export async function fetchUser(id: string): Promise<UserData> {
  return request<UserData>(`/api/auth/users/${id}`, { method: 'GET' }, true)
}

export async function createUser(data: Partial<UserData>): Promise<UserData> {
  return request<UserData>('/api/auth/users', {
    method: 'POST',
    body: JSON.stringify(data),
  }, true)
}

export async function updateUser(id: string, data: Partial<UserData>): Promise<UserData> {
  return request<UserData>(`/api/auth/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, true)
}

export async function updateUserStatus(id: string, status: string): Promise<UserData> {
  return request<UserData>(`/api/auth/users/${id}/status?status=${encodeURIComponent(status)}`, {
    method: 'PUT',
  }, true)
}

export async function deleteUser(id: string): Promise<void> {
  return request<void>(`/api/auth/users/${id}`, { method: 'DELETE' }, true)
}

// ---- User Settings API (MongoDB backend) ---------------------------------

export interface UserSettingsData {
  theme: 'DARK' | 'LIGHT' | string
  language: string
  emailNotifications: boolean
  browserNotifications: boolean
  trainingReminders: boolean
  threatAlerts: boolean
  weeklySummaryReport: boolean
  autoScanClipboardUrls: boolean
  saveScanHistory: boolean
  twoFactorAuthentication: boolean
}

export async function fetchUserSettings(): Promise<UserSettingsData> {
  return request<UserSettingsData>('/api/auth/settings', { method: 'GET' }, true)
}

export async function saveUserSettings(settings: UserSettingsData): Promise<UserSettingsData> {
  return request<UserSettingsData>('/api/auth/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  }, true)
}

export async function resetUserSettings(): Promise<UserSettingsData> {
  return request<UserSettingsData>('/api/auth/settings/reset', { method: 'POST' }, true)
}

export async function changeUserPassword(data: { currentPassword?: string; newPassword?: string; confirmPassword?: string }): Promise<{ message: string }> {
  return request<{ message: string }>('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(data),
  }, true)
}

// ---- Notification Center API (MongoDB backend) ---------------------------

export interface NotificationItem {
  id: string
  userId?: string
  userEmail?: string
  type: 'THREAT_ALERT' | 'TRAINING_REMINDER' | 'WEEKLY_SUMMARY' | 'SYSTEM' | string
  title: string
  message: string
  scanType?: string
  riskScore?: number
  riskLevel?: string
  read: boolean
  createdAt: string
}

export async function fetchNotifications(): Promise<NotificationItem[]> {
  return request<NotificationItem[]>('/api/notifications', { method: 'GET' }, true)
}

export async function fetchUnreadNotificationCount(): Promise<number> {
  const res = await request<{ unreadCount: number }>('/api/notifications/unread-count', { method: 'GET' }, true)
  return res?.unreadCount || 0
}

export async function markNotificationRead(id: string): Promise<NotificationItem> {
  return request<NotificationItem>(`/api/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' }, true)
}

export async function deleteNotificationApi(id: string): Promise<void> {
  return request<void>(`/api/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }, true)
}

export async function sendTestNotificationEmail(): Promise<{ success: boolean; message: string }> {
  return request<{ success: boolean; message: string }>('/api/notifications/test-email', { method: 'POST' }, true)
}

export async function triggerWeeklySummaryReport(): Promise<{ message: string }> {
  return request<{ message: string }>('/api/notifications/trigger-weekly-summary', { method: 'POST' }, true)
}

// ---- Training Assignment API ----------------------------------------------

export interface AssignTrainingPayload {
  moduleId: number
  moduleName: string
  dept: string
  targetUserEmails?: string[]
  dueDate?: string
}

export interface TrainingAssignmentItem {
  id: string
  moduleId: number
  moduleName: string
  category: string
  level: string
  duration: string
  icon: string
  userId: string
  userEmail: string
  userName: string
  department: string
  assignedBy: string
  status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE'
  totalLessons: number
  completedLessonsCount: number
  completedLessonIndexes: number[]
  progressPercentage: number
  assignedAt: string
  startedAt?: string
  completedAt?: string
  dueDate?: string
}

export interface EmployeeTrainingProgressItem {
  name: string
  email: string
  dept: string
  risk: string
  completions: number[]
  inProgress: number[]
  totalModules: number
  completedCount: number
  inProgressCount: number
  completionRate: string
}

export async function assignTraining(payload: AssignTrainingPayload): Promise<TrainingAssignmentItem[]> {
  return request<TrainingAssignmentItem[]>('/api/dashboard/training/assign', {
    method: 'POST',
    body: JSON.stringify(payload)
  }, true)
}

export async function fetchMyTrainingAssignments(): Promise<TrainingAssignmentItem[]> {
  return request<TrainingAssignmentItem[]>('/api/dashboard/training/my-assignments', { method: 'GET' }, true)
}

export async function fetchEmployeeProgress(dept?: string): Promise<EmployeeTrainingProgressItem[]> {
  const query = dept && dept !== 'All Departments' ? `?dept=${encodeURIComponent(dept)}` : ''
  return request<EmployeeTrainingProgressItem[]>(`/api/dashboard/training/employee-progress${query}`, { method: 'GET' }, true)
}

// ---- Profile Picture API ---------------------------------------------------

export interface ProfilePictureResponse {
  success: boolean
  message: string
  profilePictureUrl?: string
  user?: UserData
}

export async function uploadProfilePicture(file: File): Promise<ProfilePictureResponse> {
  const token = getStoredToken()
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_BASE_URL}/api/auth/profile-picture`, {
    method: 'PUT',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: formData
  })

  if (!res.ok) {
    let errMsg = `Failed to upload profile picture (${res.status})`
    try {
      const errJson = await res.json()
      if (errJson?.message) errMsg = errJson.message
    } catch {}
    throw new Error(errMsg)
  }

  const data: ProfilePictureResponse = await res.json()
  if (data.user) {
    const stored = getStoredUser()
    if (stored) {
      const updated = { ...stored, profilePictureUrl: data.user.profilePictureUrl }
      localStorage.setItem(USER_KEY, JSON.stringify(updated))
      window.dispatchEvent(new Event('phishguard:user_updated'))
    }
  }
  return data
}

export async function deleteProfilePictureApi(): Promise<ProfilePictureResponse> {
  const data = await request<ProfilePictureResponse>('/api/auth/profile-picture', { method: 'DELETE' }, true)
  const stored = getStoredUser()
  if (stored) {
    const updated = { ...stored, profilePictureUrl: undefined }
    localStorage.setItem(USER_KEY, JSON.stringify(updated))
    window.dispatchEvent(new Event('phishguard:user_updated'))
  }
  return data
}

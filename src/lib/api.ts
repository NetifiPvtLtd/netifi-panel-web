import axios from 'axios'

const BASE = '/api/v1'

export const adminApi  = axios.create({ baseURL: `${BASE}/admin` })
export const panelApi  = axios.create({ baseURL: `${BASE}/panel` })
export const webmailApi = axios.create({ baseURL: `${BASE}/webmail` })

const REFRESH_URLS: Record<string, string> = {
  admin_token:   `${BASE}/admin/auth/refresh`,
  panel_token:   `${BASE}/panel/auth/refresh`,
  webmail_token: `${BASE}/webmail/auth/refresh`,
}

const LOGIN_PAGES: Record<string, string> = {
  admin_token:   '/admin/login',
  panel_token:   '/panel/login',
  webmail_token: '/webmail/login',
}

// Attach access token from localStorage on every request
function attachToken(instance: typeof adminApi, key: string) {
  instance.interceptors.request.use(cfg => {
    const token = localStorage.getItem(key)
    if (token) cfg.headers.Authorization = `Bearer ${token}`
    return cfg
  })

  instance.interceptors.response.use(
    r => r,
    async err => {
      if (err.response?.status === 401) {
        // Attempt silent refresh
        try {
          const { data } = await axios.post(REFRESH_URLS[key], {}, { withCredentials: true })
          localStorage.setItem(key, data.access_token)
          err.config.headers.Authorization = `Bearer ${data.access_token}`
          return instance.request(err.config)
        } catch {
          localStorage.removeItem(key)
          window.location.href = LOGIN_PAGES[key] ?? '/login'
        }
      }
      return Promise.reject(err)
    }
  )
}

attachToken(adminApi,  'admin_token')
attachToken(panelApi,  'panel_token')
attachToken(webmailApi, 'webmail_token')

// ── Admin API helpers ──────────────────────────────────────────────────────

export const adminAuth = {
  login:          (email: string, password: string) =>
    axios.post(`${BASE}/admin/auth/login`, { email, password }, { withCredentials: true }),
  totpVerify:     (mfaToken: string, code: string) =>
    axios.post(`${BASE}/admin/auth/totp-verify`, { mfa_token: mfaToken, code }, { withCredentials: true }),
  logout:         () =>
    axios.post(`${BASE}/admin/auth/logout`, {}, { withCredentials: true }),
  profile:        () => adminApi.get('/profile'),
  forgotPassword: (email: string) =>
    axios.post(`${BASE}/admin/auth/forgot-password`, { email }),
  resetPassword:  (token: string, password: string) =>
    axios.post(`${BASE}/admin/auth/reset-password`, { token, password }),
}

export const adminTOTP = {
  enroll:  () => adminApi.get('/totp/enroll'),
  confirm: (code: string) => adminApi.post('/totp/confirm', { code }),
  disable: (code: string) => adminApi.post('/totp/disable', { code }),
}

export const adminNotifications = {
  list:     () => adminApi.get('/notifications'),
  markRead: () => adminApi.post('/notifications/read', {}),
}

export const panelNotifications = {
  list:     () => panelApi.get('/notifications'),
  markRead: () => panelApi.post('/notifications/read', {}),
}

export const servers = {
  list:           () => adminApi.get('/servers'),
  get:            (id: string) => adminApi.get(`/servers/${id}`),
  create:         (data: object) => adminApi.post('/servers', data),
  delete:         (id: string) => adminApi.delete(`/servers/${id}`),
  metricsLatest:  (id: string) => adminApi.get(`/servers/${id}/metrics/latest`),
  metricsHistory: (id: string, hours = 24, points = 48) =>
    adminApi.get(`/servers/${id}/metrics/history`, { params: { hours, points } }),
}

export const domains = {
  list:    (serverId?: string) => adminApi.get('/domains', { params: { server_id: serverId } }),
  get:     (id: string) => adminApi.get(`/domains/${id}`),
  create:  (data: object) => adminApi.post('/domains', data),
  suspend: (id: string, reason?: string) => adminApi.post(`/domains/${id}/suspend`, { reason }),
  delete:  (id: string) => adminApi.delete(`/domains/${id}`),
}

export const adminUsers = {
  list:               (domainId: string) => adminApi.get(`/domains/${domainId}/users`),
  create:             (domainId: string, data: object) => adminApi.post(`/domains/${domainId}/users`, data),
  updatePermissions:  (domainId: string, userId: string, perms: object) =>
    adminApi.put(`/domains/${domainId}/users/${userId}/permissions`, perms),
}

export const adminAdmins = {
  list:      () => adminApi.get('/admin-users'),
  setActive: (userId: string, active: boolean) =>
    adminApi.put(`/admin-users/${userId}/active`, { active }),
}

export const adminPhpConfig = {
  get:    (domainId: string) => adminApi.get(`/domains/${domainId}/php-config`),
  update: (domainId: string, data: object) => adminApi.put(`/domains/${domainId}/php-config`, data),
}

export const adminCron = {
  list:       (domainId: string) => adminApi.get(`/domains/${domainId}/cron`),
  create:     (domainId: string, data: object) => adminApi.post(`/domains/${domainId}/cron`, data),
  setEnabled: (domainId: string, jobId: string, enabled: boolean) =>
    adminApi.put(`/domains/${domainId}/cron/${jobId}/enabled`, { enabled }),
  delete:     (domainId: string, jobId: string) => adminApi.delete(`/domains/${domainId}/cron/${jobId}`),
}

export const adminDNS = {
  listZones:    (domainId: string) => adminApi.get(`/domains/${domainId}/dns`),
  createZone:   (domainId: string, data: object) => adminApi.post(`/domains/${domainId}/dns`, data),
  deleteZone:   (domainId: string, zoneId: string) => adminApi.delete(`/domains/${domainId}/dns/${zoneId}`),
  listRecords:  (domainId: string, zoneId: string) => adminApi.get(`/domains/${domainId}/dns/${zoneId}/records`),
  createRecord: (domainId: string, zoneId: string, data: object) =>
    adminApi.post(`/domains/${domainId}/dns/${zoneId}/records`, data),
  deleteRecord: (domainId: string, zoneId: string, recordId: string) =>
    adminApi.delete(`/domains/${domainId}/dns/${zoneId}/records/${recordId}`),
}

// ── Panel API helpers ──────────────────────────────────────────────────────

export const panelAuth = {
  login:          (username: string, password: string) =>
    axios.post(`${BASE}/panel/auth/login`, { username, password }, { withCredentials: true }),
  logout:         () =>
    axios.post(`${BASE}/panel/auth/logout`, {}, { withCredentials: true }),
  profile:        () => panelApi.get('/profile'),
  forgotPassword: (email: string) =>
    axios.post(`${BASE}/panel/auth/forgot-password`, { email }),
  resetPassword:  (token: string, password: string) =>
    axios.post(`${BASE}/panel/auth/reset-password`, { token, password }),
}

export const panelDatabases = {
  list:   () => panelApi.get('/databases'),
  create: (data: object) => panelApi.post('/databases', data),
  delete: (id: string) => panelApi.delete(`/databases/${id}`),
}

export const panelSubdomains = {
  list:   () => panelApi.get('/subdomains'),
  create: (data: object) => panelApi.post('/subdomains', data),
  delete: (id: string) => panelApi.delete(`/subdomains/${id}`),
}

export const panelSSL = {
  list:   () => panelApi.get('/ssl'),
  issue:  (data: object) => panelApi.post('/ssl', data),
  revoke: (id: string) => panelApi.delete(`/ssl/${id}`),
}

// ── New Admin API helpers ──────────────────────────────────────────────────

export const adminUptimeChecks = {
  list:   (domainId: string) => adminApi.get(`/domains/${domainId}/uptime-checks`),
  create: (domainId: string, url: string) => adminApi.post(`/domains/${domainId}/uptime-checks`, { url }),
  delete: (domainId: string, id: string) => adminApi.delete(`/domains/${domainId}/uptime-checks/${id}`),
}

export const adminSecurityAudit = {
  list:    (serverId: string) => adminApi.get(`/servers/${serverId}/security-audit`),
  trigger: (serverId: string) => adminApi.post(`/servers/${serverId}/security-audit`),
  resolve: (serverId: string, findingId: string) => adminApi.patch(`/servers/${serverId}/security-audit/${findingId}/resolve`),
}

export const adminQuarantine = {
  list:    (serverId: string) => adminApi.get(`/servers/${serverId}/quarantine`),
  restore: (serverId: string, id: string) => adminApi.delete(`/servers/${serverId}/quarantine/${id}`),
}

export const adminAlertRules = {
  list:       (serverId: string) => adminApi.get(`/servers/${serverId}/alert-rules`),
  create:     (serverId: string, data: object) => adminApi.post(`/servers/${serverId}/alert-rules`, data),
  delete:     (serverId: string, id: string) => adminApi.delete(`/servers/${serverId}/alert-rules/${id}`),
  listEvents: (serverId: string) => adminApi.get(`/servers/${serverId}/alert-events`),
}

export const adminResellers = {
  list:         () => adminApi.get('/resellers'),
  create:       (data: object) => adminApi.post('/resellers', data),
  delete:       (id: string) => adminApi.delete(`/resellers/${id}`),
  assignDomain: (id: string, domainId: string) => adminApi.post(`/resellers/${id}/domains`, { domain_id: domainId }),
}

export const adminApprovals = {
  list:   () => adminApi.get('/approvals'),
  approve: (id: string) => adminApi.post(`/approvals/${id}/approve`),
  reject:  (id: string) => adminApi.post(`/approvals/${id}/reject`),
}

export const adminServerCosts = {
  list:    (serverId: string) => adminApi.get(`/servers/${serverId}/costs`),
  add:     (serverId: string, data: object) => adminApi.post(`/servers/${serverId}/costs`, data),
  summary: () => adminApi.get('/costs/summary'),
}

export const adminCloudDO = {
  listCredentials:  () => adminApi.get('/cloud/digitalocean/credentials'),
  createCredential: (data: object) => adminApi.post('/cloud/digitalocean/credentials', data),
  listDroplets:     () => adminApi.get('/cloud/digitalocean/droplets'),
  createDroplet:    (data: object) => adminApi.post('/cloud/digitalocean/droplets', data),
}

export const adminCloudAWS = {
  listInstances: () => adminApi.get('/cloud/aws/instances'),
  listBuckets:   () => adminApi.get('/cloud/aws/buckets'),
}

export const adminCloudGCP = {
  listInstances: (zone: string) => adminApi.get(`/cloud/gcp/instances?zone=${zone}`),
}

export const adminCloudAzure = {
  listVMs: (resourceGroup: string) => adminApi.get(`/cloud/azure/instances?resource_group=${resourceGroup}`),
}

// ── New Panel API helpers ──────────────────────────────────────────────────

export const panelInstaller = {
  install: (data: object) => panelApi.post('/install', data),
  status:  () => panelApi.get('/install'),
}

export const panelStaging = {
  get:    () => panelApi.get('/staging'),
  create: (stagingDomain: string) => panelApi.post('/staging', { staging_domain: stagingDomain }),
  sync:   () => panelApi.post('/staging/sync'),
  delete: () => panelApi.delete('/staging'),
}

export const panelCDN = {
  get:   () => panelApi.get('/cdn'),
  save:  (data: object) => panelApi.post('/cdn', data),
  purge: () => panelApi.post('/cdn/purge'),
}

export const panelContainers = {
  list:   () => panelApi.get('/containers'),
  create: (data: object) => panelApi.post('/containers', data),
  start:  (id: string) => panelApi.post(`/containers/${id}/start`),
  stop:   (id: string) => panelApi.post(`/containers/${id}/stop`),
  logs:   (id: string) => panelApi.get(`/containers/${id}/logs`),
  delete: (id: string) => panelApi.delete(`/containers/${id}`),
}

// ── Webmail API helpers ────────────────────────────────────────────────────

export const webmailAuth = {
  login:   (address: string, password: string) =>
    axios.post(`${BASE}/webmail/auth/login`, { address, password }, { withCredentials: true }),
  refresh: () =>
    axios.post(`${BASE}/webmail/auth/refresh`, {}, { withCredentials: true }),
  logout:  () =>
    axios.post(`${BASE}/webmail/auth/logout`, {}, { withCredentials: true }),
}

export const webmailProfile = {
  get:            () => webmailApi.get('/profile'),
  changePassword: (current_password: string, new_password: string) =>
    webmailApi.put('/profile/password', { current_password, new_password }),
}

export const webmailSettings = {
  get:    () => webmailApi.get('/settings'),
  update: (data: object) => webmailApi.put('/settings', data),
}

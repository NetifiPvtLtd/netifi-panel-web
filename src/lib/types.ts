// Shared API response types — keeps TSX files free of `any` on list items.

export interface Server {
  id: string
  name: string
  hostname: string
  ip_address: string
  status: 'online' | 'offline'
  created_at: string
}

export interface Domain {
  id: string
  server_id: string
  domain_name: string
  php_version: string
  status: 'active' | 'suspended' | 'deleted'
  disk_quota_mb: number | null
  created_at: string
}

export interface DomainUser {
  id: string
  domain_id: string
  username: string
  email: string | null
  is_active: boolean
  can_manage_files: boolean
  can_manage_databases: boolean
  can_manage_dns: boolean
  can_manage_ssl: boolean
  can_manage_subdomains: boolean
  can_manage_cron: boolean
  can_manage_backups: boolean
  can_view_logs: boolean
  created_at: string
}

export interface AdminUser {
  id: string
  email: string
  username: string
  role: string
  is_active: boolean
  created_at: string
}

export interface Notification {
  id: string
  title: string
  body: string
  is_read: boolean
  created_at: string
}

export interface Database {
  id: string
  domain_id: string
  server_id: string
  db_name: string
  db_type: 'mysql' | 'postgresql'
  physical_name: string
  status: string
  size_mb: number | null
  created_by: string | null
  created_at: string
}

export interface Subdomain {
  id: string
  domain_id: string
  subdomain: string
  full_hostname: string
  web_mode: string
  php_version: string | null
  status: string
  created_at: string
}

export interface SSLCertificate {
  id: string
  domain_id: string
  fqdn: string
  status: 'pending' | 'valid' | 'expiring' | 'expired'
  expires_at: string | null
  issued_at: string | null
}

export interface CronJob {
  id: string
  domain_id: string
  schedule: string
  command: string
  is_enabled: boolean
  created_at: string
}

export interface DNSZone {
  id: string
  domain_id: string
  name: string
  created_at: string
}

export interface DNSRecord {
  id: string
  zone_id: string
  type: string
  name: string
  content: string
  ttl: number
  created_at: string
}

export interface MetricPoint {
  bucket: string
  cpu_percent: { Float64: number; Valid: boolean } | null
  ram_percent: { Float64: number; Valid: boolean } | null
  disk_percent: { Float64: number; Valid: boolean } | null
}

export interface BannedIP {
  id: string
  server_id: string
  ip_address: string
  jail: string
  reason: string | null
  banned_by: string | null
  created_at: string
}

// Axios error helper — narrows unknown catch values
export interface AxiosErrorLike {
  response?: { data?: { error?: string } }
  message?: string
}

export function apiErrorMessage(err: unknown, fallback = 'An error occurred'): string {
  const e = err as AxiosErrorLike
  return e?.response?.data?.error ?? e?.message ?? fallback
}

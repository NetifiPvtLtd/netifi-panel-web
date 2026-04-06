'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

// Root page: detect active session and redirect to the correct portal.
export default function RootPage() {
  const router = useRouter()

  useEffect(() => {
    const adminToken = localStorage.getItem('admin_token')
    const panelToken = localStorage.getItem('panel_token')
    if (adminToken) {
      router.replace('/admin')
    } else if (panelToken) {
      router.replace('/panel')
    } else {
      router.replace('/admin/login')
    }
  }, [router])

  return null
}

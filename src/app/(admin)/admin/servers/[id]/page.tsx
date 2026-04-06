import { redirect } from 'next/navigation'

export default function ServerRootPage({ params }: { params: { id: string } }) {
  redirect(`/admin/servers/${params.id}/overview`)
}

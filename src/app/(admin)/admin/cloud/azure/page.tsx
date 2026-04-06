'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminCloudAzure } from '@/lib/api'

export default function AzurePage() {
  const [resourceGroup, setResourceGroup] = useState('')
  const [creds, setCreds] = useState({ tenant_id: '', client_id: '', client_secret: '', subscription_id: '' })
  const [connected, setConnected] = useState(false)

  const { data: vms = [], isLoading } = useQuery({
    queryKey: ['azure-vms', resourceGroup],
    queryFn: () => adminCloudAzure.listVMs(resourceGroup).then(r => r.data ?? []),
    enabled: connected && !!resourceGroup,
  })

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Microsoft Azure</h1>
        <p className="text-sm text-gray-400 mt-1">Connect your Azure subscription to manage virtual machines</p>
      </div>

      {/* Credentials */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">Azure Credentials</h2>
        <div className="grid grid-cols-1 gap-4 max-w-lg">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Tenant ID</label>
            <input
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
              value={creds.tenant_id}
              onChange={e => setCreds(c => ({ ...c, tenant_id: e.target.value }))}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Client ID (App ID)</label>
            <input
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
              value={creds.client_id}
              onChange={e => setCreds(c => ({ ...c, client_id: e.target.value }))}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Client Secret</label>
            <input
              type="password"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
              value={creds.client_secret}
              onChange={e => setCreds(c => ({ ...c, client_secret: e.target.value }))}
              placeholder="••••••••••••••••••••••••"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Subscription ID</label>
            <input
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
              value={creds.subscription_id}
              onChange={e => setCreds(c => ({ ...c, subscription_id: e.target.value }))}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
          </div>
          <button
            onClick={() => setConnected(true)}
            disabled={!creds.tenant_id || !creds.client_id || !creds.client_secret || !creds.subscription_id}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            Save & Connect
          </button>
        </div>
      </div>

      {/* Virtual Machines */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">Virtual Machines</h2>
          <div className="ml-auto flex items-center gap-2">
            <label className="text-xs text-gray-400">Resource Group:</label>
            <input
              className="bg-gray-800 border border-gray-700 rounded-md px-2 py-1 text-xs text-white focus:outline-none"
              value={resourceGroup}
              onChange={e => setResourceGroup(e.target.value)}
              placeholder="my-resource-group"
            />
          </div>
        </div>

        {!connected ? (
          <div className="p-8 text-center text-gray-500">Connect your Azure account to view VMs.</div>
        ) : !resourceGroup ? (
          <div className="p-8 text-center text-gray-500">Enter a resource group name to list VMs.</div>
        ) : isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : vms.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No VMs found in resource group "{resourceGroup}".</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Name</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Size</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Location</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">OS</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Power State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {vms.map((vm: any) => (
                <tr key={vm.name} className="hover:bg-gray-800/50">
                  <td className="px-6 py-4 font-medium text-white">{vm.name}</td>
                  <td className="px-6 py-4 text-gray-300">{vm.size}</td>
                  <td className="px-6 py-4 text-gray-300">{vm.location}</td>
                  <td className="px-6 py-4 text-gray-300">{vm.os_type ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      vm.power_state === 'running' ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {vm.power_state ?? 'unknown'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

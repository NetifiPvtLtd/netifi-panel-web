'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminCloudGCP } from '@/lib/api'

export default function GCPPage() {
  const [zone, setZone] = useState('us-central1-a')
  const [serviceAccount, setServiceAccount] = useState('')
  const [connected, setConnected] = useState(false)

  const { data: instances = [], isLoading } = useQuery({
    queryKey: ['gcp-instances', zone],
    queryFn: () => adminCloudGCP.listInstances(zone).then(r => r.data ?? []),
    enabled: connected,
  })

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Google Cloud Platform</h1>
        <p className="text-sm text-gray-400 mt-1">Connect your GCP project to manage Compute Engine instances</p>
      </div>

      {/* Service Account */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">Service Account Credentials</h2>
        <div className="space-y-4 max-w-lg">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Service Account JSON</label>
            <textarea
              rows={8}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-brand-500 resize-none"
              value={serviceAccount}
              onChange={e => setServiceAccount(e.target.value)}
              placeholder={'{\n  "type": "service_account",\n  "project_id": "my-project",\n  ...\n}'}
            />
          </div>
          <button
            onClick={() => setConnected(true)}
            disabled={!serviceAccount}
            className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            Save & Connect
          </button>
        </div>
      </div>

      {/* Instances Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="flex items-center gap-4 px-6 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">Compute Engine Instances</h2>
          <div className="ml-auto flex items-center gap-2">
            <label className="text-xs text-gray-400">Zone:</label>
            <select
              className="bg-gray-800 border border-gray-700 rounded-md px-2 py-1 text-xs text-white focus:outline-none"
              value={zone}
              onChange={e => setZone(e.target.value)}
            >
              <option value="us-central1-a">us-central1-a</option>
              <option value="us-east1-b">us-east1-b</option>
              <option value="europe-west1-b">europe-west1-b</option>
              <option value="asia-east1-a">asia-east1-a</option>
            </select>
          </div>
        </div>

        {!connected ? (
          <div className="p-8 text-center text-gray-500">Connect your GCP account to view instances.</div>
        ) : isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : instances.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No instances found in zone {zone}.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Name</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Machine Type</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Zone</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">External IP</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {instances.map((i: any) => (
                <tr key={i.name} className="hover:bg-gray-800/50">
                  <td className="px-6 py-4 font-medium text-white">{i.name}</td>
                  <td className="px-6 py-4 text-gray-300">{i.machine_type}</td>
                  <td className="px-6 py-4 text-gray-300 text-xs">{i.zone}</td>
                  <td className="px-6 py-4 text-gray-300 font-mono text-xs">{i.external_ip ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      i.status === 'RUNNING' ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {i.status}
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

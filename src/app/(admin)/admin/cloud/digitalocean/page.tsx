'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminCloudDO } from '@/lib/api'

export default function DigitalOceanPage() {
  const qc = useQueryClient()
  const [tokenInput, setTokenInput] = useState('')
  const [showDropletModal, setShowDropletModal] = useState(false)
  const [dropletForm, setDropletForm] = useState({ name: '', region: 'nyc3', size: 's-1vcpu-1gb', image: 'ubuntu-22-04-x64' })

  const { data: credentials = [] } = useQuery({
    queryKey: ['do-credentials'],
    queryFn: () => adminCloudDO.listCredentials().then(r => r.data ?? []),
  })

  const { data: droplets = [], isLoading: dropletsLoading } = useQuery({
    queryKey: ['do-droplets'],
    queryFn: () => adminCloudDO.listDroplets().then(r => r.data ?? []),
  })

  const addCredMut = useMutation({
    mutationFn: () => adminCloudDO.createCredential({ api_token: tokenInput }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['do-credentials'] })
      setTokenInput('')
    },
  })

  const createDropletMut = useMutation({
    mutationFn: () => adminCloudDO.createDroplet(dropletForm),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['do-droplets'] })
      setShowDropletModal(false)
      setDropletForm({ name: '', region: 'nyc3', size: 's-1vcpu-1gb', image: 'ubuntu-22-04-x64' })
    },
  })

  const hasCredential = credentials.length > 0

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">DigitalOcean</h1>
        <p className="text-sm text-gray-400 mt-1">Manage DigitalOcean credentials and droplets</p>
      </div>

      {/* Credential Form */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">
          {hasCredential ? 'API Credential Configured' : 'Connect DigitalOcean Account'}
        </h2>
        {hasCredential ? (
          <div className="flex items-center gap-3">
            <span className="w-2 h-2 rounded-full bg-green-400"></span>
            <span className="text-sm text-gray-300">API token saved (last 4: •••• {credentials[0]?.token_suffix ?? '****'})</span>
          </div>
        ) : (
          <div className="flex gap-3">
            <input
              type="password"
              className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500 font-mono"
              value={tokenInput}
              onChange={e => setTokenInput(e.target.value)}
              placeholder="dop_v1_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            />
            <button
              onClick={() => addCredMut.mutate()}
              disabled={!tokenInput || addCredMut.isPending}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {addCredMut.isPending ? 'Saving…' : 'Save Token'}
            </button>
          </div>
        )}
      </div>

      {/* Droplets Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">Droplets</h2>
          <button
            onClick={() => setShowDropletModal(true)}
            disabled={!hasCredential}
            className="px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium rounded-lg transition-colors disabled:opacity-40"
          >
            + New Droplet
          </button>
        </div>

        {dropletsLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : droplets.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No droplets found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Name</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Region</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Size</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">IP</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {droplets.map((d: any) => (
                <tr key={d.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4 font-medium text-white">{d.name}</td>
                  <td className="px-6 py-4 text-gray-300">{d.region}</td>
                  <td className="px-6 py-4 text-gray-300">{d.size}</td>
                  <td className="px-6 py-4 text-gray-300 font-mono text-xs">{d.ip_address}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      d.status === 'active' ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showDropletModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-semibold text-white mb-4">New Droplet</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Name</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={dropletForm.name}
                  onChange={e => setDropletForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="my-server-01"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Region</label>
                  <select
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                    value={dropletForm.region}
                    onChange={e => setDropletForm(f => ({ ...f, region: e.target.value }))}
                  >
                    <option value="nyc3">New York 3</option>
                    <option value="sfo3">San Francisco 3</option>
                    <option value="ams3">Amsterdam 3</option>
                    <option value="sgp1">Singapore 1</option>
                    <option value="lon1">London 1</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Size</label>
                  <select
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                    value={dropletForm.size}
                    onChange={e => setDropletForm(f => ({ ...f, size: e.target.value }))}
                  >
                    <option value="s-1vcpu-1gb">1 vCPU / 1 GB</option>
                    <option value="s-2vcpu-2gb">2 vCPU / 2 GB</option>
                    <option value="s-4vcpu-8gb">4 vCPU / 8 GB</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Image</label>
                <select
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  value={dropletForm.image}
                  onChange={e => setDropletForm(f => ({ ...f, image: e.target.value }))}
                >
                  <option value="ubuntu-22-04-x64">Ubuntu 22.04 LTS</option>
                  <option value="debian-12-x64">Debian 12</option>
                  <option value="centos-9-stream-x64">CentOS Stream 9</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowDropletModal(false)}
                className="flex-1 px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => createDropletMut.mutate()}
                disabled={!dropletForm.name || createDropletMut.isPending}
                className="flex-1 px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {createDropletMut.isPending ? 'Creating…' : 'Create Droplet'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

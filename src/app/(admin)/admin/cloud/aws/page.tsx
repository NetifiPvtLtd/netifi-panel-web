'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminCloudAWS } from '@/lib/api'

export default function AWSPage() {
  const [credsSaved, setCredsSaved] = useState(false)
  const [creds, setCreds] = useState({ access_key: '', secret_key: '', region: 'us-east-1' })

  const { data: instances = [], isLoading: instancesLoading } = useQuery({
    queryKey: ['aws-instances'],
    queryFn: () => adminCloudAWS.listInstances().then(r => r.data ?? []),
    enabled: credsSaved,
  })

  const { data: buckets = [], isLoading: bucketsLoading } = useQuery({
    queryKey: ['aws-buckets'],
    queryFn: () => adminCloudAWS.listBuckets().then(r => r.data ?? []),
    enabled: credsSaved,
  })

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Amazon Web Services</h1>
        <p className="text-sm text-gray-400 mt-1">Connect your AWS account to manage EC2 instances and S3 buckets</p>
      </div>

      {/* Credentials Form */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
        <h2 className="text-sm font-semibold text-white mb-4">AWS Credentials</h2>
        <div className="grid grid-cols-1 gap-4 max-w-lg">
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Access Key ID</label>
            <input
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
              value={creds.access_key}
              onChange={e => setCreds(c => ({ ...c, access_key: e.target.value }))}
              placeholder="AKIAIOSFODNN7EXAMPLE"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Secret Access Key</label>
            <input
              type="password"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-brand-500"
              value={creds.secret_key}
              onChange={e => setCreds(c => ({ ...c, secret_key: e.target.value }))}
              placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1">Default Region</label>
            <select
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
              value={creds.region}
              onChange={e => setCreds(c => ({ ...c, region: e.target.value }))}
            >
              <option value="us-east-1">US East (N. Virginia)</option>
              <option value="us-west-2">US West (Oregon)</option>
              <option value="eu-west-1">Europe (Ireland)</option>
              <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
            </select>
          </div>
          <button
            onClick={() => setCredsSaved(true)}
            disabled={!creds.access_key || !creds.secret_key}
            className="w-full px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            Save & Connect
          </button>
        </div>
      </div>

      {/* EC2 Instances */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">EC2 Instances</h2>
        </div>
        {!credsSaved ? (
          <div className="p-8 text-center text-gray-500">Connect your AWS account to view instances.</div>
        ) : instancesLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : instances.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No instances found in {creds.region}.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Instance ID</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Name</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Type</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">IP</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {instances.map((i: any) => (
                <tr key={i.instance_id} className="hover:bg-gray-800/50">
                  <td className="px-6 py-4 font-mono text-xs text-gray-300">{i.instance_id}</td>
                  <td className="px-6 py-4 font-medium text-white">{i.name ?? '—'}</td>
                  <td className="px-6 py-4 text-gray-300">{i.instance_type}</td>
                  <td className="px-6 py-4 text-gray-300 font-mono text-xs">{i.public_ip ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                      i.state === 'running' ? 'bg-green-900/50 text-green-400' : 'bg-gray-800 text-gray-400'
                    }`}>
                      {i.state}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* S3 Buckets */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">S3 Buckets</h2>
        </div>
        {!credsSaved ? (
          <div className="p-8 text-center text-gray-500">Connect your AWS account to view buckets.</div>
        ) : bucketsLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : buckets.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No S3 buckets found.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Bucket Name</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Region</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {buckets.map((b: any) => (
                <tr key={b.name} className="hover:bg-gray-800/50">
                  <td className="px-6 py-4 font-medium text-white font-mono text-xs">{b.name}</td>
                  <td className="px-6 py-4 text-gray-300">{b.region ?? '—'}</td>
                  <td className="px-6 py-4 text-gray-400 text-xs">{b.created_at ? new Date(b.created_at).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

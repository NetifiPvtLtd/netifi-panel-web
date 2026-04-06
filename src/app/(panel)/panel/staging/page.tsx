'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { panelStaging } from '@/lib/api'

export default function StagingPage() {
  const qc = useQueryClient()
  const [stagingDomain, setStagingDomain] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const { data: staging, isLoading } = useQuery({
    queryKey: ['panel-staging'],
    queryFn: () => panelStaging.get().then(r => r.data),
  })

  const createMut = useMutation({
    mutationFn: () => panelStaging.create(stagingDomain),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['panel-staging'] })
      setShowCreate(false)
      setStagingDomain('')
    },
  })

  const syncMut = useMutation({
    mutationFn: () => panelStaging.sync(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-staging'] }),
  })

  const deleteMut = useMutation({
    mutationFn: () => panelStaging.delete(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['panel-staging'] }),
  })

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Staging Environment</h1>
        <p className="text-sm text-gray-400 mt-1">Test changes on a clone of your production site before deploying</p>
      </div>

      {isLoading ? (
        <div className="text-gray-500">Loading…</div>
      ) : staging?.staging_domain ? (
        <div className="max-w-lg bg-gray-900 border border-gray-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="font-semibold text-white">{staging.staging_domain}</div>
              <div className="text-xs text-gray-400 mt-1">
                Cloned from production
                {staging.last_synced_at && ` · Last synced ${new Date(staging.last_synced_at).toLocaleString()}`}
              </div>
            </div>
            <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
              staging.status === 'active'
                ? 'bg-green-900/50 text-green-400'
                : 'bg-yellow-900/50 text-yellow-400'
            }`}>
              {staging.status ?? 'active'}
            </span>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => syncMut.mutate()}
              disabled={syncMut.isPending}
              className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {syncMut.isPending ? 'Syncing…' : 'Sync from Production'}
            </button>
            <button
              onClick={() => {
                if (confirm('Delete the staging environment? This cannot be undone.')) {
                  deleteMut.mutate()
                }
              }}
              disabled={deleteMut.isPending}
              className="px-4 py-2 text-red-400 border border-red-900 hover:bg-red-900/30 text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
            >
              {deleteMut.isPending ? 'Deleting…' : 'Delete Staging'}
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-lg">
          {!showCreate ? (
            <div className="bg-gray-900 border border-gray-800 border-dashed rounded-xl p-12 text-center">
              <div className="text-4xl mb-4">🔬</div>
              <h2 className="text-lg font-semibold text-white mb-2">No staging environment</h2>
              <p className="text-sm text-gray-400 mb-6">
                Create a staging environment to safely test changes before pushing to production.
              </p>
              <button
                onClick={() => setShowCreate(true)}
                className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Create Staging Environment
              </button>
            </div>
          ) : (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-white mb-4">Create Staging Environment</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Staging Subdomain</label>
                  <input
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                    value={stagingDomain}
                    onChange={e => setStagingDomain(e.target.value)}
                    placeholder="staging.example.com"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setShowCreate(false)}
                  className="flex-1 px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => createMut.mutate()}
                  disabled={!stagingDomain || createMut.isPending}
                  className="flex-1 px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-50"
                >
                  {createMut.isPending ? 'Creating…' : 'Create'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

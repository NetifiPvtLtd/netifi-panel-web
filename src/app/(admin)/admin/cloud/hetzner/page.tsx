'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminCloudHetzner } from '@/lib/api'

interface HetznerProject {
  id: string
  project_id: string
  label: string
  created_at: string
}

interface HetznerServer {
  id: number
  name: string
  status: string
  public_net: { ipv4: { ip: string }; ipv6: { ip: string } }
  server_type: { name: string; cores: number; memory: number; disk: number }
  location: { name: string; city: string; country: string }
  image: { name: string } | null
  created: string
}

interface ServerType {
  id: number
  name: string
  description: string
  cores: number
  memory: number
  disk: number
}

interface Location {
  id: number
  name: string
  description: string
  country: string
  city: string
}

interface HetznerImage {
  id: number
  name: string
  description: string
  os_flavor: string
}

interface HetznerSnapshot {
  id: number
  description: string
  created: string
  image_size: number
}

const STATUS_COLORS: Record<string, string> = {
  running:     'bg-green-100 text-green-700',
  off:         'bg-gray-100 text-gray-500',
  initializing:'bg-blue-100 text-blue-700',
  starting:    'bg-yellow-100 text-yellow-700',
  stopping:    'bg-orange-100 text-orange-700',
  rebuilding:  'bg-purple-100 text-purple-700',
  migrating:   'bg-indigo-100 text-indigo-700',
}

export default function HetznerPage() {
  const qc = useQueryClient()

  // Project selection
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [showAddProject, setShowAddProject] = useState(false)
  const [newProjectId, setNewProjectId] = useState('')
  const [newToken, setNewToken] = useState('')
  const [newLabel, setNewLabel] = useState('')

  // Create server modal
  const [showCreate, setShowCreate] = useState(false)
  const [createName, setCreateName] = useState('')
  const [createType, setCreateType] = useState('')
  const [createImage, setCreateImage] = useState('')
  const [createLocation, setCreateLocation] = useState('')

  // Snapshot modal
  const [snapServer, setSnapServer] = useState<number | null>(null)
  const [snapDesc, setSnapDesc] = useState('')

  // Confirm delete
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [confirmDeleteSnap, setConfirmDeleteSnap] = useState<number | null>(null)

  const { data: projects = [] } = useQuery<HetznerProject[]>({
    queryKey: ['hetzner-projects'],
    queryFn: () => adminCloudHetzner.listProjects().then(r => r.data),
  })

  const pid = selectedProject || projects[0]?.project_id || ''

  const { data: servers = [], isLoading: serversLoading } = useQuery<HetznerServer[]>({
    queryKey: ['hetzner-servers', pid],
    queryFn: () => adminCloudHetzner.listServers(pid).then(r => r.data),
    enabled: !!pid,
  })

  const { data: serverTypes = [] } = useQuery<ServerType[]>({
    queryKey: ['hetzner-server-types', pid],
    queryFn: () => adminCloudHetzner.listServerTypes(pid).then(r => r.data),
    enabled: !!pid && showCreate,
  })

  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ['hetzner-locations', pid],
    queryFn: () => adminCloudHetzner.listLocations(pid).then(r => r.data),
    enabled: !!pid && showCreate,
  })

  const { data: images = [] } = useQuery<HetznerImage[]>({
    queryKey: ['hetzner-images', pid],
    queryFn: () => adminCloudHetzner.listImages(pid).then(r => r.data),
    enabled: !!pid && showCreate,
  })

  const { data: snapshots = [] } = useQuery<HetznerSnapshot[]>({
    queryKey: ['hetzner-snapshots', pid],
    queryFn: () => adminCloudHetzner.listSnapshots(pid).then(r => r.data),
    enabled: !!pid,
  })

  const addProjectMut = useMutation({
    mutationFn: () => adminCloudHetzner.saveCredentials(newProjectId, newToken, newLabel),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hetzner-projects'] })
      setShowAddProject(false)
      setNewProjectId('')
      setNewToken('')
      setNewLabel('')
      setSelectedProject(newProjectId)
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Failed to save credentials'),
  })

  const createServerMut = useMutation({
    mutationFn: () => adminCloudHetzner.createServer(pid, {
      name: createName,
      server_type: createType,
      image: createImage,
      location: createLocation,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['hetzner-servers', pid] })
      setShowCreate(false)
      setCreateName('')
      setCreateType('')
      setCreateImage('')
      setCreateLocation('')
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Create server failed'),
  })

  const deleteServerMut = useMutation({
    mutationFn: (id: number) => adminCloudHetzner.deleteServer(pid, id),
    onSuccess: () => {
      setConfirmDelete(null)
      qc.invalidateQueries({ queryKey: ['hetzner-servers', pid] })
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Delete failed'),
  })

  const snapshotMut = useMutation({
    mutationFn: () => adminCloudHetzner.createSnapshot(pid, snapServer!, snapDesc),
    onSuccess: () => {
      setSnapServer(null)
      setSnapDesc('')
      qc.invalidateQueries({ queryKey: ['hetzner-snapshots', pid] })
    },
    onError: (e: { response?: { data?: { error?: string } } }) =>
      alert(e.response?.data?.error ?? 'Snapshot failed'),
  })

  const deleteSnapMut = useMutation({
    mutationFn: (id: number) => adminCloudHetzner.deleteSnapshot(pid, id),
    onSuccess: () => {
      setConfirmDeleteSnap(null)
      qc.invalidateQueries({ queryKey: ['hetzner-snapshots', pid] })
    },
  })

  return (
    <div className="p-8 max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Hetzner Cloud</h1>
        <button
          onClick={() => setShowAddProject(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
        >
          + Add Project
        </button>
      </div>

      {/* Project selector */}
      {projects.length > 0 && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium">Project:</label>
          <select
            value={pid}
            onChange={e => setSelectedProject(e.target.value)}
            className="border rounded px-3 py-1.5 text-sm"
          >
            {projects.map(p => (
              <option key={p.id} value={p.project_id}>{p.label || p.project_id}</option>
            ))}
          </select>
        </div>
      )}

      {!pid && (
        <div className="p-6 border-2 border-dashed rounded-lg text-center text-sm text-gray-500">
          No Hetzner projects configured. Add a project to get started.
        </div>
      )}

      {pid && (
        <>
          {/* Servers */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Servers</h2>
              <button
                onClick={() => setShowCreate(true)}
                className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700"
              >
                + New Server
              </button>
            </div>

            {serversLoading ? (
              <div className="text-sm text-gray-400">Loading servers…</div>
            ) : servers.length === 0 ? (
              <div className="text-sm text-gray-400">No servers in this project.</div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium">Name</th>
                      <th className="text-left px-4 py-2 font-medium">Status</th>
                      <th className="text-left px-4 py-2 font-medium">Type</th>
                      <th className="text-left px-4 py-2 font-medium">IP</th>
                      <th className="text-left px-4 py-2 font-medium">Location</th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {servers.map(srv => (
                      <tr key={srv.id} className="border-t">
                        <td className="px-4 py-2 font-mono">{srv.name}</td>
                        <td className="px-4 py-2">
                          <span className={`px-2 py-0.5 text-xs rounded font-medium ${STATUS_COLORS[srv.status] ?? 'bg-gray-100 text-gray-500'}`}>
                            {srv.status}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-xs text-gray-500">
                          {srv.server_type.name} ({srv.server_type.cores}C/{srv.server_type.memory}GB)
                        </td>
                        <td className="px-4 py-2 font-mono text-xs">{srv.public_net.ipv4.ip}</td>
                        <td className="px-4 py-2 text-xs">{srv.location.city}, {srv.location.country}</td>
                        <td className="px-4 py-2">
                          <div className="flex gap-2 justify-end">
                            <button
                              onClick={() => { setSnapServer(srv.id); setSnapDesc('') }}
                              className="text-xs px-2 py-1 border rounded hover:bg-gray-50"
                            >
                              Snapshot
                            </button>
                            <button
                              onClick={() => setConfirmDelete(srv.id)}
                              className="text-xs px-2 py-1 border border-red-200 text-red-600 rounded hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Snapshots */}
          {snapshots.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Snapshots</h2>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-800">
                    <tr>
                      <th className="text-left px-4 py-2 font-medium">Description</th>
                      <th className="text-left px-4 py-2 font-medium">Created</th>
                      <th className="text-left px-4 py-2 font-medium">Size</th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshots.map(snap => (
                      <tr key={snap.id} className="border-t">
                        <td className="px-4 py-2">{snap.description || `Snapshot #${snap.id}`}</td>
                        <td className="px-4 py-2 text-xs text-gray-500">
                          {new Date(snap.created).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-2 text-xs">{snap.image_size?.toFixed(1)} GB</td>
                        <td className="px-4 py-2 text-right">
                          <button
                            onClick={() => setConfirmDeleteSnap(snap.id)}
                            className="text-xs px-2 py-1 border border-red-200 text-red-600 rounded hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add project modal */}
      {showAddProject && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Add Hetzner Project</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Project ID / Name</label>
                <input
                  type="text"
                  value={newProjectId}
                  onChange={e => setNewProjectId(e.target.value)}
                  placeholder="my-project"
                  className="w-full border rounded px-3 py-1.5 text-sm"
                />
                <p className="text-xs text-gray-400 mt-1">A unique identifier for this project (e.g. &quot;production&quot;).</p>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Label</label>
                <input
                  type="text"
                  value={newLabel}
                  onChange={e => setNewLabel(e.target.value)}
                  placeholder="Production"
                  className="w-full border rounded px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Hetzner API Token</label>
                <input
                  type="password"
                  value={newToken}
                  onChange={e => setNewToken(e.target.value)}
                  placeholder="htz_…"
                  className="w-full border rounded px-3 py-1.5 text-sm font-mono"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Read+Write token from Hetzner Cloud Console → Security → API Tokens.
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                disabled={!newProjectId || !newToken || addProjectMut.isPending}
                onClick={() => addProjectMut.mutate()}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {addProjectMut.isPending ? 'Saving…' : 'Save'}
              </button>
              <button onClick={() => setShowAddProject(false)} className="px-4 py-2 border rounded text-sm">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create server modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Create Hetzner Server</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1">Server Name</label>
                <input
                  type="text"
                  value={createName}
                  onChange={e => setCreateName(e.target.value)}
                  placeholder="web-server-01"
                  className="w-full border rounded px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Server Type</label>
                <select
                  value={createType}
                  onChange={e => setCreateType(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm"
                >
                  <option value="">Select…</option>
                  {serverTypes.map(t => (
                    <option key={t.id} value={t.name}>
                      {t.name} — {t.cores}C / {t.memory}GB RAM / {t.disk}GB
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Image</label>
                <select
                  value={createImage}
                  onChange={e => setCreateImage(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm"
                >
                  <option value="">Select…</option>
                  {images.map(img => (
                    <option key={img.id} value={img.name}>{img.description}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Location</label>
                <select
                  value={createLocation}
                  onChange={e => setCreateLocation(e.target.value)}
                  className="w-full border rounded px-3 py-1.5 text-sm"
                >
                  <option value="">Select…</option>
                  {locations.map(l => (
                    <option key={l.id} value={l.name}>{l.description} ({l.city}, {l.country})</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                disabled={!createName || !createType || !createImage || !createLocation || createServerMut.isPending}
                onClick={() => createServerMut.mutate()}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700 disabled:opacity-50"
              >
                {createServerMut.isPending ? 'Creating…' : 'Create Server'}
              </button>
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded text-sm">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Snapshot modal */}
      {snapServer !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-semibold">Create Snapshot</h2>
            <div>
              <label className="block text-xs font-medium mb-1">Description</label>
              <input
                type="text"
                value={snapDesc}
                onChange={e => setSnapDesc(e.target.value)}
                placeholder="Before migration"
                className="w-full border rounded px-3 py-1.5 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                disabled={snapshotMut.isPending}
                onClick={() => snapshotMut.mutate()}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {snapshotMut.isPending ? 'Creating…' : 'Create Snapshot'}
              </button>
              <button onClick={() => setSnapServer(null)} className="px-4 py-2 border rounded text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete server */}
      {confirmDelete !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-semibold">Delete Server?</h2>
            <p className="text-sm text-gray-500">
              This permanently deletes the server and all its data from Hetzner. This cannot be undone.
            </p>
            <div className="flex gap-2">
              <button
                disabled={deleteServerMut.isPending}
                onClick={() => deleteServerMut.mutate(confirmDelete)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50"
              >
                {deleteServerMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 border rounded text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm delete snapshot */}
      {confirmDeleteSnap !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-6 w-full max-w-sm space-y-4">
            <h2 className="text-lg font-semibold">Delete Snapshot?</h2>
            <p className="text-sm text-gray-500">This snapshot will be permanently deleted.</p>
            <div className="flex gap-2">
              <button
                disabled={deleteSnapMut.isPending}
                onClick={() => deleteSnapMut.mutate(confirmDeleteSnap)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50"
              >
                {deleteSnapMut.isPending ? 'Deleting…' : 'Delete'}
              </button>
              <button onClick={() => setConfirmDeleteSnap(null)} className="px-4 py-2 border rounded text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

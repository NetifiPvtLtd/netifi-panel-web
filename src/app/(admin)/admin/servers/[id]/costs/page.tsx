'use client'
import { useState } from 'react'
import { useParams } from 'next/navigation'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { adminServerCosts } from '@/lib/api'

export default function ServerCostsPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ description: '', amount_usd: '', month: '' })

  const { data: costs = [], isLoading } = useQuery({
    queryKey: ['server-costs', id],
    queryFn: () => adminServerCosts.list(id).then(r => r.data ?? []),
  })

  const addMut = useMutation({
    mutationFn: () => adminServerCosts.add(id, {
      description: form.description,
      amount_usd: Number(form.amount_usd),
      month: form.month,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['server-costs', id] })
      setShowModal(false)
      setForm({ description: '', amount_usd: '', month: '' })
    },
  })

  const total = costs.reduce((sum: number, c: any) => sum + (c.amount_usd ?? 0), 0)

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Server Costs</h1>
          <p className="text-sm text-gray-400 mt-1">Track monthly infrastructure expenses for this server</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg transition-colors"
        >
          + Add Cost Entry
        </button>
      </div>

      {costs.length > 0 && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 mb-6 inline-flex items-center gap-3">
          <span className="text-sm text-gray-400">Total recorded:</span>
          <span className="text-lg font-bold text-white">${total.toFixed(2)}</span>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading…</div>
        ) : costs.length === 0 ? (
          <div className="p-12 text-center text-gray-500">No cost entries yet.</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800">
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Month</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Description</th>
                <th className="text-right px-6 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Amount (USD)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {costs.map((c: any) => (
                <tr key={c.id} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-6 py-4 text-gray-300">{c.month}</td>
                  <td className="px-6 py-4 font-medium text-white">{c.description}</td>
                  <td className="px-6 py-4 text-right text-gray-300 font-mono">${(c.amount_usd ?? 0).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-semibold text-white mb-4">Add Cost Entry</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Month (YYYY-MM)</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.month}
                  onChange={e => setForm(f => ({ ...f, month: e.target.value }))}
                  placeholder="2026-04"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
                <input
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Monthly VPS fee"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Amount (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  value={form.amount_usd}
                  onChange={e => setForm(f => ({ ...f, amount_usd: e.target.value }))}
                  placeholder="49.99"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 text-sm text-gray-400 border border-gray-700 rounded-lg hover:bg-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => addMut.mutate()}
                disabled={!form.description || !form.amount_usd || addMut.isPending}
                className="flex-1 px-4 py-2 text-sm bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {addMut.isPending ? 'Saving…' : 'Save Entry'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

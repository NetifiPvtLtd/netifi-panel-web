'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { terminalWsUrl } from '@/lib/api'

type WsMsg = { type: 'output' | 'exit'; data?: string; code?: number }

export default function TerminalPage() {
  const { id: serverId } = useParams<{ id: string }>()
  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const [lines, setLines] = useState<string[]>(['Connecting…'])
  const [connected, setConnected] = useState(false)
  const [inputVal, setInputVal] = useState('')
  const historyRef = useRef<string[]>([])
  const histIdxRef = useRef(0)

  const appendOutput = useCallback((text: string) => {
    setLines(prev => [...prev, text])
    setTimeout(() => {
      if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight
    }, 10)
  }, [])

  useEffect(() => {
    const url = terminalWsUrl(serverId)
    const ws = new WebSocket(url)
    wsRef.current = ws
    ws.binaryType = 'arraybuffer'

    ws.onopen = () => {
      setConnected(true)
      setLines(['Connected. Type commands below.'])
      // Send initial resize
      ws.send(JSON.stringify({ type: 'resize', cols: 120, rows: 40 }))
      inputRef.current?.focus()
    }

    ws.onmessage = (ev) => {
      try {
        const msg: WsMsg = JSON.parse(ev.data as string)
        if (msg.type === 'output' && msg.data) {
          const decoded = atob(msg.data)
          appendOutput(decoded)
        } else if (msg.type === 'exit') {
          appendOutput(`\n[Process exited with code ${msg.code ?? 0}]`)
          setConnected(false)
        }
      } catch { /* binary frame */ }
    }

    ws.onclose = () => {
      setConnected(false)
      appendOutput('\n[Connection closed]')
    }

    ws.onerror = () => {
      appendOutput('\n[WebSocket error — check agent connectivity]')
    }

    return () => ws.close()
  }, [serverId])

  function sendInput(cmd: string) {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return
    wsRef.current.send(JSON.stringify({ type: 'input', data: btoa(cmd + '\n') }))
    historyRef.current.unshift(cmd)
    histIdxRef.current = 0
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      const cmd = inputVal.trim()
      if (cmd) sendInput(cmd)
      setInputVal('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const hist = historyRef.current
      if (histIdxRef.current < hist.length) {
        setInputVal(hist[histIdxRef.current++])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      histIdxRef.current = Math.max(0, histIdxRef.current - 1)
      setInputVal(historyRef.current[histIdxRef.current] ?? '')
    }
  }

  return (
    <div className="flex flex-col h-full p-4" style={{ fontFamily: 'monospace' }}>
      <div className="flex items-center gap-3 mb-3">
        <h2 className="text-sm font-semibold text-white">Terminal</h2>
        <span className={`text-xs px-2 py-0.5 rounded-full ${connected ? 'bg-emerald-950 text-emerald-400' : 'bg-gray-800 text-gray-500'}`}>
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      {/* Output area */}
      <div
        ref={outputRef}
        className="flex-1 bg-gray-950 border border-gray-800 rounded-lg p-4 overflow-y-auto text-xs text-green-300 leading-relaxed"
        style={{ minHeight: '400px', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
      >
        {lines.join('')}
      </div>

      {/* Input */}
      <div className="flex items-center mt-2 bg-gray-950 border border-gray-800 rounded-lg px-3 py-2 gap-2">
        <span className="text-green-400 text-xs select-none">$</span>
        <input
          ref={inputRef}
          type="text"
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={handleKey}
          disabled={!connected}
          placeholder={connected ? 'Type a command…' : 'Not connected'}
          className="flex-1 bg-transparent text-xs text-white outline-none placeholder-gray-600"
          autoComplete="off"
          spellCheck={false}
        />
      </div>
      <p className="text-[10px] text-gray-700 mt-1.5">↑↓ history · Enter to send · Real bash PTY session via WebSocket</p>
    </div>
  )
}

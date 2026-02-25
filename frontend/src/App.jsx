import { useState, useEffect, useRef } from 'react'
import './App.css'

const API_URL = import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin

function App() {
  const [ip, setIp] = useState('0.0.0.0')
  const [port, setPort] = useState('5212')
  const [connected, setConnected] = useState(false)
  const [serverConnected, setServerConnected] = useState(false)
  const [messages, setMessages] = useState([])
  const [error, setError] = useState('')
  const messagesEndRef = useRef(null)
  const eventSourceRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    const es = new EventSource(`${API_URL}/api/events`)

    es.onopen = () => {
      setServerConnected(true)
      setError('')
    }

    es.onerror = () => {
      setServerConnected(false)
      setConnected(false)
      es.close()
    }

    es.addEventListener('udp_connected', (e) => {
      const data = JSON.parse(e.data)
      setConnected(true)
      setError('')
      setMessages((prev) => [
        ...prev,
        {
          type: 'system',
          text: `UDP 리스너 시작됨 (${data.ip}:${data.port})`,
          time: new Date(),
        },
      ])
    })

    es.addEventListener('udp_data', (e) => {
      const data = JSON.parse(e.data || '{}')
      const payload = String(data.payload ?? data.data ?? '')
      const raw = String(data.raw ?? '')
      const displayText = payload || raw || '(빈 데이터)'
      setMessages((prev) => [
        ...prev,
        {
          type: 'data',
          text: displayText,
          addr: data.addr,
          raw: raw,
          time: new Date(),
        },
      ])
    })

    es.addEventListener('udp_error', (e) => {
      const data = JSON.parse(e.data)
      setError(data.message)
      setConnected(false)
    })

    es.addEventListener('udp_disconnected', () => {
      setConnected(false)
      setMessages((prev) => [
        ...prev,
        { type: 'system', text: 'UDP 리스너 종료됨', time: new Date() },
      ])
    })

    eventSourceRef.current = es
    return () => {
      es.close()
    }
  }, [])

  const handleConnect = async () => {
    setError('')
    setMessages([])
    try {
      const res = await fetch(`${API_URL}/api/start_udp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ip, port: parseInt(port, 10) }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || '연결 실패')
      }
    } catch (err) {
      setError('서버에 연결할 수 없습니다.')
    }
  }

  const handleDisconnect = async () => {
    try {
      await fetch(`${API_URL}/api/stop_udp`, { method: 'POST' })
    } catch {
      // ignore
    }
  }

  const handleClear = () => {
    setMessages([])
  }

  const formatTime = (date) => {
    const s = date.toLocaleTimeString('ko-KR', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
    const ms = String(date.getMilliseconds()).padStart(3, '0')
    return `${s}.${ms}`
  }

  return (
    <div className="app">
      <header className="header">
        <div className="logo">
          <span className="logo-icon">◉</span>
          <h1>PLC UDP Monitor</h1>
        </div>
        <div className={`status-badge ${serverConnected ? 'online' : 'offline'}`}>
          {serverConnected ? '서버 연결됨' : '서버 연결 끊김'}
        </div>
      </header>

      <main className="main">
        <section className="control-panel">
          <div className="control-row">
            <div className="field-group">
              <label htmlFor="ip">바인딩 IP</label>
              <input
                id="ip"
                type="text"
                value={ip}
                onChange={(e) => setIp(e.target.value)}
                placeholder="0.0.0.0"
                disabled={connected}
              />
              <span className="field-hint">이 PC의 IP 또는 0.0.0.0 (PLC IP 아님)</span>
            </div>
            <div className="field-group">
              <label htmlFor="port">포트</label>
              <input
                id="port"
                type="number"
                value={port}
                onChange={(e) => setPort(e.target.value)}
                placeholder="5212"
                min="1"
                max="65535"
                disabled={connected}
              />
            </div>
          </div>
          <div className="button-row">
            <button
              className="btn btn-primary"
              onClick={handleConnect}
              disabled={connected}
            >
              UDP 연결
            </button>
            <button
              className="btn btn-danger"
              onClick={handleDisconnect}
              disabled={!connected}
            >
              연결 중지
            </button>
            <button className="btn btn-secondary" onClick={handleClear}>
              로그 지우기
            </button>
          </div>
          {error && <p className="error-message">{error}</p>}
        </section>

        <section className="output-panel">
          <div className="panel-header">
            <h2>수신 데이터</h2>
            <span className="count">{messages.filter((m) => m.type === 'data').length}개 수신</span>
          </div>
          <div className="messages-box">
            {messages.length === 0 ? (
              <div className="empty-state">
                <p>UDP 연결 후 수신된 데이터가 여기에 표시됩니다.</p>
                <p className="hint">PLC에서 설정한 IP:Port로 데이터를 전송해보세요.</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`message-item ${msg.type}`}>
                  <span className="msg-time">{formatTime(msg.time)}</span>
                  {msg.type === 'data' && msg.addr && (
                    <span className="msg-addr">[{msg.addr}]</span>
                  )}
                  <span className="msg-text">{msg.text ?? '(데이터 없음)'}</span>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </section>
      </main>
    </div>
  )
}

export default App

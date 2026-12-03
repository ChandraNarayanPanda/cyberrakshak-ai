import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { WELCOME, getReply, type BotLink, type BotReply } from '../chatbot/knowledge'

type Msg = { id: number; from: 'bot' | 'user'; text: string; links?: BotLink[]; chips?: string[] }

const AVATAR = '/images/rakshak-avatar-full.webp'

function renderText(text: string) {
  return text.split('\n').map((line, i) => {
    if (line === '') return <div key={i} className="h-1.5" />
    return (
      <p key={i}>
        {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={j} className="text-white">{part.slice(2, -2)}</strong>
          ) : (
            part
          ),
        )}
      </p>
    )
  })
}

export default function ChatBot() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [teaser, setTeaser] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const idRef = useRef(0)
  const endRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)

  // Close the chat and put keyboard focus back on the round button.
  function closeChat() {
    setOpen(false)
    window.setTimeout(() => launcherRef.current?.focus(), 0)
  }

  // Greeting bubble: shown once per visit
  useEffect(() => {
    let seen = false
    try { seen = sessionStorage.getItem('cr_chat_teaser') === '1' } catch { /* ignore */ }
    if (seen) return
    const show = window.setTimeout(() => {
      setTeaser(true)
      try { sessionStorage.setItem('cr_chat_teaser', '1') } catch { /* ignore */ }
    }, 3500)
    const hide = window.setTimeout(() => setTeaser(false), 13000)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [])

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages, typing, open])

  function addMessage(from: Msg['from'], payload: string | BotReply) {
    const base = typeof payload === 'string' ? { text: payload } : payload
    setMessages((prev) => [...prev, { id: ++idRef.current, from, ...base }])
  }

  function openChat() {
    setOpen(true)
    setTeaser(false)
    if (messages.length === 0) addMessage('bot', WELCOME)
    window.setTimeout(() => inputRef.current?.focus(), 50)
  }

  function send(raw: string) {
    const text = raw.trim().slice(0, 600)
    if (!text || typing) return
    addMessage('user', text)
    setInput('')
    setTyping(true)
    const reply = getReply(text)
    window.setTimeout(() => {
      addMessage('bot', reply)
      setTyping(false)
    }, 500 + Math.min(text.length * 6, 400))
  }

  function followLink(link: BotLink) {
    if (link.to) {
      navigate(link.to)
      if (window.innerWidth < 640) setOpen(false)
    }
  }

  const lastBotId = [...messages].reverse().find((m) => m.from === 'bot')?.id

  return (
    <>
      {/* Floating avatar button */}
      <div className={`fixed bottom-4 right-4 z-50 ${open ? 'hidden sm:block' : ''}`}>
        {teaser && !open && (
          <div className="pop-in absolute bottom-[4.25rem] right-0 w-56 sm:bottom-[5.5rem] rounded-2xl rounded-br-sm border border-cyan-glow/30 bg-navy-900/95 p-3 text-sm shadow-xl backdrop-blur">
            <button type="button" onClick={() => setTeaser(false)} aria-label="Dismiss greeting" className="absolute right-2 top-1 text-slate-500 hover:text-white">✕</button>
            <span className="wave mr-1" aria-hidden="true">👋</span>
            Hi! I'm <strong>Rakshak</strong>. Need help using CyberRakshak AI?
          </div>
        )}
        <div className="chat-bob">
          <button
            type="button"
            ref={launcherRef}
            onClick={() => (open ? closeChat() : openChat())}
            aria-label={open ? 'Close chat with Rakshak' : 'Open chat with Rakshak, the CyberRakshak AI guide'}
            aria-expanded={open}
            className="group relative block h-14 w-14 rounded-full transition-transform hover:scale-105 sm:h-20 sm:w-20"
          >
            <span className="chat-ring absolute -inset-1 rounded-full" aria-hidden="true" />
            <img src={AVATAR} width={80} height={80} alt="" className="relative h-14 w-14 rounded-full border-2 border-navy-950 object-cover sm:h-20 sm:w-20" />
            <span className="absolute bottom-0.5 right-0.5 flex h-3.5 w-3.5" aria-hidden="true">
              <span className="pulse-dot absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
              <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-navy-950 bg-emerald-400" />
            </span>
          </button>
        </div>
      </div>

      {/* Chat window */}
      {open && (
        <div
          role="dialog"
          aria-label="Chat with Rakshak"
          onKeyDown={(e) => e.key === 'Escape' && closeChat()}
          className="pop-in fixed bottom-4 right-4 z-50 flex h-[34rem] max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-white/15 bg-navy-900/95 shadow-2xl shadow-black/60 backdrop-blur sm:bottom-28"
        >
          <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-electric/25 to-cyan-glow/10 px-4 py-3">
            <img src={AVATAR} width={48} height={48} alt="" className="h-12 w-12 rounded-full border border-cyan-glow/60 object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">Rakshak</p>
              <p className="flex items-center gap-1.5 text-xs text-slate-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" /> Online · your CyberRakshak AI guide
              </p>
            </div>
            <button type="button" onClick={() => { setMessages([]); addMessage('bot', WELCOME) }} className="rounded px-2 py-1 text-xs text-slate-400 hover:text-white" aria-label="Start a new chat">
              Reset
            </button>
            <button type="button" onClick={closeChat} className="rounded px-2 py-1 text-slate-300 hover:text-white" aria-label="Close chat">
              ✕
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            <img src={AVATAR} width={176} height={176} alt="Rakshak, the CyberRakshak AI guide" className="mx-auto mb-1 h-28 w-28 rounded-2xl sm:h-44 sm:w-44 border border-cyan-glow/30 object-cover shadow-lg shadow-electric/30" />
            {messages.map((m) => (
              <div key={m.id} className={`pop-in flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] space-y-1.5 rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.from === 'user'
                    ? 'rounded-br-sm bg-electric text-white'
                    : 'rounded-bl-sm border border-white/10 bg-navy-800/80 text-slate-200'
                }`}>
                  {renderText(m.text)}
                  {m.links && m.links.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1.5">
                      {m.links.map((l) =>
                        l.href ? (
                          <a key={l.label} href={l.href} target={l.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="rounded-full border border-cyan-glow/50 px-3 py-1 text-xs text-cyan-glow hover:bg-cyan-glow/10">
                            {l.label}
                          </a>
                        ) : (
                          <button key={l.label} type="button" onClick={() => followLink(l)} className="rounded-full border border-cyan-glow/50 px-3 py-1 text-xs text-cyan-glow hover:bg-cyan-glow/10">
                            {l.label}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                  {m.id === lastBotId && !typing && m.chips && m.chips.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {m.chips.map((c) => (
                        <button key={c} type="button" onClick={() => send(c)} className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-200 hover:bg-electric/40">
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start" role="status" aria-label="Rakshak is typing">
                <div className="flex gap-1 rounded-2xl rounded-bl-sm border border-white/10 bg-navy-800/80 px-4 py-3">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="typing-dot h-2 w-2 rounded-full bg-cyan-glow" style={{ animationDelay: `${i * 0.18}s` }} />
                  ))}
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="border-t border-white/10 p-3">
            <div className="flex gap-2">
              <label htmlFor="chat-input" className="sr-only">Type your question</label>
              <input
                id="chat-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={600}
                placeholder="Ask about the app or scam safety…"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-full border border-slate-700 bg-navy-950 px-4 py-2 text-sm focus:border-cyan-400 focus:outline-none"
              />
              <button type="submit" disabled={!input.trim() || typing} className="rounded-full bg-electric px-4 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-40">
                Send
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              Automated guide, not a person or legal advice. Please don't share passwords or OTPs.
            </p>
          </form>
        </div>
      )}
    </>
  )
}


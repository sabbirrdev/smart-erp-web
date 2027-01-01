import { useState } from 'react'
import { Search, Plus, Hash, Send, Paperclip, Smile, MoreHorizontal, Phone, Video, MessageSquare } from 'lucide-react'
import Avatar from '../../../components/Avatar'
import { useAuth } from '../../../platform/useAuth'

const channels = [
  { name: 'general', unread: 0 },
  { name: 'management', unread: 0 },
  { name: 'operations-team', unread: 0 },
  { name: 'announcements', unread: 0 }
]

export default function Communication() {
  const { users, currentUser } = useAuth()
  const [channel, setChannel] = useState('general')
  const [text, setText] = useState('')
  const [chat, setChat] = useState<any[]>([])

  const send = () => {
    if (!text.trim()) return
    const sender = currentUser?.displayName || 'You'
    setChat(old => [
      ...old,
      {
        id: Date.now(),
        from: sender,
        initials: sender.slice(0, 2).toUpperCase(),
        color: 'violet',
        text: text.trim(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mine: true
      }
    ])
    setText('')
  }

  return (
    <div className="page-stack chat-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">TEAM COLLABORATION</div>
          <h1>Messages</h1>
          <p>Keep conversations connected to active projects and tasks.</p>
        </div>
      </div>
      <section className="chat-layout panel">
        <aside className="chat-sidebar">
          <label className="search-field">
            <Search size={15} />
            <input placeholder="Find a channel or teammate..." />
          </label>
          <div className="chat-section-label">CHANNELS</div>
          {channels.map(c => (
            <button
              key={c.name}
              onClick={() => setChannel(c.name)}
              className={`channel-link ${channel === c.name ? 'active' : ''}`}
            >
              <Hash size={16} />
              <span>{c.name}</span>
            </button>
          ))}
          <div className="chat-section-label direct-label">ACTIVE TEAM MEMBERS</div>
          {users.slice(0, 5).map(u => (
            <button className="dm-link" key={u.id}>
              <Avatar initials={u.displayName.slice(0, 2).toUpperCase()} color="blue" size="sm" />
              <span>{u.displayName}</span>
              <i />
            </button>
          ))}
        </aside>
        <div className="chat-main">
          <div className="chat-header">
            <div>
              <h3><Hash size={18} />{channel}</h3>
              <p>Team channel</p>
            </div>
            <div className="chat-header-actions">
              <button><Phone size={17} /></button>
              <button><Video size={17} /></button>
              <button><MoreHorizontal size={19} /></button>
            </div>
          </div>
          <div className="chat-messages">
            {chat.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
                <MessageSquare size={36} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
                <p>Welcome to <strong>#{channel}</strong>. Start the discussion below.</p>
              </div>
            ) : (
              chat.map(m => (
                <div className={`message-row ${m.mine ? 'mine' : ''}`} key={m.id}>
                  {!m.mine && <Avatar initials={m.initials} color={m.color} size="sm" />}
                  <div className="message-content">
                    <div className="message-meta">
                      <strong>{m.from}</strong>
                      <small>{m.time}</small>
                    </div>
                    <div className="message-bubble">{m.text}</div>
                  </div>
                  {m.mine && <Avatar initials={m.initials} color={m.color} size="sm" />}
                </div>
              ))
            )}
          </div>
          <div className="message-composer">
            <div className="composer-tools">
              <button><Paperclip size={17} /></button>
              <button><Smile size={17} /></button>
            </div>
            <input
              placeholder={`Message #${channel}`}
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
            />
            <button className="send-button" onClick={send}><Send size={17} /></button>
          </div>
        </div>
      </section>
    </div>
  )
}
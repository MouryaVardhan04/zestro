import { useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import { toast } from 'react-toastify'
import './Notifications.css'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../../config/services'
import useRestaurantResource from '../../hooks/useRestaurantResource'
import { http } from '../../services/http'

const RESTAURANT_LAST_SEEN_KEY = 'restaurant_notif_seen_at'

const toDayLabel = (value) => {
  if (!value) return ''
  return new Date(value).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

const toMessageTime = (value) => {
  if (!value) return ''
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const renderMedia = (item) => {
  if (item.messageType === 'image' && item.mediaUrl) {
    return <img className='restaurant-chat-media-image' src={item.mediaUrl} alt='Shared media' />
  }
  if (item.messageType === 'video' && item.mediaUrl) {
    return <video className='restaurant-chat-media-video' src={item.mediaUrl} controls />
  }
  return null
}

const Notifications = () => {
  const { rows, loading, error, fetchRows } = useRestaurantResource({ endpoint: SERVICE_ROUTES.notifications })
  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('text')
  const [mediaUrl, setMediaUrl] = useState('')
  const [senderFilter, setSenderFilter] = useState('ALL')
  const [sending, setSending] = useState(false)
  const [liveMessages, setLiveMessages] = useState([])

  useEffect(() => {
    setLiveMessages(Array.isArray(rows) ? rows : [])
  }, [rows])

  const chatRows = useMemo(() => {
    return [...liveMessages]
      .filter((item) => {
        if (senderFilter === 'ADMIN') return item.senderType === 'admin'
        if (senderFilter === 'USER') return item.senderType === 'user'
        return true
      })
      .sort((a, b) => new Date(a.sentAt || 0).getTime() - new Date(b.sentAt || 0).getTime())
  }, [liveMessages, senderFilter])

  const threadRows = useMemo(() => {
    let lastDay = ''
    const items = []
    chatRows.forEach((msg, idx) => {
      const day = toDayLabel(msg.sentAt)
      if (day && day !== lastDay) {
        items.push({ type: 'date', id: `date-${day}-${idx}`, day })
        lastDay = day
      }
      items.push({ type: 'message', id: `msg-${msg.sentAt || idx}-${idx}`, msg })
    })
    return items
  }, [chatRows])

  useEffect(() => {
    const token = localStorage.getItem('restaurant_token')
    if (!token) return
    const socket = io(API_GATEWAY_URL, {
      transports: ['websocket'],
      auth: { token }
    })

    socket.on('chat:new', (payload) => {
      const incoming = payload?.message
      if (!incoming?.message) return
      setLiveMessages((prev) => [...prev, incoming])
    })

    return () => {
      socket.disconnect()
    }
  }, [])

  useEffect(() => {
    const latestIncoming = [...liveMessages]
      .filter((msg) => msg.senderType !== 'restaurant')
      .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())[0]

    if (latestIncoming?.sentAt) {
      const nextTs = new Date(latestIncoming.sentAt).toISOString()
      const prevTs = localStorage.getItem(RESTAURANT_LAST_SEEN_KEY)
      if (!prevTs || new Date(nextTs).getTime() > new Date(prevTs).getTime()) {
        localStorage.setItem(RESTAURANT_LAST_SEEN_KEY, nextTs)
        window.dispatchEvent(new Event('restaurant-chat-seen-updated'))
      }
    }
  }, [liveMessages])

  const sendMessage = async () => {
    if (messageType === 'text' && !message.trim()) {
      toast.error('Type your message first')
      return
    }
    if ((messageType === 'image' || messageType === 'video') && !mediaUrl.trim()) {
      toast.error('Media URL is required')
      return
    }
    try {
      setSending(true)
      await http.post(SERVICE_ROUTES.notifications, {
        message: message.trim(),
        messageType,
        mediaUrl: mediaUrl.trim()
      })
      setMessage('')
      setMediaUrl('')
      toast.success('Message sent')
      fetchRows()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send message')
    } finally {
      setSending(false)
    }
  }


  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Notifications</h2>
        <p>Real-time conversation between your restaurant and admin.</p>
      </div>

      <div className='restaurant-chat-wrap'>
        <div className='restaurant-chat-header'>
          <span className='restaurant-chat-badge'>Live</span>
          <p>Messages are synced in real time.</p>
          <select value={senderFilter} onChange={(e) => setSenderFilter(e.target.value)}>
            <option value='ALL'>All</option>
            <option value='ADMIN'>Admin</option>
            <option value='USER'>User</option>
          </select>
        </div>

        <div className='restaurant-chat-messages'>
          {loading ? <p>Loading messages...</p> : null}
          {!loading && error ? <p className='empty-state'>{error}</p> : null}

          {!loading && !error && !chatRows.length ? (
            <p className='empty-state'>No messages yet</p>
          ) : (
            threadRows.map((row) => {
              if (row.type === 'date') {
                return <div key={row.id} className='restaurant-chat-date-chip'>{row.day}</div>
              }

              const item = row.msg
              const fromRestaurant = item.senderType === 'restaurant'
              return (
                <div key={row.id} className={`restaurant-chat-bubble ${fromRestaurant ? 'mine' : 'theirs'}`}>
                  {renderMedia(item)}
                  {!!item.message && <p className='restaurant-chat-text'>{item.message}</p>}
                  <small className='restaurant-chat-meta'>
                    {fromRestaurant ? 'You' : (item.sentBy || 'Admin')} • {toMessageTime(item.sentAt)}
                  </small>
                </div>
              )
            })
          )}
        </div>

        <div className='restaurant-chat-composer'>
          <div className='restaurant-chat-tools'>
            <select value={messageType} onChange={(e) => setMessageType(e.target.value)}>
              <option value='text'>Text</option>
              <option value='image'>Image</option>
              <option value='video'>Video</option>
            </select>
            {(messageType === 'image' || messageType === 'video') && (
              <input
                type='url'
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder='Paste image/video URL'
              />
            )}
          </div>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder='Type text (optional for image/video)'
          />
          <button type='button' onClick={sendMessage} disabled={sending}>{sending ? 'Sending...' : 'Send Message'}</button>
        </div>
      </div>
    </section>
  )
}

export default Notifications

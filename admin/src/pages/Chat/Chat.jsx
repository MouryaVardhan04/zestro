import { useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import { toast } from 'react-toastify'
import { assets, url } from '../../assets/assets'
import { API_GATEWAY_URL, SERVICE_ROUTES } from '../../config/services'
import { http } from '../../services/http'
import './Chat.css'

const toSorted = (rows = []) => [...rows].sort((a, b) => new Date(a.sentAt || 0).getTime() - new Date(b.sentAt || 0).getTime())
const toTime = (value) => (value ? new Date(value).toLocaleString() : '-')
const mediaKindLabel = { text: 'Text', image: 'Image', video: 'Video' }
const ADMIN_READ_MAP_KEY = 'admin_chat_seen_map'

const toDayLabel = (value) => {
  if (!value) return ''
  const d = new Date(value)
  return d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

const toMessageTime = (value) => {
  if (!value) return ''
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const parseReadMap = () => {
  try {
    return JSON.parse(localStorage.getItem(ADMIN_READ_MAP_KEY) || '{}')
  } catch {
    return {}
  }
}

const updateReadMap = (restaurantId, sentAt) => {
  if (!restaurantId || !sentAt) return
  const map = parseReadMap()
  const nextTs = new Date(sentAt).toISOString()
  const prevTs = map[String(restaurantId)]
  if (!prevTs || new Date(nextTs).getTime() > new Date(prevTs).getTime()) {
    map[String(restaurantId)] = nextTs
    localStorage.setItem(ADMIN_READ_MAP_KEY, JSON.stringify(map))
    window.dispatchEvent(new Event('admin-chat-seen-updated'))
  }
}

const renderMedia = (msg) => {
  if (msg.messageType === 'image' && msg.mediaUrl) {
    return <img src={msg.mediaUrl} alt='Shared media' className='notify-media-image' />
  }
  if (msg.messageType === 'video' && msg.mediaUrl) {
    return <video src={msg.mediaUrl} className='notify-media-video' controls />
  }
  return null
}

const Chat = () => {
  const [restaurants, setRestaurants] = useState([])
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('')
  const [reply, setReply] = useState('')
  const [replyType, setReplyType] = useState('text')
  const [replyMediaUrl, setReplyMediaUrl] = useState('')
  const [senderFilter, setSenderFilter] = useState('ALL')
  const [composeOpen, setComposeOpen] = useState(false)
  const [composePayload, setComposePayload] = useState({
    target: 'RESTAURANT',
    restaurantId: '',
    messageType: 'text',
    message: '',
    mediaUrl: ''
  })
  const [composing, setComposing] = useState(false)
  const [replying, setReplying] = useState(false)

  const selectedRestaurant = useMemo(
    () => restaurants.find((r) => String(r.id || r._id) === String(selectedRestaurantId)) || null,
    [restaurants, selectedRestaurantId]
  )

  const selectedMessages = useMemo(
    () => toSorted(selectedRestaurant?.adminMessages || []).filter((msg) => {
      if (senderFilter === 'RESTAURANT') return msg.senderType === 'restaurant'
      if (senderFilter === 'USER') return msg.senderType === 'user'
      return true
    }),
    [selectedRestaurant, senderFilter]
  )

  const selectedThreadRows = useMemo(() => {
    let lastDay = ''
    const items = []
    selectedMessages.forEach((msg, idx) => {
      const day = toDayLabel(msg.sentAt)
      if (day && day !== lastDay) {
        items.push({ type: 'date', id: `date-${day}-${idx}`, day })
        lastDay = day
      }
      items.push({ type: 'message', id: `msg-${msg.sentAt || idx}-${idx}`, msg })
    })
    return items
  }, [selectedMessages])

  const conversationRows = useMemo(() => {
    return restaurants
      .map((restaurant) => {
        const rid = restaurant.id || restaurant._id
        const logo = restaurant.logo ? `${url}/images/${restaurant.logo}` : assets.profile_image
        const sorted = toSorted(restaurant.adminMessages || []).filter((msg) => {
          if (senderFilter === 'RESTAURANT') return msg.senderType === 'restaurant'
          if (senderFilter === 'USER') return msg.senderType === 'user'
          return true
        })
        const last = sorted[sorted.length - 1]
        if (!last) return null
        return {
          id: String(rid),
          restaurantId: rid,
          restaurantName: restaurant.name,
          logo,
          ...last
        }
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())
  }, [restaurants, senderFilter])

  const appendMessage = (targetRestaurantId, message) => {
    setRestaurants((prev) => prev.map((restaurant) => {
      const rid = String(restaurant.id || restaurant._id)
      if (rid !== String(targetRestaurantId)) return restaurant
      const existing = Array.isArray(restaurant.adminMessages) ? restaurant.adminMessages : []
      const duplicate = existing.some((item) => (
        item.message === message.message
        && item.sentAt === message.sentAt
        && (item.senderType || 'admin') === (message.senderType || 'admin')
        && (item.messageType || 'text') === (message.messageType || 'text')
        && (item.mediaUrl || '') === (message.mediaUrl || '')
      ))
      return {
        ...restaurant,
        adminMessages: duplicate ? existing : [...existing, message]
      }
    }))
  }

  const loadRestaurants = async () => {
    try {
      const response = await http.get(SERVICE_ROUTES.restaurants)
      const rows = Array.isArray(response?.data?.data) ? response.data.data : []
      setRestaurants(rows)
      if (!selectedRestaurantId && rows.length) {
        setSelectedRestaurantId(rows[0].id || rows[0]._id)
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to load messages')
    }
  }

  useEffect(() => {
    loadRestaurants()
  }, [])

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    if (!token) return

    const socket = io(API_GATEWAY_URL, {
      transports: ['websocket'],
      auth: { token }
    })

    socket.on('chat:new', (payload) => {
      const rid = payload?.restaurantId
      const incoming = payload?.message
      if (!rid || !incoming?.message) return
      appendMessage(rid, incoming)
    })

    return () => socket.disconnect()
  }, [])

  useEffect(() => {
    if (!selectedRestaurantId) return
    const latestIncoming = [...(selectedRestaurant?.adminMessages || [])]
      .filter((msg) => msg.senderType === 'restaurant' || msg.senderType === 'user')
      .sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime())[0]
    if (latestIncoming?.sentAt) {
      updateReadMap(selectedRestaurantId, latestIncoming.sentAt)
    }
  }, [selectedRestaurantId, selectedRestaurant])

  const sendReply = async () => {
    if (!selectedRestaurantId) {
      toast.error('Select a restaurant')
      return
    }
    if (replyType === 'text' && !reply.trim()) {
      toast.error('Type a reply first')
      return
    }
    if ((replyType === 'image' || replyType === 'video') && !replyMediaUrl.trim()) {
      toast.error('Media URL is required')
      return
    }

    try {
      setReplying(true)
      await http.post(`${SERVICE_ROUTES.restaurants}/${selectedRestaurantId}/notify`, {
        message: reply.trim(),
        messageType: replyType,
        mediaUrl: replyMediaUrl.trim()
      })
      setReply('')
      setReplyMediaUrl('')
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send reply')
    } finally {
      setReplying(false)
    }
  }

  const openCompose = () => {
    setComposePayload((prev) => ({
      ...prev,
      restaurantId: selectedRestaurantId || prev.restaurantId || ''
    }))
    setComposeOpen(true)
  }

  const sendComposeNotification = async () => {
    const target = composePayload.target
    const messageType = composePayload.messageType
    const message = composePayload.message.trim()
    const mediaUrl = composePayload.mediaUrl.trim()

    if (messageType === 'text' && !message) {
      toast.error('Message is required')
      return
    }
    if ((messageType === 'image' || messageType === 'video') && !mediaUrl) {
      toast.error('Media URL is required')
      return
    }

    try {
      setComposing(true)

      if (target === 'RESTAURANT') {
        if (!composePayload.restaurantId) {
          toast.error('Select a restaurant')
          return
        }
        await http.post(`${SERVICE_ROUTES.restaurants}/${composePayload.restaurantId}/notify`, { message, messageType, mediaUrl })
      } else if (target === 'ALL_RESTAURANTS' || target === 'ALL') {
        const ids = restaurants.map((r) => r.id || r._id).filter(Boolean)
        await Promise.all(ids.map((id) => http.post(`${SERVICE_ROUTES.restaurants}/${id}/notify`, { message, messageType, mediaUrl })))
      } else {
        toast.info('User broadcast route is not available in this server build yet')
        return
      }

      toast.success('Notification sent')
      setComposeOpen(false)
      setComposePayload({ target: 'RESTAURANT', restaurantId: selectedRestaurantId || '', messageType: 'text', message: '', mediaUrl: '' })
      loadRestaurants()
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to send notification')
    } finally {
      setComposing(false)
    }
  }

  return (
    <section className='module-page'>
      <div className='module-header'>
        <h2>Notifications</h2>
        <p>Left: all messages. Right: conversation panel with text/image/video sending.</p>
        <button type='button' className='notify-new-btn' onClick={openCompose}>+ New Notification</button>
      </div>

      <section className='notify-chat-shell'>
        <aside className='notify-conversation-list'>
          <div className='notify-list-header'>
            <h3>All Messages</h3>
            <select value={senderFilter} onChange={(e) => setSenderFilter(e.target.value)}>
              <option value='ALL'>All</option>
              <option value='RESTAURANT'>Restaurant</option>
              <option value='USER'>User</option>
            </select>
          </div>
          {!conversationRows.length ? (
            <p className='empty-state'>No messages found</p>
          ) : (
            conversationRows.map((item) => {
              const rid = item.restaurantId
              const active = String(rid) === String(selectedRestaurantId)
              return (
                <button
                  type='button'
                  key={item.id}
                  className={`notify-conversation-item ${active ? 'active' : ''}`}
                  onClick={() => setSelectedRestaurantId(rid)}
                >
                  <div className='notify-conversation-top'>
                    <img src={item.logo} alt={item.restaurantName} />
                    <strong>{item.senderType === 'user' ? 'User' : item.restaurantName}</strong>
                    <small>{toTime(item.sentAt)}</small>
                  </div>
                  <p>{item.messageType === 'text' ? (item.message || '(no text)') : `${mediaKindLabel[item.messageType] || 'Media'} message`}</p>
                </button>
              )
            })
          )}
        </aside>

        <div className='notify-thread-panel'>
          <div className='notify-thread-header'>
            <h3>{selectedRestaurant?.name || 'Select a restaurant'}</h3>
          </div>

          <div className='notify-thread-messages'>
            {!selectedRestaurant ? (
              <p className='empty-state'>Select a restaurant to read and reply.</p>
            ) : !selectedMessages.length ? (
              <p className='empty-state'>No messages in this thread yet</p>
            ) : (
              selectedThreadRows.map((row) => {
                if (row.type === 'date') {
                  return <div key={row.id} className='notify-date-chip'>{row.day}</div>
                }

                const msg = row.msg
                const mine = msg.senderType !== 'restaurant'
                return (
                  <div key={row.id} className={`notify-thread-bubble ${mine ? 'mine' : 'theirs'}`}>
                    {renderMedia(msg)}
                    {!!msg.message && <p>{msg.message}</p>}
                    <small>{mine ? 'You' : (msg.sentBy || 'Restaurant')} • {toMessageTime(msg.sentAt)}</small>
                  </div>
                )
              })
            )}
          </div>

          <div className='notify-reply-box'>
            <div className='notify-reply-tools'>
              <select value={replyType} onChange={(e) => setReplyType(e.target.value)} disabled={!selectedRestaurantId}>
                <option value='text'>Text</option>
                <option value='image'>Image</option>
                <option value='video'>Video</option>
              </select>
              {(replyType === 'image' || replyType === 'video') && (
                <input
                  type='url'
                  value={replyMediaUrl}
                  onChange={(e) => setReplyMediaUrl(e.target.value)}
                  placeholder='Paste image/video URL'
                  disabled={!selectedRestaurantId}
                />
              )}
            </div>
            <textarea
              rows={3}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder='Type text (optional for image/video)'
              disabled={!selectedRestaurantId}
            />
            <button type='button' onClick={sendReply} disabled={replying || !selectedRestaurantId}>
              {replying ? 'Sending...' : 'Reply'}
            </button>
          </div>
        </div>
      </section>

      {composeOpen && (
        <div className='notify-modal-backdrop'>
          <div className='notify-modal'>
            <div className='notify-modal-header'>
              <h3>Send Notification</h3>
              <button type='button' onClick={() => setComposeOpen(false)}>✕</button>
            </div>

            <label>Target</label>
            <select
              value={composePayload.target}
              onChange={(e) => setComposePayload((prev) => ({ ...prev, target: e.target.value }))}
            >
              <option value='USER'>User</option>
              <option value='RESTAURANT'>Restaurant</option>
              <option value='ALL_USERS'>All Users</option>
              <option value='ALL'>All</option>
              <option value='ALL_RESTAURANTS'>All Restaurants</option>
            </select>

            {composePayload.target === 'RESTAURANT' && (
              <>
                <label>Restaurant</label>
                <select
                  value={composePayload.restaurantId}
                  onChange={(e) => setComposePayload((prev) => ({ ...prev, restaurantId: e.target.value }))}
                >
                  <option value=''>Select restaurant</option>
                  {restaurants.map((r) => {
                    const rid = r.id || r._id
                    return <option key={rid} value={rid}>{r.name}</option>
                  })}
                </select>
              </>
            )}

            <label>Message Type</label>
            <select
              value={composePayload.messageType}
              onChange={(e) => setComposePayload((prev) => ({ ...prev, messageType: e.target.value }))}
            >
              <option value='text'>Text</option>
              <option value='image'>Image</option>
              <option value='video'>Video</option>
            </select>

            {(composePayload.messageType === 'image' || composePayload.messageType === 'video') && (
              <>
                <label>Media URL</label>
                <input
                  type='url'
                  value={composePayload.mediaUrl}
                  onChange={(e) => setComposePayload((prev) => ({ ...prev, mediaUrl: e.target.value }))}
                  placeholder='Paste image/video URL'
                />
              </>
            )}

            <label>Message</label>
            <textarea
              rows={4}
              value={composePayload.message}
              onChange={(e) => setComposePayload((prev) => ({ ...prev, message: e.target.value }))}
              placeholder='Type notification message'
            />

            <div className='notify-modal-actions'>
              <button type='button' className='secondary' onClick={() => setComposeOpen(false)}>Cancel</button>
              <button type='button' onClick={sendComposeNotification} disabled={composing}>{composing ? 'Sending...' : 'Send'}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default Chat

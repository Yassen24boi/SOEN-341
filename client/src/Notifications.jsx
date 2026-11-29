import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API = 'http://localhost:5000/api/notifications'

function Notifications({ embedded = false, onNavigate }) {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updating, setUpdating] = useState(false)

  const token = localStorage.getItem('token')

  useEffect(() => {
    const controller = new AbortController()

    async function loadNotifications() {
      try {
        const res = await fetch(API, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        })

        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.message || 'Could not load notifications')
        }

        setNotifications(data.notifications)
        setUnreadCount(data.unreadCount)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadNotifications()

    return () => controller.abort()
  }, [token])

  async function markAsRead(id) {
    setError('')
    setUpdating(true)

    try {
      const res = await fetch(`${API}/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      })

      const updated = await res.json()

      if (!res.ok) {
        throw new Error(updated.message || 'Could not update notification')
      }

      setNotifications(current =>
        current.map(item => item._id === id ? updated : item)
      )

      window.dispatchEvent(new Event('notifications-updated'))

      const countRes = await fetch(API, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!countRes.ok) {
        throw new Error('Notification marked read, but could not refresh the count')
      }

      const data = await countRes.json()
      setUnreadCount(data.unreadCount)
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  async function markAllAsRead() {
    setError('')
    setUpdating(true)

    try {
      const res = await fetch(`${API}/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Could not update notifications')
      }

      const now = new Date().toISOString()

      setNotifications(current =>
        current.map(item => ({
          ...item,
          readAt: item.readAt || now
        }))
      )

      setUnreadCount(0)
      window.dispatchEvent(new Event('notifications-updated'))
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className={embedded ? 'notification-panel-content' : 'page narrow'}>
      {!embedded && (
        <>
          <span className="eyebrow">Stay updated</span>
          <h1>Notifications</h1>
        </>
      )}

        {error && (
          <p role="alert" className="muted">
            {error === 'Invalid or expired token'
              ? 'Log in again to view your notifications.'
              : error}
          </p>
        )}
        
      {loading ? (
        <p className="muted">Loading notifications...</p>
      ) : (
        <>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              marginBottom: 16
            }}
          >
            <p className="muted">{unreadCount} unread</p>

            <button
              type="button"
              className="btn small"
              onClick={markAllAsRead}
              disabled={updating || unreadCount === 0}
            >
              Mark all as read
            </button>
          </div>

          {!error && notifications.length === 0 && (
            <p className="muted">No notifications yet.</p>
          )}

          {notifications.map(item => (
            <article
              key={item._id}
              className="card"
              style={{
                padding: 14,
                marginBottom: 10,
                borderLeft: !item.readAt
                  ? '4px solid var(--accent)'
                  : undefined
              }}
            >
              <p style={{ fontWeight: item.readAt ? 400 : 700 }}>
                {!item.readAt && <span aria-label="Unread">● </span>}
                {item.message}
              </p>

              <p className="muted">
                {new Date(item.createdAt).toLocaleString()}
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 10
                }}
              >
                {item.application && (
                  <Link
                    onClick={onNavigate}
                    to={item.type === 'new_application'
                      ? '/recruiter'
                      : '/applications'}
                    className="btn small"
                  >
                    View applications
                  </Link>
                )}

                {!item.readAt && (
                  <button
                    type="button"
                    className="btn small"
                    disabled={updating}
                    onClick={() => markAsRead(item._id)}
                  >
                    Mark as read
                  </button>
                )}
              </div>
            </article>
          ))}
        </>
      )}
    </div>
  )
}

export default Notifications
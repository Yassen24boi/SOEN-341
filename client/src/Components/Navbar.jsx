import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import Notifications from '../Notifications'

function Navbar() {
    const navigate = useNavigate()
    const token = localStorage.getItem('token')
    const role = localStorage.getItem('role')
    const [unreadCount, setUnreadCount] = useState(0)
    const [notificationsOpen, setNotificationsOpen] = useState(false)
    const notificationRef = useRef(null)
    const bellRef = useRef(null)

    useEffect(() => {
        if (!notificationsOpen) return

        function handleOutsideClick(event) {
            if (!notificationRef.current?.contains(event.target)) {
                setNotificationsOpen(false)
            }
        }

        function handleEscape(event) {
            if (event.key === 'Escape') {
                setNotificationsOpen(false)
                bellRef.current?.focus()
            }
        }

        document.addEventListener('pointerdown', handleOutsideClick)
        document.addEventListener('keydown', handleEscape)

        return () => {
            document.removeEventListener('pointerdown', handleOutsideClick)
            document.removeEventListener('keydown', handleEscape)
        }
    }, [notificationsOpen])

    useEffect(() => {
        if (!token) return

        let active = true

        async function refreshCount() {
            try {
                const res = await fetch('http://localhost:5000/api/notifications', {
                    headers: { Authorization: `Bearer ${token}` }
                })
                if (!res.ok) return

                const data = await res.json()
                if (active) setUnreadCount(data.unreadCount)
            } catch {
                // Retry on the next refresh.
            }
        }

        refreshCount()
        const timer = setInterval(refreshCount, 15000)
        window.addEventListener('notifications-updated', refreshCount)

        return () => {
            active = false
            clearInterval(timer)
            window.removeEventListener('notifications-updated', refreshCount)
        }
    }, [token])

    const handleLogout = () => {
        localStorage.removeItem('token')
        localStorage.removeItem('role')
        navigate('/login')
    }

    const linkClass = ({ isActive }) => (isActive ? 'active' : undefined)
    const homePath = !token ? '/login' : role === 'jobseeker' ? '/applications' : role === 'recruiter' ? '/recruiter' : '/'

    return (
        <nav className="navbar" aria-label="Main">
            <div className="navbar-inner">
                <Link to={homePath} className="navbar-brand">
                    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
                        <rect width="32" height="32" rx="9" fill="var(--accent)" />
                        <circle cx="11.5" cy="16" r="5" fill="none" stroke="var(--accent-ink)" strokeWidth="2.6" />
                        <circle cx="20.5" cy="16" r="5" fill="none" stroke="var(--accent-ink)" strokeWidth="2.6" />
                    </svg>
                    CareerConnect
                </Link>

                <div className="navbar-links">
                    {token && (
                        <>
                            <NavLink to={homePath} end className={linkClass}>Home</NavLink>
                            <NavLink to="/jobs" className={linkClass}>Jobs</NavLink>
                        </>
                    )}
                    {token && role === 'recruiter' && (
                        <>
                            <NavLink to="/recruiter/post" className={linkClass}>Dashboard</NavLink>
                            <NavLink to="/recruiter/profile" className={linkClass}>Company profile</NavLink>
                        </>
                    )}
                    {token && role === 'jobseeker' && (
                     <>
                    <NavLink to="/profile" className={linkClass}>Profile</NavLink>
                    <NavLink to="/saved-jobs" className={linkClass}>Saved Jobs</NavLink>
                    </>
                    )}
                    <span className="navbar-spacer" />
                    {token && (
                        <div className="notification-menu" ref={notificationRef}>
                            <button
                                ref={bellRef}
                                type="button"
                                className="notification-bell"
                                aria-label={`Notifications, ${unreadCount} unread`}
                                aria-expanded={notificationsOpen}
                                aria-controls="notification-panel"
                                onClick={() => setNotificationsOpen((open) => !open)}
                            >
                                <svg
                                    width="23"
                                    height="23"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                    <path d="M10 21h4" />
                                </svg>

                                {unreadCount > 0 && (
                                    <span className="notification-badge" aria-hidden="true">
                                        {unreadCount > 99 ? '99+' : unreadCount}
                                    </span>
                                )}
                            </button>

                            {notificationsOpen && (
                                <section
                                    id="notification-panel"
                                    className="notification-panel"
                                    aria-label="Notifications"
                                >
                                    <div className="notification-panel-heading">
                                        <h2>Notifications</h2>
                                        <button
                                            type="button"
                                            className="btn small"
                                            aria-label="Close notifications"
                                            onClick={() => setNotificationsOpen(false)}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                    <Notifications
                                        embedded
                                        onNavigate={() => setNotificationsOpen(false)}
                                    />
                                </section>
                            )}
                        </div>
                    )}
                    {!token ? (
                        <>
                            <Link to="/login">Login</Link>
                            <Link to="/create-account" className="btn primary small">Register</Link>
                        </>
                    ) : (
                        <button onClick={handleLogout} className="btn small logout-btn">Logout</button>
                    )}
                </div>
            </div>
        </nav>
    )
}

export default Navbar

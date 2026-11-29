import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, useLocation } from 'react-router-dom'
import Navbar from '../Components/Navbar'

function CurrentLocation() {
  const location = useLocation()
  return <div data-testid="current-path">{location.pathname}</div>
}

function renderNavbar() {
  return render(
    <MemoryRouter initialEntries={['/jobs']}>
      <Navbar />
      <CurrentLocation />
      <button type="button">Outside the dropdown</button>
    </MemoryRouter>
  )
}

function getBell() {
  return screen.getByRole('button', {
    name: /^Notifications, \d+ unread$/i
  })
}

function getPanel() {
  return screen.getByRole('region', { name: 'Notifications' })
}

describe('US-49: Notification bell and dropdown', () => {
  let notifications
  let originalFetch

  beforeEach(() => {
    originalFetch = global.fetch

    localStorage.clear()
    localStorage.setItem('token', 'test-token')
    localStorage.setItem('role', 'recruiter')

    notifications = [
      {
        _id: 'notification-1',
        type: 'new_application',
        message: 'A candidate applied to Software Developer.',
        createdAt: '2026-11-29T10:00:00Z',
        readAt: null
      },
      {
        _id: 'notification-2',
        type: 'new_application',
        message: 'A candidate applied to Data Analyst.',
        createdAt: '2026-11-29T09:00:00Z',
        readAt: null
      }
    ]

    // Fake API responses: no backend or database is needed.
    global.fetch = jest.fn(async (url, options = {}) => {
      const pathname = new URL(url).pathname
      const method = options.method || 'GET'

      const respond = body => ({
        ok: true,
        status: 200,
        json: async () => JSON.parse(JSON.stringify(body))
      })

      if (pathname === '/api/notifications' && method === 'GET') {
        return respond({
          notifications,
          unreadCount: notifications.filter(item => !item.readAt).length,
          total: notifications.length,
          page: 1,
          totalPages: 1
        })
      }

      if (
        pathname === '/api/notifications/read-all' &&
        method === 'PATCH'
      ) {
        const unread = notifications.filter(item => !item.readAt)

        unread.forEach(item => {
          item.readAt = '2026-11-29T11:00:00Z'
        })

        return respond({ modifiedCount: unread.length })
      }

      const match = pathname.match(
        /^\/api\/notifications\/([^/]+)\/read$/
      )

      if (match && method === 'PATCH') {
        const notification = notifications.find(
          item => item._id === match[1]
        )

        if (!notification) {
          throw new Error('Unknown notification in test')
        }

        notification.readAt = '2026-11-29T11:00:00Z'
        return respond(notification)
      }

      throw new Error(`Unexpected request: ${method} ${pathname}`)
    })
  })

  afterEach(() => {
    global.fetch = originalFetch
    localStorage.clear()
  })

  test('AT-49.1: bell opens notifications without navigating away', async () => {
    renderNavbar()

    expect(
      screen.queryByRole('region', { name: 'Notifications' })
    ).not.toBeInTheDocument()

    fireEvent.click(getBell())

    expect(getPanel()).toBeInTheDocument()
    expect(getBell()).toHaveAttribute('aria-expanded', 'true')

    expect(
      await within(getPanel()).findByText(
        'A candidate applied to Software Developer.'
      )
    ).toBeInTheDocument()

    expect(screen.getByTestId('current-path')).toHaveTextContent('/jobs')
  })

  test('AT-49.2: badge shows unread count and decreases when one is read', async () => {
    renderNavbar()

    await waitFor(() => {
      expect(getBell()).toHaveAccessibleName('Notifications, 2 unread')
    })

    expect(within(getBell()).getByText('2')).toBeInTheDocument()

    fireEvent.click(getBell())

    const readButtons = await within(getPanel()).findAllByRole(
      'button',
      { name: /^Mark as read$/i }
    )

    fireEvent.click(readButtons[0])

    await waitFor(() => {
      expect(getBell()).toHaveAccessibleName('Notifications, 1 unread')
      expect(within(getPanel()).getByText('1 unread')).toBeInTheDocument()
    })

    expect(within(getBell()).getByText('1')).toBeInTheDocument()
    expect(
      within(getPanel()).getAllByRole('button', {
        name: /^Mark as read$/i
      })
    ).toHaveLength(1)
  })

  test('AT-49.2: marking all read removes the badge', async () => {
    renderNavbar()
    fireEvent.click(getBell())

    await within(getPanel()).findByText('2 unread')

    fireEvent.click(
      within(getPanel()).getByRole('button', {
        name: /^Mark all as read$/i
      })
    )

    await waitFor(() => {
      expect(getBell()).toHaveAccessibleName('Notifications, 0 unread')
      expect(within(getPanel()).getByText('0 unread')).toBeInTheDocument()
    })

    expect(
      getBell().querySelector('.notification-badge')
    ).not.toBeInTheDocument()

    expect(
      within(getPanel()).queryByRole('button', {
        name: /^Mark as read$/i
      })
    ).not.toBeInTheDocument()

    expect(
      within(getPanel()).getByRole('button', {
        name: /^Mark all as read$/i
      })
    ).toBeDisabled()
  })

  test('AT-49.3: clicking outside closes the dropdown', async () => {
    renderNavbar()
    fireEvent.click(getBell())

    await within(getPanel()).findByText('2 unread')

    fireEvent.pointerDown(
      screen.getByRole('button', { name: 'Outside the dropdown' })
    )

    expect(
      screen.queryByRole('region', { name: 'Notifications' })
    ).not.toBeInTheDocument()

    expect(getBell()).toHaveAttribute('aria-expanded', 'false')
  })

  test('AT-49.3: Escape closes the dropdown and focuses the bell', async () => {
    renderNavbar()
    fireEvent.click(getBell())

    await within(getPanel()).findByText('2 unread')

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(
      screen.queryByRole('region', { name: 'Notifications' })
    ).not.toBeInTheDocument()

    expect(getBell()).toHaveFocus()
  })
})
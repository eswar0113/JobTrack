import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BriefcaseBusiness,
  CircleHelp,
  LogOut,
  Plus,
  Search,
  Sparkles,
  UserRound,
} from 'lucide-react'
import {
  createApplication,
  addApplicationActivity,
  fetchApplications,
  fetchApplicationStats,
  fetchApplicationSuggestions,
  fetchCurrentUser,
  fetchUpcomingActivities,
  getApiErrorMessage,
  isUnauthorized,
  loginAccount,
  logoutAccount,
  registerAccount,
  removeApplication,
  saveProfile,
  updateApplication,
  updateApplicationStatus,
} from './api/applications.js'
import AccountPage from './components/AccountPage.jsx'
import ApplicationForm from './components/ApplicationForm.jsx'
import ApplicationList from './components/ApplicationList.jsx'
import DashboardStats from './components/DashboardStats.jsx'
import MonthlyActivity from './components/MonthlyActivity.jsx'
import ProfileSetupPage from './components/ProfileSetupPage.jsx'
import UpcomingActivities from './components/UpcomingActivities.jsx'
import './App.css'

const emptyStats = { total: 0, applied: 0, interviews: 0, selected: 0, rejected: 0 }
const emptyPagination = { page: 1, limit: 10, total: 0, totalPages: 0 }
const emptySuggestions = { companyNames: [], roles: [], locations: [] }
const filters = ['All applications', 'Applied', 'Interview', 'Selected', 'Rejected']

function getInitials(name, email) {
  const words = (name || email || 'JS').trim().split(/\s+/)
  return words.slice(0, 2).map((word) => word[0]).join('').toUpperCase()
}

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authMode, setAuthMode] = useState('login')
  const [authError, setAuthError] = useState('')
  const [authNotice, setAuthNotice] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [activePage, setActivePage] = useState('dashboard')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [applications, setApplications] = useState([])
  const [stats, setStats] = useState(emptyStats)
  const [upcomingActivities, setUpcomingActivities] = useState([])
  const [pagination, setPagination] = useState(emptyPagination)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('All applications')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [modalError, setModalError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingApplication, setEditingApplication] = useState(null)
  const [savedSuggestions, setSavedSuggestions] = useState(emptySuggestions)
  const [suggestionsLoading, setSuggestionsLoading] = useState(false)
  const [suggestionsError, setSuggestionsError] = useState('')
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState('')
  const searchInputRef = useRef(null)
  const dataRequestIdRef = useRef(0)

  useEffect(() => {
    function handleSearchShortcut(event) {
      if (event.key !== '/' || event.altKey || event.ctrlKey || event.metaKey) return

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.matches('input, textarea, select, [role="textbox"]'))
      ) {
        return
      }

      event.preventDefault()
      searchInputRef.current?.focus()
    }

    window.addEventListener('keydown', handleSearchShortcut)
    return () => window.removeEventListener('keydown', handleSearchShortcut)
  }, [])

  useEffect(() => {
    let active = true
    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return
        setUser(currentUser)
        if (!currentUser.profileComplete) setActivePage('profile')
      })
      .catch((requestError) => {
        if (active && !isUnauthorized(requestError)) {
          setAuthError(getApiErrorMessage(requestError))
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const clearPrivateData = useCallback(() => {
    dataRequestIdRef.current += 1
    setApplications([])
    setStats(emptyStats)
    setUpcomingActivities([])
    setPagination(emptyPagination)
    setPage(1)
    setSearch('')
    setActiveFilter(filters[0])
    setLoading(false)
    setError('')
    setSuccessMessage('')
    setModalError('')
    setModalOpen(false)
    setEditingApplication(null)
    setSavedSuggestions(emptySuggestions)
    setSuggestionsLoading(false)
    setSuggestionsError('')
    setUpdatingId('')
    setProfileError('')
  }, [])

  const handleUnauthorized = useCallback((requestError) => {
    if (!isUnauthorized(requestError)) return false
    clearPrivateData()
    setUser(null)
    setActivePage('dashboard')
    setAuthMode('login')
    setAuthError(getApiErrorMessage(requestError))
    return true
  }, [clearPrivateData])

  useEffect(() => {
    if (!modalOpen || !user) return undefined
    let active = true

    fetchApplicationSuggestions()
      .then((suggestions) => {
        if (active) setSavedSuggestions(suggestions)
      })
      .catch((requestError) => {
        if (!active) return
        if (!handleUnauthorized(requestError)) {
          setSuggestionsError(
            `${getApiErrorMessage(requestError)} You can still enter values manually.`,
          )
        }
      })
      .finally(() => {
        if (active) setSuggestionsLoading(false)
      })

    return () => {
      active = false
    }
  }, [handleUnauthorized, modalOpen, user])

  const loadData = useCallback(async (query, filter, requestedPage = page) => {
    const requestId = dataRequestIdRef.current + 1
    dataRequestIdRef.current = requestId
    setLoading(true)
    setError('')
    try {
      const status = filter === 'All applications' ? '' : filter
      const [applicationResult, nextStats, nextUpcoming] = await Promise.all([
        fetchApplications({ search: query, status, page: requestedPage }),
        fetchApplicationStats(),
        fetchUpcomingActivities(),
      ])
      if (requestId !== dataRequestIdRef.current) return
      const nextPagination = applicationResult.pagination || emptyPagination
      if (nextPagination.totalPages > 0 && requestedPage > nextPagination.totalPages) {
        setPage(nextPagination.totalPages)
        return
      }
      setApplications(applicationResult.applications)
      setPagination(nextPagination)
      setStats(nextStats)
      setUpcomingActivities(nextUpcoming)
    } catch (requestError) {
      if (requestId !== dataRequestIdRef.current) return
      if (handleUnauthorized(requestError)) return
      setError(getApiErrorMessage(requestError))
    } finally {
      if (requestId === dataRequestIdRef.current) setLoading(false)
    }
  }, [handleUnauthorized, page])

  useEffect(() => {
    if (!user?.profileComplete || activePage !== 'dashboard') return undefined
    const timeout = window.setTimeout(() => loadData(search.trim(), activeFilter, page), 250)
    return () => window.clearTimeout(timeout)
  }, [search, activeFilter, loadData, page, user, activePage])

  async function handleAuthSubmit(credentials) {
    setAuthBusy(true)
    setAuthError('')
    try {
      if (authMode === 'register') {
        const notice = await registerAccount(credentials)
        setAuthNotice(notice)
        setAuthMode('login')
        return
      }

      const signedInUser = await loginAccount(credentials)
      setUser(signedInUser)
      setActivePage(signedInUser.profileComplete ? 'dashboard' : 'profile')
      setProfileError('')
      setAuthNotice('')
    } catch (requestError) {
      setAuthError(getApiErrorMessage(requestError))
    } finally {
      setAuthBusy(false)
    }
  }

  async function handleLogout() {
    setAuthError('')
    try {
      await logoutAccount()
      clearPrivateData()
      setUser(null)
      setActivePage('dashboard')
      setAuthMode('login')
    } catch (requestError) {
      const message = getApiErrorMessage(requestError)
      setProfileError(message)
      setError(message)
    }
  }

  async function handleProfileSave(profile) {
    setProfileSaving(true)
    setProfileError('')
    try {
      const savedProfile = await saveProfile(profile)
      setUser(savedProfile)
      setActivePage('dashboard')
      setError('')
    } catch (requestError) {
      if (!handleUnauthorized(requestError)) {
        setProfileError(getApiErrorMessage(requestError))
      }
    } finally {
      setProfileSaving(false)
    }
  }

  function openCreateForm() {
    setEditingApplication(null)
    setModalError('')
    setSavedSuggestions(emptySuggestions)
    setSuggestionsError('')
    setSuggestionsLoading(true)
    setModalOpen(true)
  }

  function openEditForm(application) {
    setEditingApplication(application)
    setModalError('')
    setSavedSuggestions(emptySuggestions)
    setSuggestionsError('')
    setSuggestionsLoading(true)
    setModalOpen(true)
  }

  async function handleSave(values) {
    setSaving(true)
    setModalError('')
    try {
      if (editingApplication) {
        await updateApplication(editingApplication._id, values)
      } else {
        await createApplication(values)
      }
      setModalOpen(false)
      setEditingApplication(null)
      setSuccessMessage(editingApplication ? 'Application updated.' : 'Application added.')
      if (!editingApplication) {
        setPage(1)
        await loadData(search.trim(), activeFilter, 1)
      } else {
        await loadData(search.trim(), activeFilter, page)
      }
    } catch (requestError) {
      if (handleUnauthorized(requestError)) return
      setModalError(getApiErrorMessage(requestError))
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(application) {
    if (!window.confirm(`Delete the ${application.companyName} application? This cannot be undone.`)) {
      return
    }
    setError('')
    try {
      await removeApplication(application._id)
      setSuccessMessage('Application deleted.')
      await loadData(search.trim(), activeFilter, page)
    } catch (requestError) {
      if (handleUnauthorized(requestError)) return
      setError(getApiErrorMessage(requestError))
    }
  }

  async function handleStatusChange(application, status) {
    setUpdatingId(application._id)
    setError('')
    try {
      await updateApplicationStatus(application._id, status)
      setSuccessMessage(`Status updated to ${status}.`)
      await loadData(search.trim(), activeFilter, page)
    } catch (requestError) {
      if (handleUnauthorized(requestError)) return
      setError(getApiErrorMessage(requestError))
    } finally {
      setUpdatingId('')
    }
  }

  async function handleAddNote(application, note) {
    setError('')
    try {
      await addApplicationActivity(application._id, note)
      setSuccessMessage(`Activity note added for ${application.companyName}.`)
      await loadData(search.trim(), activeFilter, page)
      return true
    } catch (requestError) {
      if (!handleUnauthorized(requestError)) {
        setError(getApiErrorMessage(requestError))
      }
      return false
    }
  }

  function handleFilterChange(filter) {
    setPage(1)
    setActiveFilter(filter)
  }

  function handleSearchChange(value) {
    setPage(1)
    setSearch(value)
  }

  const isEmpty = !loading && !error && applications.length === 0
  const hasFilters = Boolean(search.trim()) || activeFilter !== 'All applications'

  if (authLoading) {
    return (
      <main className="account-page">
        <div className="account-loading" role="status">Loading your JobTrack workspace…</div>
      </main>
    )
  }

  if (!user) {
    return (
      <AccountPage
        mode={authMode}
        busy={authBusy}
        error={authError}
        notice={authNotice}
        onModeChange={(mode) => {
          setAuthMode(mode)
          setAuthError('')
          setAuthNotice('')
        }}
        onSubmit={handleAuthSubmit}
      />
    )
  }

  if (!user.profileComplete || activePage === 'profile') {
    return (
      <ProfileSetupPage
        key={user.id}
        profile={user}
        required={!user.profileComplete}
        busy={profileSaving}
        error={profileError}
        onCancel={() => {
          setProfileError('')
          setActivePage('dashboard')
        }}
        onLogout={handleLogout}
        onSubmit={handleProfileSave}
      />
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="JobTrack home">
          <span className="brand-mark"><BriefcaseBusiness size={19} strokeWidth={2.2} /></span>
          <span>jobtrack<span className="brand-period">.</span></span>
        </a>
        <div className="workspace-switcher">
          <span className="workspace-avatar">Y</span>
          <span className="workspace-copy"><strong>Your workspace</strong><small>Personal account</small></span>
        </div>
        <span className="side-label">WORKSPACE</span>
        <nav className="side-nav" aria-label="Main navigation">
          <a className={`nav-item ${activePage === 'dashboard' ? 'active' : ''}`} href="#applications" onClick={() => setActivePage('dashboard')}><BriefcaseBusiness size={17} />Applications<span className="nav-count">{stats.total}</span></a>
          <a className="nav-item" href="#overview"><Sparkles size={17} />Overview</a>
          <button className="nav-item nav-button" type="button" onClick={() => setActivePage('profile')}>
            <UserRound size={17} />Profile
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Sparkles size={15} /></span>
            <strong>Small steps add up.</strong>
            <p>Keep your momentum going. Your next opportunity is out there.</p>
          </div>
          <a className="nav-item help-link" href="mailto:support@jobtrack.app"><CircleHelp size={17} />Help &amp; support</a>
          <div className="profile-row">
            <span className="profile-avatar">{getInitials(user.name, user.email)}</span>
            <span className="profile-copy"><strong>{user.name}</strong><small>{user.email}</small></span>
            <button
              className="icon-button profile-menu"
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>Applications</strong></div>
          <button className="topbar-action" type="button" onClick={openCreateForm}><Plus size={16} /> Quick add</button>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <span className="eyebrow">YOUR CAREER, IN ONE PLACE</span>
              <h1>Good things take <span>tracking.</span></h1>
              <p>Stay on top of every opportunity and keep your search moving forward.</p>
            </div>
            <button className="button button-primary add-button" type="button" onClick={openCreateForm}>
              <Plus size={17} strokeWidth={2.3} /> Add application
            </button>
          </section>

          <div id="overview">
            <DashboardStats stats={stats} />
          </div>

          <section id="applications" className="applications-section">
            <div className="section-heading">
              <div>
                <h2>Your applications</h2>
                <p>A little progress each day adds up to big results.</p>
              </div>
            </div>

            <div className="toolbar">
              <div className="filter-tabs" role="tablist" aria-label="Filter by status">
                {filters.map((filter) => (
                  <button
                    className={`filter-tab ${activeFilter === filter ? 'selected' : ''}`}
                    type="button"
                    role="tab"
                    aria-selected={activeFilter === filter}
                    key={filter}
                    onClick={() => handleFilterChange(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>
              <label className="search-field">
                <Search size={16} aria-hidden="true" />
                <span className="sr-only">Search company or role</span>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={search}
                  onChange={(event) => handleSearchChange(event.target.value)}
                  placeholder="Search companies or roles..."
                />
                <kbd>/</kbd>
              </label>
            </div>

            {error && (
              <div className="error-banner" role="alert">
                <span>{error}</span>
                <button className="button button-quiet" type="button" onClick={() => loadData(search.trim(), activeFilter)}>Try again</button>
              </div>
            )}
            {successMessage && !error && (
              <div className="success-banner" role="status">
                <span>{successMessage}</span>
                <button type="button" aria-label="Dismiss notification" onClick={() => setSuccessMessage('')}>Dismiss</button>
              </div>
            )}

            <ApplicationList
              applications={applications}
              loading={loading}
              onEdit={openEditForm}
              onDelete={handleDelete}
              onStatusChange={handleStatusChange}
              onAddNote={handleAddNote}
              updatingId={updatingId}
            />

            {isEmpty && (
              <div className="empty-state">
                <span className="empty-icon"><BriefcaseBusiness size={22} /></span>
                <h3>{hasFilters ? 'No matching applications' : 'Your next chapter starts here'}</h3>
                <p>{hasFilters ? 'Try another search or status filter.' : 'Add the first role you applied for and keep your search organized.'}</p>
                {!hasFilters && <button className="button button-primary" type="button" onClick={openCreateForm}><Plus size={16} />Add your first application</button>}
              </div>
            )}

            {!loading && pagination.total > 0 && (
              <div className="list-footer pagination-footer">
                <span>
                  Showing <strong>{(pagination.page - 1) * pagination.limit + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)}</strong> of <strong>{pagination.total}</strong>
                </span>
                <div className="pagination-controls" aria-label="Application pages">
                  <button
                    className="button button-quiet"
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                  >
                    Previous
                  </button>
                  <span>Page {pagination.page} of {pagination.totalPages}</span>
                  <button
                    className="button button-quiet"
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((current) => Math.min(pagination.totalPages, current + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="dashboard-insights" aria-label="Job search insights">
            <MonthlyActivity months={stats.monthlyApplications || []} />
            <UpcomingActivities activities={upcomingActivities} />
          </section>
        </div>
      </main>

      {modalOpen && (
        <ApplicationForm
          application={editingApplication}
          savedSuggestions={savedSuggestions}
          suggestionsLoading={suggestionsLoading}
          suggestionsError={suggestionsError}
          saving={saving}
          error={modalError}
          onClose={() => {
            setModalOpen(false)
            setModalError('')
          }}
          onSubmit={handleSave}
        />
      )}
    </div>
  )
}

export default App

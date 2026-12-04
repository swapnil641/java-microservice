
import { useState } from 'react'
import {
  LayoutDashboard,
  Server,
  Users,
  Activity,
  Settings,
  Bell,
  Search,
  Menu,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Clock3,
  GitBranch,
  Terminal,
  Cpu,
  HardDrive,
  Zap,
  MoreHorizontal,
  Plus,
  Globe,
} from 'lucide-react'
import './App.css'

const services = [
  {
    name: 'Hello Service',
    description: 'Spring Boot · Port 8081',
    endpoint: '30081',
    status: 'Operational',
    uptime: '99.98%',
    icon: Globe,
    color: 'purple',
  },
  {
    name: 'User Service',
    description: 'Spring Boot · Port 8082',
    endpoint: '30082',
    status: 'Operational',
    uptime: '99.95%',
    icon: Users,
    color: 'blue',
  },
]

const activities = [
  { title: 'Hello Service deployed', detail: 'Kubernetes deployment successful', time: '2 minutes ago', type: 'success' },
  { title: 'Docker image pushed', detail: 'Image uploaded to Amazon ECR', time: '18 minutes ago', type: 'success' },
  { title: 'Jenkins pipeline completed', detail: 'Build and deployment successful', time: '32 minutes ago', type: 'success' },
  { title: 'User Service health check', detail: 'Application responding normally', time: '1 hour ago', type: 'success' },
]

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [selectedService, setSelectedService] = useState(null)
  const [helloResponse, setHelloResponse] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [newUser, setNewUser] = useState({ name: '', email: '' })

  const openHelloService = async () => {
    setSelectedService('hello')
    setLoading(true)
    setError('')
    setHelloResponse('')
    try {
      const response = await fetch('/hello')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      setHelloResponse(await response.text())
    } catch (err) {
      setError(`Hello Service error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const loadUsers = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/users')
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = await response.json()
      setUsers(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(`User Service error: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const openUserService = () => {
    setSelectedService('users')
    loadUsers()
  }

  const addUser = async (event) => {
    event.preventDefault()
    setError('')
    try {
      const response = await fetch('/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      setNewUser({ name: '', email: '' })
      await loadUsers()
    } catch (err) {
      setError(`Could not add user: ${err.message}`)
    }
  }

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return
    setError('')
    try {
      const response = await fetch(`/users/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      await loadUsers()
    } catch (err) {
      setError(`Could not delete user: ${err.message}`)
    }
  }

  const navigation = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'Services', icon: Server },
    { label: 'Users', icon: Users },
    { label: 'Activity', icon: Activity },
  ]

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-icon"><Zap size={22} /></div>
          <div>
            <h2>Dev<span>Flow</span></h2>
            <p>CONTROL CENTER</p>
          </div>
        </div>

        <div className="workspace">
          <div className="workspace-avatar">S</div>
          <div className="workspace-info">
            <strong>My Workspace</strong>
            <span>Developer Plan</span>
          </div>
          <MoreHorizontal size={19} />
        </div>

        <p className="nav-heading">WORKSPACE</p>
        <nav className="navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? 'active' : ''}`}
              onClick={() => {
                setActivePage(label)
                setSidebarOpen(false)
              }}
            >
              <Icon size={19} />
              <span>{label}</span>
              {label === 'Services' && <span className="nav-count">2</span>}
            </button>
          ))}
        </nav>

        <p className="nav-heading tools-heading">DEVELOPER TOOLS</p>
        <nav className="navigation">
          <button className="nav-item" onClick={() => setActivePage('Infrastructure')}>
            <Cpu size={19} /><span>Infrastructure</span>
          </button>
          <button className="nav-item" onClick={() => setActivePage('Terminal')}>
            <Terminal size={19} /><span>Terminal</span>
          </button>
          <button className="nav-item" onClick={() => setActivePage('Settings')}>
            <Settings size={19} /><span>Settings</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="github-card">
            <GitBranch size={20} />
            <div>
              <strong>Open Source</strong>
              <span>Built for developers</span>
            </div>
            <ArrowUpRight size={15} />
          </div>
          <div className="profile">
            <div className="profile-avatar">SP</div>
            <div className="profile-info">
              <strong>Swapnil Pawar</strong>
              <span>DevOps Engineer</span>
            </div>
            <MoreHorizontal size={19} />
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <button className="sidebar-overlay" onClick={() => setSidebarOpen(false)} aria-label="Close menu" />
      )}

      <main className="main-content">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activePage}</strong>
          </div>
          <div className="topbar-actions">
            <button className="search-button"><Search size={17} /><span>Search</span><kbd>⌘ K</kbd></button>
            <button className="icon-button notification-button" aria-label="Notifications">
              <Bell size={19} /><i />
            </button>
            <div className="top-avatar">SP</div>
          </div>
        </header>

        <div className="page-container">
          <section className="welcome-section">
            <div>
              <div className="eyebrow"><span className="live-dot" /> SYSTEM OVERVIEW</div>
              <h1>Good to see you, <span>Swapnil.</span></h1>
              <p>Here's what's happening with your infrastructure today.</p>
            </div>
            <button className="primary-button" onClick={() => setActivePage('Services')}>
              <Plus size={17} /> Explore services
            </button>
          </section>

          <section className="system-banner">
            <div className="banner-icon"><Activity size={22} /></div>
            <div className="banner-copy">
              <strong>All systems operational</strong>
              <span>Your microservices are responding and your cluster is healthy.</span>
            </div>
            <div className="banner-status"><span /> HEALTHY</div>
          </section>

          <section className="metrics-grid">
            <div className="metric-card">
              <div className="metric-top">
                <span>Total Services</span>
                <div className="metric-icon purple"><Server size={19} /></div>
              </div>
              <div className="metric-value">02 <span className="metric-change positive"><ArrowUpRight size={14} /> Active</span></div>
              <p>Deployed microservices</p>
              <div className="metric-line purple-line" />
            </div>

            <div className="metric-card">
              <div className="metric-top">
                <span>System Uptime</span>
                <div className="metric-icon green"><Activity size={19} /></div>
              </div>
              <div className="metric-value">99.98<span className="metric-unit">%</span></div>
              <p><span className="positive-text"><ArrowUpRight size={13} /> Stable</span> · Last 30 days</p>
              <div className="metric-line green-line" />
            </div>

            <div className="metric-card">
              <div className="metric-top">
                <span>Deployments</span>
                <div className="metric-icon blue"><Zap size={19} /></div>
              </div>
              <div className="metric-value">24 <span className="metric-change positive"><ArrowUpRight size={14} /> +12%</span></div>
              <p>Successful this month</p>
              <div className="metric-line blue-line" />
            </div>

            <div className="metric-card">
              <div className="metric-top">
                <span>Response Time</span>
                <div className="metric-icon orange"><Clock3 size={19} /></div>
              </div>
              <div className="metric-value">42<span className="metric-unit">ms</span></div>
              <p><span className="positive-text"><ArrowDownRight size={13} /> Fast</span> · Average latency</p>
              <div className="metric-line orange-line" />
            </div>
          </section>

          <section className="content-grid">
            <div className="panel services-panel">
              <div className="panel-header">
                <div>
                  <h2>Microservices</h2>
                  <p>Monitor your deployed applications</p>
                </div>
                <button className="text-button" onClick={() => setActivePage('Services')}>View all <ArrowUpRight size={15} /></button>
              </div>

              <div className="service-list">
                {services.map(({ name, description, endpoint, status, uptime, icon: Icon, color }) => (
                  <div
                    className="service-row"
                    key={name}
                    role="button"
                    tabIndex={0}
                    onClick={() => name === 'Hello Service' ? openHelloService() : openUserService()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        name === 'Hello Service' ? openHelloService() : openUserService()
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className={`service-icon ${color}`}><Icon size={21} /></div>
                    <div className="service-details">
                      <strong>{name}</strong>
                      <span>{description}</span>
                    </div>
                    <div className="service-meta">
                      <span className="service-status"><i /> {status}</span>
                      <span className="service-uptime">{uptime} uptime</span>
                    </div>
                    <button className="icon-button small-icon" aria-label={`More options for ${name}`}><MoreHorizontal size={19} /></button>
                  </div>
                ))}
              </div>
              <div className="panel-footer">
                <span><CheckCircle2 size={15} /> 2 of 2 services running</span>
                <span>NGINX Ingress · HTTP 30080 / HTTPS 30443</span>
              </div>
            </div>

            <div className="panel cluster-panel">
              <div className="panel-header">
                <div>
                  <h2>Infrastructure</h2>
                  <p>Kubernetes cluster overview</p>
                </div>
                <button className="icon-button small-icon" aria-label="Infrastructure options"><MoreHorizontal size={19} /></button>
              </div>
              <div className="cluster-visual">
                <div className="cluster-ring"><div><Server size={25} /><strong>1</strong><span>NODE</span></div></div>
                <div className="cluster-info">
                  <strong>Control Plane</strong>
                  <span className="service-status"><i /> Ready</span>
                  <small>Kubernetes v1.37.2</small>
                </div>
              </div>
              <div className="resource-item">
                <div><span><Cpu size={15} /> CPU</span><strong>Monitoring required</strong></div>
                <div className="resource-track"><span className="resource-purple" /></div>
              </div>
              <div className="resource-item">
                <div><span><HardDrive size={15} /> Memory</span><strong>Monitoring required</strong></div>
                <div className="resource-track"><span className="resource-blue" /></div>
              </div>
              <div className="cluster-footer"><span>Single-node cluster</span><span>Calico networking</span></div>
            </div>
          </section>

          <section className="panel activity-panel">
            <div className="panel-header">
              <div>
                <h2>Recent Activity</h2>
                <p>Latest events across your environment</p>
              </div>
              <button className="text-button" onClick={() => setActivePage('Activity')}>View activity <ArrowUpRight size={15} /></button>
            </div>
            <div className="activity-list">
              {activities.map((activity, index) => (
                <div className="activity-row" key={activity.title}>
                  <div className="activity-indicator"><CheckCircle2 size={17} /></div>
                  <div className="activity-copy">
                    <strong>{activity.title}</strong>
                    <span>{activity.detail}</span>
                  </div>
                  <time>{activity.time}</time>
                </div>
              ))}
            </div>
          </section>


          {selectedService && (
            <div className="panel" style={{ marginTop: '20px', padding: '24px' }}>
              <div className="panel-header">
                <div>
                  <h2>{selectedService === 'hello' ? 'Hello Service' : 'User Management'}</h2>
                  <p>{selectedService === 'hello' ? 'Live Java microservice response' : 'Manage users through User Service'}</p>
                </div>
                <button className="text-button" onClick={() => setSelectedService(null)}>Close ×</button>
              </div>

              {error && <p style={{ color: '#f87171' }}>{error}</p>}
              {loading && <p>Loading...</p>}

              {selectedService === 'hello' && !loading && (
                <p style={{ color: '#4adea8' }}>{helloResponse || 'No response received'}</p>
              )}

              {selectedService === 'users' && (
                <>
                  <form onSubmit={addUser} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
                    <input required placeholder="Name" value={newUser.name}
                      onChange={(e) => setNewUser({ ...newUser, name: e.target.value })} />
                    <input required type="email" placeholder="Email" value={newUser.email}
                      onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} />
                    <button className="primary-button" type="submit"><Plus size={16} /> Add User</button>
                    <button className="text-button" type="button" onClick={loadUsers}>Refresh</button>
                  </form>

                  {!loading && users.length === 0 && <p>No users found.</p>}

                  {users.map((user) => (
                    <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #222a3e', gap: '12px' }}>
                      <div>
                        <strong>{user.name}</strong>
                        <p>{user.email}</p>
                      </div>
                      <button className="text-button" onClick={() => deleteUser(user.id)}>Delete</button>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          <footer className="page-footer">
            <span>© 2026 DevFlow Control Center</span>
            <span><i /> All services connected</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App

import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import logo from '../assets/logo.png';

interface LayoutProps {
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Tableau de bord', icon: 'grid' },
  { to: '/services', label: 'Services', icon: 'building' },
  { to: '/queues', label: "Files d'attente", icon: 'list' },
  { to: '/tickets', label: 'Tickets', icon: 'ticket' },
  { to: '/agents', label: 'Agents', icon: 'users' },
];

const NAV_ICONS: Record<string, React.ReactNode> = {
  grid: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  ),
  building: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="2" width="16" height="20" rx="1.5" /><line x1="8" y1="7" x2="8" y2="7.01" /><line x1="12" y1="7" x2="12" y2="7.01" /><line x1="16" y1="7" x2="16" y2="7.01" /><line x1="8" y1="11" x2="8" y2="11.01" /><line x1="12" y1="11" x2="12" y2="11.01" /><line x1="16" y1="11" x2="16" y2="11.01" /><line x1="9" y1="22" x2="9" y2="17" /><line x1="15" y1="22" x2="15" y2="17" />
    </svg>
  ),
  list: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  ),
  ticket: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2z" /><line x1="13" y1="5" x2="13" y2="19" strokeDasharray="2 2" />
    </svg>
  ),
  users: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  agent: (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" />
    </svg>
  ),
};

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';
  const isAgent = user?.role === 'AGENT';

  const currentLabel = isAgent
    ? 'Mon Guichet'
    : NAV_ITEMS.find((item) => location.pathname.startsWith(item.to))?.label || 'QueuePay Admin';

  return (
    <div className="qp-layout">
      <style>{`
        html, body, #root {
          width: 100% !important;
          max-width: none !important;
          margin: 0 !important;
          padding: 0 !important;
          text-align: left !important;
        }
        body { background: #FAFAF7; }
      `}</style>
      <style>{LAYOUT_STYLES}</style>

      <aside className="qp-sidebar">
        <div className="qp-sidebar-logo">
          <div className="qp-logo-mark">
            <img src={logo} alt="QueuePay" />
          </div>
          <div>
            <h2>QueuePay</h2>
            <span className="qp-logo-sub">{isAgent ? 'Agent' : 'Admin'}</span>
          </div>
        </div>

        <nav className="qp-nav">
          {NAV_ITEMS.map((item) => {
            // Un agent ne voit que son propre espace, jamais les pages admin
            if (isAgent) return null;
            const active = location.pathname.startsWith(item.to);
            return (
              <Link key={item.to} to={item.to} className={`qp-nav-link ${active ? 'qp-nav-link-active' : ''}`}>
                <span className="qp-nav-icon">{NAV_ICONS[item.icon]}</span>
                {item.label}
              </Link>
            );
          })}
          {/* Afficher "Mon Guichet" uniquement aux agents */}
          {isAgent && (
            <Link to="/agent" className="qp-nav-link qp-nav-link-active">
              <span className="qp-nav-icon">{NAV_ICONS['agent']}</span>
              Mon Guichet
            </Link>
          )}
        </nav>

        <div className="qp-user">
          <div className="qp-user-avatar">
            {(user?.firstName?.[0] || 'U')}{(user?.lastName?.[0] || '')}
          </div>
          <div className="qp-user-info">
            <div className="qp-user-name">{user?.firstName} {user?.lastName}</div>
            <div className="qp-user-phone">{user?.phone}</div>
          </div>
          <button onClick={handleLogout} className="qp-logout-btn" aria-label="Se déconnecter">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>

      <div className="qp-main">
        <header className="qp-header">
          <h1 className="qp-header-title">{currentLabel}</h1>
        </header>
        <div className="qp-content">
          {children}
        </div>
      </div>
    </div>
  );
};

const LAYOUT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');

  .qp-layout {
    --paper: #FAFAF7;
    --panel: #FFFFFF;
    --ink: #14161C;
    --ink-2: #1E212B;
    --muted: #6C6F7A;
    --stroke: rgba(255,255,255,0.08);
    --orange: #FF6A45;
    --orange-deep: #E8552F;
    --orange-soft: rgba(255, 106, 69, 0.14);
    --lav: #7C5CFC;
    --danger: #E14B3D;

    display: flex;
    min-height: 100vh;
    width: 100%;
    background: var(--paper);
    font-family: 'Inter', sans-serif;
  }

  .qp-layout * { box-sizing: border-box; }

  .qp-sidebar {
    width: 260px;
    flex-shrink: 0;
    background: var(--ink);
    color: #F4F3EF;
    padding: 22px 18px;
    display: flex;
    flex-direction: column;
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
  }

  .qp-sidebar-logo {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 6px 22px;
    border-bottom: 1px solid var(--stroke);
    margin-bottom: 18px;
  }

  .qp-logo-mark {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: var(--panel);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 5px;
    flex-shrink: 0;
  }

  .qp-logo-mark img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .qp-sidebar-logo h2 {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 17px;
    font-weight: 700;
    margin: 0;
    color: #FFFFFF;
  }

  .qp-logo-sub {
    font-size: 12px;
    color: rgba(244,243,239,0.5);
  }

  .qp-nav {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 3px;
    padding-top: 6px;
  }

  .qp-nav-link {
    display: flex;
    align-items: center;
    gap: 11px;
    color: rgba(244,243,239,0.68);
    text-decoration: none;
    padding: 11px 14px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 500;
    transition: background 0.15s ease, color 0.15s ease;
  }

  .qp-nav-link:hover {
    background: rgba(255,255,255,0.06);
    color: #FFFFFF;
  }

  .qp-nav-link-active {
    background: var(--orange-soft);
    color: var(--orange);
  }

  .qp-nav-icon {
    display: flex;
    flex-shrink: 0;
  }

  .qp-user {
    border-top: 1px solid var(--stroke);
    padding-top: 16px;
    margin-top: 16px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .qp-user-avatar {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--lav);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    font-weight: 700;
    flex-shrink: 0;
  }

  .qp-user-info {
    flex: 1;
    min-width: 0;
  }

  .qp-user-name {
    font-weight: 600;
    font-size: 13.5px;
    color: #FFFFFF;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .qp-user-phone {
    font-size: 11.5px;
    color: rgba(244,243,239,0.5);
  }

  .qp-logout-btn {
    background: transparent;
    border: 1px solid rgba(225, 75, 61, 0.45);
    color: var(--danger);
    width: 32px;
    height: 32px;
    border-radius: 9px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: background 0.15s ease;
  }

  .qp-logout-btn:hover {
    background: rgba(225, 75, 61, 0.12);
  }

  .qp-main {
    margin-left: 260px;
    flex: 1;
    min-width: 0;
    width: calc(100% - 260px);
    display: flex;
    flex-direction: column;
  }

  .qp-header {
    background: var(--panel);
    padding: 18px 28px;
    border-bottom: 1px solid rgba(20,22,28,0.06);
    display: flex;
    align-items: center;
  }

  .qp-header-title {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 17px;
    font-weight: 700;
    color: var(--ink);
    margin: 0;
  }

  .qp-content {
    flex: 1;
    width: 100%;
  }

  @media (max-width: 900px) {
    .qp-sidebar { width: 220px; }
    .qp-main { margin-left: 220px; width: calc(100% - 220px); }
  }
`;

export default Layout;
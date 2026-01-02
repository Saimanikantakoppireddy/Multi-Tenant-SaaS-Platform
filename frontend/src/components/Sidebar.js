import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CheckSquare, Settings, LogOut } from 'lucide-react';
import api from '../services/api';

const Sidebar = () => {
  const [user, setUser] = React.useState(null);

  React.useEffect(() => {
    // Fetch user using our configured API service
    api.get('/auth/me')
      .then(res => setUser(res.data.user))
      .catch((err) => console.error("Sidebar user fetch failed", err));
  }, []);

  return (
    <aside style={{
      width: '260px',
      backgroundColor: 'var(--bg-sidebar)',
      borderRight: '1px solid #1e293b',
      display: 'flex',
      flexDirection: 'column',
      padding: 'var(--spacing-md)',
      color: 'var(--text-sidebar-secondary)'
    }}>
      <div style={{ marginBottom: 'var(--spacing-xl)', padding: 'var(--spacing-sm)' }}>
        <h2 style={{ margin: 0, color: 'var(--text-sidebar-primary)', fontWeight: 700, letterSpacing: '-0.025em', fontSize: '1.25rem' }}>
          <span style={{ color: 'var(--accent-primary)' }}>SaaS</span>
          <span style={{ opacity: 0.9 }}>Platform</span>
        </h2>
      </div>

      <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
        <NavLink to="/" className={({ isActive }) => `btn ${isActive ? 'active' : ''}`} style={({ isActive }) => ({
          justifyContent: 'flex-start',
          backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
          color: isActive ? '#ffffff' : 'var(--text-sidebar-secondary)',
          fontWeight: isActive ? 600 : 500,
          border: 'none',
          padding: '0.75rem 1rem'
        })}>
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>

        {user?.role === 'tenant_admin' && (
          <NavLink to="/users" className={({ isActive }) => `btn ${isActive ? 'active' : ''}`} style={({ isActive }) => ({
            justifyContent: 'flex-start',
            backgroundColor: isActive ? 'var(--accent-primary)' : 'transparent',
            color: isActive ? '#ffffff' : 'var(--text-sidebar-secondary)',
            fontWeight: isActive ? 600 : 500,
            border: 'none',
            padding: '0.75rem 1rem'
          })}>
            <CheckSquare size={18} />
            Team Members
          </NavLink>
        )}
      </nav>

      <div style={{
        marginTop: 'auto',
        padding: '1rem',
        backgroundColor: 'rgba(255,255,255,0.05)',
        borderRadius: 'var(--radius-md)',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }}>
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-sidebar-primary)' }}>
          {user?.email || 'User'}
        </div>
        <div style={{
          alignSelf: 'flex-start',
          fontSize: '0.7rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          padding: '0.1rem 0.5rem',
          borderRadius: '4px',
          backgroundColor: user?.role === 'tenant_admin' ? 'var(--accent-primary)' : '#475569',
          color: 'white',
          fontWeight: 700
        }}>
          {user?.role?.replace('_', ' ') || 'GUEST'}
        </div>
        <button
          className="btn"
          style={{
            justifyContent: 'flex-start',
            color: 'var(--text-sidebar-muted)',
            padding: '0',
            marginTop: '0.5rem',
            fontSize: '0.8rem'
          }}
          onClick={() => {
            localStorage.removeItem('token');
            window.location.href = '/';
          }}
        >
          <LogOut size={14} style={{ marginRight: '0.5rem' }} />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, ChevronRight, Clock, LogOut, Menu, PanelLeft, User } from 'lucide-react';
import { getNavGroupsForRole } from '../constants/navigation';
import { listNotifications, markAllNotificationsRead, markNotificationRead } from '../api/parcelApi';

function findRouteMeta(tabId, role) {
  for (const grp of getNavGroupsForRole(role)) {
    const match = grp.items.find((item) => item.id === tabId);
    if (match) {
      return { group: grp.group, label: match.label };
    }
  }
  return { group: 'Operations', label: 'Dashboard' };
}

function getInitials(name) {
  const parts = String(name || 'AM').trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
}

export default function TopBar({
  activeTab,
  onToggleSidebar,
  onToggleMobileDrawer,
  user,
  onLogout,
  onNavigate,
}) {
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => {
      setClock(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    function loadNotifs() {
      listNotifications()
        .then((rows) => {
          if (active && Array.isArray(rows)) setNotifications(rows);
        })
        .catch(() => {});
    }
    loadNotifs();
    const timer = setInterval(loadNotifs, 25000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeTab]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const meta = findRouteMeta(activeTab, user?.role);
  const unreadCount = notifications.filter((n) => !n.readFlag).length;
  const displayName = user?.fullName || user?.username || 'Operator';

  function handleHeaderToggle() {
    if (window.innerWidth <= 960) {
      onToggleMobileDrawer();
    } else {
      onToggleSidebar();
    }
  }

  return (
    <div className="floating-header-wrap no-print">
      <header className="floating-header">
        <div className="header-left">
          <button
            type="button"
            className="header-toggle-btn"
            onClick={handleHeaderToggle}
            aria-label="Toggle Navigation"
            title="Toggle Sidebar"
          >
            <span className="desktop-only-icon">
              <PanelLeft size={18} />
            </span>
          </button>

          <div className="header-title-block">
            <div className="header-breadcrumb">
              <span>AMMU PARCEL SERVICE</span>
              <ChevronRight size={12} />
              <span>{meta.group}</span>
            </div>
            <h2 className="header-page-title">{meta.label}</h2>
          </div>
        </div>

        <div className="header-right">
          <div className="header-clock tabular" title="Current Local Time">
            <Clock size={14} />
            <span>{clock}</span>
          </div>

          <div className="profile-menu-wrap" ref={notifRef}>
            <button
              type="button"
              className="header-toggle-btn"
              style={{ position: 'relative' }}
              onClick={() => setNotifOpen((o) => !o)}
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell size={16} />
              {unreadCount > 0 && <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className="profile-dropdown notif-dropdown" role="menu">
                <div className="profile-dropdown-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Notifications ({unreadCount} unread)</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="btn-link"
                      style={{ fontSize: '11px' }}
                      onClick={() => {
                        markAllNotificationsRead().then(() => {
                          setNotifications((prev) => prev.map((n) => ({ ...n, readFlag: true })));
                        });
                      }}
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length === 0 ? (
                  <div style={{ padding: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                    No notifications yet.
                  </div>
                ) : (
                  notifications.slice(0, 12).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className="profile-dropdown-item"
                      style={{
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '2px',
                        background: n.readFlag ? 'transparent' : 'var(--orange-light)',
                      }}
                      onClick={() => {
                        if (!n.readFlag) {
                          markNotificationRead(n.id).catch(() => {});
                          setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, readFlag: true } : x)));
                        }
                        if (n.parcelNo && onNavigate) {
                          setNotifOpen(false);
                          onNavigate('track');
                        }
                      }}
                    >
                      <strong style={{ fontSize: '12px', color: 'var(--navy-primary)' }}>{n.title}</strong>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-secondary)', textAlign: 'left' }}>{n.message}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="profile-menu-wrap" ref={profileRef}>
            <button
              type="button"
              className="profile-trigger"
              onClick={() => setProfileOpen((o) => !o)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
            >
              <span className="profile-avatar">{getInitials(displayName)}</span>
              <span className="profile-meta">
                <span className="profile-name" style={{ display: 'block' }}>
                  {displayName}
                </span>
                <span className="profile-role" style={{ display: 'block' }}>
                  {user?.role || 'ADMIN'}
                </span>
              </span>
              <ChevronDown size={15} color="#64748B" />
            </button>

            {profileOpen && (
              <div className="profile-dropdown" role="menu">
                <div className="profile-dropdown-head">
                  Signed in as <strong>{user?.username || 'admin'}</strong> ({user?.role})
                </div>
                {onNavigate && (
                  <button
                    type="button"
                    className="profile-dropdown-item"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('profile');
                    }}
                  >
                    <User size={15} />
                    <span>My Profile</span>
                  </button>
                )}
                <button
                  type="button"
                  className="profile-dropdown-item"
                  role="menuitem"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                >
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            className="header-toggle-btn mobile-menu-trigger"
            onClick={onToggleMobileDrawer}
            aria-label="Open Menu"
            style={{ display: 'none' }}
          >
            <Menu size={18} />
          </button>
        </div>
      </header>
    </div>
  );
}

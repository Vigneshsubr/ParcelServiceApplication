import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  Compass,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { getNavGroupsForRole } from '../constants/navigation';

const GROUP_ICONS = {
  Operations: BarChart3,
  Network: Compass,
  'Reports & Docs': ClipboardList,
  Administration: ShieldCheck,
  Account: UserCircle2,
  'Customer Portal': BarChart3,
};

function BrandTruckLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="2" y="6" width="14" height="12" rx="2.5" fill="#FFFFFF" />
      <path d="M16 10H22L25.5 14.5V18H16V10Z" fill="#172B4D" />
      <rect x="18" y="11.5" width="4" height="3.2" rx="0.8" fill="#DBEAFE" />
      <circle cx="7.5" cy="20" r="2.6" fill="#172B4D" stroke="#FFFFFF" strokeWidth="1.2" />
      <circle cx="21" cy="20" r="2.6" fill="#172B4D" stroke="#FFFFFF" strokeWidth="1.2" />
    </svg>
  );
}

export default function Sidebar({
  activeTab,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userRole = 'ADMIN',
}) {
  const navGroups = useMemo(() => getNavGroupsForRole(userRole), [userRole]);

  const activeGroupName = useMemo(() => {
    const found = navGroups.find((g) => g.items.some((item) => item.id === activeTab));
    return found?.group || navGroups[0]?.group || '';
  }, [navGroups, activeTab]);

  const [openGroup, setOpenGroup] = useState(activeGroupName);
  const [trackedActiveGroup, setTrackedActiveGroup] = useState(activeGroupName);

  if (activeGroupName !== trackedActiveGroup) {
    setTrackedActiveGroup(activeGroupName);
    setOpenGroup(activeGroupName);
  }

  useEffect(() => {
    if (!mobileOpen) return undefined;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  function handleSelect(tabId) {
    onNavigate(tabId);
    onCloseMobile();
  }

  function handleToggleGroup(groupName) {
    setOpenGroup((prev) => (prev === groupName ? '' : groupName));
  }

  return (
    <>
      <div
        className={`sidebar-backdrop no-print ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />

      <aside
        className={`sidebar no-print ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}
        aria-label="Sidebar Navigation"
      >
        <div className="sidebar-top">
          <button
            type="button"
            className="sidebar-brand"
            onClick={() => handleSelect(userRole === 'CUSTOMER' ? 'customer-dashboard' : 'dashboard')}
            title="AMMU PARCEL SERVICE"
          >
            <div className="brand-mark brand-mark-glow">
              <BrandTruckLogo />
            </div>
            {!collapsed && (
              <div className="brand-text-wrap">
                <div className="brand-title">AMMU PARCEL</div>
                <div className="brand-sub">EXPRESS DISPATCH</div>
              </div>
            )}
          </button>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronsRight size={15} /> : <ChevronsLeft size={15} />}
          </button>
        </div>

        <nav className="sidebar-scroll">
          {navGroups.map((grp) => {
            const GroupIcon = GROUP_ICONS[grp.group] || BarChart3;
            const hasActive = grp.items.some((i) => i.id === activeTab);
            const isOpen = navGroups.length === 1 || openGroup === grp.group;

            if (collapsed) {
              return (
                <div key={grp.group} className="sidebar-group">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`sidebar-item ${isActive ? 'active' : ''}`}
                        data-tooltip={item.label}
                        title={item.label}
                        onClick={() => handleSelect(item.id)}
                      >
                        <Icon size={15} className="sidebar-item-icon" />
                      </button>
                    );
                  })}
                </div>
              );
            }

            return (
              <div key={grp.group} className="sidebar-group">
                <button
                  type="button"
                  className={`sidebar-group-toggle ${isOpen ? 'open' : ''} ${hasActive ? 'has-active' : ''}`}
                  onClick={() => handleToggleGroup(grp.group)}
                  aria-expanded={isOpen}
                >
                  <span className="sidebar-group-title-wrap">
                    <GroupIcon size={14} className="sidebar-group-icon" />
                    <span>{grp.group}</span>
                  </span>
                  <span className="sidebar-group-right">
                    <span className="sidebar-group-count">{grp.items.length}</span>
                    {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </span>
                </button>

                {isOpen && (
                  <div className="sidebar-submenu">
                    {grp.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`sidebar-item sidebar-subitem ${isActive ? 'active' : ''}`}
                          onClick={() => handleSelect(item.id)}
                        >
                          <Icon size={14} className="sidebar-item-icon" />
                          <span className="sidebar-item-label">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {!collapsed && (
          <div className="sidebar-footer">
            <span>AMMU PARCEL SERVICE</span>
          </div>
        )}
      </aside>
    </>
  );
}

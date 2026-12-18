import { useEffect, useState } from 'react';
import './App.css';
import {
  getCurrentUser,
  getStoredAuth,
  logout,
  saveStoredAuth,
  setOnUnauthorized,
} from './api/parcelApi';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import FloatingDecor from './components/FloatingDecor';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AddParcelPage from './pages/AddParcelPage';
import TodaysBookingsPage from './pages/TodaysBookingsPage';
import ReceiptPage from './pages/ReceiptPage';
import DeliveriesPage from './pages/DeliveriesPage';
import ShopsPage from './pages/ShopsPage';
import RoutesPage from './pages/RoutesPage';
import DailyReportPage from './pages/DailyReportPage';
import DailyAssignmentPage from './pages/DailyAssignmentPage';
import DeliveryConfirmationPage from './pages/DeliveryConfirmationPage';
import FailedReturnsPage from './pages/FailedReturnsPage';
import CustomerDashboardPage from './pages/CustomerDashboardPage';
import TrackParcelPage from './pages/TrackParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import ProfilePage from './pages/ProfilePage';
import CustomersPage from './pages/CustomersPage';
import StaffManagementPage from './pages/StaffManagementPage';
import AreasRatesPage from './pages/AreasRatesPage';
import PaymentsPage from './pages/PaymentsPage';
import SettingsPage from './pages/SettingsPage';

const SIDEBAR_STORAGE_KEY = 'ammu_sidebar_collapsed';

function defaultTabForRole(role) {
  const upper = String(role || '').toUpperCase();
  if (upper === 'CUSTOMER') return 'customer-dashboard';
  if (upper === 'STAFF') return 'delivery-confirm';
  return 'dashboard';
}

export default function App() {
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [authMessage, setAuthMessage] = useState('');
  const [activeTab, setActiveTab] = useState(() => defaultTabForRole(getStoredAuth()?.role));
  const [receiptParcelNo, setReceiptParcelNo] = useState('');
  const [trackCode, setTrackCode] = useState('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    setOnUnauthorized((msg) => {
      setAuth(null);
      setAuthMessage(msg || 'Session expired. Please sign in.');
    });
    return () => setOnUnauthorized(null);
  }, []);

  useEffect(() => {
    const stored = getStoredAuth();
    if (!stored?.token) return;
    let active = true;
    getCurrentUser()
      .then((fresh) => {
        if (active && fresh) {
          saveStoredAuth(fresh);
          setAuth(fresh);
        }
      })
      .catch(() => {
        if (active) {
          saveStoredAuth(null);
          setAuth(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  function navigateTo(tab) {
    setActiveTab(tab);
  }

  function openReceipt(parcelNo) {
    setReceiptParcelNo(parcelNo || '');
    setActiveTab('receipt');
  }

  function openTrack(code) {
    setTrackCode(code || '');
    setActiveTab('track');
  }

  function handleToggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  async function handleLogout() {
    await logout();
    setAuth(null);
    setAuthMessage('');
  }

  if (!auth?.token) {
    return (
      <LoginPage
        initialMessage={authMessage}
        onLoginSuccess={(loggedUser, pendingParcelNo = '') => {
          setAuth(loggedUser);
          setAuthMessage('');
          if (pendingParcelNo) {
            setReceiptParcelNo(pendingParcelNo);
            setActiveTab('receipt');
          } else {
            setActiveTab(defaultTabForRole(loggedUser?.role));
          }
        }}
      />
    );
  }

  const isCustomer = String(auth?.role || '').toUpperCase() === 'CUSTOMER';
  const isAdmin = String(auth?.role || '').toUpperCase() === 'ADMIN';

  return (
    <div className="app-shell">
      <Sidebar
        activeTab={activeTab}
        onNavigate={navigateTo}
        collapsed={sidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
        userRole={auth?.role}
      />

      <div className={`main-workspace ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <FloatingDecor variant="workspace" />
        <TopBar
          activeTab={activeTab}
          onToggleSidebar={handleToggleSidebar}
          onToggleMobileDrawer={() => setMobileDrawerOpen((o) => !o)}
          user={auth}
          onLogout={handleLogout}
          onNavigate={navigateTo}
        />

        <main className="page-container">
          {activeTab === 'customer-dashboard' && (
            <CustomerDashboardPage
              user={auth}
              onNavigate={navigateTo}
              onOpenReceipt={openReceipt}
              onTrackCode={openTrack}
            />
          )}
          {activeTab === 'delivery-confirm' && !isCustomer && (
            <DeliveryConfirmationPage user={auth} onOpenReceipt={openReceipt} />
          )}
          {activeTab === 'dashboard' && isAdmin && (
            <DashboardPage
              user={auth}
              onNavigate={navigateTo}
              onOpenReceipt={openReceipt}
            />
          )}
          {activeTab === 'track' && (
            <TrackParcelPage initialCode={trackCode} onOpenReceipt={openReceipt} />
          )}
          {activeTab === 'my-parcels' && (
            <MyParcelsPage onOpenReceipt={openReceipt} onTrackCode={openTrack} onNavigate={navigateTo} />
          )}
          {activeTab === 'add' && <AddParcelPage user={auth} onOpenReceipt={openReceipt} />}
          {activeTab === 'bookings' && !isCustomer && <TodaysBookingsPage onOpenReceipt={openReceipt} />}
          {activeTab === 'receipt' && <ReceiptPage initialParcelNo={receiptParcelNo} />}
          {activeTab === 'deliveries' && !isCustomer && <DeliveriesPage user={auth} onOpenReceipt={openReceipt} />}
          {activeTab === 'returns' && !isCustomer && <FailedReturnsPage user={auth} onOpenReceipt={openReceipt} />}
          {activeTab === 'shops' && !isCustomer && <ShopsPage user={auth} />}
          {activeTab === 'routes' && !isCustomer && <RoutesPage onOpenReceipt={openReceipt} />}
          {activeTab === 'daily' && !isCustomer && <DailyReportPage user={auth} onOpenReceipt={openReceipt} />}
          {activeTab === 'customers' && !isCustomer && <CustomersPage user={auth} onOpenReceipt={openReceipt} />}
          {activeTab === 'daily-assignment' && isAdmin && <DailyAssignmentPage onOpenReceipt={openReceipt} />}
          {activeTab === 'staff' && isAdmin && <StaffManagementPage />}
          {activeTab === 'areas' && isAdmin && <AreasRatesPage />}
          {activeTab === 'payments' && isAdmin && <PaymentsPage />}
          {activeTab === 'settings' && isAdmin && <SettingsPage />}
          {activeTab === 'profile' && <ProfilePage user={auth} onUserUpdated={setAuth} />}
        </main>
      </div>
    </div>
  );
}

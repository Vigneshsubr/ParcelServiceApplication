import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  getCurrentUser,
  initApiSession,
  logout,
  saveStoredAuth,
  setOnUnauthorized,
} from './src/api/parcelApi';
import MobileShell from './src/components/MobileShell';
import AddParcelScreen from './src/screens/AddParcelScreen';
import AreasRatesScreen from './src/screens/AreasRatesScreen';
import CustomerDashboardScreen from './src/screens/CustomerDashboardScreen';
import CustomersShopsScreen from './src/screens/CustomersShopsScreen';
import DailyReportScreen from './src/screens/DailyReportScreen';
import DailyAssignmentScreen from './src/screens/DailyAssignmentScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import DeliveriesScreen from './src/screens/DeliveriesScreen';
import FailedReturnsScreen from './src/screens/FailedReturnsScreen';
import LandingScreen from './src/screens/LandingScreen';
import LoginScreen from './src/screens/LoginScreen';
import MyParcelsScreen from './src/screens/MyParcelsScreen';
import PaymentsReportsScreen from './src/screens/PaymentsReportsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ReceiptScreen from './src/screens/ReceiptScreen';
import RoutesScreen from './src/screens/RoutesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SplashScreen from './src/screens/SplashScreen';
import StaffDashboardScreen from './src/screens/StaffDashboardScreen';
import StaffDeliveryConfirmScreen from './src/screens/StaffDeliveryConfirmScreen';
import StaffManagementScreen from './src/screens/StaffManagementScreen';
import TodaysBookingsScreen from './src/screens/TodaysBookingsScreen';
import TrackParcelScreen from './src/screens/TrackParcelScreen';

function defaultTabForRole(role) {
  const r = String(role || '').toUpperCase();
  if (r === 'CUSTOMER') return 'customer-dashboard';
  if (r === 'STAFF') return 'delivery-confirm';
  return 'dashboard';
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState(null);
  const [authMessage, setAuthMessage] = useState('');
  const [unauthView, setUnauthView] = useState('landing'); // 'landing' | 'login' | 'signup'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [receiptParcelNo, setReceiptParcelNo] = useState('');
  const [trackCode, setTrackCode] = useState('');

  useEffect(() => {
    setOnUnauthorized((msg) => {
      setAuth(null);
      setAuthMessage(msg || 'Session expired. Please sign in.');
    });

    let active = true;
    const minSplashDelay = new Promise((resolve) => setTimeout(resolve, 1800));

    Promise.all([initApiSession(), minSplashDelay])
      .then(([{ auth: stored }]) => {
        if (!active) return;
        setAuth(stored);
        if (stored?.role) {
          setActiveTab(defaultTabForRole(stored.role));
        }
        if (stored?.token) {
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
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });

    return () => {
      active = false;
      setOnUnauthorized(null);
    };
  }, []);

  function openReceipt(parcelNo) {
    setReceiptParcelNo(parcelNo || '');
    setActiveTab('receipt');
  }

  function openTrack(code) {
    setTrackCode(code || '');
    setActiveTab('track');
  }

  async function handleLogout() {
    await logout();
    setAuth(null);
    setAuthMessage('');
  }

  if (!ready) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SplashScreen />
      </SafeAreaProvider>
    );
  }

  if (!auth?.token) {
    if (unauthView === 'landing' && !authMessage) {
      return (
        <SafeAreaProvider>
          <StatusBar style="light" />
          <LandingScreen
            onGetStarted={() => setUnauthView('login')}
            onCreateAccount={() => setUnauthView('signup')}
          />
        </SafeAreaProvider>
      );
    }
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <LoginScreen
          initialMessage={authMessage}
          initialMode={unauthView === 'signup' ? 'signup' : 'login'}
          onBack={() => {
            setAuthMessage('');
            setUnauthView('landing');
          }}
          onLoginSuccess={(loggedUser) => {
            setAuth(loggedUser);
            setAuthMessage('');
            setUnauthView('landing');
            setActiveTab(defaultTabForRole(loggedUser?.role));
          }}
        />
      </SafeAreaProvider>
    );
  }

  const role = String(auth?.role || '').toUpperCase();
  const isCustomer = role === 'CUSTOMER';
  const isAdmin = role === 'ADMIN';

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <MobileShell activeTab={activeTab} onNavigate={setActiveTab} user={auth} onLogout={handleLogout}>
        {({ openDrawer, openNotifications, unreadCount }) => (
          <>
            {activeTab === 'customer-dashboard' && (
              <CustomerDashboardScreen
                user={auth}
                onNavigate={setActiveTab}
                onTrackCode={openTrack}
                onOpenReceipt={openReceipt}
                openNotifications={openNotifications}
                unreadCount={unreadCount}
              />
            )}
            {activeTab === 'delivery-confirm' && !isCustomer && (
              <StaffDeliveryConfirmScreen
                onOpenReceipt={openReceipt}
                openDrawer={openDrawer}
                openNotifications={openNotifications}
                unreadCount={unreadCount}
              />
            )}
            {activeTab === 'staff-dashboard' && (
              <StaffDashboardScreen
                user={auth}
                onNavigate={setActiveTab}
                onTrackCode={openTrack}
                onOpenReceipt={openReceipt}
                openDrawer={openDrawer}
                openNotifications={openNotifications}
                unreadCount={unreadCount}
              />
            )}
            {activeTab === 'dashboard' && isAdmin && (
              <DashboardScreen
                user={auth}
                onNavigate={setActiveTab}
                onOpenReceipt={openReceipt}
                openDrawer={openDrawer}
                openNotifications={openNotifications}
                unreadCount={unreadCount}
              />
            )}
            {activeTab === 'track' && (
              <TrackParcelScreen initialCode={trackCode} onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'my-parcels' && (
              <MyParcelsScreen
                onTrackCode={openTrack}
                onNavigate={setActiveTab}
                onOpenReceipt={openReceipt}
              />
            )}
            {activeTab === 'add' && <AddParcelScreen onOpenReceipt={openReceipt} />}
            {activeTab === 'bookings' && !isCustomer && (
              <TodaysBookingsScreen onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'receipt' && <ReceiptScreen initialParcelNo={receiptParcelNo} />}
            {activeTab === 'deliveries' && !isCustomer && (
              <DeliveriesScreen
                user={auth}
                onOpenReceipt={openReceipt}
                onTrackCode={openTrack}
                onNavigate={setActiveTab}
              />
            )}
            {activeTab === 'returns' && !isCustomer && (
              <FailedReturnsScreen user={auth} onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'daily-assignment' && isAdmin && (
              <DailyAssignmentScreen onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'customers-shops' && !isCustomer && (
              <CustomersShopsScreen user={auth} onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'staff-mgmt' && isAdmin && <StaffManagementScreen />}
            {activeTab === 'areas-rates' && isAdmin && <AreasRatesScreen />}
            {activeTab === 'payments-reports' && isAdmin && (
              <PaymentsReportsScreen onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'routes' && !isCustomer && <RoutesScreen onOpenReceipt={openReceipt} />}
            {activeTab === 'daily' && !isCustomer && (
              <DailyReportScreen onOpenReceipt={openReceipt} />
            )}
            {activeTab === 'settings' && isAdmin && (
              <SettingsScreen user={auth} onUserUpdated={setAuth} onLogout={handleLogout} />
            )}
            {activeTab === 'profile' && (
              <ProfileScreen user={auth} onUserUpdated={setAuth} onLogout={handleLogout} />
            )}
          </>
        )}
      </MobileShell>
    </SafeAreaProvider>
  );
}

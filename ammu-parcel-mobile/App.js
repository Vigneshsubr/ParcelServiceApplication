import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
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
import DashboardScreen from './src/screens/DashboardScreen';
import DeliveriesScreen from './src/screens/DeliveriesScreen';
import LoginScreen from './src/screens/LoginScreen';
import MyParcelsScreen from './src/screens/MyParcelsScreen';
import PaymentsReportsScreen from './src/screens/PaymentsReportsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ReceiptScreen from './src/screens/ReceiptScreen';
import RoutesScreen from './src/screens/RoutesScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StaffDashboardScreen from './src/screens/StaffDashboardScreen';
import StaffManagementScreen from './src/screens/StaffManagementScreen';
import TodaysBookingsScreen from './src/screens/TodaysBookingsScreen';
import TrackParcelScreen from './src/screens/TrackParcelScreen';
import { COLORS, RADII } from './src/theme/theme';

function defaultTabForRole(role) {
  const r = String(role || '').toUpperCase();
  if (r === 'CUSTOMER') return 'customer-dashboard';
  if (r === 'STAFF') return 'staff-dashboard';
  return 'dashboard';
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState(null);
  const [authMessage, setAuthMessage] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [receiptParcelNo, setReceiptParcelNo] = useState('');
  const [trackCode, setTrackCode] = useState('');

  useEffect(() => {
    setOnUnauthorized((msg) => {
      setAuth(null);
      setAuthMessage(msg || 'Session expired. Please sign in.');
    });

    let active = true;
    initApiSession()
      .then(({ auth: stored }) => {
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
        <View
          style={{
            flex: 1,
            backgroundColor: COLORS.secondary,
            justifyContent: 'center',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <View
            style={{
              width: 68,
              height: 68,
              borderRadius: RADII.lg,
              backgroundColor: COLORS.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialCommunityIcons name="truck-delivery" size={34} color={COLORS.onPrimary} />
          </View>
          <Text style={{ fontSize: 22, fontWeight: '700', color: COLORS.onSecondary }}>
            Ammu Parcel Service
          </Text>
          <Text style={{ fontSize: 13, color: COLORS.secondaryContainer }}>
            Fast & Reliable Courier Dispatch
          </Text>
          <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 12 }} />
        </View>
      </SafeAreaProvider>
    );
  }

  if (!auth?.token) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <LoginScreen
          initialMessage={authMessage}
          onLoginSuccess={(loggedUser) => {
            setAuth(loggedUser);
            setAuthMessage('');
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

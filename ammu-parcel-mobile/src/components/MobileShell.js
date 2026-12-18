import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/parcelApi';
import { COLORS, RADII } from '../theme/theme';

const ADMIN_TABS = [
  { id: 'dashboard', label: 'Home', icon: 'view-dashboard-outline', activeIcon: 'view-dashboard' },
  { id: 'deliveries', label: 'Parcels', icon: 'package-variant-closed', activeIcon: 'package-variant-closed' },
  { id: 'customers-shops', label: 'Shops', icon: 'storefront-outline', activeIcon: 'storefront' },
  { id: 'payments-reports', label: 'Reports', icon: 'chart-bar', activeIcon: 'chart-bar' },
  { id: 'settings', label: 'Settings', icon: 'cog-outline', activeIcon: 'cog' },
];

const STAFF_TABS = [
  { id: 'delivery-confirm', label: 'Confirm', icon: 'truck-check-outline', activeIcon: 'truck-check' },
  { id: 'staff-dashboard', label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  { id: 'deliveries', label: 'Parcels', icon: 'truck-delivery-outline', activeIcon: 'truck-delivery' },
  { id: 'add', label: 'Book', icon: 'package-variant-closed-plus', activeIcon: 'package-variant-closed-plus' },
  { id: 'profile', label: 'Profile', icon: 'account-outline', activeIcon: 'account' },
];

const CUSTOMER_TABS = [
  { id: 'customer-dashboard', label: 'Dashboard', icon: 'home-outline', activeIcon: 'home' },
  { id: 'track', label: 'Trace', icon: 'map-marker-outline', activeIcon: 'map-marker' },
  { id: 'my-parcels', label: 'My Parcels', icon: 'package-variant-closed', activeIcon: 'package-variant-closed' },
  { id: 'profile', label: 'Profile', icon: 'account-outline', activeIcon: 'account' },
];

const ADMIN_DRAWER_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'view-dashboard-outline' },
  { id: 'delivery-confirm', label: "Today's Delivery", icon: 'truck-check-outline' },
  { id: 'daily-assignment', label: 'Daily Staff Assignment', icon: 'account-clock-outline' },
  { id: 'deliveries', label: 'Delivery List', icon: 'package-variant-closed' },
  { id: 'returns', label: 'Failed & Returns', icon: 'backup-restore' },
  { id: 'add', label: 'New Parcel Booking', icon: 'package-variant-closed-plus' },
  { id: 'bookings', label: "Today's Bookings", icon: 'calendar-today' },
  { id: 'customers-shops', label: 'Customers & Shops', icon: 'storefront-outline' },
  { id: 'staff-mgmt', label: 'Staff Management', icon: 'account-group-outline' },
  { id: 'areas-rates', label: 'Areas & Rates', icon: 'map-marker-radius-outline' },
  { id: 'payments-reports', label: 'Payments & Reports', icon: 'cash-multiple' },
  { id: 'routes', label: 'Routes & Sheets', icon: 'routes' },
  { id: 'track', label: 'Track Parcel', icon: 'map-search-outline' },
  { id: 'receipt', label: 'Receipts & QR', icon: 'qrcode' },
  { id: 'settings', label: 'Profile & Settings', icon: 'cog-outline' },
];

const STAFF_DRAWER_ITEMS = [
  { id: 'delivery-confirm', label: "Today's Delivery & Collection", icon: 'truck-check-outline' },
  { id: 'staff-dashboard', label: 'Staff Dashboard', icon: 'home-outline' },
  { id: 'add', label: 'Book Parcel', icon: 'package-variant-closed-plus' },
  { id: 'deliveries', label: 'Delivery List', icon: 'truck-delivery-outline' },
  { id: 'returns', label: 'Failed & Returns', icon: 'backup-restore' },
  { id: 'bookings', label: "Today's Bookings", icon: 'calendar-today' },
  { id: 'track', label: 'Trace Parcel', icon: 'map-search-outline' },
  { id: 'receipt', label: 'Receipt & PDF', icon: 'qrcode' },
  { id: 'customers-shops', label: 'Shops & Customers', icon: 'storefront-outline' },
  { id: 'routes', label: 'Routes', icon: 'routes' },
  { id: 'daily', label: 'Daily Report', icon: 'file-chart-outline' },
  { id: 'profile', label: 'Staff Profile', icon: 'account-outline' },
];

export default function MobileShell({
  activeTab,
  onNavigate,
  user,
  onLogout,
  children,
}) {
  const role = String(user?.role || 'ADMIN').toUpperCase();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    let active = true;
    listNotifications()
      .then((rows) => {
        if (active && Array.isArray(rows)) setNotifications(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeTab]);

  const unreadCount = notifications.filter((n) => !n.readFlag).length;
  const bottomTabs =
    role === 'CUSTOMER' ? CUSTOMER_TABS : role === 'STAFF' ? STAFF_TABS : ADMIN_TABS;
  const drawerItems = role === 'STAFF' ? STAFF_DRAWER_ITEMS : ADMIN_DRAWER_ITEMS;

  const isDashboardHeader =
    activeTab === 'dashboard' ||
    activeTab === 'customer-dashboard' ||
    activeTab === 'staff-dashboard' ||
    activeTab === 'delivery-confirm';

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {/* Compact Top App Bar for non-dashboard screens or drawer toggle */}
      {!isDashboardHeader && (
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            {role !== 'CUSTOMER' ? (
              <TouchableOpacity style={styles.iconCircle} onPress={() => setDrawerOpen(true)}>
                <MaterialCommunityIcons name="menu" size={20} color={COLORS.onSecondary} />
              </TouchableOpacity>
            ) : (
              <View style={styles.logoBadge}>
                <MaterialCommunityIcons name="truck-delivery" size={18} color={COLORS.onPrimary} />
              </View>
            )}
            <View>
              <Text style={styles.eyebrow}>{role} CONSOLE</Text>
              <Text style={styles.topTitle}>
                {drawerItems.find((i) => i.id === activeTab)?.label ||
                  CUSTOMER_TABS.find((i) => i.id === activeTab)?.label ||
                  'Ammu Parcel'}
              </Text>
            </View>
          </View>

          <TouchableOpacity style={styles.iconCircle} onPress={() => setNotifOpen(true)}>
            <MaterialCommunityIcons name="bell-outline" size={20} color={COLORS.onSecondary} />
            {unreadCount > 0 && (
              <View style={styles.notifPill}>
                <Text style={styles.notifPillText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Main Content Area */}
      <View style={styles.body}>
        {typeof children === 'function'
          ? children({
              openDrawer: () => setDrawerOpen(true),
              openNotifications: () => setNotifOpen(true),
              unreadCount,
            })
          : children}
      </View>

      {/* Stitch Bottom Navigation Bar */}
      <SafeAreaView edges={['bottom']} style={styles.bottomSafe}>
        <View style={styles.bottomNav}>
          {bottomTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={styles.navItem}
                onPress={() => onNavigate(tab.id)}
                activeOpacity={0.75}
              >
                <View style={[styles.navIconWrap, active && styles.navIconWrapActive]}>
                  <MaterialCommunityIcons
                    name={active ? tab.activeIcon : tab.icon}
                    size={20}
                    color={active ? COLORS.onPrimaryContainer : COLORS.onSurfaceVariant}
                  />
                </View>
                <Text
                  style={[styles.navLabel, active && styles.navLabelActive]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>

      {/* Stitch Navy Slide-Over Drawer (Admin / Staff) */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <View style={styles.drawerOverlay}>
          <SafeAreaView style={styles.drawerPanel} edges={['top', 'bottom']}>
            <View style={styles.drawerHeader}>
              <View>
                <Text style={styles.drawerBrand}>
                  {role === 'STAFF' ? 'Ammu Staff' : 'Ammu Admin'}
                </Text>
                <Text style={styles.drawerSub}>{user?.fullName || user?.username}</Text>
              </View>
              <TouchableOpacity onPress={() => setDrawerOpen(false)} style={styles.iconCircle}>
                <MaterialCommunityIcons name="close" size={20} color={COLORS.onSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.drawerList} showsVerticalScrollIndicator={false}>
              {drawerItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.drawerItem, active && styles.drawerItemActive]}
                    onPress={() => {
                      setDrawerOpen(false);
                      onNavigate(item.id);
                    }}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={active ? COLORS.onPrimary : COLORS.secondaryContainer}
                    />
                    <Text style={[styles.drawerItemText, active && styles.drawerItemTextActive]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              style={styles.drawerLogout}
              onPress={() => {
                setDrawerOpen(false);
                onLogout();
              }}
            >
              <MaterialCommunityIcons name="logout" size={18} color={COLORS.onSecondary} />
              <Text style={styles.drawerLogoutText}>Logout</Text>
            </TouchableOpacity>
          </SafeAreaView>

          <Pressable style={styles.drawerBackdrop} onPress={() => setDrawerOpen(false)} />
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        visible={notifOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setNotifOpen(false)}
      >
        <View style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>Notifications ({unreadCount})</Text>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                {unreadCount > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      markAllNotificationsRead()
                        .then(() =>
                          setNotifications((prev) => prev.map((x) => ({ ...x, readFlag: true })))
                        )
                        .catch(() => {});
                    }}
                  >
                    <Text style={{ color: COLORS.primaryText, fontWeight: '600', fontSize: 12 }}>
                      Mark all read
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setNotifOpen(false)}>
                  <MaterialCommunityIcons name="close" size={20} color={COLORS.onSurfaceVariant} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {notifications.length === 0 ? (
                <Text style={{ color: COLORS.onSurfaceVariant, textAlign: 'center', paddingVertical: 28 }}>
                  No notifications yet.
                </Text>
              ) : (
                notifications.slice(0, 20).map((n) => (
                  <TouchableOpacity
                    key={n.id}
                    style={[
                      styles.notifRow,
                      !n.readFlag && { backgroundColor: COLORS.primaryContainer },
                    ]}
                    onPress={() => {
                      if (!n.readFlag) {
                        markNotificationRead(n.id).catch(() => {});
                        setNotifications((prev) =>
                          prev.map((x) => (x.id === n.id ? { ...x, readFlag: true } : x))
                        );
                      }
                      if (n.parcelNo) {
                        setNotifOpen(false);
                        onNavigate('track');
                      }
                    }}
                  >
                    <Text style={styles.notifTitle}>{n.title}</Text>
                    <Text style={styles.notifMsg}>{n.message}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topBar: {
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomLeftRadius: RADII.lg,
    borderBottomRightRadius: RADII.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: RADII.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.onSecondary,
  },
  notifPill: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: RADII.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  notifPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.onPrimary,
  },
  body: {
    flex: 1,
  },
  bottomSafe: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.outlineVariant,
  },
  bottomNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    paddingVertical: 2,
  },
  navIconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  navIconWrapActive: {
    backgroundColor: COLORS.primaryContainer,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.onSurfaceVariant,
  },
  navLabelActive: {
    color: COLORS.primaryText,
  },
  drawerOverlay: {
    flex: 1,
    flexDirection: 'row',
  },
  drawerPanel: {
    width: 280,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'space-between',
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 37, 84, 0.55)',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  drawerBrand: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.onSecondary,
  },
  drawerSub: {
    fontSize: 12,
    color: COLORS.secondaryContainer,
  },
  drawerList: {
    flex: 1,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: RADII.md,
    marginBottom: 4,
  },
  drawerItemActive: {
    backgroundColor: COLORS.primary,
  },
  drawerItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.onSecondary,
  },
  drawerItemTextActive: {
    color: COLORS.onPrimary,
  },
  drawerLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADII.md,
    backgroundColor: 'rgba(255,255,255,0.12)',
    marginTop: 12,
  },
  drawerLogoutText: {
    color: COLORS.onSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
  modalWrap: {
    flex: 1,
    backgroundColor: 'rgba(23, 37, 84, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: 16,
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.onSurface,
  },
  notifRow: {
    padding: 12,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    marginBottom: 8,
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.onSurface,
  },
  notifMsg: {
    fontSize: 12,
    color: COLORS.onSurfaceVariant,
    marginTop: 2,
  },
});

import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  MapPin,
  Package,
  PackagePlus,
  Route,
  Search,
  Settings,
  Store,
  Truck,
  UserCheck,
  Users,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    group: 'Operations',
    items: [
      { id: 'delivery-confirm', label: "Today's Delivery", icon: Truck },
      { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
      { id: 'daily-assignment', label: 'Daily Staff Assignment', icon: UserCheck },
      { id: 'add', label: 'Add Parcel', icon: PackagePlus },
      { id: 'bookings', label: "Today's Bookings", icon: CalendarDays },
      { id: 'deliveries', label: 'Delivery List', icon: Truck },
      { id: 'returns', label: 'Failed & Returns', icon: ClipboardList },
      { id: 'track', label: 'Track Parcel', icon: Search },
    ],
  },
  {
    group: 'Network',
    items: [
      { id: 'shops', label: 'Shops', icon: Store },
      { id: 'routes', label: 'Routes', icon: Route },
    ],
  },
  {
    group: 'Reports & Docs',
    items: [
      { id: 'daily', label: 'Daily Report', icon: ClipboardList },
      { id: 'receipt', label: 'Receipt', icon: FileText },
    ],
  },
  {
    group: 'Administration',
    items: [
      { id: 'customers', label: 'Customers', icon: Users },
      { id: 'staff', label: 'Staff Management', icon: UserCheck },
      { id: 'areas', label: 'Areas & Rates', icon: MapPin },
      { id: 'payments', label: 'Payments', icon: CreditCard },
      { id: 'settings', label: 'Company Settings', icon: Settings },
    ],
  },
];

export const CUSTOMER_NAV_GROUPS = [
  {
    group: 'Customer Portal',
    items: [
      { id: 'customer-dashboard', label: 'My Dashboard', icon: BarChart3 },
      { id: 'track', label: 'Track Parcel', icon: Search },
      { id: 'my-parcels', label: 'My Parcels', icon: Package },
      { id: 'add', label: 'Book Parcel', icon: PackagePlus },
      { id: 'receipt', label: 'Receipts', icon: FileText },
      { id: 'profile', label: 'My Profile', icon: UserCheck },
    ],
  },
];

export function getNavGroupsForRole(role = 'ADMIN') {
  const upper = String(role || 'ADMIN').toUpperCase();
  if (upper === 'CUSTOMER') {
    return CUSTOMER_NAV_GROUPS;
  }
  if (upper === 'STAFF') {
    return [
      ...NAV_GROUPS.filter((g) => g.group !== 'Administration').map((g) => ({
        ...g,
        items: g.items.filter((item) => item.id !== 'dashboard' && item.id !== 'daily-assignment'),
      })),
      {
        group: 'Account',
        items: [{ id: 'profile', label: 'My Profile', icon: UserCheck }],
      },
    ];
  }
  return [
    ...NAV_GROUPS,
    {
      group: 'Account',
      items: [{ id: 'profile', label: 'My Profile', icon: UserCheck }],
    },
  ];
}

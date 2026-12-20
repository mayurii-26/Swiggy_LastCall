import {
  Compass,
  Ticket,
  CircleHelp,
  LayoutDashboard,
  ClipboardList,
  ShoppingBag,
  Sparkles,
  Store,
  BarChart3,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '../types'

export interface CampusOption {
  id: string
  name: string
  shortName: string
  city: string
  outletsLabel: string
}

export const CAMPUSES: CampusOption[] = [
  {
    id: 'iitb',
    name: 'IIT Bombay – Powai',
    shortName: 'IIT Bombay',
    city: 'Mumbai',
    outletsLabel: '6 active kitchens',
  },
  {
    id: 'iisc',
    name: 'IISc Campus – Malleshwaram',
    shortName: 'IISc Bengaluru',
    city: 'Bengaluru',
    outletsLabel: '5 active kitchens',
  },
  {
    id: 'bits',
    name: 'BITS Pilani – Vidya Vihar',
    shortName: 'BITS Pilani',
    city: 'Rajasthan',
    outletsLabel: '4 active kitchens',
  },
  {
    id: 'nitk',
    name: 'NITK Surathkal',
    shortName: 'NIT Surathkal',
    city: 'Mangaluru',
    outletsLabel: '4 active kitchens',
  },
]

export interface NavItem {
  id: string
  label: string
  shortLabel?: string
  icon: LucideIcon
  description: string
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  STUDENT: [
    {
      id: 'discover',
      label: 'Discover',
      icon: Compass,
      description: 'Live campus surplus drops & surprise bags',
    },
    {
      id: 'reservations',
      label: 'My Reservations',
      shortLabel: 'Pickups',
      icon: Ticket,
      description: 'Active pickup codes and rescue history',
    },
    {
      id: 'how-it-works',
      label: 'How It Works',
      shortLabel: 'Guide',
      icon: CircleHelp,
      description: 'Rescuing surplus food safely on campus',
    },
  ],
  PARTNER: [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      description: 'Today’s drops, pickups, and revenue snapshot',
    },
    {
      id: 'listings',
      label: 'Manage Listings',
      shortLabel: 'Listings',
      icon: ClipboardList,
      description: 'Publish, pause, and adjust surplus stock',
    },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: ShoppingBag,
      description: 'Verify student pickup codes at the counter',
    },
    {
      id: 'intelligence',
      label: 'LastCall Intelligence',
      shortLabel: 'Insights',
      icon: Sparkles,
      description: 'Smart pricing and closing-hour recovery insights',
    },
  ],
  ADMIN: [
    {
      id: 'overview',
      label: 'Overview',
      icon: LayoutDashboard,
      description: 'Campus-wide sustainability and ops pulse',
    },
    {
      id: 'restaurants',
      label: 'Restaurants',
      icon: Store,
      description: 'Manage partner outlets and active status',
    },
    {
      id: 'listings',
      label: 'Listings',
      icon: ClipboardList,
      description: 'Monitor every live and paused surplus drop',
    },
    {
      id: 'reservations',
      label: 'Reservations',
      icon: ShoppingBag,
      description: 'Audit campus-wide student reservations',
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: BarChart3,
      description: 'Impact trends, category mix, and database controls',
    },
  ],
}

export const ROLE_META: Record<
  UserRole,
  { label: string; badge: string; defaultRoute: string; subtitle: string }
> = {
  STUDENT: {
    label: 'Student',
    badge: 'Campus Diner',
    defaultRoute: 'discover',
    subtitle: 'Rescue meals before closing',
  },
  PARTNER: {
    label: 'Restaurant Partner',
    badge: 'Kitchen Ops',
    defaultRoute: 'overview',
    subtitle: 'Recover unsold inventory',
  },
  ADMIN: {
    label: 'Admin',
    badge: 'Ops & Impact',
    defaultRoute: 'overview',
    subtitle: 'Campus sustainability hub',
  },
}

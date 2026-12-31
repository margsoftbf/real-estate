import { ReactNode } from 'react';
import {
  DashboardBold,
  DocumentOutline,
  HeartOutline,
  MessageOutline,
  PropertiesOutline,
  SettingOutline,
} from '@/assets/icons';

export interface MenuItem {
  title: string;
  url: string;
  icon: ReactNode;
}

export const menu = {
  landlord: [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: <DashboardBold className="w-5 h-5" />,
    },
    {
      title: 'My Listings',
      url: '/landlord/my-listings',
      icon: <PropertiesOutline className="w-5 h-5" />,
    },
    {
      title: 'Applications',
      url: '/landlord/applications',
      icon: <DocumentOutline className="w-5 h-5" />,
    },
    {
      title: 'Messages',
      url: '/landlord/inquiries',
      icon: <MessageOutline className="w-5 h-5" stroke="currentColor" />,
    },
  ],
  tenant: [
    {
      title: 'Dashboard',
      url: '/dashboard',
      icon: <DashboardBold className="w-5 h-5" />,
    },
  ],
  admin: [
    {
      title: 'Listings',
      url: '/admin/listings',
      icon: <PropertiesOutline className="w-5 h-5" />,
    },
  ],
};

export const commonMenuItems = [
  {
    title: 'Saved',
    url: '/saved',
    icon: <HeartOutline className="w-5 h-5" />,
  },
  {
    title: 'Settings',
    url: '/settings',
    icon: <SettingOutline className="w-5 h-5" />,
  },
];

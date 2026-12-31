import React from 'react';
import Link from 'next/link';
import { HeartOutline, HouseOutline, SettingOutline } from '@/assets/icons';

const LINKS = [
  {
    href: '/rent',
    title: 'Rent',
    description: 'Browse homes for rent',
    icon: HouseOutline,
  },
  {
    href: '/buy',
    title: 'Buy',
    description: 'Browse homes for sale',
    icon: HouseOutline,
  },
  {
    href: '/saved',
    title: 'Saved',
    description: 'Listings you saved',
    icon: HeartOutline,
  },
  {
    href: '/settings',
    title: 'Settings',
    description: 'Account settings',
    icon: SettingOutline,
  },
];

export const VisitorDashboard = () => (
  <div className="max-w-7xl mx-auto p-4 md:p-6">
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h2 className="text-lg font-semibold mb-4">Find your next home</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {LINKS.map(({ href, title, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="p-4 border rounded-lg hover:bg-purple-50 hover:border-purple-300 transition-colors"
          >
            <Icon className="w-8 h-8 text-purple-600 mb-2" />
            <h3 className="font-medium text-gray-900">{title}</h3>
            <p className="text-sm text-gray-500">{description}</p>
          </Link>
        ))}
      </div>
    </div>
  </div>
);

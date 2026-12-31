import React from 'react';
import Image from 'next/image';
import { useRouter } from 'next/router';
import { CloseOutline } from '@/assets/icons';
import logoImage from '@/assets/logo-white.png';
import { menu, commonMenuItems, MenuItem } from '@/config/menuConfig';
import Link from 'next/link';

interface SidebarProps {
  role: keyof typeof menu;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ role, isOpen, onClose }) => {
  const router = useRouter();

  const isActive = (url: string) => {
    if (url === '/landlord/my-listings') {
      return (
        router.pathname === url ||
        router.pathname.startsWith('/landlord/edit-listing') ||
        router.pathname === '/landlord/add-listing'
      );
    }
    return router.pathname === url;
  };

  const renderItems = (items: MenuItem[]) => (
    <ul className="space-y-2">
      {items.map(({ title, url, icon }) => (
        <li key={title}>
          <Link
            href={url}
            aria-current={isActive(url) ? 'page' : undefined}
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              isActive(url)
                ? 'bg-purple-100 text-primary-violet-dark'
                : 'text-secondary-violet/70 hover:bg-gray-200'
            }`}
            onClick={onClose}
          >
            <span>{icon}</span>
            <span className="text-body-md-medium font-semibold">{title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`
      fixed md:static inset-y-0 left-0 z-[999] md:z-40 w-full md:w-64 bg-gray-100 transition-[translate,visibility] duration-300 ease-in-out
      ${isOpen ? 'translate-x-0' : 'invisible -translate-x-full md:visible md:translate-x-0'}
    `}
    >
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-3">
            <div className="flex items-center space-x-1 w-10 h-10 bg-primary-violet rounded-md justify-center">
              <Image
                src={logoImage}
                alt="Rentsmart"
                width={26}
                height={26}
                className="object-contain"
              />
            </div>
            <div>
              <div className="font-bold text-lg text-gray-900">
                RentSmart<span className="text-red-500">.</span>
              </div>
              <div className="text-body-xs text-gray-600">Property Manager</div>
            </div>
          </Link>
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="ml-auto text-primary-black md:hidden cursor-pointer hover:text-gray-400"
          >
            <CloseOutline className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav aria-label="Panel" className="mt-6 px-4">
        {renderItems(menu[role])}
        <div className="mt-4 pt-4 border-t border-gray-200">
          {renderItems(commonMenuItems)}
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;

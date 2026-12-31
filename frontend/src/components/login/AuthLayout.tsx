import { ReactNode } from 'react';
import Header from '@/components/features/landing/Header';
import PropertyLoginSidebar from '@/components/login/PropertyLoginSidebar';

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
}

const AuthLayout = ({ title, description, children }: AuthLayoutProps) => (
  <div className="min-h-screen bg-white">
    <Header variant="auth" />
    <main className="flex max-w-7xl mx-auto lg:py-12">
      <div className="w-full lg:w-1/2 flex items-center lg:items-start lg:justify-start justify-center p-8">
        <div className="max-w-md w-full">
          <h1 className="text-h3 font-bold text-primary-black text-center">
            {title}
          </h1>
          <p className="mt-2 text-body-md text-gray-600 text-center">
            {description}
          </p>
          {children}
        </div>
      </div>
      <PropertyLoginSidebar />
    </main>
  </div>
);

export default AuthLayout;

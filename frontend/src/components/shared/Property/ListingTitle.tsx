import { ReactNode } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface ListingTitleProps {
  listing: { slug: string; isActive: boolean };
  className?: string;
  children: ReactNode;
}

const ListingTitle = ({ listing, className, children }: ListingTitleProps) => {
  if (!listing.isActive) {
    return <span className={cn('text-gray-900', className)}>{children}</span>;
  }

  return (
    <Link
      href={`/properties/${listing.slug}`}
      className={cn('text-primary-violet-dark hover:underline', className)}
    >
      {children}
    </Link>
  );
};

export default ListingTitle;

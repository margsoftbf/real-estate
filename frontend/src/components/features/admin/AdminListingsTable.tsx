import ListingStateBadge from '@/components/shared/Property/ListingStateBadge';
import ListingTitle from '@/components/shared/Property/ListingTitle';
import Button from '@/components/ui/Button/Button';
import { PropertyAdminDto } from '@/lib/properties/for-admin/api';

export type AdminListingAction = 'block' | 'unblock' | 'history';

interface AdminListingsTableProps {
  listings: PropertyAdminDto[];
  isDisabled: boolean;
  onAction: (action: AdminListingAction, listing: PropertyAdminDto) => void;
}

const COLUMNS = ['Listing', 'Owner', 'State', 'Actions'];
const CELL_CLASSES = 'block md:table-cell md:px-6 md:py-4 md:align-top';

const AdminListingsTable = ({
  listings,
  isDisabled,
  onAction,
}: AdminListingsTableProps) => (
  <table
    aria-label="Listings"
    className="block md:table w-full text-left text-sm"
  >
    <thead className="hidden md:table-header-group bg-gray-50 text-gray-600">
      <tr>
        {COLUMNS.map((column) => (
          <th key={column} scope="col" className="px-6 py-3 font-medium">
            {column}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="block md:table-row-group divide-y divide-gray-100">
      {listings.map((listing) => {
        const title = listing.title ?? 'Untitled Property';

        return (
          <tr key={listing.id} className="block md:table-row p-4 space-y-2">
            <td className={CELL_CLASSES}>
              <ListingTitle
                listing={listing}
                className="font-medium break-words"
              >
                {title}
              </ListingTitle>
              <p className="text-gray-500">
                {listing.city}, {listing.country}
              </p>
            </td>
            <td className={`${CELL_CLASSES} text-gray-700 break-all`}>
              {listing.owner?.email ?? 'No owner'}
            </td>
            <td className={CELL_CLASSES}>
              <ListingStateBadge listing={listing} />
              {listing.blockReason && (
                <p className="mt-1 text-gray-600 break-words">
                  {listing.blockReason}
                </p>
              )}
            </td>
            <td className={CELL_CLASSES}>
              <div className="flex gap-2">
                {listing.blockReason ? (
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Unblock ${title}`}
                    disabled={isDisabled}
                    onClick={() => onAction('unblock', listing)}
                  >
                    Unblock
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Block ${title}`}
                    onClick={() => onAction('block', listing)}
                  >
                    Block
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="white"
                  aria-label={`History of ${title}`}
                  onClick={() => onAction('history', listing)}
                >
                  History
                </Button>
              </div>
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default AdminListingsTable;

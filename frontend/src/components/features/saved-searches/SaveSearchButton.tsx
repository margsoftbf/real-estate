import { useState } from 'react';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import Button from '@/components/ui/Button/Button';
import { SavedSearchCreateDto } from '@/lib/saved-searches/types';
import SaveSearchDialog from './SaveSearchDialog';

interface SaveSearchButtonProps {
  search: SavedSearchCreateDto;
}

const SaveSearchButton = ({ search }: SaveSearchButtonProps) => {
  const router = useRouter();
  const { status } = useSession();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const hasFilters = search.queryString !== '';

  const handleClick = () => {
    if (status === 'unauthenticated') {
      router.push({ pathname: '/login', query: { returnTo: router.asPath } });
      return;
    }

    setIsDialogOpen(true);
  };

  return (
    <>
      <Button
        size="sm"
        variant="white"
        disabled={!hasFilters || status === 'loading'}
        title={hasFilters ? undefined : 'Add a location or a filter first'}
        onClick={handleClick}
        className="mb-6 ml-auto shrink-0"
      >
        Save search
      </Button>

      {isDialogOpen && (
        <SaveSearchDialog
          search={search}
          onClose={() => setIsDialogOpen(false)}
        />
      )}
    </>
  );
};

export default SaveSearchButton;

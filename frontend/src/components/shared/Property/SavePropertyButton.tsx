import { HeartOutline } from '@/assets/icons';
import { useSaveProperty } from '@/hooks/saved-properties/useSaveProperty';
import { cn } from '@/lib/utils';
import { PropertyPublicListItemDto } from '@/types/properties';

interface SavePropertyButtonProps {
  property: PropertyPublicListItemDto;
  className?: string;
}

const SavePropertyButton = ({
  property,
  className,
}: SavePropertyButtonProps) => {
  const { isSaved, isDisabled, toggle } = useSaveProperty(property);

  return (
    <button
      type="button"
      aria-label={isSaved ? 'Remove from saved' : 'Save listing'}
      aria-pressed={isSaved}
      disabled={isDisabled}
      onClick={toggle}
      className={cn(
        'p-3 rounded-full border border-gray-200 bg-white hover:bg-primary-violet cursor-pointer transition-all duration-300 group min-w-[44px] min-h-[44px] flex items-center justify-center',
        className
      )}
    >
      <HeartOutline
        className={cn(
          'w-5 h-5 text-primary-violet group-hover:text-white transition-all duration-300',
          isSaved && 'fill-current'
        )}
      />
    </button>
  );
};

export default SavePropertyButton;

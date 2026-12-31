import EditableInput from '@/components/common/EditableInput';
import Dialog from '@/components/shared/Dialog';
import Button from '@/components/ui/Button/Button';
import { useSaveSearch } from '@/hooks/saved-searches/useSaveSearch';
import { SavedSearchCreateDto } from '@/lib/saved-searches/types';

interface SaveSearchDialogProps {
  search: SavedSearchCreateDto;
  onClose: () => void;
}

const SaveSearchDialog = ({ search, onClose }: SaveSearchDialogProps) => {
  const { register, errors, submit, isPending, error } = useSaveSearch(
    search,
    onClose
  );

  return (
    <Dialog title="Save search" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="p-6 space-y-3">
          <EditableInput
            fieldName="name"
            label="Name"
            placeholder="Name of this search"
            type="text"
            required
            error={errors.name?.message}
            {...register('name')}
          />
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3 p-6 border-t bg-gray-50 rounded-b-lg">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};

export default SaveSearchDialog;

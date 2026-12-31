import EditableTextarea from '@/components/common/EditableTextarea';
import Dialog from '@/components/shared/Dialog';
import Button from '@/components/ui/Button/Button';
import { useBlockListing } from '@/hooks/admin/useBlockListing';
import { PropertyAdminDto } from '@/lib/properties/for-admin/api';

interface BlockListingDialogProps {
  listing: PropertyAdminDto;
  onClose: () => void;
}

const BlockListingDialog = ({ listing, onClose }: BlockListingDialogProps) => {
  const { register, errors, submit, isPending, error } = useBlockListing(
    listing.id,
    onClose
  );

  return (
    <Dialog title="Block listing" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="p-6 space-y-4">
          <p className="text-gray-700 break-words">
            {`"${listing.title ?? 'Untitled Property'}" will disappear from the public site. The owner will get an email with the reason.`}
          </p>
          <EditableTextarea
            fieldName="reason"
            label="Reason"
            placeholder="What is wrong with this listing?"
            rows={4}
            required
            error={errors.reason?.message}
            {...register('reason')}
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
            {isPending ? 'Blocking...' : 'Block'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
};

export default BlockListingDialog;

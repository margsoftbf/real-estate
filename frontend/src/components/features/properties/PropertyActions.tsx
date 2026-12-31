import { ShareOutline } from '@/assets/icons';
import Button from '@/components/ui/Button/Button';
import { useToast } from '@/contexts/ToastContext';

const PropertyActions = () => {
  const { showSuccess, showError } = useToast();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showSuccess('Link copied');
    } catch {
      showError('Could not copy the link');
    }
  };

  return (
    <Button
      size="lg"
      variant="gray"
      onClick={copyLink}
      className="gap-1.5 w-full lg:w-auto lg:!px-3 lg:!py-2 lg:text-sm"
    >
      <ShareOutline className="w-4 h-4 text-primary-violet-dark" />
      Share
    </Button>
  );
};

export default PropertyActions;

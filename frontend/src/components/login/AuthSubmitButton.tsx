import Button from '@/components/ui/Button/Button';
import { ButtonLoading } from '@/components/ui/Loading';

interface AuthSubmitButtonProps {
  label: string;
  pendingLabel: string;
  isPending: boolean;
}

const AuthSubmitButton = ({
  label,
  pendingLabel,
  isPending,
}: AuthSubmitButtonProps) => (
  <Button
    type="submit"
    variant="primary"
    className="w-full"
    disabled={isPending}
  >
    {isPending ? (
      <div className="flex items-center space-x-2">
        <ButtonLoading />
        <span>{pendingLabel}</span>
      </div>
    ) : (
      label
    )}
  </Button>
);

export default AuthSubmitButton;

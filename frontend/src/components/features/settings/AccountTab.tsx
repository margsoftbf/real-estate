import EditableInput from '@/components/common/EditableInput';
import Switch from '@/components/ui/Switch/Switch';

interface AccountTabProps {
  email: string;
  marketingConsent: boolean;
  onMarketingConsentChange: (isAccepted: boolean) => void;
}

const AccountTab = ({
  email,
  marketingConsent,
  onMarketingConsentChange,
}: AccountTabProps) => (
  <div className="space-y-6">
    <h2 className="text-body-lg font-bold text-primary-black">My Account</h2>
    <EditableInput
      fieldName="email"
      label="Email"
      placeholder=""
      type="email"
      value={email}
      disabled
    />
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-700">
        Send me marketing emails and updates
      </span>
      <Switch
        checked={marketingConsent}
        onCheckedChange={onMarketingConsentChange}
        aria-label="Send me marketing emails and updates"
      />
    </div>
  </div>
);

export default AccountTab;

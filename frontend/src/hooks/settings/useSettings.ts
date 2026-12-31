import { useEffect, useState } from 'react';
import { useToast } from '@/contexts/ToastContext';
import { useUpdateUser, useUser } from '@/hooks/auth/useUser';
import { UserInfo } from '@/types/types';

const toFormData = (user: UserInfo | null) => ({
  firstName: user?.firstName ?? '',
  lastName: user?.lastName ?? '',
  phoneNumber: user?.phoneNumber ?? '',
  address: user?.address ?? '',
  city: user?.city ?? '',
  postalCode: user?.postalCode ?? '',
  marketingConsent: user?.marketingConsent ?? false,
});

export type SettingsFormData = ReturnType<typeof toFormData>;

export const useSettings = () => {
  const { data: userInfo, isLoading } = useUser();
  const { mutate: updateUser, isPending } = useUpdateUser();
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState('profile');
  const [formData, setFormData] = useState(() => toFormData(userInfo));

  useEffect(() => {
    setFormData(toFormData(userInfo));
  }, [userInfo]);

  const handleInputChange = (
    field: keyof SettingsFormData,
    value: string | boolean
  ) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const handleSaveChanges = () => {
    updateUser(formData, {
      onSuccess: () => showSuccess('Profile updated successfully!'),
      onError: () => showError('Failed to update your profile.'),
    });
  };

  return {
    userInfo,
    isLoading,
    isPending,
    activeTab,
    setActiveTab,
    formData,
    handleInputChange,
    handleSaveChanges,
  };
};

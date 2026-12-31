import { UserRole } from '@/types/types';
import { useRolePage } from './useRolePage';

export const useLandlordPage = () => {
  const { user, ...page } = useRolePage(UserRole.LANDLORD);

  return { landlord: user, ...page };
};

import { PropertyPublicDto } from '@/types/properties';
import { UserInfo } from '@/types/types';

export const isPropertyOwner = (
  user: UserInfo | null,
  { owner }: PropertyPublicDto
) => !!user && user.email === owner.email;

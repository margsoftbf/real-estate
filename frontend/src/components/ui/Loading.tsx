import { BeatLoader, HashLoader } from 'react-spinners';

export interface LoadingProps {
  type?: 'hash' | 'beat';
  size?: number | string;
  className?: string;
  color?: string;
}

const DEFAULT_COLOR = '#665bec';

export const Loading = ({
  type = 'hash',
  size = 50,
  className = '',
  color = DEFAULT_COLOR,
}: LoadingProps) => {
  const Spinner = type === 'beat' ? BeatLoader : HashLoader;

  return (
    <div className={`flex justify-center items-center ${className}`}>
      <Spinner color={color} size={size} />
    </div>
  );
};

export const PageLoading = ({ className = '' }: { className?: string }) => (
  <div className={`min-h-screen flex justify-center items-center ${className}`}>
    <Loading type="hash" size={60} />
  </div>
);

export const ButtonLoading = ({ className = '' }: { className?: string }) => (
  <Loading type="beat" size={8} className={className} />
);

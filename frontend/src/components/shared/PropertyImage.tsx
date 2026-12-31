import Image, { ImageProps } from 'next/image';

const OPTIMIZED_ORIGIN = 'https://images.unsplash.com/';

type PropertyImageProps = Omit<ImageProps, 'src'> & { src: string };

// Landlords can paste a photo address from any host, but the Next.js image
// optimizer accepts only the hosts listed in next.config.ts.
const PropertyImage = ({ src, alt, ...props }: PropertyImageProps) => (
  <Image
    src={src}
    alt={alt}
    unoptimized={!src.startsWith(OPTIMIZED_ORIGIN)}
    {...props}
  />
);

export default PropertyImage;

import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const isTypographyClass = (value: string) => /^(h[1-4]$|body-)/.test(value);

// Without this, tailwind-merge takes text-body-md for a color and drops text-white.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { 'font-size': [{ text: [isTypographyClass] }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

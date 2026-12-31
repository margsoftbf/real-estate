import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ToastContainer from '@/components/ui/Toast/ToastContainer';
import { ToastProvider } from '@/contexts/ToastContext';
import PropertyActions from './PropertyActions';

const share = (writeText: (text: string) => Promise<void>) => {
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  render(
    <ToastProvider>
      <PropertyActions />
      <ToastContainer />
    </ToastProvider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Share' }));
};

describe('PropertyActions', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('copies the address of the listing', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    share(writeText);

    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });

  it('tells the user when the browser blocks the clipboard', async () => {
    share(vi.fn().mockRejectedValue(new Error('denied')));

    expect(
      await screen.findByText('Could not copy the link')
    ).toBeInTheDocument();
  });
});

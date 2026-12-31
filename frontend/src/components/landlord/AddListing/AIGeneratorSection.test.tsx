import { ComponentProps } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '@/contexts/ToastContext';
import { llmApi } from '@/lib/llm/api';
import AIGeneratorSection from './AIGeneratorSection';

vi.mock('@/lib/llm/api', () => ({ llmApi: { generateDescription: vi.fn() } }));

type HomeType = ComponentProps<typeof AIGeneratorSection>['homeType'];

const client = new QueryClient();

const createSection = (homeType: HomeType, location: string) => (
  <QueryClientProvider client={client}>
    <ToastProvider>
      <AIGeneratorSection
        homeType={homeType}
        location={location}
        onDescriptionGenerated={vi.fn()}
      />
    </ToastProvider>
  </QueryClientProvider>
);

describe('AIGeneratorSection', () => {
  beforeEach(() => {
    vi.mocked(llmApi.generateDescription)
      .mockReset()
      .mockReturnValue(new Promise(() => {}));
  });

  it.each([
    ['condo', 'apartment'],
    ['townhouse', 'house'],
    ['studio', 'studio'],
  ] as const)(
    'sends the current city and describes a %s as a %s',
    async (homeType, propertyType) => {
      const { rerender } = render(createSection('apartment', ''));
      rerender(createSection(homeType, 'Krakow, Poland'));

      fireEvent.click(screen.getByRole('button', { name: /Generate with AI/ }));
      fireEvent.change(screen.getByPlaceholderText(/Modern apartment/), {
        target: { value: 'Near the park' },
      });
      fireEvent.click(
        screen.getByRole('button', { name: /Generate Professional/ })
      );

      await waitFor(() =>
        expect(llmApi.generateDescription).toHaveBeenCalledWith(
          expect.objectContaining({ propertyType, location: 'Krakow, Poland' })
        )
      );
    }
  );

  it('shows the form only after the button is clicked', () => {
    render(createSection('house', ''));

    expect(screen.queryByLabelText('Location')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Generate with AI/ }));
    expect(screen.getByLabelText('Location')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByLabelText('Location')).not.toBeInTheDocument();
  });
});

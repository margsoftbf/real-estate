import { fireEvent, screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/router';
import { SessionContextValue, useSession } from 'next-auth/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { savedPropertiesApi } from '@/lib/saved-properties/api';
import { createProperty } from '@/test/factories';
import { renderWithProviders } from '@/test/renderWithProviders';
import { PropertyPublicListItemDto } from '@/types/properties';
import SavePropertyButton from './SavePropertyButton';

vi.mock('next/router', () => ({ useRouter: vi.fn() }));
vi.mock('next-auth/react', () => ({ useSession: vi.fn() }));
vi.mock('@/lib/saved-properties/api', () => ({
  savedPropertiesApi: { findAll: vi.fn(), save: vi.fn(), remove: vi.fn() },
}));

const push = vi.fn();
const property = createProperty();
const otherProperty = createProperty({ slug: 'other' });
let savedProperties: PropertyPublicListItemDto[];

const setSession = (status: SessionContextValue['status']) =>
  vi.mocked(useSession).mockReturnValue({ status } as SessionContextValue);

const findEnabledButton = async (name: string) => {
  const button = await screen.findByRole('button', { name });
  await waitFor(() => expect(button).toBeEnabled());

  return button;
};

describe('SavePropertyButton', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    savedProperties = [];
    setSession('authenticated');
    vi.mocked(useRouter, { partial: true }).mockReturnValue({
      push,
      asPath: '/rent?page=2',
    });
    vi.mocked(savedPropertiesApi.findAll).mockImplementation(
      async () => savedProperties
    );
  });

  it('shows a listing as saved before the API responds', async () => {
    vi.mocked(savedPropertiesApi.save).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<SavePropertyButton property={property} />);
    const button = await findEnabledButton('Save listing');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button);

    expect(
      await screen.findByRole('button', { name: 'Remove from saved' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(savedPropertiesApi.save).toHaveBeenCalledExactlyOnceWith(
      'sunny-flat'
    );
  });

  it('removes a saved listing', async () => {
    savedProperties = [property];
    vi.mocked(savedPropertiesApi.remove).mockImplementation(async () => {
      savedProperties = [];
    });
    renderWithProviders(<SavePropertyButton property={property} />);
    fireEvent.click(await findEnabledButton('Remove from saved'));

    expect(
      await screen.findByRole('button', { name: 'Save listing' })
    ).toBeInTheDocument();
    expect(savedPropertiesApi.remove).toHaveBeenCalledExactlyOnceWith(
      'sunny-flat'
    );
  });

  it('undoes a failed change without waiting for the list', async () => {
    let failSaving: (error: unknown) => void = () => {};
    vi.mocked(savedPropertiesApi.save).mockReturnValue(
      new Promise((_resolve, reject) => {
        failSaving = reject;
      })
    );
    renderWithProviders(<SavePropertyButton property={property} />);
    fireEvent.click(await findEnabledButton('Save listing'));
    await screen.findByRole('button', { name: 'Remove from saved' });
    vi.mocked(savedPropertiesApi.findAll).mockReturnValue(
      new Promise(() => {})
    );

    failSaving({ code: 50001, message: 'Property not found' });

    expect(await screen.findByText('Property not found')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Save listing' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('sends quick changes in order', async () => {
    let finishSaving: () => void = () => {};
    vi.mocked(savedPropertiesApi.save).mockReturnValue(
      new Promise((resolve) => {
        finishSaving = resolve;
      })
    );
    vi.mocked(savedPropertiesApi.remove).mockResolvedValue(undefined);
    renderWithProviders(<SavePropertyButton property={property} />);
    fireEvent.click(await findEnabledButton('Save listing'));
    fireEvent.click(await findEnabledButton('Remove from saved'));

    await screen.findByRole('button', { name: 'Save listing' });
    expect(savedPropertiesApi.remove).not.toHaveBeenCalled();
    finishSaving();

    await waitFor(() =>
      expect(savedPropertiesApi.remove).toHaveBeenCalledOnce()
    );
  });

  it('loads the saved listings once for many buttons', async () => {
    savedProperties = [property];
    renderWithProviders(
      <>
        <SavePropertyButton property={property} />
        <SavePropertyButton property={otherProperty} />
      </>
    );

    await findEnabledButton('Remove from saved');
    await findEnabledButton('Save listing');
    expect(savedPropertiesApi.findAll).toHaveBeenCalledOnce();
  });

  it('sends a signed-out visitor to the login page and back', () => {
    setSession('unauthenticated');
    renderWithProviders(<SavePropertyButton property={property} />);
    fireEvent.click(screen.getByRole('button', { name: 'Save listing' }));

    expect(push).toHaveBeenCalledExactlyOnceWith({
      pathname: '/login',
      query: { returnTo: '/rent?page=2' },
    });
    expect(savedPropertiesApi.findAll).not.toHaveBeenCalled();
    expect(savedPropertiesApi.save).not.toHaveBeenCalled();
  });
});

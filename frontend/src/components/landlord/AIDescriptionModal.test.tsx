import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GenerateDescriptionResponse, llmApi } from '@/lib/llm/api';
import AIDescriptionModal from './AIDescriptionModal';

const { showSuccess, showError } = vi.hoisted(() => ({
  showSuccess: vi.fn(),
  showError: vi.fn(),
}));

vi.mock('@/contexts/ToastContext', () => ({
  useToast: () => ({ showSuccess, showError }),
}));
vi.mock('@/lib/llm/api', () => ({ llmApi: { generateDescription: vi.fn() } }));

const generated = {
  title: 'Bright flat',
  description: 'A bright flat near the park.',
  tags: ['bright'],
  highlights: ['park'],
};

const onClose = vi.fn();
const onGenerated = vi.fn();

const renderModal = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AIDescriptionModal
        onClose={onClose}
        onGenerated={onGenerated}
        propertyType="house"
      />
    </QueryClientProvider>
  );

const getDescriptionField = () =>
  screen.getByPlaceholderText(/Modern apartment/);

const describeProperty = (value: string) =>
  fireEvent.change(getDescriptionField(), { target: { value } });

const enter = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const getGenerateButton = () =>
  screen.getByRole('button', { name: 'Generate Professional Description' });

const flushRequest = () => new Promise((resolve) => setTimeout(resolve));

const generate = () =>
  act(async () => {
    fireEvent.click(getGenerateButton());
    await flushRequest();
  });

const pressEnter = (modifier: { ctrlKey?: boolean; metaKey?: boolean }) =>
  act(async () => {
    fireEvent.keyDown(getDescriptionField(), { key: 'Enter', ...modifier });
    await flushRequest();
  });

describe('AIDescriptionModal', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(llmApi.generateDescription).mockResolvedValue({
      success: true,
      data: generated,
    });
  });

  it('sends the details and returns the text with the price only', async () => {
    renderModal();

    describeProperty('Near the park');
    enter('Location', 'Krakow, Old Town');
    enter('Price (USD)', '2500.50');
    await generate();

    expect(llmApi.generateDescription).toHaveBeenCalledExactlyOnceWith({
      propertyType: 'house',
      listingType: 'rent',
      rooms: 2,
      area: 50,
      location: 'Krakow, Old Town',
      price: 2500.5,
      features: '',
      additionalInfo: 'Near the park',
    });
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onGenerated.mock.calls).toStrictEqual([
      [{ ...generated, price: 2500.5 }],
    ]);
  });

  it.each(['', '-5', '2,500'])(
    'does not put the price "%s" in the listing',
    async (price) => {
      renderModal();

      describeProperty('Near the park');
      enter('Price (USD)', price);
      await generate();

      expect(llmApi.generateDescription).toHaveBeenCalledWith(
        expect.objectContaining({ location: 'City Center', price: undefined })
      );
      await waitFor(() =>
        expect(onGenerated.mock.lastCall).toStrictEqual([generated])
      );
    }
  );

  it('lets the user clear and retype the number of rooms', async () => {
    renderModal();

    enter('Rooms', '');
    expect(screen.getByLabelText('Rooms')).toHaveDisplayValue('');
    describeProperty('Flat near the park');
    await generate();

    expect(llmApi.generateDescription).toHaveBeenCalledWith(
      expect.objectContaining({ rooms: 1 })
    );
  });

  it('ignores a blank description', async () => {
    renderModal();

    describeProperty('   ');
    await pressEnter({ ctrlKey: true });

    expect(getGenerateButton()).toBeDisabled();
    expect(llmApi.generateDescription).not.toHaveBeenCalled();
  });

  it.each([
    ['sends', 'Ctrl+Enter', { ctrlKey: true }, 1],
    ['sends', 'Cmd+Enter', { metaKey: true }, 1],
    ['does not send', 'Enter', {}, 0],
  ])('%s the form on %s', async (_, _shortcut, modifier, calls) => {
    renderModal();

    describeProperty('Near the park');
    await pressEnter(modifier);

    expect(llmApi.generateDescription).toHaveBeenCalledTimes(calls);
  });

  it('blocks the buttons while generating', async () => {
    let finish: (response: GenerateDescriptionResponse) => void = () =>
      undefined;
    vi.mocked(llmApi.generateDescription).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    renderModal();

    describeProperty('Near the park');
    await generate();

    expect(
      await screen.findByRole('button', { name: /Generating/ })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await act(async () => {
      finish({ success: true, data: generated });
      await flushRequest();
    });
    await waitFor(() => expect(getGenerateButton()).toBeEnabled());
  });

  it('keeps the form open with its text when the service refuses', async () => {
    vi.mocked(llmApi.generateDescription).mockRejectedValue({
      code: 502,
      message: 'Daily limit reached',
    });
    renderModal();

    describeProperty('Near the park');
    await generate();

    await waitFor(() =>
      expect(showError).toHaveBeenCalledExactlyOnceWith('Daily limit reached')
    );
    expect(getDescriptionField()).toHaveValue('Near the park');
    expect(onGenerated).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('lets the user try again after a failed request', async () => {
    vi.mocked(llmApi.generateDescription).mockRejectedValueOnce(
      new Error('Network error')
    );
    renderModal();

    describeProperty('Near the park');
    await generate();
    await waitFor(() => expect(showError).toHaveBeenCalledOnce());
    await waitFor(() => expect(getGenerateButton()).toBeEnabled());
    await generate();

    await waitFor(() => expect(onGenerated).toHaveBeenCalledOnce());
  });
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PriceChangeSection from './PriceChangeSection';

const onPriceChange = vi.fn();

const openForm = () => {
  render(
    <PriceChangeSection currentPrice={1000} onPriceChange={onPriceChange} />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Change Price' }));
};

const enterPrice = (value: string) =>
  fireEvent.change(screen.getByLabelText('New Price *'), { target: { value } });

const chooseReason = (reason: string) => {
  fireEvent.click(screen.getByRole('button', { name: /Select a reason/ }));
  fireEvent.click(screen.getByRole('button', { name: reason }));
};

const getApplyButton = () =>
  screen.getByRole('button', { name: 'Apply Price Change' });

describe('PriceChangeSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes the new price with its reason and closes the form once saved', () => {
    openForm();

    enterPrice('1200');
    chooseReason('High demand');
    fireEvent.click(getApplyButton());

    expect(onPriceChange).toHaveBeenCalledExactlyOnceWith(
      1200,
      'High demand',
      expect.any(Function)
    );
    expect(screen.getByLabelText('New Price *')).toHaveValue(1200);
    expect(
      screen.getByRole('button', {
        name: 'Reason for Price Change * High demand',
      })
    ).toBeInTheDocument();

    const [, , onSaved] = onPriceChange.mock.calls[0];
    act(() => onSaved());

    expect(screen.queryByLabelText('New Price *')).not.toBeInTheDocument();
  });

  it.each([
    ['the price is missing', '', 'High demand'],
    ['the price is negative', '-5', 'High demand'],
    ['the price stays the same', '1000', 'High demand'],
    ['the custom reason is empty', '1200', 'Other'],
  ])('blocks the change when %s', (_, price, reason) => {
    openForm();

    enterPrice(price);
    chooseReason(reason);

    expect(getApplyButton()).toBeDisabled();
  });

  it('blocks the change without a reason', () => {
    openForm();

    enterPrice('1200');

    expect(getApplyButton()).toBeDisabled();
  });

  it('blocks a custom reason made of spaces', () => {
    openForm();

    enterPrice('1200');
    chooseReason('Other');
    fireEvent.change(screen.getByLabelText('Custom Reason *'), {
      target: { value: '  ' },
    });

    expect(getApplyButton()).toBeDisabled();
  });

  it('passes the text of a custom reason', () => {
    openForm();

    enterPrice('1200');
    chooseReason('Other');
    fireEvent.change(screen.getByLabelText('Custom Reason *'), {
      target: { value: 'New kitchen' },
    });
    fireEvent.click(getApplyButton());

    expect(onPriceChange).toHaveBeenCalledExactlyOnceWith(
      1200,
      'New kitchen',
      expect.any(Function)
    );
  });

  it('forgets the entered values after cancelling', () => {
    openForm();
    enterPrice('1200');
    chooseReason('High demand');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Change Price' }));

    expect(screen.getByLabelText('New Price *')).toHaveValue(0);
    expect(
      screen.getByRole('button', { name: /Select a reason/ })
    ).toBeInTheDocument();
    expect(onPriceChange).not.toHaveBeenCalled();
  });

  it('shows the current price', () => {
    openForm();

    expect(screen.getByText('$1,000')).toBeInTheDocument();
  });
});

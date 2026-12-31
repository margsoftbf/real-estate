import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Dialog from '@/components/shared/Dialog';
import EditableSelect from './EditableSelect';

const onChange = vi.fn();
const onClose = vi.fn();

const renderSelect = (error?: string) =>
  render(
    <Dialog title="Filters" onClose={onClose}>
      <EditableSelect
        fieldName="parking"
        label="Parking"
        options={[
          { value: 'garage', label: 'Garage' },
          { value: 'street', label: 'Street' },
        ]}
        value="garage"
        onChange={onChange}
        error={error}
      />
    </Dialog>
  );

const getField = () => screen.getByRole('button', { name: /^Parking/ });

describe('EditableSelect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('is named by its label and the chosen value', () => {
    renderSelect('Parking is required');

    expect(getField()).toHaveAccessibleName('Parking Garage');
    expect(getField()).toHaveAccessibleDescription('Parking is required');
  });

  it('reports the choice and returns the focus to the field', async () => {
    renderSelect();
    await userEvent.click(getField());
    await userEvent.click(screen.getByRole('button', { name: 'Street' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith({
      target: { name: 'parking', value: 'street' },
    });
    expect(getField()).toHaveAccessibleName('Parking Street');
    expect(getField()).toHaveFocus();
  });

  it('closes only the list with the first Escape', async () => {
    renderSelect();
    await userEvent.click(getField());
    await userEvent.keyboard('{Escape}');

    expect(
      screen.queryByRole('button', { name: 'Street' })
    ).not.toBeInTheDocument();
    expect(getField()).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();

    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('closes the list when the focus leaves it', async () => {
    renderSelect();
    await userEvent.click(getField());
    screen.getByRole('button', { name: 'Street' }).focus();
    await userEvent.tab();

    expect(
      screen.queryByRole('button', { name: 'Street' })
    ).not.toBeInTheDocument();
  });

  it('closes the list after a click elsewhere', async () => {
    renderSelect();
    await userEvent.click(getField());
    await userEvent.click(screen.getByText('Filters'));

    expect(
      screen.queryByRole('button', { name: 'Street' })
    ).not.toBeInTheDocument();
  });
});

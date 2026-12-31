import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Dialog from './Dialog';

describe('Dialog', () => {
  it('keeps the keyboard focus inside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>Outside</button>
        <Dialog title="Rename" onClose={vi.fn()}>
          <button>Save</button>
        </Dialog>
      </>
    );
    expect(screen.getByRole('dialog', { name: 'Rename' })).toHaveFocus();

    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Save' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus();
  });

  it('closes with Escape', async () => {
    const onClose = vi.fn();
    render(
      <Dialog title="Rename" onClose={onClose}>
        <p>Content</p>
      </Dialog>
    );
    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
  });
});

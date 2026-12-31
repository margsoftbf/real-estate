import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Sidebar from './Sidebar';

const renderSidebar = (isOpen: boolean) => {
  render(<Sidebar role="tenant" isOpen={isOpen} onClose={vi.fn()} />);

  return screen.getByRole('complementary');
};

describe('Sidebar', () => {
  it('takes the closed mobile menu out of the tab order', () => {
    expect(renderSidebar(false)).toHaveClass('invisible', 'md:visible');
  });

  it('lets the open menu receive focus', () => {
    expect(renderSidebar(true)).not.toHaveClass('invisible');
  });
});

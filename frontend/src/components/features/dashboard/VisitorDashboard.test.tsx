import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VisitorDashboard } from './VisitorDashboard';

describe('VisitorDashboard', () => {
  it('links only to pages open to every role', () => {
    render(<VisitorDashboard />);

    expect(
      screen
        .getAllByRole('link')
        .map((link) => [
          link.querySelector('h3')?.textContent,
          link.getAttribute('href'),
        ])
    ).toEqual([
      ['Rent', '/rent'],
      ['Buy', '/buy'],
      ['Saved', '/saved'],
      ['Settings', '/settings'],
    ]);
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createProperty } from '@/test/factories';
import PropertyOwner from './PropertyOwner';

const getLinks = () =>
  screen.getAllByRole('link').map((link) => link.getAttribute('href'));

describe('PropertyOwner', () => {
  it('leaves out the phone number that was not given', () => {
    render(<PropertyOwner property={createProperty()} />);

    expect(getLinks()).toEqual(['mailto:owner@example.com']);
  });

  it('links to the phone number and the email', () => {
    const { owner, ...property } = createProperty();
    render(
      <PropertyOwner
        property={{ ...property, owner: { ...owner, phoneNumber: '+48123' } }}
      />
    );

    expect(getLinks()).toEqual(['tel:+48123', 'mailto:owner@example.com']);
  });
});

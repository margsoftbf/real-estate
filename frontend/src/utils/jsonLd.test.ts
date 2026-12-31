import { describe, expect, it } from 'vitest';
import { serializeJsonLd } from './jsonLd';

describe('serializeJsonLd', () => {
  it('keeps user content inside the script tag without changing the data', () => {
    const data = { name: '</script><script>alert(1)</script>' };
    const json = serializeJsonLd(data);

    expect(json).not.toContain('<');
    expect(JSON.parse(json)).toEqual(data);
  });
});

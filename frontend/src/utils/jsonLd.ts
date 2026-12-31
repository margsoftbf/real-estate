// Escaping "<" stops user content from closing the surrounding script tag.
export const serializeJsonLd = (data: object): string =>
  JSON.stringify(data).replace(/</g, '\\u003c');

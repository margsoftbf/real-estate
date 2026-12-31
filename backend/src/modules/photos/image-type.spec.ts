import { detectImageType } from './image-type';

describe('detectImageType', () => {
  it.each([
    ['jpg', Buffer.from('ffd8ffe000', 'hex')],
    ['png', Buffer.from('89504e470d0a1a0a00', 'hex')],
    ['webp', Buffer.from('RIFF\0\0\0\0WEBPVP8 ', 'latin1')],
  ])('recognizes %s by its content', (extension, content) => {
    expect(detectImageType(content)).toMatchObject({ extension });
  });

  it.each([
    ['an SVG with a script', Buffer.from('<svg><script/></svg>')],
    ['a WAV file', Buffer.from('RIFF\0\0\0\0WAVEfmt ', 'latin1')],
    ['a cut PNG signature', Buffer.from('89504e47', 'hex')],
    ['an empty file', Buffer.alloc(0)],
  ])('rejects %s', (_, content) => {
    expect(detectImageType(content)).toBeNull();
  });
});

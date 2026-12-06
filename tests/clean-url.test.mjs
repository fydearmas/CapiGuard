import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanLink } from '../utils/clean-url.js';

test('quitar rastreo conserva la codificación, los parámetros útiles y el fragmento', () => {
  const url = new URL('https://example.test/story?q=a%20b&ttclid=1&ref=ed%2F1&%75tm_source=social#top');
  assert.equal(cleanLink(url), 'https://example.test/story?q=a%20b&ref=ed%2F1#top');
  assert.equal(cleanLink(new URL('https://example.test/story?fbclid=2#top')), 'https://example.test/story#top');
  assert.equal(cleanLink(new URL('https://example.test/story?q=a+b')), null);
});

test('el botón de copia deja intactos los enlaces con credenciales, firmas y rutas sensibles', () => {
  for (const url of [
    'https://example.test/story?%73ig=dummy&utm_source=ref',
    'https://example.test/story?X-Amz-Signature=dummy&gclid=2',
    'https://example.test/account/%63heckout?ttclid=1',
    'https://example.test/auth/callback?utm_source=ref',
    'https://test-user@example.test/story?utm_source=ref'
  ]) assert.equal(cleanLink(new URL(url)), null, url);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { expireCookies, getSiteCookies, summarizeCookies } from '../background/site-cookies.js';

test('descarta el valor de una cookie de sesión y conserva los datos necesarios para borrarla', async (context) => {
  const partitionKey = { topLevelSite: 'https://example.test', hasCrossSiteAncestor: false };
  const sessionCookie = {
    name: 'session',
    value: 'token-de-prueba',
    domain: '.example.test',
    path: '/account',
    hostOnly: false,
    storeId: '0',
    partitionKey,
    secure: true,
    httpOnly: true,
    sameSite: 'no_restriction'
  };
  const writes = [];
  globalThis.chrome = {
    cookies: {
      getAllCookieStores: async () => [{ id: '0', tabIds: [42] }],
      getPartitionKey: async () => ({ partitionKey }),
      getAll: async (filter) => filter.partitionKey ? [sessionCookie] : [],
      set: async (request) => writes.push(request)
    }
  };
  context.after(() => { delete globalThis.chrome; });

  const cookies = await getSiteCookies(42, new URL('https://www.example.test/account'));
  assert.equal(cookies.size, 1);
  const [cookie] = cookies.values();
  assert.equal(Object.hasOwn(cookie, 'value'), false);
  assert.equal(summarizeCookies(cookies, false)[0].name, 'session');
  assert.equal(JSON.stringify(summarizeCookies(cookies, false)).includes(sessionCookie.value), false);

  await expireCookies([cookie]);
  assert.deepEqual(writes, [{
    url: 'https://example.test/',
    name: 'session',
    value: '',
    path: '/account',
    secure: true,
    httpOnly: true,
    sameSite: 'no_restriction',
    expirationDate: 1,
    storeId: '0',
    domain: '.example.test',
    partitionKey
  }]);
});

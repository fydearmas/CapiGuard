import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const [browser, unpacked, locale = 'es', mode = 'full', previous] = process.argv.slice(2);
if (!browser || !unpacked) {
  console.error('Uso: node tests/browser-smoke.mjs NAVEGADOR CARPETA_DESCOMPRIMIDA [es|en|pt_BR] [full|reload|capture|upgrade|benchmark] [BASE_ANTERIOR|EXTENSION_COMPARADA|none]');
  process.exit(1);
}
const {version} = JSON.parse(await readFile(resolve(unpacked, 'manifest.json')));
const expectedLocales = {
  es: { process: 'es_ES', tag: 'es', settings: 'Ajustes', active: 'Activa', warning: 'Bloqueamos un sitio reportado' },
  en: { process: 'en_US', tag: 'en', settings: 'Settings', active: 'Active', warning: 'We blocked a reported site' },
  pt_BR: { process: 'pt_BR', tag: 'pt-BR', settings: 'Configurações', active: 'Ativa', warning: 'Bloqueamos um site denunciado' },
};
const language = expectedLocales[locale];
assert.ok(language, 'Idioma de prueba válido');
const fixtureHost = 'capiguard-smoke.test';
const benchmarkTracker = 'sb.scorecardresearch.com';
const fixtureSubdomain = 'sub.' + fixtureHost;
const telemetryHost = 'browser-intake-ap1-datadoghq.com';
const additionalTracker = 'collector.snowplow.supercell.com';
const reviewedTrackers = ['analyticsengine.s3.amazonaws.com', 'weather-analytics-events.apple.com'];
const reviewedAds = ['adservice.google.com', 'afs.googlesyndication.com'];
const unrelatedStorage = 'capiguard-control.s3.amazonaws.com';
const reviewedHosts = [...reviewedAds, ...reviewedTrackers, unrelatedStorage];
const cdnHost = 'assets.capiguard-cdn.test';
const subdomainHost = 'sub.' + cdnHost;
const levelResources = [fixtureHost, cdnHost, subdomainHost, telemetryHost, 'doubleclick.net', 'static.doubleclick.net'];
const cosmeticSource = await readFile(resolve(unpacked, 'rules/cosmetic-selectors.js'), 'utf8');
const {domains} = JSON.parse(cosmeticSource.slice(cosmeticSource.indexOf(' = ') + 3).trim().slice(0, -1));
function scopedFixture(scopes) {
  for (const [host, selectors] of Object.entries(scopes)) {
    const match = selectors.map(selector => selector.match(/^\[class\*="([a-zA-Z0-9_-]+)"\]$/)).find(Boolean);
    if (match) return {host, className: `capiguard-qa-${match[1]}-scope`};
  }
  throw new Error('La lista debería contener selectores por atributo acotados por dominio');
}
const scopedCase = scopedFixture(domains);
const regionalCosmetic = JSON.parse(await readFile(resolve(unpacked, 'rules/adguard-es-pt/cosmetic.json')));
const regionalCase = scopedFixture(regionalCosmetic.domains);
const initialNetwork = (await Promise.all(['tracker_rules', 'easylist', 'easyprivacy'].map(name =>
  readFile(resolve(unpacked, `rules/${name}.json`), 'utf8').then(JSON.parse)))).flat();
const occupiedHosts = new Set(initialNetwork.flatMap(({condition}) => [
  ...(condition.requestDomains ?? []), condition.urlFilter?.match(/^\|\|([\w.-]+)/)?.[1],
]));
// Generic list fragments such as "://ads." can also block a host. Translate them to DNR's URL filter semantics.
const urlFilterPattern = filter => new RegExp(filter.replace(/[.+?${}()[\]\\/]/g, '\\$&').replace(/\*/g, '.*')
  .replace(/\^/g, '(?:[^\\w.%-]|$)').replace(/^\|/, '^').replace(/\|$/, '$'), 'i');
const genericBlocks = initialNetwork.filter(({action, condition}) => action.type === 'block' &&
  condition.urlFilter && !condition.urlFilter.startsWith('||') && !condition.initiatorDomains)
  .map(({condition}) => urlFilterPattern(condition.urlFilter));
const regionalRules = JSON.parse(await readFile(resolve(unpacked, 'rules/adguard-es-pt/network.json')));
const regionalAsset = regionalRules.filter(({action, condition}) => action.type === 'block' &&
  condition.resourceTypes?.includes('script') && Object.keys(condition).every(key =>
    ['domainType', 'requestDomains', 'resourceTypes'].includes(key)) && condition.domainType !== 'firstParty')
  .flatMap(({condition}) => condition.requestDomains ?? []).find(host => {
    const labels = host.split('.');
    return /^[a-z0-9.-]+\.com$/.test(host) && host !== regionalCase.host &&
      !labels.some((_, index) => occupiedHosts.has(labels.slice(index).join('.'))) &&
      !genericBlocks.some(pattern => pattern.test('http://' + host + ':8080/regional-check.js'));
  });
assert.ok(regionalAsset, 'Hay un dominio de prueba exclusivo del filtro regional');
// A list redirect that answers a script with the bundled noop.js.
const redirectHost = initialNetwork.filter(({action, condition}) => action.type === 'redirect' &&
  action.redirect.extensionPath === '/redirects/noop.js' && condition.resourceTypes.join() === 'script' &&
  Object.keys(condition).every(key => ['requestDomains', 'resourceTypes'].includes(key)))
  .flatMap(({condition}) => condition.requestDomains)[0];
assert.ok(redirectHost, 'Las listas incluyen una redirección de script a noop.js');
let scriptletFetches = 0;
const rules = JSON.parse(await readFile(resolve(unpacked, 'rules/reputation.json')));
const phishingHost = rules.flatMap(rule => rule.condition.requestDomains)
  .find(host => /^[a-z]+[a-z0-9-]+\.(?:net|com)$/.test(host));
assert.ok(phishingHost, 'El paquete debe incluir un dominio de reputación para este caso');
const profile = await mkdtemp(join(tmpdir(), 'capiguard-smoke-'));
const media = locale === 'es' && mode === 'full'
  ? await readFile(new URL('./fixtures/seek.webm', import.meta.url)) : null;
const cosmeticSelector = '.AdContainer';
const hits = new Map();
let liveVisits = 0;
const privacyFixturePaths = [
  '/.well-known/shopify/monorail/unstable/produce_batch',
  '/cdn-cgi/rum',
  '/cdn-cgi/rum?version=test',
  '/catalog?image=/cdn-cgi/rum',
  '/cdn-cgi/rum-status',
  '/cdn-cgi/challenge-platform/control',
];
const privacyFixtureScripts = [
  '/_vercel/insights/script.js?v=1',
  '/_vercel/speed-insights/script.js',
  '/_vercel/insights/script.js.backup',
];
const fixture = createServer((request, response) => {
  const hostname = request.headers.host.split(':')[0];
  hits.set(hostname, (hits.get(hostname) ?? 0) + 1);
  response.setHeader('Cache-Control', 'no-store');
  if (hostname === redirectHost) {
    response.setHeader('Content-Type', 'application/javascript');
    response.end('window.redirectProof = "servidor";');
    return;
  }
  if (hostname === fixtureHost && request.url === '/scriptlets') {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end('<main id="content">Contenido</main><div id="attr-target" data-ad="1">Elemento</div>' +
      `<script src="http://${redirectHost}:${fixture.address().port}/redirect.js" onload="window.redirectLoaded = true" onerror="window.redirectLoaded = false"></script>`);
    return;
  }
  if (hostname === fixtureHost && request.url === '/blocked-fetch') {
    scriptletFetches++;
    response.end('servidor');
    return;
  }
  if (hostname === fixtureHost && request.url.startsWith('/benchmark?')) {
    const port = fixture.address().port;
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(`<!doctype html><main><button id="control" type="button">Control</button><output id="result"></output></main>
      <aside class="ad-banner">Anuncio de prueba</aside><script>
        document.querySelector('#control').onclick = () => { document.querySelector('#result').textContent = 'OK'; };
        window.benchmarkRequests = Promise.all([
          'http://doubleclick.net:${port}/advert.js',
          'http://${benchmarkTracker}:${port}/tracker.js',
          'http://${cdnHost}:${port}/profile-asset'
        ].map(url => new Promise(resolve => {
          const script = document.createElement('script');
          script.src = url;
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.head.append(script);
        })));
      </script>`);
    return;
  }
  if (hostname === fixtureHost && request.url === '/video.webm' && media) {
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '');
    response.setHeader('Content-Type', 'video/webm');
    response.setHeader('Accept-Ranges', 'bytes');
    if (range) {
      const start = Number(range[1]);
      const end = Math.min(range[2] ? Number(range[2]) : media.length - 1, media.length - 1);
      if (start > end) {
        response.writeHead(416, { 'Content-Range': 'bytes */' + media.length }).end();
        return;
      }
      response.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${media.length}`, 'Content-Length': end - start + 1 });
      response.end(media.subarray(start, end + 1));
    } else {
      response.setHeader('Content-Length', media.length);
      response.end(media);
    }
    return;
  }
  if (hostname === fixtureHost && request.url === '/video') {
    response.setHeader('Content-Type', 'text/html');
    response.end('<!doctype html><video controls muted preload="metadata" src="/video.webm"></video>');
    return;
  }
  if (request.url.startsWith('/script-rules')) {
    const sameOriginScript = "/js/capiguard-fixture.js?v=1";
    const siblingScript = "/js/capiguard-fixture.js.backup";
    const targetScript = "http://" + fixtureHost + ":" + fixture.address().port + sameOriginScript;
    const scripts = hostname === fixtureHost ? [sameOriginScript, siblingScript] : [sameOriginScript, siblingScript, targetScript];
    response.setHeader("Content-Type", "text/html");
    response.end(`<!doctype html><h1>Reglas de scripts</h1><div id="rules-banner">Elemento de prueba</div><script>
      window.scriptProof = Promise.all(${JSON.stringify(scripts)}.map(src => new Promise(resolve => {
        const script = document.createElement("script");
        script.src = src;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.append(script);
      })));
    </script>`);
    return;
  }
  if (request.url.startsWith("/js/capiguard-fixture.js")) {
    response.setHeader("Content-Type", "application/javascript");
    response.end("/* recurso inocuo de prueba */");
    return;
  }
  if (hostname === fixtureSubdomain) {
    response.setHeader('Content-Type', 'text/html');
    response.end('<!doctype html><a id="manual-banner" href="#test">Elemento de otro dominio</a>' +
      '<aside id="test-ad" class="' + cosmeticSelector.slice(1) + '">Anuncio</aside>');
    return;
  }
  if (hostname === fixtureHost && request.url === '/live') {
    const port = fixture.address().port;
    response.setHeader('Content-Type', 'text/html');
    const html = `<!doctype html><main>Contadores de recarga</main>
      <script>
        function requestScript(url) {
          const script = document.createElement('script');
          script.src = url;
          document.head.append(script);
        }
        setTimeout(requestScript, 150, 'http://doubleclick.net:${port}/ad.js');
        setTimeout(() => {
          for (let request = 0; request < 4; request++) requestScript('http://google-analytics.com:${port}/late.js?' + request);
        }, 6200);
        setTimeout(() => {
          const ad = document.createElement('aside');
          ad.className = 'AdContainer';
          document.body.append(ad);
        }, 1850);
      </script>`;
    if (++liveVisits > 1) setTimeout(() => response.end(html), 700);
    else response.end(html);
    return;
  }
  if (hostname === 'localhost') {
    if (request.url === '/cookies') {
      response.setHeader('Set-Cookie', [
        'qa_same=root; Path=/; HttpOnly',
        'qa_same=subpath; Path=/cookies; HttpOnly',
        'qa_partitioned=fixture; Path=/; Secure; HttpOnly; SameSite=None; Partitioned',
      ]);
    }
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end('<!doctype html><title>Cookies de prueba</title><h1>Cookies de prueba</h1>');
    return;
  }
  if (request.url === '/regional' && hostname === regionalCase.host) {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(`<main id="content">Contenido</main><aside id="scoped" class="${regionalCase.className}">Anuncio regional</aside>`
      + `<script src="http://${regionalAsset}:${fixture.address().port}/regional-check.js"></script>`);
    return;
  }
  if (hostname === regionalAsset) {
    response.setHeader('Content-Type', 'application/javascript');
    response.end('window.regionalAdLoaded = true;');
    return;
  }
  if (request.url === '/scoped' && [fixtureHost, scopedCase.host].includes(hostname)) {
    response.setHeader('Content-Type', 'text/html; charset=utf-8');
    response.end(`<main id="content">Contenido</main><aside id="scoped" class="${scopedCase.className}">Anuncio acotado</aside>`);
    return;
  }
  if ([additionalTracker, ...reviewedHosts].includes(hostname) && request.url === '/collect') {
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.end('fixture');
    return;
  }
  if (request.url.startsWith('/profile-asset')) {
    response.setHeader('Content-Type', 'application/javascript');
    response.end('/* Recurso de prueba */');
    return;
  }
  if (hostname !== fixtureHost) {
    response.setHeader('Content-Type', 'application/javascript');
    response.end('window.fixtureScriptLoaded = (window.fixtureScriptLoaded ?? 0) + 1;');
    return;
  }
  if (request.url.split('?')[0] === '/profiles') {
    const sources = levelResources.map(host => 'http://' + host + ':' + fixture.address().port + '/profile-asset');
    response.setHeader('Content-Type', 'text/html');
    response.end(`<!doctype html><main>Prueba de niveles</main><script>
      window.reviewedResources = Promise.all(${JSON.stringify(reviewedHosts)}.map(host =>
        fetch('http://' + host + ':${fixture.address().port}/collect').then(response => response.ok, () => false)));
      window.extraTracking = fetch('http://${additionalTracker}:${fixture.address().port}/collect')
        .then(response => response.ok, () => false);
      window.levelResources = Promise.all(${JSON.stringify(sources)}.map(src => new Promise(resolve => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.append(script);
      })));
    </script>`);
    return;
  }
  const path = new URL(request.url, 'http://fixture.test');
  if (path.pathname === '/compatibility') {
    response.setHeader('Content-Type', 'text/html');
    response.end(`<!doctype html><main>
      <form id="sign-in" action="/auth/callback"><input name="state" value="fixture">
        <input name="utm_source" value="sign-in"><button>Continue</button></form>
      <form id="purchase" action="/checkout?utm_source=receipt" method="post">
        <input name="quantity" value="2"><button>Buy in test</button></form>
    </main>`);
    return;
  }
  if (path.pathname === '/auth/callback') {
    response.end(path.searchParams.get('state') + ':' + path.searchParams.get('utm_source'));
    return;
  }
  if (path.pathname === '/checkout' && request.method === 'POST') {
    request.setEncoding('utf8');
    let data = '';
    request.on('data', (chunk) => data += chunk);
    request.on('end', () => response.end(path.searchParams.get('utm_source') + ':' + data));
    return;
  }
  if (request.url === '/privacy-paths') {
    response.setHeader('Content-Type', 'text/html');
    response.end(`<!doctype html><main>Prueba de rutas</main><script>
      window.privacyPaths = Promise.all([
        ...${JSON.stringify(privacyFixturePaths)}.map(path => fetch(path, {method:"POST"}).then(response => response.ok, () => false)),
        ...${JSON.stringify(privacyFixtureScripts)}.map(path => new Promise(resolve => {
          const script = document.createElement('script');
          script.src = path;
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.head.append(script);
        }))
      ]);
    </script>`);
    return;
  }
  if (privacyFixtureScripts.includes(request.url)) {
    response.setHeader('Content-Type', 'application/javascript');
    response.end('/* Prueba de solicitud */');
    return;
  }
  response.setHeader('Content-Type', 'text/html');
  if (request.url.split('?')[0] !== '/') {
    response.end('<!doctype html><title>Página sin solicitudes externas</title><h1>Página de control</h1>');
    return;
  }
  response.setHeader('Set-Cookie', 'sample_session=fixture; Path=/; SameSite=Lax');
  const port = fixture.address().port;
  response.end('<!doctype html><title>CapiGuard fixture</title><main id="content">Contenido</main>'
    + '<a id="manual-banner" href="#fixture-link" style="display: block !important">Elemento de prueba manual</a>'
    + '<aside id="test-ad" class="' + cosmeticSelector.slice(1) + '">Anuncio</aside>'
    + `<script>
        // Issue the measured requests after the main-frame commit, outside parser preloads.
        window.fixtureRequests = new Promise(done => setTimeout(() => {
          const urls = ['http://doubleclick.net:${port}/advert.js', 'http://google-analytics.com:${port}/tracker.js'];
          done(Promise.all(urls.map(url => new Promise(resolve => {
            const script = document.createElement('script');
            script.src = url;
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.head.append(script);
          }))));
        }, 150));
      </script>`);
});
await new Promise((resolve, reject) => {
  fixture.once('error', reject);
  fixture.listen(0, '127.0.0.1', resolve);
});
const port = fixture.address().port;
// DNS de las pruebas apunta a loopback, incluido el destino del caso de phishing.
const localHosts = [benchmarkTracker, redirectHost, ...levelResources, ...reviewedHosts, additionalTracker, fixtureSubdomain, 'localhost', scopedCase.host, regionalCase.host, regionalAsset, phishingHost, 'google-analytics.com'];
const resolver = [...new Set(localHosts)].map(host => 'MAP ' + host + ' 127.0.0.1').join(', ') + ', MAP * ~NOTFOUND';
const child = spawn(browser, [
  ...(process.env.CAPIGUARD_QA_HEADFUL === '1' ? ['--window-size=1300,900'] : ['--headless=new']),
  '--disable-dev-shm-usage', '--no-first-run', '--password-store=basic',
  '--no-default-browser-check', '--disable-background-networking', '--disable-component-update',
  '--no-proxy-server', '--host-resolver-rules=' + resolver,
  '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', '--lang=' + language.tag,
  '--user-data-dir=' + profile, 'about:blank',
], {
  stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'],
  env: { ...process.env, LANGUAGE: language.process, LANG: language.process + '.UTF-8', LC_ALL: language.process + '.UTF-8' },
});
let errorLog = '';
child.stderr.on('data', data => { errorLog = (errorLog + data).slice(-3000); });
let serial = 0;
let incoming = '';
const handlers = new Map();
child.once('exit', (code, signal) => {
  for (const handler of handlers.values()) handler({error: {message: 'Browser exited: ' + (signal ?? code)}});
  handlers.clear();
});
for (const fd of [3, 4]) child.stdio[fd].on('error', () => {});
child.stdio[4].setEncoding('utf8');
child.stdio[4].on('data', chunk => {
  incoming += chunk;
  const messages = incoming.split('\0');
  incoming = messages.pop();
  for (const raw of messages) {
    const message = JSON.parse(raw);
    const handler = handlers.get(message.id);
    if (handler) {
      handlers.delete(message.id);
      handler(message);
    }
  }
});
function send(method, params = {}, sessionId) {
  const id = ++serial;
  return new Promise((accept, reject) => {
    // Cold browser starts on a hosted runner can take over 45 seconds.
    const slowCommand = method === 'Browser.getVersion' || (mode === 'benchmark' && method === 'Extensions.loadUnpacked');
    const timeout = slowCommand ? 90000 : 8000;
    const timer = setTimeout(() => {
      handlers.delete(id);
      reject(new Error('CDP timeout: ' + method));
    }, timeout);
    handlers.set(id, message => {
      clearTimeout(timer);
      if (message.error) reject(new Error(method + ': ' + JSON.stringify(message.error)));
      else accept(message.result);
    });
    child.stdio[3].write(JSON.stringify({id, method, params, sessionId}) + '\0');
  });
}

async function until(check, label, timeout = 8000) {
  const deadline = Date.now() + timeout;
  let last = '';
  do {
    try {
      const value = await check();
      if (value) return value;
    } catch (error) {
      last = error.message;
    }
    await sleep(100);
  } while (Date.now() < deadline);
  throw new Error('Condition timed out: ' + label + (last ? ' (' + last + ')' : ''));
}

async function attach(targetId) {
  const {sessionId} = await send('Target.attachToTarget', { targetId, flatten: true });
  return sessionId;
}

async function evaluate(session, expression) {
  const evaluated = await send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true, userGesture: true,
  }, session);
  if (evaluated.exceptionDetails) throw new Error(evaluated.exceptionDetails.exception?.description ?? evaluated.exceptionDetails.text);
  return evaluated.result.value;
}

async function openPopup(id, siteUrl) {
  const prior = await send('Target.getTargets');
  const popupUrl = 'chrome-extension://' + id + '/popup/popup.html';
  const existing = ({url}) => url === popupUrl || url.startsWith(popupUrl + '?tab=');
  for (const target of prior.targetInfos.filter(existing)) {
    await send('Target.closeTarget', { targetId: target.targetId }).catch(error => {
      // The native toolbar popup can disappear by itself between enumeration and close.
      if (!error.message.includes("No target with given id found")) throw error;
    });
  }
  if (prior.targetInfos.some(existing)) {
    await until(async () => !(await send('Target.getTargets')).targetInfos.some(existing), 'cierra el popup anterior de la prueba');
  }
  const {targetInfos} = await send('Target.getTargets', {filter: [{type: 'tab'}, {exclude: true}]});
  const browserTab = targetInfos.find(target => target.url === siteUrl);
  assert.ok(browserTab, 'Pestaña del sitio de prueba');
  await send('Target.activateTarget', { targetId: browserTab.targetId });
  await send('Extensions.triggerAction', { id, targetId: browserTab.targetId });
  const target = await until(async () => {
    const {targetInfos} = await send('Target.getTargets');
    return targetInfos.find(entry => entry.url === 'chrome-extension://' + id + '/popup/popup.html');
  }, 'actual action popup');
  const session = await attach(target.targetId);
  await until(() => evaluate(session, 'document.querySelector("#currentSite")?.textContent === ' + JSON.stringify(new URL(siteUrl).hostname)), 'popup site name');
  return session;
}

async function verifyUpgrade(product) {
  const path = join(profile, 'capiguard-upgrade');
  await cp(resolve(previous), path, { recursive: true });
  const oldVersion = JSON.parse(await readFile(join(path, 'manifest.json'))).version;
  assert.notEqual(oldVersion, version, 'la prueba debe actualizar una versión anterior');
  const {id} = await send('Extensions.loadUnpacked', {path});
  const optionsUrl = 'chrome-extension://' + id + '/options/options.html';
  const {targetId} = await send('Target.createTarget', {url: optionsUrl});
  const old = await attach(targetId);
  await until(() => evaluate(old, 'document.querySelector("#version")?.textContent === ' + JSON.stringify(oldVersion)), 'abre la versión anterior');
  const preferences = {
    privacyLevel: 'medium', siteLevels: { [fixtureHost]: 'severe' },
    interfaceLanguage: 'pt-BR', regionalEnabled: true, classifyCookies: false,
  };
  await evaluate(old, 'chrome.storage.local.set(' + JSON.stringify(preferences) + ')');
  const rulesUrl = 'http://' + fixtureHost + ':' + port + '/script-rules';
  const {targetId: rulesTarget} = await send('Target.createTarget', {url: rulesUrl});
  const rulesPage = await attach(rulesTarget);
  const bannerDisplay = 'getComputedStyle(document.querySelector("#rules-banner")).display';
  await until(() => evaluate(rulesPage, 'Boolean(window.scriptProof)'), 'página de reglas abierta con la versión anterior');
  assert.deepEqual(await evaluate(rulesPage, 'window.scriptProof'), [true, true]);
  const oldPopup = await openPopup(id, rulesUrl);
  await evaluate(oldPopup, `document.querySelector("#scriptBlocks").open = true;
    document.querySelector("#scriptBlockPath").value = ${JSON.stringify("/js/capiguard-fixture.js\n/js/another-ad.js")};
    document.querySelector("#scriptBlockSelector").value = "div#rules-banner";
    document.querySelector("#addScriptBlock").click(); true`);
  await until(() => evaluate(oldPopup, 'document.querySelector("#scriptBlockList").children.length === 2 && ' +
    'document.querySelector("#savedElementList").textContent.includes("div#rules-banner") && ' +
    '!document.querySelector("#addScriptBlock").disabled'), 'guarda las dos rutas y el selector desde la versión anterior');

  await cp(resolve(unpacked), path, { recursive: true });
  const replacement = await send('Extensions.loadUnpacked', {path});
  assert.equal(replacement.id, id, 'recargar el mismo directorio conserva el identificador');
  await until(async () => {
    const {extensions} = await send('Extensions.getExtensions');
    if (extensions.some(ext => ext.id === id && ext.enabled && ext.version === version)) return true;
    throw new Error(JSON.stringify(extensions.map(ext => ({ id: ext.id, version: ext.version, enabled: ext.enabled }))));
  }, 'actualiza el paquete conservando el ID');
  const {targetId: nextTarget} = await send('Target.createTarget', {url: optionsUrl});
  const next = await attach(nextTarget);
  await until(() => evaluate(next, 'document.querySelector("#version")?.textContent === ' + JSON.stringify(version) +
    ' && document.documentElement.lang === "pt-BR"'), 'abre la nueva versión con el mismo idioma');
  assert.deepEqual(await evaluate(next, 'chrome.storage.local.get(' + JSON.stringify(Object.keys(preferences)) + ')'), preferences);
  await until(() => evaluate(next, 'document.querySelector("#privacyLevel").value === "medium" && !document.querySelector("#privacyLevel").disabled'), 'Ajustes aplica el nivel guardado tras actualizar');
  const url = 'http://' + fixtureHost + ':' + port + '/';
  const {targetId: pageTarget} = await send('Target.createTarget', {url});
  const page = await attach(pageTarget);
  await until(() => evaluate(page, 'document.querySelector("#test-ad") && getComputedStyle(document.querySelector("#test-ad")).display === "none"'), 'el filtrado sigue activo tras actualizar');
  const refreshed = await openPopup(id, url);
  assert.equal(await evaluate(refreshed, 'document.querySelector("#reloadPage").textContent'), expectedUpgradeReload);
  const beforeRulesReload = await evaluate(rulesPage, 'performance.timeOrigin');
  await send('Page.reload', {ignoreCache: true}, rulesPage);
  await until(() => evaluate(rulesPage, 'performance.timeOrigin !== ' + beforeRulesReload + ' && Boolean(window.scriptProof)'),
    'recarga el sitio de las reglas con el paquete actualizado');
  assert.deepEqual(await evaluate(rulesPage, 'window.scriptProof'), [false, true],
    'la regla de red se conserva y la ruta parecida sigue disponible');
  await until(() => evaluate(rulesPage, bannerDisplay + ' === "none"'), 'el selector guardado sigue ocultando el elemento');
  const upgradedPopup = await openPopup(id, rulesUrl);
  const expectedRules = ['/js/capiguard-fixture.js', '/js/another-ad.js'];
  for (const rule of expectedRules) {
    const savedScripts = await evaluate(upgradedPopup, 'document.querySelector("#scriptBlockList").textContent');
    assert.ok(savedScripts.includes(rule), 'la ruta sigue guardada al actualizar');
  }
  assert.match(await evaluate(upgradedPopup, 'document.querySelector("#savedElementList").textContent'), /div#rules-banner/);
  console.log(product, oldVersion + ' → ' + version, 'QA-07 conserva el ID, las preferencias, las rutas y el selector al actualizar');
}

const expectedUpgradeReload = 'Recarregar página';

async function benchmark(product) {
  let blocker = {name: 'none', version: null};
  if (previous !== 'none') {
    const {id} = await send('Extensions.loadUnpacked', {path: resolve(previous ?? unpacked)});
    const {extensions} = await send('Extensions.getExtensions');
    const extension = extensions.find(entry => entry.id === id && entry.enabled);
    assert.ok(extension, 'El navegador cargó la extensión de la comparación');
    blocker = {name: extension.name, version: extension.version};
  }

  const {targetInfos} = await send('Target.getTargets');
  const page = targetInfos.find(target => target.type === 'page' && target.url === 'about:blank');
  const tab = await attach(page.targetId);
  await send('Target.activateTarget', {targetId: page.targetId});
  await send('Network.enable', {}, tab);
  await send('Network.setCacheDisabled', {cacheDisabled: true}, tab);
  const samples = [];
  const iterations = 15;
  for (let index = 0; index <= iterations; index++) {
    const url = 'http://' + fixtureHost + ':' + port + '/benchmark?sample=' + index;
    await send('Page.navigate', {url}, tab);
    await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(url)
      + ' && document.readyState === "complete" && Boolean(window.benchmarkRequests)'), 'muestra de comparación');
    const result = await evaluate(tab, `window.benchmarkRequests.then(async ([ad, tracking, cdn]) => {
      await new Promise(resolve => setTimeout(resolve, 100));
      const control = document.querySelector('#control');
      control.click();
      const banner = document.querySelector('.ad-banner');
      return {
        adBlocked: !ad, trackerBlocked: !tracking, cdnLoaded: cdn,
        pageWorks: control.getClientRects().length > 0 && document.querySelector('#result').textContent === 'OK',
        bannerHidden: !banner || !banner.getClientRects().length || getComputedStyle(banner).visibility === 'hidden',
        domReadyMs: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
      };
    })`);
    if (index > 0) samples.push(result);
  }

  const checks = ['adBlocked', 'trackerBlocked', 'cdnLoaded', 'pageWorks', 'bannerHidden'];
  const totals = Object.fromEntries(checks.map(key => [key, samples.filter(sample => sample[key]).length]));
  const times = samples.map(sample => sample.domReadyMs).sort((a, b) => a - b);
  const percentile = p => Number(times[Math.ceil(p * times.length) - 1].toFixed(1));
  console.log(JSON.stringify({browser: product, blocker, iterations, totals,
    domReadyMs: {median: percentile(.5), p95: percentile(.95)}}, null, 2));
}

async function verify() {
  const {product} = await send('Browser.getVersion');
  if (mode === 'benchmark') return benchmark(product);
  if (mode === 'upgrade') return verifyUpgrade(product);
  const {id} = await send('Extensions.loadUnpacked', {path: resolve(unpacked)});
  const {extensions} = await send('Extensions.getExtensions');
  assert.ok(extensions.some(ext => ext.id === id && ext.enabled && ext.version === version));
  const {targetInfos} = await send('Target.getTargets');
  const page = targetInfos.find(target => target.type === 'page' && target.url === 'about:blank');
  assert.ok(page, 'normal tab');
  const tab = await attach(page.targetId);
  const {targetId: settingsTarget} = await send('Target.createTarget', {url: 'chrome-extension://' + id + '/options/options.html'});
  const settings = await attach(settingsTarget);
  await until(() => evaluate(settings, 'document.querySelector("#version")?.textContent === ' + JSON.stringify(version)
    + ' && document.querySelector("#globalProtection")?.checked'), 'settings loaded');
  assert.match(await evaluate(settings, 'document.title'), /CapiGuard/);
  assert.equal(await evaluate(settings, 'chrome.runtime.getManifest().name'), 'CapiGuard');
  const localeMessages = JSON.parse(await readFile(resolve(unpacked, `_locales/${locale}/messages.json`), 'utf8'));
  assert.equal(await evaluate(settings, 'document.querySelector(".brand-note").textContent.trim()'),
    localeMessages.brandNote.message);
  assert.equal(await evaluate(settings, 'document.querySelector(".brand-note").hidden'), version !== '1.4.2');
  await until(() => evaluate(settings, 'document.images[0].naturalWidth === 48'), 'icono de Ajustes cargado');
  if (mode === 'capture') {
    const worker = await until(async () => {
      const {targetInfos} = await send('Target.getTargets');
      return targetInfos.find(target => target.type === 'service_worker' &&
        target.url === 'chrome-extension://' + id + '/background/service-worker.js');
    }, 'service worker para preparar la captura');
    const captureWorker = await attach(worker.targetId);
    await evaluate(captureWorker, `(() => {
      const RealDate = Date;
      globalThis.Date = class extends RealDate {
        constructor(...args) {
          super(...(args.length ? args : [2026, 11, 16, 12]));
        }
      };
      return true;
    })()`);
    await send('Page.reload', {}, settings);
    await until(() => evaluate(settings, '(() => { const ribbon = document.querySelector("#seasonalRibbon"); ' +
      'return ribbon && !ribbon.hidden && ribbon.querySelector("img").naturalWidth > 0; })()'), 'cinta navideña localizada');
    await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false}, settings);
    await evaluate(settings, 'document.fonts.ready.then(() => true)');
    const {data} = await send('Page.captureScreenshot', {format: 'png', fromSurface: true}, settings);
    await writeFile(resolve(previous, 'settings-' + language.tag + '.png'), Buffer.from(data, 'base64'));
    return;
  }
  await send('Target.activateTarget', {targetId: page.targetId});
  const siteUrl = 'http://' + fixtureHost + ':' + port + '/';
  await send('Page.navigate', {url: siteUrl}, tab);
  await until(() => evaluate(tab, 'document.readyState === "complete" && !!document.querySelector("#content")'), 'test page loaded');
  const adDisplay = 'getComputedStyle(document.querySelector("#test-ad")).display';
  await until(() => evaluate(tab, adDisplay + ' === "none"'), 'cosmetic filtering');
  assert.notEqual(await evaluate(tab, 'getComputedStyle(document.querySelector("#content")).display'), 'none');
  assert.deepEqual(await evaluate(tab, 'window.fixtureRequests'), [false, false], 'las dos solicitudes se bloquearon');
  for (const host of ['doubleclick.net', 'google-analytics.com']) assert.equal(hits.get(host), undefined, 'request blocked for ' + host);
  assert.match(await evaluate(tab, 'document.cookie'), /sample_session=/);
  console.log(product, version, 'bloquea anuncios y rastreo de red y oculta un anuncio visual');

  if (mode === 'reload') {
    const liveUrl = siteUrl + 'live';
    await send('Page.navigate', {url: liveUrl}, tab);
    await until(() => evaluate(tab, 'location.pathname === "/live" && document.readyState === "complete"'), 'página de recuentos escalonados');
    const toolbarPopup = await openPopup(id, liveUrl);
    const previousTime = await evaluate(tab, 'performance.timeOrigin');
    await evaluate(toolbarPopup, 'document.querySelector("#reloadPage").click(); true');
    const panel = await until(async () => {
      const { targetInfos } = await send('Target.getTargets');
      return targetInfos.find(target => target.type === 'page' &&
        target.url.startsWith('chrome-extension://' + id + '/popup/popup.html?tab='));
    }, 'ventana de actividad independiente abierta');
    const livePopup = await attach(panel.targetId);
    const metrics = '["trackersBlocked","trackersDetected","elementsHidden"].map(id => document.getElementById(id).textContent)';
    await until(() => evaluate(livePopup, '!document.querySelector("#reloadStatus").hidden && ' +
      metrics + '.join(",") === "0,0,0"'), 'la ventana muestra cero antes del nuevo documento');
    const popupWindowId = await evaluate(livePopup, 'chrome.windows.getCurrent().then(window => window.id)');
    const pageWindowId = await evaluate(settings, 'chrome.tabs.query({url:' + JSON.stringify(liveUrl) + '}).then(([tab]) => tab.windowId)');
    assert.notEqual(popupWindowId, pageWindowId, 'la actividad está en una ventana independiente');
    await evaluate(livePopup, `(() => {
      const count = document.querySelector("#trackersBlocked");
      window.reloadCounts = [];
      new MutationObserver(() => window.reloadCounts.push(count.textContent))
        .observe(count, { childList: true, characterData: true, subtree: true });
      return true;
    })()`);
    await until(() => evaluate(tab, 'performance.timeOrigin !== ' + previousTime), 'recarga real de la misma pestaña');
    await send('Target.activateTarget', {targetId: page.targetId});
    assert.equal(await evaluate(livePopup, 'document.querySelector("#currentSite").isConnected'), true);
    await send('Target.activateTarget', {targetId: panel.targetId});
    await until(() => evaluate(livePopup, 'document.querySelector("#reloadStatus").hidden && !document.querySelector("#reloadPage").disabled && ' +
      metrics + '.join(",") === "5,2,1"'),
      'la misma ventana sigue abierta incluso al enfocar la página', 15000);
    assert.deepEqual(await evaluate(livePopup, metrics), ['5','2','1']);
    const sequence = await evaluate(livePopup, 'window.reloadCounts');
    assert.deepEqual([...new Set(sequence)], ['1', '2', '3', '4', '5'],
      'muestra los pasos intermedios aunque cuatro bloqueos lleguen en la misma medición');
    const otherTab = await evaluate(settings, `chrome.tabs.create({
      windowId: ${pageWindowId}, url: ${JSON.stringify(siteUrl + 'control')}, active: true
    }).then(tab => tab.id)`);
    await send('Target.activateTarget', {targetId: panel.targetId});
    assert.equal(await evaluate(settings, `chrome.tabs.get(${otherTab}).then(tab => tab.active)`), true);
    await evaluate(livePopup, `document.querySelector("#siteLevel").value = "severe";
      document.querySelector("#siteLevel").dispatchEvent(new Event("change")); true`);
    await until(() => evaluate(livePopup, '!document.querySelector("#siteLevel").disabled && document.querySelector("#siteLevel").value === "severe"'),
      "la ventana fijada cambia el nivel del sitio aunque otra pestaña esté activa");
    await evaluate(livePopup, `document.querySelector("#siteLevel").value = "";
      document.querySelector("#siteLevel").dispatchEvent(new Event("change")); true`);
    await until(() => evaluate(livePopup, '!document.querySelector("#siteLevel").disabled && document.querySelector("#siteLevel").value === ""'),
      "restaura el nivel original antes de recargar");
    const beforeSecond = await evaluate(tab, 'performance.timeOrigin');
    assert.deepEqual(await evaluate(livePopup, 'document.querySelector("#reloadPage").click(); ' + metrics), ['0','0','0']);
    await until(() => evaluate(tab, 'performance.timeOrigin !== ' + beforeSecond), 'segunda recarga desde la misma ventana');
    await until(() => evaluate(livePopup, 'document.querySelector("#reloadStatus").hidden && !document.querySelector("#reloadPage").disabled && ' +
      metrics + '.join(",") === "5,2,1"'),
      'segunda recarga termina en la misma ventana', 15000);
    assert.deepEqual(await evaluate(livePopup, metrics), ['5','2','1']);
    await evaluate(settings, 'chrome.storage.session.set({"activity:automaticSamples": Array(18).fill(Date.now())})');
    const exhausted = await evaluate(livePopup, `(async () => {
      const params = new URL(location.href).searchParams;
      const tabId = Number(params.get("tab"));
      const frame = await chrome.webNavigation.getFrame({tabId, frameId: 0});
      const result = await chrome.runtime.sendMessage({
        action: "popup:reloadProgress", expected: {tabId, documentId: params.get("document")},
        knownDocumentId: frame.documentId, sample: true, filtering: true, cosmeticEnabled: true
      });
      return [result.activity?.blocked, result.activity?.blockCountStale];
    })()`);
    assert.deepEqual(exhausted, [5, true], 'agotar el presupuesto automático conserva el último recuento con estado desactualizado');
    console.log(product, 'la ventana permanece abierta tras recargar, cambiar el foco y volver a recargar con datos reales');

    return;
  }

  let workerSession;
  if (locale === "es") {
    const worker = await until(async () => {
      const {targetInfos} = await send('Target.getTargets');
      return targetInfos.find(target => target.type === 'service_worker' && target.url === 'chrome-extension://' + id + '/background/service-worker.js');
    }, 'service worker disponible');
    workerSession = await attach(worker.targetId);
    await until(() => evaluate(settings, 'chrome.alarms.get("capiguard-seasonal-icon").then(alarm => alarm?.scheduledTime > Date.now())'),
      "el cambio de icono queda programado al iniciar la extensión");
    const seasonalIcon = 'document.querySelector("#seasonalIconStyle")';
    await until(() => evaluate(settings, '!' + seasonalIcon + '.disabled && ' + seasonalIcon + '.value === "casco-guerrero"'),
      "Ajustes muestra el estilo estacional predeterminado");
    await evaluate(workerSession, `(() => {
      const setIcon = chrome.action.setIcon.bind(chrome.action);
      globalThis.restoreToolbarIconTest = () => { chrome.action.setIcon = setIcon; };
      chrome.action.setIcon = async details => {
        const path = details.path[16];
        await setIcon(details);
        globalThis.toolbarIconUpdates = (globalThis.toolbarIconUpdates ?? 0) + 1;
        globalThis.toolbarIcon16 = path;
      };
    })()`);
    const setIconStyle = style => evaluate(settings, `${seasonalIcon}.value = ${JSON.stringify(style)};
      ${seasonalIcon}.dispatchEvent(new Event("change")); true`);
    await setIconStyle("normal");
    await until(() => evaluate(workerSession, 'globalThis.toolbarIcon16 === chrome.runtime.getURL("icons/icon16.png")'),
      "puede restaurar el icono normal desde Ajustes");
    await setIconStyle("gorro-hacker");
    await until(() => evaluate(settings, `!${seasonalIcon}.disabled &&
      chrome.storage.local.get("seasonalIconStyle").then(p => p.seasonalIconStyle === "gorro-hacker")`),
      "conserva la preferencia de gorro hacker");
    const expectedIcon = await evaluate(settings, `import(chrome.runtime.getURL("background/seasonal-icons.js"))
      .then(module => chrome.runtime.getURL(module.iconPaths(new Date(), "gorro-hacker")[16]))`);
    await until(() => evaluate(workerSession, "globalThis.toolbarIconUpdates >= 2 && globalThis.toolbarIcon16 === " +
      JSON.stringify(expectedIcon)), "Chromium carga el icono que corresponde a la fecha y el estilo");
    await evaluate(workerSession, 'globalThis.restoreToolbarIconTest(); true');
    console.log(product, "programa y cambia el icono estacional desde Ajustes");
    const visual = await openPopup(id, siteUrl);
    const toggleVisual = () => evaluate(visual, `(() => {
      document.querySelector("#troubleshooting").open = true;
      document.querySelector("#cosmeticPause").click();
      return true;
    })()`);
    const visualStatus = paused => evaluate(visual, 'Boolean(document.querySelector("#cosmeticStatus").textContent) === ' + paused +
      ' && !document.querySelector("#cosmeticPause").disabled');
    await toggleVisual();
    await until(() => visualStatus(true), 'preferencia de filtro visual aplicada');
    await until(() => evaluate(tab, adDisplay + ' !== "none"'), 'desactivar solo el filtro recupera el elemento');
    const beforeVisualReload = await evaluate(tab, 'performance.timeOrigin');
    await send('Page.reload', {}, tab);
    await until(() => evaluate(tab, 'performance.timeOrigin !== ' + beforeVisualReload +
      ' && document.readyState === "complete" && !!window.fixtureRequests'), 'recarga con excepción visual');
    assert.deepEqual(await evaluate(tab, 'window.fixtureRequests'), [false, false], 'la protección de red sigue activa');
    assert.notEqual(await evaluate(tab, adDisplay), 'none', 'la pausa visual persiste al recargar');
    const {targetId: visualSubdomain} = await send('Target.createTarget', {
      url: 'http://' + fixtureSubdomain + ':' + port + '/', background: true
    });
    const subdomain = await attach(visualSubdomain);
    await until(() => evaluate(subdomain, 'Boolean(document.querySelector("#test-ad")) && ' + adDisplay + ' === "none"'),
      'la excepción visual solo afecta al dominio exacto');
    await send('Target.closeTarget', {targetId: visualSubdomain});

    const resumed = await openPopup(id, siteUrl);
    await evaluate(resumed, 'document.querySelector("#troubleshooting").open = true; document.querySelector("#cosmeticPause").click(); true');
    await until(() => evaluate(tab, adDisplay + ' === "none"'), 'reactivar el filtro recupera el ocultamiento');
    await evaluate(workerSession, `(() => {
      const write = chrome.storage.session.set.bind(chrome.storage.session);
      globalThis.activityReportRetries = 0;
      chrome.storage.session.set = async changes => {
        if (globalThis.activityReportRetries === 0 && Object.values(changes).some(value => value?.hidden >= 101)) {
          globalThis.activityReportRetries++;
          chrome.storage.session.set = write;
          throw new Error("Fallo temporal simulado al guardar la actividad");
        }
        return write(changes);
      };
      return true;
    })()`);
    await evaluate(tab, `(() => {
      const group = document.createDocumentFragment();
      for (let n = 0; n < 100; n++) {
        const element = document.createElement("aside");
        element.className = ${JSON.stringify(cosmeticSelector.slice(1))};
        element.dataset.burst = "";
        group.append(element);
      }
      const control = document.createElement("button");
      control.id = "burst-control";
      control.addEventListener("click", () => { control.dataset.working = "true"; });
      group.append(control);
      document.querySelector("main").append(group);
      control.click();
      return true;
    })()`);
    const dynamic = await openPopup(id, siteUrl);
    await until(() => evaluate(dynamic, `chrome.runtime.sendMessage({action: "popup:get", cached: true}).then(result => result.site?.hidden >= 101)`), 'las coincidencias se actualizan al insertar 100 elementos');
    assert.equal(await evaluate(workerSession, 'globalThis.activityReportRetries'), 1,
      'la actividad se registra aunque falle el primer guardado');
    assert.equal(await evaluate(tab, 'document.querySelector("#burst-control").dataset.working'), 'true');
    assert.notEqual(await evaluate(tab, 'getComputedStyle(document.querySelector("#burst-control")).display'), 'none');
    await evaluate(tab, 'document.querySelectorAll("[data-burst], #burst-control").forEach(element => element.remove()); true');
    console.log(product, 'pausa visual reversible, bloqueo de red activo y 100 inserciones dinámicas verificadas');

  }

  const popup = await openPopup(id, siteUrl);
  const signature = await evaluate(settings, `({
    name: document.querySelector('.developer-credit a').textContent,
    link: document.querySelector('.developer-credit a').href,
    homepage: chrome.runtime.getManifest().homepage_url,
    heading: document.querySelector('h1').textContent,
    language: document.documentElement.lang
  })`);
  assert.deepEqual(signature, {
    name: 'Frank Yasel de Armas Mora', link: 'https://frankdearmas.dev/',
    homepage: 'https://frankdearmas.dev/', heading: language.settings, language: language.tag,
  });
  assert.equal(await evaluate(popup, 'document.querySelector("#protectionStatus").textContent'), language.active);
  assert.equal(await evaluate(popup, 'document.documentElement.lang'), language.tag);
  assert.equal(await evaluate(popup, 'document.querySelector("#startPicker").textContent'), localeMessages.pickerStart.message);
  assert.equal(await evaluate(popup, 'document.querySelector("#reloadPage").textContent'), localeMessages.reloadPage.message);
  assert.equal(await evaluate(popup, 'document.querySelector("#cosmeticPause").textContent'), localeMessages.cosmeticPause.message);
  assert.equal(await evaluate(popup, 'document.querySelector("#scriptBlocks summary").textContent'), localeMessages.scriptBlockHeading.message);
  assert.equal(await evaluate(popup, 'document.querySelector("#rememberPicker").textContent'), localeMessages.pickerRemember.message);
  if (locale !== 'es') {
    await send('Page.navigate', {url: 'http://' + phishingHost + ':' + port + '/'}, tab);
    const headline = 'document.querySelector("h1")?.textContent === ' + JSON.stringify(language.warning);
    await until(() => evaluate(tab, headline + ' && document.documentElement.lang === ' + JSON.stringify(language.tag)),
      'localización de la advertencia');
    await send('Page.navigate', {url: siteUrl}, tab);
    await until(() => evaluate(tab, 'Boolean(document.querySelector("#manual-banner"))'), 'localización de diagnóstico');
    const localized = await openPopup(id, siteUrl);
    await evaluate(localized, 'document.querySelector("#troubleshooting").open = true; document.querySelector("#openReport").click(); true');
    await until(() => evaluate(localized, 'document.querySelector("#reportDialog").open'), 'diagnóstico localizado visible');
    const report = await evaluate(localized, 'document.querySelector("#reportPreview").value');
    assert.ok(report.includes(localeMessages.reportBlocked.message.split(" · ")[0]));
    assert.ok(report.includes(localeMessages.reportManualHidden.message.split(" · ")[0]));
    assert.ok(!report.includes(fixtureHost));
    console.log(product, 'localiza Ajustes, popup, diagnóstico y aviso de phishing en', language.tag);
    return;
  }
  assert.equal(await evaluate(popup, 'document.querySelector("#protectionStatus").textContent'), 'Activa');
  const blockCount = 'document.querySelector("#trackersBlocked").textContent';
  const refreshReady = '!document.querySelector("#refresh").disabled';
  let initialCount = await evaluate(popup, blockCount);
  // Chromium may publish rule matches after the popup takes its first snapshot.
  // Limit refreshes so this assertion leaves quota for the rest of the suite.
  for (let retry = 0; initialCount !== '2' && retry < 2; retry++) {
    await sleep(1000);
    await until(() => evaluate(popup, refreshReady), 'popup ready to refresh');
    await evaluate(popup, 'document.querySelector("#refresh").click()');
    await until(() => evaluate(popup, refreshReady), 'popup count refreshed');
    initialCount = await evaluate(popup, blockCount);
  }
  assert.equal(initialCount, '2', 'recuento inicial del popup');
  await evaluate(workerSession, `globalThis.originalGetMatchedRules = chrome.declarativeNetRequest.getMatchedRules;
    chrome.declarativeNetRequest.getMatchedRules = async () => { throw new Error('Cuota agotada en la prueba'); }; true`);
  await evaluate(popup, 'document.querySelector("#refresh").click()');
  await until(() => evaluate(popup, '!document.querySelector("#blockCountStale").hidden && !document.querySelector("#refresh").disabled'), 'último recuento cuando falla Chromium');
  assert.equal(await evaluate(popup, 'document.querySelector("#trackersBlocked").textContent'), '2');
  await evaluate(workerSession, `chrome.declarativeNetRequest.getMatchedRules = async (...args) => {
    try { return await globalThis.originalGetMatchedRules(...args); }
    catch (error) { globalThis.lastMatchedRulesError = error.message; throw error; }
  }; true`);
  const activeSite = await evaluate(settings, `(async () => {
    const tab = (await chrome.tabs.query({})).find(tab => tab.url === ${JSON.stringify(siteUrl)});
    const {documentId} = await chrome.webNavigation.getFrame({tabId: tab.id, frameId: 0});
    return {tabId: tab.id, documentId};
  })()`);
  const activeRecordKey = JSON.stringify('document:' + activeSite.tabId);
  await evaluate(settings, 'chrome.storage.session.remove(' + activeRecordKey + ')');
  await evaluate(popup, 'document.querySelector("#refresh").click()');
  await until(() => evaluate(popup, '!document.querySelector("#refresh").disabled'), 'popup updated without a navigation record');
  assert.equal(await evaluate(popup, 'document.querySelector("#trackersBlocked").textContent'), '2');
  assert.ok(await evaluate(popup, 'document.querySelector("#blockCountStale").hidden'));
  await evaluate(settings, `(async () => {
    for (const enabled of [false, true]) {
      await chrome.tabs.sendMessage(${activeSite.tabId}, {action: "content:policy", enabled, cosmeticEnabled: enabled}, {documentId: "${activeSite.documentId}"});
    }
  })()`);
  // Wait for the content script without spending Chromium's matched-rule quota.
  await until(() => evaluate(settings, `chrome.storage.session.get(${activeRecordKey})
    .then(records => records[${activeRecordKey}]?.detections.length >= 2)`), 'registered known scripts');
  await evaluate(popup, 'document.querySelector("#refresh").click()');
  await until(() => evaluate(popup, 'Number(document.querySelector("#trackersDetected").textContent) >= 2'), 'popup detects known scripts');
  assert.equal(await evaluate(popup, 'document.querySelector("#trackersBlocked").textContent'), '2');
  assert.match(await evaluate(popup, 'document.querySelector("#riskStatus").textContent'), /Señales para revisar/);
  assert.match(await evaluate(popup, 'document.querySelector("#riskIndicators").textContent'), /HTTPS/i);
  assert.match(await evaluate(popup, 'document.querySelector("#riskExplanation").textContent'), /Verifica el dominio/i);
  assert.match(await evaluate(popup, 'document.querySelector("#blockSources").textContent'), /Bloqueos por lista/);
  assert.match(await evaluate(popup, 'document.querySelector("#trackerList").textContent'), /Analítica · \d+.*google-analytics\.com/s);
  await evaluate(popup, 'document.querySelector("#tabCookies").click()');
  await until(() => evaluate(popup, 'document.querySelector("#cookiesList").textContent.includes("sample_session")'), 'cookie shown in popup');
  await evaluate(popup, 'document.querySelector("#clearAllCookies").click(); document.querySelector(\'button[value="delete"]\').click(); true');
  await until(() => evaluate(popup, 'document.querySelector("#notice").textContent.includes("Se eliminó 1 cookie")'), 'delete cookie result');
  assert.equal(await evaluate(tab, 'document.cookie'), '');

  const {targetId: frozenTabId} = await send('Target.createTarget', {url: siteUrl + '?background', background: true});
  const frozenTab = await attach(frozenTabId);
  await until(() => evaluate(frozenTab, '!!document.querySelector("#test-ad") && ' + adDisplay + ' === "none"'), 'filtro aplicado en la segunda pestaña');
  await send('Page.setWebLifecycleState', {state: 'frozen'}, frozenTab);

  await evaluate(popup, 'document.querySelector("#sitePause").click()');
  await until(() => evaluate(tab, adDisplay + ' !== "none"'), 'pause immediately restores ad element');
  await until(() => evaluate(popup, '!document.querySelector("#sitePause").disabled && document.querySelector("#protectionStatus").textContent === "En pausa en este sitio"'), 'pausa confirmada con otra pestaña congelada');
  const beforeSitePauseRequest = hits.get('doubleclick.net') ?? 0;
  assert.equal(await evaluate(tab, 'new Promise(resolve => { const script = document.createElement("script"); ' +
    'script.onload = () => resolve(true); script.onerror = () => resolve(false); ' +
    'script.src = "http://doubleclick.net:' + port + '/paused.js"; document.head.append(script); })'), true,
    'paused site allows request');
  assert.ok(hits.get('doubleclick.net') > beforeSitePauseRequest);

  await send('Page.setWebLifecycleState', {state: 'active'}, frozenTab);
  await until(() => evaluate(frozenTab, adDisplay + ' !== "none"'), 'la pestaña descongelada aplica la pausa');
  await send('Page.setWebLifecycleState', {state: 'frozen'}, frozenTab);

  await evaluate(popup, 'document.querySelector("#sitePause").click()');
  await until(() => evaluate(tab, adDisplay + ' === "none"'), 'resume hides ad again');
  await until(() => evaluate(popup, '!document.querySelector("#sitePause").disabled && document.querySelector("#protectionStatus").textContent === "Activa"'), 'reanudación confirmada con otra pestaña congelada');
  await send('Page.setWebLifecycleState', {state: 'active'}, frozenTab);
  await until(() => evaluate(frozenTab, adDisplay + ' === "none"'), 'la pestaña descongelada vuelve a filtrar');
  await send('Target.closeTarget', {targetId: frozenTabId});
  console.log(product, 'muestra el recuento sin depender del registro visual, elimina cookies y pausa y reanuda sin recargar');

  await until(() => evaluate(popup, '!document.querySelector("#visitPause").disabled && !document.querySelector("#troubleshooting").hidden'), 'diagnóstico disponible');
  const adsBeforePause = hits.get('doubleclick.net');
  await evaluate(popup, 'document.querySelector("#troubleshooting").open = true; document.querySelector("#visitPause").click()');
  await until(async () => hits.get('doubleclick.net') > adsBeforePause &&
    await evaluate(tab, 'window.fixtureScriptLoaded >= 1'), 'la recarga de diagnóstico recupera la solicitud de prueba');
  assert.notEqual(await evaluate(tab, adDisplay), 'none');

  const sameSiteUrl = siteUrl + '?separate-tab';
  const {targetId: otherTabId} = await send('Target.createTarget', {url: sameSiteUrl});
  const otherTab = await attach(otherTabId);
  await until(() => evaluate(otherTab, 'document.readyState === "complete" && !!document.querySelector("#test-ad")'), 'segunda pestaña en el mismo dominio');
  await until(() => evaluate(otherTab, adDisplay + ' === "none"'), 'la otra pestaña conserva el filtro visual');
  assert.equal(await evaluate(otherTab, 'window.fixtureScriptLoaded ?? 0'), 0);
  await send('Target.closeTarget', {targetId: otherTabId});
  await send('Target.activateTarget', {targetId: page.targetId});

  const pausedVisit = await openPopup(id, siteUrl);
  assert.equal(await evaluate(pausedVisit, 'document.querySelector("#protectionStatus").textContent'), 'En pausa en esta pestaña');
  assert.ok(await evaluate(pausedVisit, '!document.querySelector("#phishingActive").hidden'));
  await evaluate(pausedVisit, 'document.querySelector("#visitResume").click()');
  await until(() => evaluate(tab, 'document.readyState === "complete" && document.querySelector("#test-ad") && ' + adDisplay + ' === "none"'), 'reanudar restaura el filtro visual tras la recarga');
  assert.equal(await evaluate(tab, 'window.fixtureScriptLoaded ?? 0'), 0);
  const restoredPopup = await openPopup(id, siteUrl);
  assert.equal(await evaluate(restoredPopup, 'document.querySelector("#protectionStatus").textContent'), 'Activa');
  const adsBeforeSecondPause = hits.get('doubleclick.net');
  await evaluate(restoredPopup, 'document.querySelector("#troubleshooting").open = true; document.querySelector("#visitPause").click()');
  await until(async () => hits.get('doubleclick.net') > adsBeforeSecondPause &&
    await evaluate(tab, 'window.fixtureScriptLoaded >= 1'), 'segunda pausa de diagnóstico');

  const warning = 'chrome-extension://' + id + '/reputation/warning.html';
  await send('Page.navigate', {url: 'http://' + phishingHost + ':' + port + '/'}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(warning) + ' && document.querySelector("h1")?.textContent.includes("Bloqueamos")'), 'aviso de phishing durante la pausa temporal');
  assert.equal(hits.get(phishingHost), undefined, 'phishing destination never contacted');
  await until(() => evaluate(settings, 'chrome.declarativeNetRequest.getSessionRules().then(rules => rules.length === 0)'), 'cambiar de sitio termina la pausa temporal');
  console.log(product, 'la pausa de diagnóstico aísla la pestaña, recarga, reanuda y conserva los avisos de phishing');

  const scopedDisplay = 'getComputedStyle(document.querySelector("#scoped")).display';
  await send('Page.navigate', {url: siteUrl + 'scoped'}, tab);
  await until(() => evaluate(tab, '!!document.querySelector("#scoped") && ' + scopedDisplay + ' !== "none"'), 'el selector nuevo queda fuera del sitio de prueba');
  await send('Page.navigate', {url: `http://${scopedCase.host}:${port}/scoped`}, tab);
  await until(() => evaluate(tab, '!!document.querySelector("#scoped") && ' + scopedDisplay + ' === "none"'), 'se oculta el anuncio por atributo en su dominio');
  assert.notEqual(await evaluate(tab, 'getComputedStyle(document.querySelector("#content")).display'), 'none');
  console.log(product, 'aplica el selector de atributo solo en su dominio');

  const cleanUrl = siteUrl + 'empty';
  await send('Page.navigate', {url: cleanUrl}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(cleanUrl)), 'documento de control');
  const cleanPopup = await openPopup(id, cleanUrl);
  await until(() => evaluate(cleanPopup, 'document.querySelector("#currentSite").textContent === ' +
    JSON.stringify(fixtureHost) + ' && !document.querySelector("#refresh").disabled'), 'snapshot del documento limpio');
  assert.equal(await evaluate(cleanPopup, 'document.querySelector("#trackersBlocked").textContent'), '0',
    await evaluate(workerSession, 'globalThis.lastMatchedRulesError'));
  await evaluate(cleanPopup, 'document.querySelector("#sitePause").click()');
  await until(() => evaluate(cleanPopup, 'document.querySelector("#protectionStatus").textContent === "En pausa en este sitio" && !document.querySelector("#phishingActive").hidden'), 'pausa por sitio visible');

  const secondUrl = 'http://localhost:' + port + '/empty';
  await send('Page.navigate', {url: secondUrl}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(secondUrl)), 'segundo sitio de control');
  // A background tab can load the popup HTML without granting activeTab, unlike the toolbar action.
  const {targetId: ungrantedPopupTarget} = await send('Target.createTarget', {
    url: 'chrome-extension://' + id + '/popup/popup.html', background: true,
  });
  const ungrantedPopup = await attach(ungrantedPopupTarget);
  await until(() => evaluate(ungrantedPopup, 'document.querySelector("#currentSite")?.textContent === "localhost"'), 'popup sin permiso temporal');
  assert.equal(await evaluate(ungrantedPopup, 'document.querySelector("#trackersBlocked").textContent'), 'Sin datos');
  await send('Target.closeTarget', {targetId: ungrantedPopupTarget});
  const secondPopup = await openPopup(id, secondUrl);
  assert.equal(await evaluate(secondPopup, 'document.querySelector("#protectionStatus").textContent'), 'Activa');
  await evaluate(secondPopup, 'document.querySelector("#sitePause").click()');
  await until(() => evaluate(secondPopup, 'document.querySelector("#protectionStatus").textContent === "En pausa en este sitio"'), 'segunda pausa');

  await send('Page.reload', {}, settings);
  await until(() => evaluate(settings, 'document.querySelectorAll("#pausedSites button").length === 2'), 'ambos sitios en Ajustes');
  const scriptletExclusions = () => evaluate(settings, 'chrome.scripting.getRegisteredContentScripts({ids: ["capiguard-scriptlets-base"]}).then(([script]) => script ? (script.excludeMatches ?? []) : null)');
  await until(async () => {
    const excluded = await scriptletExclusions();
    return excluded?.includes('*://' + fixtureHost + '/*') && excluded.includes('*://localhost/*');
  }, 'los sitios en pausa quedan fuera de los scriptlets');
  const dates = ["rules/easylist.lock.json", "reputation/source.json", "rules/adguard-es-pt/source.json"];
  const [easy, phish, regional] = await Promise.all(dates.map(path => readFile(resolve(unpacked, path), 'utf8').then(JSON.parse)));
  const date = new Intl.DateTimeFormat('es', {dateStyle: 'medium', timeZone: 'UTC'});
  for (const [id, value] of [['easyListDate', easy.revisionUtc], ['phishListDate', phish.snapshotDate], ['regionalListDate', regional.revisionUtc]]) {
    await until(() => evaluate(settings, 'document.getElementById(' + JSON.stringify(id) + ')?.textContent === ' + JSON.stringify(date.format(new Date(value)))), id + ' muestra la fecha empaquetada');
  }
  const firstResumeLabel = JSON.stringify('Reanudar ' + fixtureHost);
  await evaluate(settings, 'document.querySelector("#pauseDetails").open = true; [...document.querySelectorAll("#pausedSites button")].find(button => button.ariaLabel === ' + firstResumeLabel + ').click()');
  await until(() => evaluate(settings, 'document.querySelectorAll("#pausedSites button").length === 1 && document.querySelector("#pausedSites button").ariaLabel === "Reanudar localhost"'), 'reanudar conserva la otra pausa');
  await until(async () => !(await scriptletExclusions())?.includes('*://' + fixtureHost + '/*'), 'reanudar devuelve los scriptlets al sitio');
  console.log(product, 'distingue cero de sin datos, muestra las fechas instaladas y reanuda un dominio');

  await evaluate(settings, 'document.querySelector("#globalProtection").click()');
  await until(() => evaluate(settings, 'chrome.declarativeNetRequest.getEnabledRulesets().then(rules => rules.length === 0)'), 'global protection disables rules');
  await until(async () => (await scriptletExclusions()) === null, 'sin protección global no hay scriptlets registrados');
  await send('Page.navigate', {url: secondUrl}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(secondUrl)), 'sitio con pausa global');
  const disabledPopup = await openPopup(id, secondUrl);
  assert.equal(await evaluate(disabledPopup, 'document.querySelector("#protectionStatus").textContent'), 'En pausa global');
  assert.ok(await evaluate(disabledPopup, 'document.querySelector("#phishingActive").hidden'));
  await until(() => evaluate(settings, '!document.querySelector("#globalProtection").disabled'), 'global command completed');
  await evaluate(settings, 'document.querySelector("#globalProtection").click()');
  await until(() => evaluate(settings, 'chrome.declarativeNetRequest.getEnabledRulesets().then(rules => rules.length === 4)'), 'global protection restores four rulesets');
  console.log(product, 'cambia el estado de la protección global desde Ajustes');

  const regionalUrl = `http://${regionalCase.host}:${port}/regional`;
  const regionalDisplay = 'document.querySelector("#scoped") && getComputedStyle(document.querySelector("#scoped")).display';
  const regionalEnabled = 'chrome.declarativeNetRequest.getEnabledRulesets().then(rules => rules.includes("adguard_es_pt"))';
  const changeRegional = 'document.querySelector("#regionalProtection").click()';
  await send('Page.navigate', {url: regionalUrl}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(regionalUrl) + ' && !!document.querySelector("#scoped")'), 'página regional local');
  assert.equal(await evaluate(settings, 'document.querySelector("#regionalProtection").checked'), false);
  assert.equal(await evaluate(settings, regionalEnabled), false);
  await until(() => evaluate(tab, 'window.regionalAdLoaded === true'), 'la solicitud regional pasa con el filtro desactivado');
  assert.notEqual(await evaluate(tab, regionalDisplay), 'none');

  await evaluate(settings, changeRegional);
  await until(() => evaluate(settings, regionalEnabled), 'el filtro regional está activo');
  await until(() => evaluate(tab, regionalDisplay + ' === "none"'), 'el filtro visual regional se activa en la página abierta');
  const assetHits = hits.get(regionalAsset);
  await send('Page.reload', {}, tab);
  await until(() => evaluate(tab, 'document.readyState === "complete" && !window.regionalAdLoaded && ' + regionalDisplay + ' === "none"'), 'el filtro regional bloquea la solicitud y oculta el anuncio');
  assert.ok(await evaluate(settings, 'chrome.scripting.getRegisteredContentScripts({ids: ["capiguard-scriptlets-regional"]}).then(([script]) => script?.world === "MAIN" && script.matches.length > 100)'),
    'el filtro regional registra sus scriptlets');
  const regionalProbe = 'http://' + regionalAsset + ':' + port + '/regional-check.js?probe';
  const blockedAfterLoad = await evaluate(tab, `new Promise(resolve => {
    const script = document.createElement('script');
    script.src = ${JSON.stringify(regionalProbe)};
    script.onerror = () => resolve(true);
    script.onload = () => resolve(false);
    document.head.append(script);
  })`);
  assert.equal(blockedAfterLoad, true);
  assert.equal(hits.get(regionalAsset), assetHits);
  const regionalPopup = await openPopup(id, regionalUrl);
  const regionalActivity = await evaluate(regionalPopup, `({
    count: document.querySelector('#trackersBlocked').textContent,
    sources: document.querySelector('#blockSources').textContent
  })`);
  assert.match(regionalActivity.sources, /AdGuard Español\/Portugués [12]/, 'Recuento regional: ' + regionalActivity.count + ' · ' + regionalActivity.sources);

  const globalControl = 'document.querySelector("#globalProtection")';
  await until(() => evaluate(settings, '!' + globalControl + '.disabled'), 'ajustes listos');
  await evaluate(settings, globalControl + '.click()');
  await until(() => evaluate(settings, '!' + globalControl + '.disabled && !' + globalControl + '.checked'), 'pausa global con filtro regional');
  assert.equal(await evaluate(settings, regionalEnabled), false);
  assert.equal(await evaluate(settings, 'document.querySelector("#regionalProtection").checked'), true);
  await evaluate(settings, globalControl + '.click()');
  await until(() => evaluate(settings, '!' + globalControl + '.disabled && ' + globalControl + '.checked'), 'la reanudación conserva la preferencia regional');
  assert.equal(await evaluate(settings, regionalEnabled), true);
  await evaluate(settings, changeRegional);
  await until(() => evaluate(tab, regionalDisplay + ' !== "none"'), 'desactivar restaura el elemento regional en la página abierta');
  assert.equal(await evaluate(settings, regionalEnabled), false);
  console.log(product, 'filtro regional opcional de red y visual, contador por lista y preferencia conservada');

  const otherPartition = {topLevelSite: 'https://localhost', hasCrossSiteAncestor: false};
  const otherCookie = {
    url: 'https://localhost/', name: 'qa_partitioned', value: 'other-partition', path: '/',
    secure: true, httpOnly: true, sameSite: 'no_restriction', partitionKey: otherPartition,
  };
  const seededCookie = await evaluate(settings, 'chrome.cookies.set(' + JSON.stringify(otherCookie) + ')');
  assert.deepEqual(seededCookie.partitionKey, otherPartition, 'cookie de control en la partición HTTPS');

  const cookieUrl = 'http://localhost:' + port + '/cookies';
  await send('Target.activateTarget', {targetId: page.targetId});
  await send('Page.navigate', {url: cookieUrl}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(cookieUrl)
    + ' && document.readyState === "complete"'), 'página de cookies');
  const cookiePopup = await openPopup(id, cookieUrl);
  await evaluate(cookiePopup, 'document.querySelector("#tabCookies").click()');
  assert.equal(await evaluate(cookiePopup, 'document.querySelector(".wordmark").textContent.trim()'), 'CapiGuard');
  assert.ok(await evaluate(cookiePopup, 'document.querySelector("[data-i18n=cookiePrivacy]").textContent.trim()'));
  await until(() => evaluate(cookiePopup, 'document.querySelectorAll("#cookiesList li").length === 3'), 'lista de cookies de prueba');
  assert.match(await evaluate(cookiePopup, 'document.querySelector("#cookiesList").textContent'), /qa_partitioned.*Particionada/i);
  await evaluate(cookiePopup, '[...document.querySelectorAll("#cookiesList li")].find(row => row.textContent.includes("/cookies")).querySelector("button").click()');
  await until(() => evaluate(cookiePopup, 'document.querySelectorAll("#cookiesList li").length === 2'), 'borrado de una sola ruta');
  assert.doesNotMatch(await evaluate(cookiePopup, 'document.querySelector("#cookiesList").textContent'), /localhost\/cookies/);
  assert.match(await evaluate(cookiePopup, 'document.querySelector("#cookiesList").textContent'), /qa_same/);
  await until(() => evaluate(cookiePopup, '!document.querySelector("#clearAllCookies").disabled && document.querySelector("#notice").textContent === "Se eliminó 1 cookie."'), 'borrado individual finalizado');
  await evaluate(cookiePopup, 'document.querySelector("#clearAllCookies").click(); true');
  await until(() => evaluate(cookiePopup, 'document.querySelector("#confirmCookies").open'), 'diálogo de borrado total');
  await evaluate(cookiePopup, `document.querySelector('#confirmCookies button[value="delete"]').click(); true`);
  const cookieReportState = '({remaining: document.querySelector("#cookiesList").textContent, notice: document.querySelector("#notice").textContent})';
  await until(() => evaluate(cookiePopup, 'document.querySelectorAll("#cookiesList li").length === 0 && !document.querySelector("#refresh").disabled'), 'respuesta de borrado total').catch(async error => {
    throw new Error(error.message + ' · ' + JSON.stringify(await evaluate(cookiePopup, cookieReportState)));
  });
  assert.deepEqual(await evaluate(cookiePopup, cookieReportState),
    {remaining: '', notice: 'Cookies eliminadas: 2.'}, 'borrado total con cookie particionada');
  const remainingCookie = await evaluate(settings, 'chrome.cookies.get(' + JSON.stringify({
    url: otherCookie.url, name: otherCookie.name, partitionKey: otherPartition,
  }) + ')');
  assert.equal(remainingCookie?.value, otherCookie.value, 'misma cookie en la otra partición');
  console.log(product, 'borra cookies HttpOnly, distingue rutas y conserva la cookie de la otra partición');

  await send('Page.navigate', {url: siteUrl}, tab);
  await until(() => evaluate(tab, '!!document.querySelector("#test-ad") && ' + adDisplay + ' === "none"'), 'portada para comprobar la recarga al reanudar');
  const siteReloadPopup = await openPopup(id, siteUrl);
  await evaluate(siteReloadPopup, 'document.querySelector("#sitePause").click()');
  await until(() => evaluate(siteReloadPopup, '!document.querySelector("#siteResumeReload").hidden && !document.querySelector("#siteResumeReload").disabled'), 'reanudar y recargar disponible para la pausa por sitio');
  const beforeSiteReload = await evaluate(tab, 'performance.timeOrigin');
  await evaluate(siteReloadPopup, 'document.querySelector("#siteResumeReload").click()');
  await until(() => evaluate(tab, 'performance.timeOrigin !== ' + beforeSiteReload + ' && !!document.querySelector("#test-ad") && ' + adDisplay + ' === "none"'), 'reanudar sitio recarga la pestaña actual con el filtro activo');
  const afterSiteReload = await openPopup(id, siteUrl);
  assert.equal(await evaluate(afterSiteReload, 'document.querySelector("#protectionStatus").textContent'), 'Activa');

  await send('Page.navigate', {url: siteUrl + 'privacy-paths'}, tab);
  await until(() => evaluate(tab, 'Boolean(window.privacyPaths)'), 'página con rutas de analítica y controles');
  assert.deepEqual(await evaluate(tab, 'window.privacyPaths'), [false, false, false, true, true, true, false, false, true]);
  console.log(product, 'bloquea rutas de medición y conserva solicitudes con rutas parecidas');

  const changeLevel = async (level) => {
    const select = 'document.querySelector("#privacyLevel")';
    await until(() => evaluate(settings, '!' + select + '.disabled'), 'selector de nivel activo');
    await evaluate(settings, select + '.value = ' + JSON.stringify(level) + '; ' + select + '.dispatchEvent(new Event("change"))');
    await until(() => evaluate(settings, '!' + select + '.disabled && ' + select + '.value === ' + JSON.stringify(level)),
      'nivel guardado');
    assert.equal(await evaluate(settings, 'document.querySelector("#globalProtection").indeterminate'), false);
  };
  const profilesUrl = siteUrl + 'profiles';
  const levels = async (session = tab, url = profilesUrl) => {
    await send('Page.navigate', {url}, session);
    await until(() => evaluate(session, 'location.href === ' + JSON.stringify(url) + ' && Boolean(window.levelResources)'),
      'página de prueba de niveles');
    return evaluate(session, 'window.levelResources');
  };
  const videoCheck = async level => {
    await send('Page.navigate', { url: siteUrl + 'video' }, tab);
    const video = 'document.querySelector("video")';
    await until(() => evaluate(tab, video + '?.readyState >= 2'), 'vídeo local cargado en ' + level);
    await evaluate(tab, video + '.play().then(() => true)');
    await until(() => evaluate(tab, video + '.currentTime >= 0.2'), 'vídeo local reproduce en ' + level);
    await evaluate(tab, video + '.currentTime = 3; true');
    await until(() => evaluate(tab, '!' + video + '.seeking && ' + video + '.currentTime >= 3.1'), 'vídeo local salta y continúa en ' + level);
    assert.equal(await evaluate(tab, video + '.error === null'), true);
  };
  assert.equal(await evaluate(settings, 'document.querySelector("#privacyLevel").value'), 'moderate');
  await videoCheck("moderate");
  assert.deepEqual(await levels(), [true, true, true, true, false, false]);
  assert.equal(await evaluate(tab, 'window.extraTracking'), true);
  assert.deepEqual(await evaluate(tab, 'window.reviewedResources'), [false, false, true, true, true]);
  await changeLevel('medium');
  await videoCheck('medium');
  assert.deepEqual(await levels(), [true, true, true, false, false, false]);
  assert.equal(await evaluate(tab, 'window.extraTracking'), false);
  assert.deepEqual(await evaluate(tab, 'window.reviewedResources'), [false, false, false, false, true]);
  for (const [path, result] of [
    ['catalog?utm_source=blog&fbclid=fixture', 'catalog'],
    ['catalog?utm_source=blog&variant=7', 'catalog?variant=7'],
    ['catalog?variant=7&ttclid=q&lang=es', 'catalog?variant=7&lang=es'],
    ['catalog?variant=7&lang=es', 'catalog?variant=7&lang=es'],
    ['catalog?utm_source=blog&token=fixture', 'catalog?utm_source=blog&token=fixture'],
    ['download?utm_source=blog&sig=fixture', 'download?utm_source=blog&sig=fixture'],
    ['account/checkout?utm_source=blog', 'account/checkout?utm_source=blog'],
    ['login?utm_source=blog', 'login?utm_source=blog'],
  ]) {
    await send('Page.navigate', {url: siteUrl + path}, tab);
    await until(() => evaluate(tab, 'document.readyState === "complete" && location.href === ' +
      JSON.stringify(siteUrl + result)), 'limpieza de navegación ' + path).catch(async (error) => {
      throw new Error(error.message + ' · ' + await evaluate(tab, 'location.href'));
    });
  }
  for (const [form, answer] of [['#sign-in', 'fixture:sign-in'], ['#purchase', 'receipt:quantity=2']]) {
    await send('Page.navigate', {url: siteUrl + 'compatibility'}, tab);
    await until(() => evaluate(tab, '!!document.querySelector(' + JSON.stringify(form) + ')'), 'formulario de compatibilidad');
    await evaluate(tab, 'document.querySelector(' + JSON.stringify(form) + ').requestSubmit()');
    await until(() => evaluate(tab, 'document.body.textContent.trim() === ' + JSON.stringify(answer)), 'conserva los datos del formulario');
  }
  console.log(product, 'Moderada conserva la base. Media añade telemetría y limpia enlaces sin tocar controles sensibles');

  await changeLevel('severe');
  await videoCheck('severe');
  assert.deepEqual(await levels(), [true, false, false, false, false, false]);
  assert.deepEqual(await evaluate(tab, 'window.reviewedResources'), [false, false, false, false, false]);
  const strictPopup = await openPopup(id, profilesUrl);
  assert.equal(await evaluate(strictPopup, 'document.querySelector("#currentLevel").textContent'), 'Nivel · Severa');
  const allowDomain = async (popup, domain) => {
    await evaluate(popup, 'document.querySelector("#resourceExceptions").open = true; ' +
      'document.querySelector("#resourceDomain").value = ' + JSON.stringify(domain) +
      '; document.querySelector("#resourceForm").requestSubmit(); true');
    await until(() => evaluate(popup, 'document.querySelector("#allowedResources").textContent.includes(' + JSON.stringify(domain) + ')'),
      'permiso agregado para ' + domain);
  };
  await allowDomain(strictPopup, cdnHost);
  await evaluate(strictPopup, 'document.querySelector("#allowedResources button").click()');
  await until(() => evaluate(strictPopup, '!document.querySelector("#allowedResources button") && ' +
    'document.activeElement === document.querySelector("#resourceDomain")'), 'permiso revocado desde el panel');
  await allowDomain(strictPopup, cdnHost);
  await allowDomain(strictPopup, 'static.doubleclick.net');
  await allowDomain(strictPopup, telemetryHost);
  assert.deepEqual(await levels(), [true, true, false, false, false, false]);
  const duplicateUrl = profilesUrl + '?tab=2';
  const {targetId: strictOtherTarget} = await send('Target.createTarget', {url: duplicateUrl});
  const strictOther = await attach(strictOtherTarget);
  await until(() => evaluate(strictOther, 'Boolean(window.levelResources)'), 'segunda pestaña sin excepción');
  assert.deepEqual(await evaluate(strictOther, 'window.levelResources'), [true, false, false, false, false, false]);
  await send('Target.closeTarget', {targetId: strictOtherTarget});
  await send('Target.activateTarget', {targetId: page.targetId});

  await send('Page.navigate', {url: secondUrl}, tab);
  await until(() => evaluate(settings, 'chrome.declarativeNetRequest.getSessionRules().then(rules => rules.length === 0)'),
    'excepciones eliminadas al salir del dominio');
  assert.deepEqual(await levels(), [true, false, false, false, false, false]);

  const warningTarget = 'http://' + phishingHost + ':' + port + '/login?utm_source=fixture';
  await send('Page.navigate', {url: warningTarget}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(warning)), 'el aviso de phishing gana sobre la limpieza en Severa');
  assert.equal(hits.get(phishingHost), undefined);
  console.log(product, 'Severa bloquea terceros, permite excepciones exactas y temporales y conserva el bloqueo de anuncios, rastreadores y phishing');

  await levels();
  const levelPopup = await openPopup(id, profilesUrl);
  await evaluate(levelPopup, 'document.querySelector("#troubleshooting").open = true; ' +
    'document.querySelector("#siteLevel").value = "medium"; ' +
    'document.querySelector("#siteLevel").dispatchEvent(new Event("change")); true');
  await until(() => evaluate(levelPopup, 'document.querySelector("#siteLevel").value === "medium" && ' +
    'document.querySelector("#resourceExceptions").hidden && !document.querySelector("#refresh").disabled'), 'nivel local Media');
  assert.deepEqual(await levels(), [true, true, true, false, false, false]);
  const mixedLinkUrl = siteUrl + 'catalog?utm_source=blog&product=one#item';
  await send('Page.navigate', {url: mixedLinkUrl}, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(mixedLinkUrl)), 'la navegación conserva parámetros desconocidos');
  const diagnostics = await openPopup(id, mixedLinkUrl);
  await evaluate(diagnostics, 'document.querySelector("#troubleshooting").open = true; ' +
    'document.querySelector("#openReport").click(); true');
  await until(() => evaluate(diagnostics, 'document.querySelector("#reportDialog").open'), 'diálogo de diagnóstico');
  const report = () => evaluate(diagnostics, 'document.querySelector("#reportPreview").value');
  assert.ok((await report()).includes("CapiGuard " + version + " · " + id));
  assert.match(await report(), /AdGuard Tracking Protection · 20/);
  assert.ok(!(await report()).includes(fixtureHost) && !(await report()).includes('product=one'));
  await evaluate(diagnostics, 'document.querySelector("#reportIncludeDomain").click(); true');
  assert.match(await report(), new RegExp(fixtureHost.replaceAll('.', '\\.')));
  assert.ok(!(await report()).includes('utm_source'));
  await evaluate(diagnostics, 'document.querySelector("#reportDialog").close(); document.querySelector("#openSiteReport").click(); true');
  await until(() => evaluate(diagnostics, 'document.querySelector("#reportDialog").open'), 'reporte público');
  const safeReport = await report();
  assert.ok(safeReport.includes("CapiGuard " + version));
  for (const privateValue of [id, fixtureHost, 'product=one', 'utm_source']) assert.ok(!safeReport.includes(privateValue));
  const issueUrl = await evaluate(diagnostics, 'document.querySelector("#openReportIssues").href');
  assert.deepEqual([...new URL(issueUrl).searchParams.keys()], ['title'], 'el enlace no envía información del diagnóstico');
  await evaluate(diagnostics, 'document.querySelector("#reportIncludeDomain").click(); true');
  assert.ok((await report()).includes(fixtureHost));
  assert.ok(!(await report()).includes('product=one'));
  await evaluate(diagnostics, 'document.querySelector("#reportDialog").close(); true');
  assert.equal(await evaluate(diagnostics, 'document.querySelector("#copyCleanLink").hidden'), false);
  // Record the clipboard write within the real popup to exercise the action without touching the system clipboard.
  await evaluate(diagnostics, 'navigator.clipboard.writeText = async (text) => { window.copiedLink = text; }; ' +
    'document.querySelector("#copyCleanLink").click(); true');
  await until(() => evaluate(diagnostics, 'window.copiedLink === ' + JSON.stringify(siteUrl + 'catalog?product=one#item')),
    'el enlace copiado conserva el producto y el fragmento');
  await evaluate(diagnostics, 'navigator.clipboard.writeText = async () => { throw new Error("clipboard denied"); }; ' +
    'document.querySelector("#copyCleanLink").click(); true');
  await until(() => evaluate(diagnostics, '!document.querySelector("#cleanLinkFallback").hidden && ' +
    'document.querySelector("#cleanLinkFallback").value === ' + JSON.stringify(siteUrl + 'catalog?product=one#item')),
    'el enlace queda seleccionable si falla el portapapeles');
  await until(() => evaluate(settings, '!!document.querySelector("#siteLevels button")'), 'Ajustes refleja el cambio del popup');
  await evaluate(settings, 'document.querySelector("#siteLevelDetails").open = true; ' +
    'document.querySelector("#siteLevels button").click(); true');
  await until(() => evaluate(settings, 'document.querySelector("#siteLevels").children.length === 0'), 'restablece nivel del sitio desde Ajustes');
  assert.deepEqual(await levels(), [true, false, false, false, false, false]);
  console.log(product, 'personaliza el nivel local, crea un informe sin dominio por defecto y limpia el enlace al copiarlo');

  await send('Page.navigate', {url: siteUrl}, tab);
  await until(() => evaluate(tab, 'Boolean(document.querySelector("#manual-banner"))'), 'elemento para selección manual');
  const startPicker = async (button = 'startPicker') => {
    const pickerPopup = await openPopup(id, siteUrl);
    await evaluate(pickerPopup, 'document.getElementById(' + JSON.stringify(button) + ').click(); true');
    await until(() => evaluate(tab, 'Boolean(document.querySelector("html > div"))'), 'selector visual activado');
  };
  await startPicker();
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }, tab);
  await until(() => evaluate(tab, '!document.querySelector("html > div")'), 'Esc cancela sin ocultar el elemento');
  await startPicker();
  const {x, y} = await evaluate(tab, `(() => {
    const box = document.querySelector("#manual-banner").getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }, tab);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, x, y }, tab);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, x, y }, tab);
  await until(() => evaluate(tab, 'getComputedStyle(document.querySelector("#manual-banner")).display === "none"'), 'oculta el elemento seleccionado');
  assert.equal(await evaluate(tab, 'location.hash'), '', 'seleccionar no activa el enlace de la página');
  const restorePopup = await openPopup(id, siteUrl);
  await until(() => evaluate(restorePopup, '!document.querySelector("#restorePicker").hidden'), 'el popup muestra la opción de restaurar');
  await evaluate(restorePopup, 'document.querySelector("#restorePicker").click(); true');
  await until(() => evaluate(tab, 'getComputedStyle(document.querySelector("#manual-banner")).display !== "none"'), 'restaura el elemento sin recargar');
  assert.equal(await evaluate(tab, 'document.querySelector("#manual-banner").style.getPropertyPriority("display")'), 'important');
  await startPicker();
  await evaluate(tab, 'document.querySelector("#manual-banner").focus(); true');
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, tab);
  await until(() => evaluate(tab, 'getComputedStyle(document.querySelector("#manual-banner")).display === "none"'), 'selección accesible con Entrar');
  await send('Page.reload', {}, tab);
  await until(() => evaluate(tab, 'document.querySelector("#manual-banner") && getComputedStyle(document.querySelector("#manual-banner")).display === "block"'), 'la recarga descarta la selección temporal');
  console.log(product, 'agrupa rastreadores, oculta con ratón y teclado y restaura sin seguir enlaces');

  const bannerDisplay = 'getComputedStyle(document.querySelector("#manual-banner")).display';
  const enter = () => send('Input.dispatchKeyEvent',
    { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }, tab);
  await startPicker('rememberPicker');
  await evaluate(tab, 'document.querySelector("#manual-banner").focus(); true');
  await enter();
  assert.equal(await evaluate(tab, bannerDisplay), 'block', 'la vista previa conserva el elemento');
  const confirmation = await until(async () => {
    const { root } = await send('DOM.getDocument', { depth: -1, pierce: true }, tab);
    function search(node) {
      const children = [...(node.children ?? []), ...(node.shadowRoots ?? [])];
      if (node.localName === 'button' && children.some(child => child.nodeValue === localeMessages.pickerSaveConfirm.message)) return node;
      for (const child of children) {
        const match = search(child);
        if (match) return match;
      }
      return null;
    }
    return search(root);
  }, 'botón Guardar y ocultar en la vista previa');
  const { model } = await send('DOM.getBoxModel', { nodeId: confirmation.nodeId }, tab);
  const [left, top, right, , , bottom] = model.content;
  const confirmPoint = {x: (left + right) / 2, y: (top + bottom) / 2};
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...confirmPoint }, tab);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...confirmPoint }, tab);
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...confirmPoint }, tab);
  await until(() => evaluate(tab, bannerDisplay + ' === "none"'), 'la confirmación guarda y oculta');
  await evaluate(workerSession, `(() => {
    const read = chrome.storage.local.get;
    globalThis.policyReadFailures = 0;
    chrome.storage.local.get = async (keys) => {
      if (keys === "cosmeticExceptions" && new Error().stack.includes("contentPolicy")) {
        chrome.storage.local.get = read;
        globalThis.policyReadFailures++;
        throw new Error("Temporary policy read failure");
      }
      return read.call(chrome.storage.local, keys);
    };
  })()`);
  await send('Page.reload', {}, tab);
  await until(() => evaluate(tab, 'document.querySelector("#manual-banner") && ' + bannerDisplay + ' === "none"'),
    'el filtro guardado se recupera tras un fallo temporal durante la recarga');
  assert.equal(await evaluate(workerSession, 'globalThis.policyReadFailures'), 1);
  await evaluate(tab, 'const duplicate = document.querySelector("#manual-banner").cloneNode(); document.body.append(duplicate); true');
  await until(() => evaluate(tab, bannerDisplay + ' !== "none"'), 'una coincidencia ambigua restaura el elemento');
  await evaluate(tab, 'document.querySelectorAll("#manual-banner")[1].remove(); true');
  await until(() => evaluate(tab, bannerDisplay + ' === "none"'), 'la coincidencia única se aplica de nuevo');
  const savedPopup = await openPopup(id, siteUrl);
  assert.match(await evaluate(savedPopup, 'document.querySelector("#savedElementList").textContent'), /a#manual-banner/);
  await evaluate(savedPopup, 'document.querySelector("#sitePause").click(); true');
  await until(() => evaluate(tab, bannerDisplay + ' !== "none"'), 'la pausa muestra el elemento guardado');
  await until(() => evaluate(savedPopup, '!document.querySelector("#sitePause").disabled'), 'el panel terminó de aplicar la pausa');
  await evaluate(savedPopup, 'document.querySelector("#sitePause").click(); true');
  await until(() => evaluate(tab, bannerDisplay + ' === "none"'), 'reanudar vuelve a aplicar el guardado');
  await send('Page.navigate', {url: `http://${fixtureSubdomain}:${port}/`}, tab);
  await until(() => evaluate(tab, 'location.hostname === ' + JSON.stringify(fixtureSubdomain) +
    ' && !!document.querySelector("#manual-banner")'), 'página en subdominio');
  assert.notEqual(await evaluate(tab, bannerDisplay), 'none', 'el selector guardado se limita al host exacto');
  await send('Page.navigate', {url: siteUrl}, tab);
  await until(() => evaluate(tab, 'location.hostname === ' + JSON.stringify(fixtureHost) +
    ' && !!document.querySelector("#manual-banner") && ' + bannerDisplay + ' === "none"'), 'guardado al volver al dominio');
  const forgetPopup = await openPopup(id, siteUrl);
  await evaluate(forgetPopup, 'document.querySelector("#savedElementList button").click(); true');
  await until(() => evaluate(tab, bannerDisplay + ' !== "none"'), 'restauración individual');
  assert.deepEqual(await evaluate(settings, 'chrome.storage.local.get("savedElements").then(x => x.savedElements)'), {});
  console.log(product, 'guarda un elemento con vista previa, protege coincidencias ambiguas y permite restaurarlo');

  const selectorPanel = await openPopup(id, siteUrl);
  const submitSelector = (selector) => evaluate(selectorPanel, `document.querySelector("#manualElementRule").open = true;
    document.querySelector("#elementSelector").value = ${JSON.stringify(selector)};
    document.querySelector("#elementSelectorForm").requestSubmit(); true`);
  await submitSelector("a#manual-banner, body");
  await until(() => evaluate(selectorPanel, 'document.querySelector("#notice").textContent === ' +
    JSON.stringify(localeMessages.elementSelectorInvalid.message)), "rechaza selectores compuestos");
  await submitSelector("a#future-banner");
  await until(() => evaluate(selectorPanel, 'document.querySelector("#savedElementList").textContent.includes("a#future-banner")'),
    "guarda manualmente un selector antes de que aparezca el elemento");
  const futureBanner = 'document.querySelector("#future-banner")';
  await evaluate(tab, 'const future = document.querySelector("#manual-banner").cloneNode(); future.id = "future-banner"; document.body.append(future); true');
  await until(() => evaluate(tab, 'getComputedStyle(' + futureBanner + ').display === "none"'), "aplica el selector al aparecer el elemento");
  await evaluate(selectorPanel, 'document.querySelector("#openReport").click(); true');
  await until(() => evaluate(selectorPanel, 'document.querySelector("#reportDialog").open && ' +
    'document.querySelector("#reportPreview").value.includes("guardados 1 · recibidos 1 · aplicados 1")'),
    "el diagnóstico distingue selectores guardados, recibidos y aplicados");
  await evaluate(selectorPanel, 'document.querySelector("#reportDialog").close(); true');
  await evaluate(selectorPanel, 'document.querySelector("#savedElementList button").click(); true');
  await until(() => evaluate(tab, 'getComputedStyle(' + futureBanner + ').display !== "none"'), "deshacer restaura el elemento");
  await evaluate(tab, futureBanner + '.remove(); true');
  console.log(product, "valida un selector manual, aplica la coincidencia única y permite deshacerlo");

  const languageSelect = 'document.querySelector("#interfaceLanguage")';
  assert.equal(await evaluate(settings, languageSelect + '.value'), 'auto');
  for (const [choice, translation] of [
    ['pt-BR', expectedLocales.pt_BR], ['en', expectedLocales.en],
    ['es', expectedLocales.es], ['auto', expectedLocales.es],
  ]) {
    await evaluate(settings, languageSelect + '.value = ' + JSON.stringify(choice) + '; ' +
      languageSelect + '.dispatchEvent(new Event("change"))');
    await until(() => evaluate(settings, '!' + languageSelect + '.disabled && ' + languageSelect + '.value === ' +
      JSON.stringify(choice) + ' && document.documentElement.lang === ' + JSON.stringify(translation.tag) +
      ' && document.querySelector("h1").textContent === ' + JSON.stringify(translation.settings)),
      'Ajustes conserva y aplica el idioma ' + choice);

    await levels();
    const translatedPopup = await openPopup(id, profilesUrl);
    assert.equal(await evaluate(translatedPopup, 'document.querySelector("#protectionStatus").textContent'), translation.active);
    assert.equal(await evaluate(translatedPopup, 'document.documentElement.lang'), translation.tag);
    if (choice === 'pt-BR') {
      assert.equal(await evaluate(translatedPopup, 'document.querySelector("#currentLevel").textContent'), 'Nível Rigorosa');
      await evaluate(translatedPopup, 'document.querySelector("#resourceExceptions").open = true; ' +
        'document.querySelector("#resourceDomain").value = "*.example.test"; ' +
        'document.querySelector("#resourceForm").requestSubmit(); true');
      await until(() => evaluate(translatedPopup, 'document.querySelector("#notice").textContent === ' +
        '"Digite um domínio como cdn.exemplo.com."'), 'erro localizado da exceção');
    }

    await send('Page.navigate', {url: warningTarget}, tab);
    await until(() => evaluate(tab, 'document.documentElement.lang === ' + JSON.stringify(translation.tag) +
      ' && document.querySelector("h1")?.textContent === ' + JSON.stringify(translation.warning)),
      'aviso de phishing en el idioma seleccionado ' + choice);
  }
  console.log(product, 'cambia el idioma desde Ajustes y aplica la preferencia al popup, los errores y el aviso local');

  await changeLevel("moderate");
  const customUrl = siteUrl + "script-rules";
  const readScripts = async (url) => {
    const time = await evaluate(tab, "performance.timeOrigin");
    await send("Page.navigate", { url }, tab);
    await until(() => evaluate(tab, "performance.timeOrigin !== " + time + " && Boolean(window.scriptProof)"), "página de reglas personalizada cargada");
    return evaluate(tab, "window.scriptProof");
  };
  assert.deepEqual(await readScripts(customUrl), [true, true]);
  const scriptPanel = await openPopup(id, customUrl);
  const prepareSiteRules = paths => evaluate(scriptPanel, `document.querySelector("#scriptBlocks").open = true;
    document.querySelector("#scriptBlockPath").value = ${JSON.stringify(paths)};
    document.querySelector("#scriptBlockSelector").value = "div#rules-banner"; true`);
  await prepareSiteRules("/js/capiguard-fixture.js\nhttps://other.test/bad.js");
  await evaluate(scriptPanel, 'document.querySelector("#scriptBlockForm").requestSubmit(); true');
  await until(() => evaluate(scriptPanel, 'document.querySelector("#notice").dataset.tone === "warn"'), "el lote inválido se rechaza");
  assert.equal(await evaluate(scriptPanel, 'document.querySelector("#scriptBlockList").children.length'), 0);
  assert.equal(await evaluate(scriptPanel, 'document.querySelector("#savedElementList").children.length'), 0);
  const rejectedBatch = await evaluate(settings, 'chrome.storage.local.get(["scriptBlocks", "savedElements"])');
  assert.deepEqual(rejectedBatch.scriptBlocks ?? [], []);
  assert.deepEqual(rejectedBatch.savedElements ?? {}, {});
  await prepareSiteRules("/js/capiguard-fixture.js\n/js/another-ad.js");
  const beforeSaveAndReload = await evaluate(tab, "performance.timeOrigin");
  await evaluate(scriptPanel, 'document.querySelector("#saveRulesAndReload").click(); true');
  await until(() => evaluate(tab, "performance.timeOrigin !== " + beforeSaveAndReload + " && Boolean(window.scriptProof)"),
    "Guardar y recargar abre un documento nuevo solo después de guardar el lote");
  assert.deepEqual(await evaluate(tab, "window.scriptProof"), [false, true], "bloquea solo la ruta exacta con cualquier consulta");
  await until(() => evaluate(tab, 'getComputedStyle(document.querySelector("#rules-banner")).display === "none"'),
    "aplica también el selector guardado por el mismo formulario");
  const reloadPanel = await openPopup(id, customUrl);
  await evaluate(settings, `(async () => {
    const rules = await chrome.declarativeNetRequest.getDynamicRules();
    const savedRule = rules.find(rule => rule.condition.regexFilter?.includes("/js/capiguard-fixture"));
    if (!savedRule) throw new Error("Custom rule missing before the test");
    await chrome.declarativeNetRequest.updateDynamicRules({removeRuleIds: [savedRule.id]});
  })()`);
  const previousDocument = await evaluate(tab, "performance.timeOrigin");
  await evaluate(reloadPanel, 'document.querySelector("#reloadPage").click(); true');
  await until(() => evaluate(tab, "performance.timeOrigin !== " + previousDocument + " && Boolean(window.scriptProof)"),
    "Recargar página abre un documento nuevo");
  assert.deepEqual(await evaluate(tab, "window.scriptProof"), [false, true], "la recarga recupera el bloqueo guardado");
  const otherOrigin = "http://" + cdnHost + ":" + port + "/script-rules";
  assert.deepEqual(await readScripts(otherOrigin), [true, true, true], "otro sitio carga sus propios scripts y el script externo");
  assert.deepEqual(await readScripts("http://" + fixtureSubdomain + ":" + port + "/script-rules").then(result => result.slice(0, 2)),
    [true, true], "los scripts propios del subdominio se conservan");
  await readScripts(customUrl);
  const undoPanel = await openPopup(id, customUrl);
  await evaluate(undoPanel, 'document.querySelector("#scriptBlocks").open = true; document.querySelector("#scriptBlockList button").click(); true');
  await until(() => evaluate(undoPanel, 'document.querySelector("#scriptBlockList").children.length === 1'), "deshacer elimina la primera ruta");
  await evaluate(undoPanel, 'document.querySelector("#scriptBlockList button").click(); true');
  await until(() => evaluate(undoPanel, '!document.querySelector("#scriptBlockList").children.length'), "deshacer elimina la segunda ruta");
  await evaluate(undoPanel, 'document.querySelector("#savedElementList button").click(); true');
  await until(() => evaluate(tab, 'getComputedStyle(document.querySelector("#rules-banner")).display !== "none"'), "deshacer restaura el elemento");
  assert.deepEqual(await readScripts(customUrl), [true, true], "el script vuelve a cargar al deshacer y recargar");
  console.log(product, "aplica la regla de script, conserva los otros sitios y deshace el bloqueo");

  // Scriptlets and redirects.
  const registered = await evaluate(workerSession, 'chrome.scripting.getRegisteredContentScripts()');
  const base = registered.find(script => script.id === 'capiguard-scriptlets-base');
  assert.ok(base && base.world === 'MAIN' && base.runAt === 'document_start', 'registra los scriptlets base en el mundo de la página');
  assert.ok(base.matches.length > 0 && base.matches.every(match => /^\*:\/\/(?:\*\.)?[a-z0-9.-]+\/\*$/.test(match)),
    'los scriptlets solo se registran para dominios concretos');
  assert.ok(!registered.some(script => script.id === 'capiguard-scriptlets-regional'), 'sin filtro regional no hay scriptlets regionales');

  const scriptletUrl = 'http://' + fixtureHost + ':' + port + '/scriptlets';
  await send('Page.navigate', {url: scriptletUrl}, tab);
  await until(() => evaluate(tab, 'document.readyState === "complete" && window.redirectLoaded !== undefined'), 'página de scriptlets');
  assert.deepEqual(await evaluate(tab, '[window.redirectLoaded, window.redirectProof ?? null]'), [true, null],
    'la redirección sirve noop.js en lugar del script');
  assert.equal(hits.get(redirectHost), undefined, 'la solicitud redirigida no llega al servidor');

  const engine = await readFile(resolve(unpacked, 'content/scriptlets.js'), 'utf8');
  const rules = [
    ['set-constant', ['capiTest.flag', 'true'], [fixtureHost], []],
    ['set-constant', ['Object.prototype.capiSlot', ''], [fixtureHost], []],
    ['abort-on-property-read', ['capiAbort'], [fixtureHost], []],
    ['prevent-fetch', ['/blocked-fetch'], [fixtureHost], []],
    ['prevent-window-open', [], [fixtureHost], []],
    ['json-prune', ['ads'], [fixtureHost], []],
    ['prevent-setTimeout', ['capiTimer'], [fixtureHost], []],
    ['abort-current-inline-script', ['capiInline', 'marker'], [fixtureHost], []],
    ['abort-current-inline-script', ['capiNegation', '!marker'], [fixtureHost], []],
    ['remove-attr', ['data-ad'], [fixtureHost], []],
    ['set-constant', ['capiOther', 'true'], ['other.example'], []],
    ['set-constant', ['capiExcluded', 'true'], ['capiguard-smoke.test'], [fixtureHost]],
  ];
  await evaluate(tab, `Object.defineProperty(window, "__capiguardScriptletQueue", { value: [${JSON.stringify(rules)}], configurable: true }); ${engine}; true`);
  const results = await evaluate(tab, `(async () => {
    window.capiTest = {};
    window.capiTest.flag = false;
    let aborted = false;
    try { void window.capiAbort; } catch { aborted = true; }
    const fetched = await fetch("/blocked-fetch").then(response => response.text());
    const opened = window.open("https://example.com/popup");
    const pruned = JSON.parse('{"ads":1,"keep":2}');
    setTimeout(() => { window.capiTimer = 1; }, 0);
    await new Promise(resolve => setTimeout(resolve, 50));
    const inline = text => { const script = document.createElement("script"); script.textContent = text; document.body.append(script); };
    window.capiInline = 1;
    window.capiNegation = 1;
    inline("/*marker*/ window.inlineRead = window.capiInline;");
    inline("window.negationRead = window.capiNegation;");
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 50)));
    return {
      constant: window.capiTest.flag, prototype: ({}).capiSlot, aborted, fetched, popup: Boolean(opened) && opened.closed === false,
      pruned, timer: window.capiTimer ?? null, inline: window.inlineRead ?? null, negation: window.negationRead ?? null,
      attribute: document.querySelector("#attr-target").hasAttribute("data-ad"),
      other: window.capiOther ?? null, excluded: window.capiExcluded ?? null,
    };
  })()`);
  assert.deepEqual(results, {
    constant: true, prototype: '', aborted: true, fetched: '{}', popup: true, pruned: {keep: 2}, timer: null, inline: null,
    negation: 1, attribute: false, other: null, excluded: null,
  }, 'el motor aplica cada scriptlet solo en su dominio');
  assert.equal(scriptletFetches, 0, 'prevent-fetch no envía la solicitud');
  const targets = (await send('Target.getTargets')).targetInfos;
  assert.ok(!targets.some(target => target.url === 'https://example.com/popup'), 'prevent-window-open no abre la ventana');
  console.log(product, "registra scriptlets por dominio, redirige a recursos neutros y aplica el motor");

  await evaluate(workerSession, `(() => {
    const RealDate = Date;
    globalThis.restoreRibbonClock = () => { globalThis.Date = RealDate; };
    globalThis.setRibbonMonth = month => {
      globalThis.Date = class extends RealDate {
        constructor(...args) {
          super(...(args.length ? args : [2026, month, 16, 12]));
        }
      };
    };
    globalThis.setRibbonMonth(11);
    return chrome.storage.session.remove("seasonal:christmasRibbonSeen");
  })()`);
  const {targetId: festiveSettingsId} = await send("Target.createTarget", {url: "chrome-extension://" + id + "/options/options.html"});
  const festiveSettings = await attach(festiveSettingsId);
  const ribbon = 'document.querySelector("#seasonalRibbon")';
  const scene = ribbon + '.querySelector("img")';
  const ribbonReady = '!' + ribbon + '.hidden && ' + scene + '.naturalWidth > 0';
  const animated = ribbon + '.querySelector(".seasonal-scene").classList.contains("is-animated")';
  const motion = 'getComputedStyle(document.querySelector(".reindeer-legs")).animation';
  const running = motion + 'Name === "seasonal-reindeer-stride" && ' + motion + 'IterationCount === "infinite"';
  await until(() => evaluate(festiveSettings, ribbonReady), "Ajustes muestra la cinta antes de abrir el panel");
  assert.equal(await evaluate(festiveSettings, animated), false, "Ajustes no usa la entrada del panel");
  await send("Page.navigate", { url: siteUrl }, tab);
  await until(() => evaluate(tab, 'location.href === ' + JSON.stringify(siteUrl) + ' && !!document.querySelector("#test-ad")'),
    "la pestaña de prueba terminó de navegar antes de abrir el panel");
  const festivePopup = await openPopup(id, siteUrl);
  await until(() => evaluate(festivePopup, ribbonReady + " && " + animated), "el trineo se anima en la primera apertura");
  await evaluate(festivePopup, 'document.querySelector("#reloadPage").click(); true');
  const festiveWindow = await until(async () => {
    const {targetInfos} = await send("Target.getTargets");
    return targetInfos.find(target => target.type === "page" &&
      target.url.startsWith("chrome-extension://" + id + "/popup/popup.html?tab="));
  }, "la recarga abre el panel flotante con la cinta");
  const floatSession = await attach(festiveWindow.targetId);
  await until(() => evaluate(floatSession, ribbonReady + " && " + running), "los renos galopan en la ventana flotante");
  assert.equal(await evaluate(floatSession, animated), false, "la entrada no se repite en la ventana flotante");
  assert.equal(await evaluate(floatSession, ribbon + ".querySelectorAll('button').length"), 0, "la cinta flotante no tiene control de pausa");
  await send("Emulation.setEmulatedMedia", {features: [{name: "prefers-reduced-motion", value: "reduce"}]}, floatSession);
  await until(() => evaluate(floatSession, motion + 'Name === "none"'), "la ventana flotante respeta el movimiento reducido");

  const motionButton = 'document.querySelector("#seasonalMotion")';
  await evaluate(festiveSettings, motionButton + '.click(); true');
  assert.equal(await evaluate(festiveSettings, motion + 'Name'), "none", "el botón pausa el galope");
  await evaluate(festiveSettings, motionButton + '.click(); true');
  assert.equal(await evaluate(festiveSettings, running), true, "el botón reanuda el galope");
  await evaluate(festiveSettings, motionButton + '.click(); true');
  await send("Target.closeTarget", {targetId: festiveSettingsId});
  const {targetId: reopenedSettingsId} = await send("Target.createTarget", {url: "chrome-extension://" + id + "/options/options.html"});
  const reopenedSettings = await attach(reopenedSettingsId);
  await until(() => evaluate(reopenedSettings, ribbonReady + " && " + running), "los renos vuelven a correr al reabrir Ajustes");
  await send("Emulation.setEmulatedMedia", {features: [{name: "prefers-reduced-motion", value: "reduce"}]}, reopenedSettings);
  await evaluate(workerSession, 'chrome.storage.session.remove("seasonal:christmasRibbonSeen")');
  await send("Page.reload", {}, reopenedSettings);
  await until(() => evaluate(reopenedSettings, ribbonReady + ' && matchMedia("(prefers-reduced-motion: reduce)").matches'),
    "el trineo se muestra con movimiento reducido");
  assert.equal(await evaluate(reopenedSettings, motion + 'Name'), "none", "el galope respeta el movimiento reducido");
  assert.equal(await evaluate(reopenedSettings, 'getComputedStyle(' + motionButton + ').display'), "none");
  await evaluate(reopenedSettings, 'chrome.storage.local.set({seasonalIconStyle: "normal"})');
  await until(() => evaluate(reopenedSettings, ribbon + ".hidden"), "el icono normal todo el año oculta la cinta");
  await evaluate(workerSession, `(() => {
    const setIcon = chrome.action.setIcon.bind(chrome.action);
    chrome.action.setIcon = async details => {
      await setIcon(details);
      globalThis.installedToolbarIcon = details.path[32];
    };
    return true;
  })()`);
  await evaluate(reopenedSettings, 'chrome.storage.local.set({seasonalIconStyle: "casco-guerrero"})');
  await until(() => evaluate(reopenedSettings, ribbonReady), "el estilo estacional restaura la cinta");
  await until(() => evaluate(workerSession, 'globalThis.installedToolbarIcon?.endsWith("/casco-guerrero/navidad/icon32.png")'),
    "el navegador acepta el icono navideño en la barra");
  console.log(product, "aplica el icono navideño en la barra");
  await evaluate(workerSession, "globalThis.setRibbonMonth(6); true");
  await send("Page.reload", {}, reopenedSettings);
  await until(() => evaluate(reopenedSettings, ribbon + '?.hidden && chrome.runtime.sendMessage({action: "ui:seasonalRibbon"}).then(s => s?.ok && !s.visible)'),
    "la cinta permanece oculta fuera de Navidad");
  await evaluate(workerSession, "globalThis.restoreRibbonClock(); true");
  console.log(product, "la cinta navideña entra una vez y los renos galopan tanto en el panel como en Ajustes");
}

try {
  await verify();
} catch (error) {
  console.error(error.stack, '\n' + errorLog);
  process.exitCode = 1;
} finally {
  child.kill();
  fixture.closeAllConnections();
  await new Promise(resolve => fixture.close(resolve));
  await rm(profile, {recursive: true, force: true, maxRetries: 3});
}

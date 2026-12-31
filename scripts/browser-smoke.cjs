// Optional local browser check of the production SPPKG. No tenant or saved browser profile.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const https = require('node:https');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require(process.env.POL_MENU_PLAYWRIGHT_MODULE || 'playwright-core');

const repo = path.resolve(__dirname, '..');
const pkg = path.join(repo, 'sharepoint/solution/pol-menu.sppkg');
const entries = execFileSync('unzip', ['-Z1', pkg], { encoding: 'utf8' }).split('\n');
function asset(pattern) {
  const names = entries.filter(name => pattern.test(name));
  assert.equal(names.length, 1, `Expected one packaged asset: ${pattern}`);
  return execFileSync('unzip', ['-p', pkg, names[0]]);
}
const bundle = asset(/^ClientSideAssets\/pol-menu-web-part_[^/]+\.js$/);
const strings = asset(/^ClientSideAssets\/PolMenuWebPartStrings_en-us_[^/]+\.js$/);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'pol-menu-browser-'));
const hits = [];
const timers = new Set();
const results = [];
let browser;
let mainServer;
let otherServer;
let origin;
let otherOrigin;

function route(req, res) {
  const pathname = new URL(req.url, 'https://localhost').pathname;
  hits.push({ port: req.socket.localPort, pathname });
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'text/html');
  const send = (content, type) => {
    if (type) res.setHeader('Content-Type', type);
    res.end(content);
  };
  switch (pathname) {
    case '/':
      return send(`<!doctype html><html><body><div id="probe">Outside</div><div id="root"></div>
        <script src="/react.js"></script><script src="/react-dom.js"></script>
        <script>
          function BaseClientSideWebPart() {
            this.domElement = document.getElementById('root');
            this.context = {pageContext:{web:{absoluteUrl:location.origin}}};
            this.properties = {htmlFilePath:'/menu',title:'',allowedHosts:''};
          }
          window.define = function(id, deps, factory) {
            if (typeof id !== 'string') { window.strings = deps(); return; }
            window.Part = factory(React, ReactDOM, {Version:{parse:v=>v}},
              {PropertyPaneTextField:(key,options)=>({key,...options})},
              {BaseClientSideWebPart}, window.strings).default;
          };
        </script><script src="/strings.js"></script><script src="/bundle.js"></script>
        <script>
          window.part = new Part();
          window.renderMenu = properties => { Object.assign(part.properties, properties); part.render(); };
          part.render();
        </script></body></html>`);
    case '/react.js':
      return send(fs.readFileSync(path.join(repo, 'node_modules/react/umd/react.production.min.js')), 'text/javascript');
    case '/react-dom.js':
      return send(fs.readFileSync(path.join(repo, 'node_modules/react-dom/umd/react-dom.production.min.js')), 'text/javascript');
    case '/bundle.js': return send(bundle, 'text/javascript');
    case '/strings.js': return send(strings, 'text/javascript');
    case '/menu': return send('<style>#probe{color:rgb(12,34,56)}</style><nav id="menu">Menu</nav>');
    case '/new': return send('<nav id="new">New menu</nav>');
    case '/slow': {
      const timer = setTimeout(() => { timers.delete(timer); send('<nav id="stale">Stale menu</nav>'); }, 400);
      timers.add(timer);
      return;
    }
    case '/redirect':
      res.writeHead(302, { Location: `${otherOrigin}/external` });
      return res.end();
    case '/external': return send('<nav id="external">External menu</nav>');
    case '/unsafe': return send(`<script>window.__executed=true</script>
      <img src="/missing-image" onerror="window.__executed=true">
      <svg onload="window.__executed=true"></svg>
      <iframe srcdoc="<script>parent.__executed=true<\/script>"></iframe>
      <object data="/menu"></object><embed src="/menu"><form action="/new">form</form>
      <a id="unsafe-link" href="javascript:window.__executed=true" onclick="window.__executed=true">Click</a>
      <a id="protocol-relative" href="//127.0.0.1/probe">Protocol-relative link</a>
      <p id="unsafe-css" style="width:expression(window.__executed=true)">Safe text</p>`);
    case '/resources': return send(`<style>@import url("${otherOrigin}/resource.css");
      #probe{background-image:url("${otherOrigin}/pixel.svg")}</style><p id="resources">Resources</p>`);
    case '/resource.css': return send('#probe{color:rgb(65,43,21)}', 'text/css');
    case '/pixel.svg': return send('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>', 'image/svg+xml');
    case '/broken-style': return send('<style>@import url("/missing-style.css");</style><nav id="broken-style">Menu despite CSS failure</nav>');
    default:
      res.writeHead(404);
      return res.end('Not found');
  }
}

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return `https://127.0.0.1:${server.address().port}`;
}
function count(pathname) { return hits.filter(hit => hit.pathname === pathname).length; }
async function check(name, fn) { await fn(); results.push(name); console.log(`PASS ${name}`); }

(async () => {
  try {
    // Ephemeral fixture-only certificate: never use an existing certificate or keychain.
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1',
      '-subj', '/CN=localhost', '-keyout', path.join(temp, 'key.pem'), '-out', path.join(temp, 'cert.pem')],
    { stdio: 'ignore' });
    const tls = { key: fs.readFileSync(path.join(temp, 'key.pem')), cert: fs.readFileSync(path.join(temp, 'cert.pem')) };
    mainServer = https.createServer(tls, route);
    otherServer = https.createServer(tls, route);
    origin = await listen(mainServer);
    otherOrigin = await listen(otherServer);
    browser = await chromium.launch({
      executablePath: process.env.POL_MENU_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      headless: true
    });
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return [origin, otherOrigin].includes(url.origin) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const render = properties => page.evaluate(properties => window.renderMenu(properties), properties);
    const wait = selector => page.waitForSelector(selector);
    await page.goto(origin);

    await check('leading CSS and real browser rendering', async () => {
      await wait('#menu');
      assert.equal(await page.locator('#probe').evaluate(el => getComputedStyle(el).color), 'rgb(12, 34, 56)');
    });
    await check('root reuse and escaped title', async () => {
      const before = count('/menu');
      const title = '<img src=x onerror="window.__executed=true">';
      await render({ title });
      await page.waitForFunction(title => document.querySelector('#root').textContent.includes(title), title);
      assert.equal(count('/menu'), before);
      assert.equal(await page.locator('#root img').count(), 0);
      await render({ title: '' });
    });
    await check('source change immediately removes old global CSS', async () => {
      await render({ htmlFilePath: '/slow' });
      await page.waitForFunction(() => !document.querySelector('#root style'));
      assert.equal(await page.locator('#probe').evaluate(el => getComputedStyle(el).color), 'rgb(0, 0, 0)');
    });
    await check('late response cannot overwrite newer content', async () => {
      await render({ htmlFilePath: '/new' });
      await wait('#new');
      await page.waitForTimeout(500);
      assert.equal(await page.locator('#stale').count(), 0);
      assert.equal(await page.locator('#new').count(), 1);
    });
    await check('disposal and re-mount while a request is pending', async () => {
      const pending = page.waitForRequest(request => request.url() === origin + '/slow');
      await render({ htmlFilePath: '/slow' });
      await pending;
      await page.evaluate(() => part.onDispose());
      await page.waitForTimeout(500);
      assert.equal(await page.locator('#root').textContent(), '');
      await render({ htmlFilePath: '/menu' });
      await wait('#menu');
    });
    await check('HTTP failure is displayed without injecting its body', async () => {
      await render({ htmlFilePath: '/missing' });
      await page.waitForFunction(() => document.querySelector('#root').textContent.includes('HTTP 404'));
      assert.ok(!(await page.locator('#root').textContent()).includes('Not found'));
    });
    await check('credential URL is rejected before any request', async () => {
      const before = count('/new');
      await render({ htmlFilePath: origin.replace('https://', 'https://user:pass@') + '/new' });
      await page.waitForFunction(() => document.querySelector('#root').textContent.includes('must not contain credentials'));
      assert.equal(count('/new'), before);
    });
    await check('script, handler, frame and legacy CSS payloads are inert', async () => {
      await render({ htmlFilePath: '/unsafe' });
      await wait('#unsafe-link');
      await page.locator('#unsafe-link').click();
      await page.waitForTimeout(100);
      assert.equal(await page.evaluate(() => window.__executed), undefined);
      assert.equal(await page.locator('#root script, #root iframe, #root object, #root embed, #root form').count(), 0);
      assert.equal(await page.locator('#unsafe-link').getAttribute('href'), null);
      assert.equal(await page.locator('#protocol-relative').getAttribute('href'), null);
      assert.equal(await page.locator('#unsafe-css').getAttribute('style'), null);
    });
    await check('redirect requests happen but off-list response is not rendered', async () => {
      const before = count('/external');
      await render({ htmlFilePath: '/redirect', allowedHosts: '' });
      await page.waitForFunction(() => document.querySelector('#root').textContent.includes('not an allowed source'));
      assert.equal(count('/external'), before + 1);
      assert.equal(await page.locator('#external').count(), 0);
    });
    await check('explicit external origin works with CORS; revocation clears it', async () => {
      await render({ htmlFilePath: otherOrigin + '/external', allowedHosts: otherOrigin });
      await wait('#external');
      await render({ allowedHosts: '' });
      await page.waitForFunction(() => document.querySelector('#root').textContent.includes('not an allowed source'));
      assert.equal(await page.locator('#external').count(), 0);
    });
    await check('preserved CSS imports and images bypass the document source allow list', async () => {
      await render({ htmlFilePath: '/resources', allowedHosts: '' });
      await wait('#resources');
      await page.waitForFunction(() => getComputedStyle(document.querySelector('#probe')).color === 'rgb(65, 43, 21)');
      await page.waitForTimeout(100);
      assert.ok(count('/resource.css') > 0);
      assert.ok(count('/pixel.svg') > 0);
    });
    await check('stylesheet failure leaves HTML visible without an HTML-fetch error', async () => {
      await render({ htmlFilePath: '/broken-style' });
      await wait('#broken-style');
      await page.waitForTimeout(100);
      assert.ok(count('/missing-style.css') > 0);
      assert.equal(await page.locator('#root').innerText(), 'Menu despite CSS failure');
    });
    await check('property-pane callbacks use the same validation', async () => {
      const messages = await page.evaluate(() => {
        const fields = part.getPropertyPaneConfiguration().pages[0].groups[0].groupFields;
        return fields.filter(field => field.onGetErrorMessage).map(field =>
          field.onGetErrorMessage(field.key === 'allowedHosts' ? 'https://user:pass@example.com/path' : 'https:/'));
      });
      assert.equal(messages.length, 2);
      assert.ok(messages.every(message => typeof message === 'string' && message.length > 0));
    });
    assert.deepEqual(errors, [], 'Unexpected browser exceptions');
    console.log(JSON.stringify({ browser: await browser.version(), checks: results.length, package: pkg,
      sha256: createHash('sha256').update(fs.readFileSync(pkg)).digest('hex'), tenantValidated: false }));
  } finally {
    if (browser) await browser.close();
    for (const timer of timers) clearTimeout(timer);
    for (const server of [mainServer, otherServer]) {
      if (server) {
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
      }
    }
    fs.rmSync(temp, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

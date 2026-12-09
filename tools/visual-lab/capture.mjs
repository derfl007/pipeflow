import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const machines = ['build', 'test', 'security', 'package', 'publish', 'deploy', 'release', 'generic'];
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/lab.js', ['lab.js', 'text/javascript']],
  ['/machines.js', ['machines.js', 'text/javascript']],
  ['/park.js', ['park.js', 'text/javascript']],
  ['/workshop.js', ['../../public/workshop.js', 'text/javascript']],
  ['/vendor/three.module.js', ['../../node_modules/three/build/three.module.js', 'text/javascript']],
  ['/vendor/three.core.js', ['../../node_modules/three/build/three.core.js', 'text/javascript']],
  ['/vendor/GLTFLoader.js', ['../../node_modules/three/examples/jsm/loaders/GLTFLoader.js', 'text/javascript']],
  ['/utils/BufferGeometryUtils.js', ['../../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js', 'text/javascript']],
  ['/utils/SkeletonUtils.js', ['../../node_modules/three/examples/jsm/utils/SkeletonUtils.js', 'text/javascript']],
  ...machines.map(id => [`/${id}.glb`, [`../../assets/machines/${id}/${id}.glb`, 'model/gltf-binary']]),
]);
const server = createServer(async (req, res) => {
  const file = files.get(new URL(req.url, 'http://localhost').pathname);
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  const [path, contentType] = file;
  try {
    const data = await readFile(new URL(path, import.meta.url));
    res.writeHead(200, { 'Content-Type': contentType }).end(data);
  } catch (error) {
    res.writeHead(500).end(error.message);
  }
});

const assets = (process.argv[2] ?? 'build').split(',');
if (assets.some(asset => ![...machines, 'baseline', 'slice', 'slice-baseline'].includes(asset))) {
  throw new Error('Choose machine IDs, baseline, slice, or slice-baseline');
}
const destination = process.argv[3] ?? 'references/visual-development/machine-studies';
const buildViews = ['three-quarter', 'overview', 'front', 'side', 'pressed', 'rear-detail', 'bay-detail',
  'bay-pressed', 'head-side', 'head-front'];
const errors = [];
let browser;
try {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 900, height: 760 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => errors.push(error.message));
  page.on('requestfailed', request => errors.push(`${request.url()} ${request.failure().errorText}`));
  page.on('response', response => {
    if (!response.ok()) errors.push(`${response.url()} returned ${response.status()}`);
  });
  for (const asset of assets) {
    const slice = asset.startsWith('slice');
    let captures = ['three-quarter', 'front', 'side', 'joint-detail'];
    if (asset === 'generic') captures.push('port-detail');
    if (asset === 'release') captures = ['three-quarter', 'front', 'side'];
    if (asset === 'build') captures = buildViews;
    if (asset === 'baseline') captures = ['three-quarter', 'overview'];
    if (slice) captures = ['overview'];
    await page.setViewportSize(slice ? { width: 1440, height: 900 } : { width: 900, height: 760 });
    for (const capture of captures) {
      const query = new URLSearchParams({
        asset,
        view: { pressed: 'three-quarter', 'bay-pressed': 'bay-detail' }[capture] ?? capture,
        pose: capture.endsWith('pressed') ? 'pressed' : 'rest',
      });
      await page.goto(`http://127.0.0.1:${server.address().port}/?${query}`);
      await page.waitForFunction(() => window.visualLab, { }, { timeout: 10000 });
      if (errors.length) throw new Error(errors.join('\n'));
      await page.screenshot({ path: `${destination}/${asset}-${capture}.png` });
      console.log(asset, capture, await page.evaluate(() => window.visualLab));
    }
  }
} catch (error) {
  if (errors.length) console.error(errors.join('\n'));
  throw error;
} finally {
  await browser?.close();
  server.close();
}

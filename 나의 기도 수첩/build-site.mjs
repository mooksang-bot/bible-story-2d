import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const target = process.argv[2];
if (!target) throw new Error('Sites 체크아웃의 dist 경로를 지정해 주세요.');
const output = resolve(target);
const workerBuild = process.argv[3] === '--worker';
const files = [
  'index.html', 'app.js', 'prayer-entries.js', 'style.css', 'app.webmanifest',
  'assets/morning.webp', 'assets/midday.webp', 'assets/evening.webp',
  'assets/icon-180.png', 'assets/icon-192.png', 'assets/icon-512.png',
];
const inputs = await Promise.all(files.map(file => readFile(new URL(file, import.meta.url))));
const worker = workerBuild ? await readFile(new URL('worker.js', import.meta.url), 'utf8') : '';
const hash = createHash('sha256');
for (const [i, file] of files.entries()) hash.update(file).update('\0').update(inputs[i]);
hash.update(worker);
const version = hash.digest('hex').slice(0, 16);

const assets = Object.fromEntries(files.map((file, i) => {
  let content = inputs[i];
  if (file === 'index.html') {
    content = content.toString('utf8')
      .replace('name="app-version" content=""', 'name="app-version" content="' + version + '"')
      .replace('href="style.css"', 'href="style.css?v=' + version + '"')
      .replace('src="prayer-entries.js"', 'src="prayer-entries.js?v=' + version + '"')
      .replace('src="app.js"', 'src="app.js?v=' + version + '"');
  }
  return ['/' + file, Buffer.from(content)];
}));
assets['/version.json'] = Buffer.from(JSON.stringify({ version }) + '\n');
if (workerBuild) {
  const master = (await readFile(new URL('.openai/master-email.sha256', import.meta.url), 'utf8')).trim();
  if (!/^[a-f0-9]{64}$/.test(master)) throw new Error('마스터 계정 설정을 확인해 주세요.');
  const encoded = Object.fromEntries(Object.entries(assets).map(([path, data]) => [path, data.toString('base64')]));
  await mkdir(resolve(output, 'server'), { recursive: true });
  await mkdir(resolve(output, '.openai'), { recursive: true });
  await writeFile(resolve(output, '.openai/hosting.json'), await readFile(new URL('.openai/hosting.json', import.meta.url)));
  await writeFile(resolve(output, 'server/index.js'),
    'const MASTER_EMAIL_HASH = ' + JSON.stringify(master) + ';\nconst ASSETS = ' + JSON.stringify(encoded) + ';\n' + worker);
  await Promise.all(Object.keys(assets).map(path => rm(resolve(output, '.' + path), { force: true })));
} else {
  await mkdir(resolve(output, 'assets'), { recursive: true });
  await Promise.all(Object.entries(assets).map(([path, data]) => writeFile(resolve(output, '.' + path), data)));
}
console.log(version);

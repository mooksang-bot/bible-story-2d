import { readdir, readFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const [address, key] = process.argv.slice(2);
const root = fileURLToPath(new URL('./import/', import.meta.url));
const apps = { pilsa: 'pilsa', training2: 'training-2' };

async function send(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const result = await response.json();
  if (!result.ok) throw new Error(result.error || '저장소 오류');
  return result;
}

async function importFiles() {
  if (!address || !key) throw new Error('사용법: node import.mjs <SHARED_DB_URL> <마스터키>');
  const url = new URL(address);
  if (!(await send(url, { app: 'pilsa', action: 'verifyMaster', key })).match) {
    throw new Error('마스터 키가 맞지 않습니다.');
  }

  let saved = 0;
  let failed = 0;
  for (const [folder, app] of Object.entries(apps)) {
    const directory = join(root, folder);
    for (const collection of await readdir(directory, { withFileTypes: true })) {
      if (!collection.isDirectory()) continue;
      const collectionDir = join(directory, collection.name);
      for (const file of await readdir(collectionDir, { withFileTypes: true })) {
        if (!file.isFile() || !file.name.endsWith('.json')) continue;
        const path = collection.name + '/' + basename(file.name, '.json');
        try {
          const record = JSON.parse(await readFile(join(collectionDir, file.name), 'utf8'));
          const data = record && Object.hasOwn(record, 'data') ? record.data : record;
          // 기존 명단의 연락처는 로그인 없는 저장소로 옮기지 않는다.
          if (app === 'training-2' && collection.name === 'roster' && data) delete data.phone;
          await send(url, { app, action: 'set', path, data, key });
          saved++;
        } catch (error) {
          console.error(app + '/' + path + ' 저장 실패 · ' + error.message);
          failed++;
        }
      }
    }
  }
  console.log('저장 ' + saved + '건 · 실패 ' + failed + '건');
  if (failed) process.exitCode = 1;
}

importFiles().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

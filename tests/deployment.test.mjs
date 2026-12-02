import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, cp, rm, readFile, stat, writeFile, realpath, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { newNote } from '../scripts/content.mjs';
import { build, root } from '../scripts/build.mjs';

async function fixture(t) {
  const folder = await realpath(await mkdtemp(path.join(os.tmpdir(), 'notebook-pages-')));
  t.after(() => rm(folder, { recursive: true, force: true }));
  for (const dir of ['src', 'content']) await cp(path.join(root, dir), path.join(folder, dir), { recursive: true });
  return folder;
}

test('Project Pages: a nested 404 keeps assets and navigation under the repository path', async t => {
  const folder = await fixture(t);
  await build({ projectRoot: folder, siteUrl: 'https://example.github.io/notebook/' });
  const html = await readFile(path.join(folder, 'dist/404.html'), 'utf8');
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(#|https?:|mailto:)/.test(href)) continue;
    const url = new URL(href, 'https://example.github.io/notebook/missing/deep/page');
    assert(url.pathname.startsWith('/notebook/'), href);
    const file = path.join(folder, 'dist', url.pathname.slice('/notebook/'.length));
    await stat(file);
  }
  assert.match(html, /href="\/notebook\/">홈으로 돌아가기/);
  assert.match(await readFile(path.join(folder, 'dist/feed.xml'), 'utf8'), /https:\/\/example.github.io\/notebook\/notes\//);
  assert.match(await readFile(path.join(folder, 'dist/sitemap.xml'), 'utf8'), /https:\/\/example.github.io\/notebook\/cases\//);
  assert.match(await readFile(path.join(folder, 'dist/robots.txt'), 'utf8'), /Disallow: \/notebook\/studio\//);
});

test('A root-hosted site retains root 404 navigation', async t => {
  const folder = await fixture(t);
  await build({ projectRoot: folder, siteUrl: 'https://example.com' });
  assert.match(await readFile(path.join(folder, 'dist/404.html'), 'utf8'), /href="\/">홈으로 돌아가기/);
});

test('Invalid publication URLs fail before deleting existing output', async t => {
  const folder = await fixture(t);
  await build({ projectRoot: folder, siteUrl: 'https://example.com' });
  for (const siteUrl of ['http://example.com', 'https://user:secret@example.com', 'https://example.com/?key=x', 'https://example.com/#fragment', 'not-a-url']) {
    await assert.rejects(build({ projectRoot: folder, siteUrl }));
    await stat(path.join(folder, 'dist/index.html'));
  }
});

test('Content status lists drafts without building or changing their source', async t => {
  const folder = await fixture(t);
  await cp(path.join(root, 'scripts'), path.join(folder, 'scripts'), { recursive: true });
  const raw = newNote('아직 공개하지 않은 글');
  const file = path.join(folder, 'content/notes/private-draft.md');
  await writeFile(file, raw);
  const { stdout } = await promisify(execFile)(process.execPath, [path.join(folder, 'scripts/content.mjs'), '--list']);
  assert.match(stdout, /DRAFT \(not deployed\) \| notes\/private-draft\//);
  assert.match(stdout, /READY \(included in build\) \| cases\/auth-cache\//);
  assert.match(stdout, /공개 저장소에 커밋하면 원문은 공개/);
  assert.equal(await readFile(file, 'utf8'), raw);
  await assert.rejects(stat(path.join(folder, 'dist')));
});

test('Local preview keeps root 404 navigation while feeds retain the renamed production URL', async t => {
  const folder = await fixture(t);
  await build({ projectRoot: folder, siteUrl: 'https://jade-builds.github.io/blogs/', localPreview: true });
  const html = await readFile(path.join(folder, 'dist/404.html'), 'utf8');
  assert.match(html, /href="\/style.css"/);
  assert.match(html, /href="\/">홈으로 돌아가기/);
  assert.match(await readFile(path.join(folder, 'dist/feed.xml'), 'utf8'), /https:\/\/jade-builds.github.io\/blogs\/notes\//);
});

test('Public Pages output does not contain the Private menu, route or source even when fixture documents exist',async t=>{
  const folder=await fixture(t);
  const privateFolder=path.join(folder,'_private','interview');
  await mkdir(privateFolder,{recursive:true});
  await writeFile(path.join(privateFolder,'interview.html'),'TEST_PRIVATE_DOCUMENT_NEVER_SHIP');
  await build({projectRoot:folder});
  const dist=path.join(folder,'dist');
  for(const entry of await readdir(dist,{recursive:true,withFileTypes:true})){
    assert(!['private','_private','interview.html','company.html'].includes(entry.name));
    if(entry.isFile()&&/\.(html|xml|js|json|txt)$/i.test(entry.name)){
      const text=await readFile(path.join(entry.parentPath,entry.name),'utf8');
      assert.doesNotMatch(text,/TEST_PRIVATE_DOCUMENT_NEVER_SHIP|href="\/private\//);
    }
  }
});

test('encrypted Private is last in both menus and ships only authenticated ciphertext',async t=>{
  const {sealPrivate,openPrivate}=await import('../src/private-crypto.mjs');
  const folder=await fixture(t);
  const dir=path.join(folder,'encrypted');
  await mkdir(dir);
  const passphrase='Fx7mQz2pR9';
  const docs={interview:'<html>PRIVATE_TEST_INTERVIEW</html>',company:'<html>PRIVATE_TEST_COMPANY</html>'};
  await assert.rejects(sealPrivate(docs,passphrase.slice(1)),/10자 이상/);
  const sealed=await sealPrivate(docs,passphrase);
  await writeFile(path.join(dir,'interview.json'),JSON.stringify(sealed));
  await build({projectRoot:folder,siteUrl:'https://example.test/notebook'});
  const dist=path.join(folder,'dist');
  const html=await readFile(path.join(dist,'index.html'),'utf8');
  for(const label of ['주 메뉴','모바일 메뉴']){
    const nav=new RegExp(`aria-label="${label}">([\\s\\S]*?)</nav>`).exec(html)?.[1];
    assert(nav.endsWith('<a href="/notebook/private/">Private</a>'));
  }
  const locked=await readFile(path.join(dist,'private/index.html'),'utf8');
  assert.match(locked,/noindex,nofollow/);
  assert.match(locked,/sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"/);
  for(const entry of await readdir(dist,{recursive:true,withFileTypes:true})){
    assert(!['_private','interview.html','company.html'].includes(entry.name));
    if(entry.isFile()&&/\.(html|xml|js|json|txt)$/i.test(entry.name)){
      assert.doesNotMatch(await readFile(path.join(entry.parentPath,entry.name),'utf8'),/PRIVATE_TEST_INTERVIEW|PRIVATE_TEST_COMPANY|Fx7mQz2pR9/);
    }
  }
  const published=JSON.parse(await readFile(path.join(dist,'private/interview.json'),'utf8'));
  assert.deepEqual(await openPrivate(published,passphrase),docs);
  await assert.rejects(openPrivate(published,'different-fixture-password'));
  const tampered={...published,ciphertext:(published.ciphertext[0]==='A'?'B':'A')+published.ciphertext.slice(1)};
  await assert.rejects(openPrivate(tampered,passphrase));
  await build({projectRoot:folder,localPreview:true});
  await assert.rejects(stat(path.join(dist,'private')),{code:'ENOENT'});
});

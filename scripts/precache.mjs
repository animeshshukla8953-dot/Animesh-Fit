import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const files = dir => readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?files(join(dir,x.name)):[join(dir,x.name)]);
const list = files('dist').filter(x=>!x.endsWith('sw.js')).sort();
const hash = createHash('sha256');
hash.update(readFileSync('public/sw.js'));
for (const f of list) { hash.update(f); hash.update(readFileSync(f)); }
const version=hash.digest('hex').slice(0,16);
const assets=['./',...list.map(f=>'./'+f.replace(/^dist[\\/]/,'').replaceAll('\\','/'))];
const template=readFileSync('public/sw.js','utf8');
writeFileSync('dist/sw.js',template.replace('"__CACHE_VERSION__"',JSON.stringify('animesh-fit-'+version)).replace('["__PRECACHE__"]',JSON.stringify(assets)));
console.log('Offline cache:',version,assets.length,'URLs');

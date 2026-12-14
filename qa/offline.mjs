import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const files = fs
  .readdirSync('dist', { recursive: true })
  .filter((f) => fs.statSync(path.join('dist', f)).isFile() && f !== 'sw.js')
const hash = crypto.createHash('sha256')
for (const f of files) hash.update(fs.readFileSync(path.join('dist', f)))
const key = 'aevora-static-' + hash.digest('hex').slice(0, 12)
fs.writeFileSync(
  'dist/sw.js',
  `
const key=${JSON.stringify(key)}
const files=${JSON.stringify(files)}
self.addEventListener('install', e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files))))
self.addEventListener('activate', e=>e.waitUntil((async()=>{
 const old=await caches.keys()
 await Promise.all(old.filter(x=>x.startsWith('aevora-static-')&&x!==key).map(x=>caches.delete(x)))
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const rel=e.request.url.slice(self.registration.scope.length).split('?')[0]||'index.html'
 if(!files.includes(rel))return
 e.respondWith(caches.open(key).then(async c=>await c.match(rel)||fetch(e.request)))
})
`,
)
console.log('Generated offline manifest for', files.length, 'assets.')

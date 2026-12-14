// Repackage Vite's self-contained module and classic worker for offline desktop file:// use.
// Blob URLs keep repeated large sprite URLs out of the rendered DOM.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
const output = process.argv[2] || 'Ascendant-Age.html'
const find = (pattern) => 'dist/assets/' + fs.readdirSync('dist/assets').find((s) => pattern.test(s))
const files = {}
const read = (p) => fs.readFileSync(p, 'utf8')
const link = (p, mime) => {
  files[path.basename(p)] = [mime, fs.readFileSync(p, 'base64')]
  return '@@' + path.basename(p) + '@@'
}
const css = read(find(/index-.*css$/)).replace(/url\(([^()]+)\)/g, (all, name) => {
  const f = path.basename(name.replace(/['"]/g, ''))
  if (f.includes('.woff')) return 'url(' + link('dist/assets/' + f, 'font/' + path.extname(f).slice(1)) + ')'
  if (f.endsWith('.webp')) return 'url(' + link('dist/' + f, 'image/webp') + ')'
  return all
})
const worker = link(find(/^worker-.*js$/), 'text/javascript')
let js = read(find(/^index-.*js$/)).replace(
  /new Worker\(new URL\(new URL\(.{0,180}?import.meta.url\),/,
  'new Worker("' + worker + '",',
)
assert.ok(js.includes(worker), 'Check new worker syntax after a Vite update')
for (const f of fs.readdirSync('dist').filter((f) => f.endsWith('.webp')))
  js = js.replaceAll('./' + f, link('dist/' + f, 'image/webp'))
const html = read('dist/index.html')
  .replace('<html ', '<html data-standalone ')
  .replace(/<link [^>]*>|<script [^>]*><\/script>/g, '')
  .replace('</head>', '<link rel="icon" href="data:,"></head>')
  .replace(
    '</body>',
    () => `<script>
 const inventory=${JSON.stringify(files)},urls={};
 for(const [key,[mime,raw]] of Object.entries(inventory)){
  const decoded=atob(raw),bytes=new Uint8Array(decoded.length);
  for(let i=0;i<bytes.length;i++)bytes[i]=decoded.charCodeAt(i);
  urls[key]=URL.createObjectURL(new Blob([bytes],{type:mime}));
  delete inventory[key]
 }
 function substitute(s){return s.replace(/@@([a-zA-Z0-9.-]+)@@/g,(_,k)=>urls[k])}
 const sheet=document.createElement('style');
 sheet.textContent=substitute(${JSON.stringify(css).replaceAll('<', '\\u003c')});document.head.appendChild(sheet);
 const app=document.createElement('script');
 app.type='module';app.textContent=substitute(${JSON.stringify(js).replaceAll('<', '\\u003c')});document.body.appendChild(app);
 </script></body>`,
  )
fs.writeFileSync(output, html)

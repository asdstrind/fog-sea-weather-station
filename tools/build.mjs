import { build } from 'esbuild'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const { outputFiles: [script] } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2020',
  minify: true,
  legalComments: 'inline',
  write: false
})

// Keep the HTML and its script together across cached Pages deployments.
const hash = createHash('sha256').update(script.contents).digest('hex').slice(0, 12)
const html = await readFile('index.html', 'utf8')
const entry = 'src="weather.js"'
if (!html.includes(entry)) throw new Error('Missing weather.js entry in index.html')
const notice = 'third-party/three/LICENSE.txt'
if (!(await readFile(notice)).equals(await readFile('node_modules/three/LICENSE'))) {
  throw new Error('Update the bundled Three.js notice to match the installed dependency')
}
await mkdir('dist', { recursive: true })
await Promise.all([
  writeFile('dist/weather.js', script.contents),
  writeFile('dist/index.html', html.replace(entry, 'src="./weather.js?h=' + hash + '"')),
  copyFile(notice, 'dist/THREE-LICENSE.txt')
])

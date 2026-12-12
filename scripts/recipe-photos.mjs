/**
 * Web copies of the recipe photos: recipies/<slug>/*.jpg (git-ignored originals)
 * -> public/recipes/<slug>/<name>.webp and <name>-thumb.webp, plus their sizes
 * in src/lib/recipes/photo-sizes.json.
 *
 * The originals carry GPS coordinates. sharp drops all metadata unless asked to
 * keep it, so never add withMetadata() or keepExif() here.
 * A trailing -IMG_1234 (the phone's file name) is left out of the web name.
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const SRC = 'recipies'
const OUT = 'public/recipes'
const sizes = {}

await rm(OUT, { recursive: true, force: true })
for (const dir of (await readdir(SRC, { withFileTypes: true })).filter((d) => d.isDirectory() && !d.name.startsWith('_'))) {
  for (const file of (await readdir(path.join(SRC, dir.name))).filter((f) => /\.jpe?g$/i.test(f)).sort()) {
    const name = file.replace(/(-IMG_\d+)?\.jpe?g$/i, '')
    const out = path.join(OUT, dir.name)
    await mkdir(out, { recursive: true })
    const src = sharp(path.join(SRC, dir.name, file)).rotate()
    const { width, height } = await src.clone().resize(1200, 1200, { fit: 'inside' }).webp({ quality: 78 }).toFile(path.join(out, `${name}.webp`))
    await src.clone().resize(480, 480, { fit: 'cover' }).webp({ quality: 74 }).toFile(path.join(out, `${name}-thumb.webp`))
    sizes[`${dir.name}/${name}`] = [width, height]
  }
}
await mkdir('src/lib/recipes', { recursive: true })
await writeFile('src/lib/recipes/photo-sizes.json', JSON.stringify(sizes, null, 2) + '\n')
console.log(`${Object.keys(sizes).length} photos`)

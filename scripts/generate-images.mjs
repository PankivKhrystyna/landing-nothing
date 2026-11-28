import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import path from 'node:path';

const root = 'src/assets/images';
const origins = path.join(root, 'originals');
const out = path.join(root, 'optimized');

const isImage = (f) => /\.(jpe?g|png|webp)$/i.test(f);

async function convert(inFile, outDir, name, widths, formats) {
    await mkdir(outDir, { recursive: true });
    for (const width of widths) {
        for (const format of formats) {
            const img = sharp(inFile).resize({ width, withoutEnlargement: true });
            const target = path.join(outDir, `${name}-${width}.${format}`);
            if (format === 'avif') await img.avif({ quality: 50 }).toFile(target);
            else if (format === 'webp') await img.webp({ quality: 78 }).toFile(target);
            else if (format === 'png') await img.png({ compressionLevel: 9 }).toFile(target);
            else await img.jpeg({ quality: 78, mozjpeg: true }).toFile(target);
        }
    }
}

await convert(path.join(origins, 'Hero.png'), out, 'Hero', [640, 1280, 1920, 2880], ['avif', 'webp', 'png']);
await convert(path.join(origins, 'div.png'), out, 'div', [640, 1280], ['avif', 'webp', 'png']);

for (const folder of ['photos', 'products']) {
    const dir = path.join(origins, folder);
    for (const file of (await readdir(dir)).filter(isImage)) {
        const { name } = path.parse(file);
        await convert(path.join(dir, file), path.join(out, folder), name, [640, 1280], ['avif', 'webp', 'jpg']);
    }
}

console.log('done');
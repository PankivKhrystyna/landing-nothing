import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';

const inputDir = 'src/assets/images/originals';
const outputDir = 'src/assets/images/optimized';

const widths = new Array(640, 1280, 1920, 2880);
const rasterExts = new Set(['.jpg', '.jpeg', '.png', '.webp']);

async function processDirectory(currentInputDir, currentOutputDir) {
    await fs.mkdir(currentOutputDir, { recursive: true });
    const entries = await fs.readdir(currentInputDir, { withFileTypes: true });

    for (const entry of entries) {
        const inputPath = path.join(currentInputDir, entry.name);
        const outputPath = path.join(currentOutputDir, entry.name);

        if (entry.isDirectory()) {
            await processDirectory(inputPath, outputPath);
            continue;
        }

        const parsed = path.parse(entry.name);
        const ext = parsed.ext.toLowerCase();

        if (ext === '.svg') {
            await fs.copyFile(inputPath, outputPath);
            console.log(`Скопійовано SVG: ${entry.name}`);
            continue;
        }

        if (!rasterExts.has(ext)) continue;

        const baseImage = sharp(inputPath);
        const metadata = await baseImage.metadata();

        for (const width of widths) {
            if (metadata.width && metadata.width < width && width !== widths.at(0)) {
                continue;
            }

            const outputName = `${parsed.name}-${width}`;
            const resized = baseImage.clone().resize({ width, withoutEnlargement: true });

            const tasks = [
                resized.clone().avif({ quality: 55 }).toFile(path.join(currentOutputDir, `${outputName}.avif`)),
                resized.clone().webp({ quality: 80 }).toFile(path.join(currentOutputDir, `${outputName}.webp`))
            ];

            if (ext === '.png') {
                tasks.push(
                    resized.clone().png({ quality: 85, compressionLevel: 8 }).toFile(path.join(currentOutputDir, `${outputName}.png`))
                );
            } else {
                tasks.push(
                    resized.clone().jpeg({ quality: 85 }).toFile(path.join(currentOutputDir, `${outputName}.jpg`))
                );
            }

            await Promise.all(tasks);
        }

        console.log(`Оптимізовано: ${entry.name}`);
    }
}

processDirectory(inputDir, outputDir)
    .then(() => console.log('Готово! Усі зображення оброблено.'))
    .catch(console.error);

import { open, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Validate the complete IHDR before reading its dimensions.
function validatePng(image: Buffer): void {
  if (image.length < 33) throw new Error('PNG header is incomplete');
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!image.subarray(0, 8).equals(signature)) {
    throw new Error('entry.png has an invalid PNG signature');
  }
  if (image.readUInt32BE(8) !== 13 || !image.subarray(12, 16).equals(Buffer.from('IHDR'))) {
    throw new Error('The first PNG chunk must be a 13-byte IHDR');
  }
  const width = image.readUInt32BE(16);
  const height = image.readUInt32BE(20);
  if (width < 1 || width > 1024 || height < 1 || height > 1024) {
    throw new Error('PNG dimensions must each be between 1 and 1024 pixels');
  }
}

const source = join(dirname(fileURLToPath(import.meta.url)), 'entry.png');
const file = await open(source, 'r');
let image: Buffer;
try {
  const info = await file.stat();
  if (!info.isFile()) throw new Error('entry.png must be a regular file');
  if (info.size < 1 || info.size > 1_048_576) {
    throw new Error('entry.png must be between 1 and 1,048,576 bytes');
  }
  image = await file.readFile();
  validatePng(image);
} finally {
  await file.close();
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
await mkdir(outputDir, { recursive: true });
await writeFile(join(outputDir, 'entry.png'), image);

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// CRC32 table for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngRGBA(buf) {
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Expected 8-bit RGBA PNG, got bit=${bitDepth} ct=${colorType}`);
  }

  const idatChunks = [];
  let offset = 8;
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IDAT') idatChunks.push(data);
    if (type === 'IEND') break;
    offset += 12 + len;
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(width * height * 4);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++];
    const rowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const byte = raw[inPos++];
      const a = x >= bpp ? pixels[rowStart + x - bpp] : 0;
      const b = y > 0 ? pixels[prevRowStart + x] : 0;
      const c = y > 0 && x >= bpp ? pixels[prevRowStart + x - bpp] : 0;

      let val = byte;
      if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;

      pixels[rowStart + x] = val;
    }
  }

  return { width, height, pixels };
}

function encodePngRGBA(width, height, pixels) {
  const stride = width * 4;
  const raw = Buffer.alloc(height * (1 + stride));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + stride)] = 0; // Filter None
    pixels.copy(raw, y * (1 + stride) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function trimPng(inputPath, outputPath, darkPreviewPath = null, pad = 4) {
  const buf = fs.readFileSync(inputPath);
  const { width, height, pixels } = decodePngRGBA(buf);

  let minX = width,
    minY = height,
    maxX = -1,
    maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const a = pixels[idx + 3];
      // Ignore stray near-zero corner noise (alpha > 12)
      if (a > 12) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Also check if there is stray corner noise in bottom-left of image 3 by restricting to main cluster if needed
  minX = Math.max(0, minX - pad);
  minY = Math.max(0, minY - pad);
  maxX = Math.min(width - 1, maxX + pad);
  maxY = Math.min(height - 1, maxY + pad);

  const outW = maxX - minX + 1;
  const outH = maxY - minY + 1;
  const cropped = Buffer.alloc(outW * outH * 4);

  for (let y = 0; y < outH; y++) {
    const srcStart = ((minY + y) * width + minX) * 4;
    pixels.copy(cropped, y * outW * 4, srcStart, srcStart + outW * 4);
  }

  fs.writeFileSync(outputPath, encodePngRGBA(outW, outH, cropped));

  if (darkPreviewPath) {
    const preview = Buffer.alloc(outW * outH * 4);
    for (let i = 0; i < cropped.length; i += 4) {
      const a = cropped[i + 3] / 255;
      preview[i] = Math.round(cropped[i] * a + 17 * (1 - a));
      preview[i + 1] = Math.round(cropped[i + 1] * a + 13 * (1 - a));
      preview[i + 2] = Math.round(cropped[i + 2] * a + 7 * (1 - a));
      preview[i + 3] = 255;
    }
    fs.writeFileSync(darkPreviewPath, encodePngRGBA(outW, outH, preview));
  }

  return { minX, minY, maxX, maxY, outW, outH };
}

const uploadedDir =
  'C:/Users/Cawren/.gemini/antigravity/brain/d7954753-3f51-4383-94a8-11e8f4257aed/.user_uploaded';
const scratchDir =
  'C:/Users/Cawren/.gemini/antigravity/brain/d7954753-3f51-4383-94a8-11e8f4257aed/scratch';
const publicBrandDir = path.join(ROOT_DIR, 'public', 'brand');
const uploadsBrandDir = path.join(ROOT_DIR, 'data', 'uploads');

[scratchDir, publicBrandDir, uploadsBrandDir].forEach((d) =>
  fs.mkdirSync(d, { recursive: true })
);

const assets = [
  {
    src: 'media_1796726533134_cf3edf6e.png',
    name: 'kg2-emblem.png'
  },
  {
    src: 'media_1796726533129_d4a5c433.png',
    name: 'kg2-accent-wheel.png'
  },
  {
    src: 'media_1796726533154_3a70f2a1.png',
    name: 'kg2-main-logo.png'
  }
];

for (const item of assets) {
  const srcPath = path.join(uploadedDir, item.src);
  const outPublic = path.join(publicBrandDir, item.name);
  const outUploads = path.join(uploadsBrandDir, item.name);
  const outPreview = path.join(scratchDir, `preview-${item.name}`);
  const info = trimPng(srcPath, outPublic, outPreview);
  fs.copyFileSync(outPublic, outUploads);
  console.log(item.name, info);
}


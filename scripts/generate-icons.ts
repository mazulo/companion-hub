import { mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

// Builds the PNG icons iOS and Android need from public/icon.svg. Run after editing the SVG.
const root = resolve(import.meta.dir, "..");
const svg = readFileSync(join(root, "public/icon.svg"));
const outDir = join(root, "public/icons");
const background = "#0f1115";

mkdirSync(outDir, { recursive: true });

const plain = (size: number, file: string) =>
  sharp(svg, { density: 384 }).resize(size, size).png().toFile(join(outDir, file));

// Maskable icons get cropped to a circle or squircle, so keep the art inside the middle 80%.
const maskable = async (size: number, file: string) => {
  const inner = Math.round(size * 0.8);
  const art = await sharp(svg, { density: 384 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: art, gravity: "center" }])
    .png()
    .toFile(join(outDir, file));
};

// iOS ignores transparency and SVG for the home screen icon, so flatten onto the background.
const apple = (size: number, file: string) =>
  sharp(svg, { density: 384 }).resize(size, size).flatten({ background }).png().toFile(join(outDir, file));

await Promise.all([
  plain(192, "icon-192.png"),
  plain(512, "icon-512.png"),
  maskable(512, "maskable-512.png"),
  apple(180, "apple-touch-icon.png"),
]);

console.log(`Icons written to ${outDir}`);

// Converts the reviewed ImageGen sources into the homepage's runtime files.
// Run from the repository root: node docs/homepage-upgrade/tools/build-home-art.cjs
const path = require("node:path");
const fs = require("node:fs");
const root = path.resolve(__dirname, "../../..");
const sharp = require(path.join(root, "web/node_modules/sharp"));

const SRC = path.join(root, "docs/homepage-upgrade/evidence/gen");
const OUT = path.join(root, "web/public/assets/home");
const VERSION = "v1";

const plates = [
  { name: "wide-day", src: "plate-desktop-day.png", widths: [1536, 1024] },
  { name: "wide-dusk", src: "plate-desktop-dusk.png", widths: [1536, 1024] },
  { name: "tall-day", src: "plate-portrait-day.png", widths: [1024, 720] },
  { name: "tall-dusk", src: "plate-portrait-dusk.png", widths: [1024, 720] },
  { name: "road-day", src: "showcase-day.png", widths: [1536, 1024] },
  { name: "road-dusk", src: "showcase-dusk.png", widths: [1536, 1024] },
];
const cars = [
  { name: "car-day", src: "car-day.png" },
  { name: "car-dusk", src: "car-dusk.png" },
];
// Union of both car cutouts' opaque bounds plus padding, so day and dusk stay registered.
const CAR_CROP = { left: 121, top: 179, width: 1286, height: 707 };
const CAR_WIDTH = 480;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const manifest = { version: VERSION, files: [], placeholders: {} };
  const record = (file, extra) => {
    const bytes = fs.statSync(path.join(OUT, file)).size;
    manifest.files.push({ file, bytes, ...extra });
  };

  for (const plate of plates) {
    const input = path.join(SRC, plate.src);
    for (const width of plate.widths) {
      const base = `lr-${plate.name}-${width}.${VERSION}`;
      const pipeline = () => sharp(input).resize({ width, kernel: "lanczos3" });
      await pipeline().avif({ quality: 52, effort: 6, chromaSubsampling: "4:2:0" }).toFile(path.join(OUT, `${base}.avif`));
      await pipeline().webp({ quality: 76, effort: 6 }).toFile(path.join(OUT, `${base}.webp`));
      record(`${base}.avif`, { source: plate.src, width });
      record(`${base}.webp`, { source: plate.src, width });
    }
    const tiny = await sharp(input).resize({ width: 24 }).blur(0.6).webp({ quality: 40 }).toBuffer();
    manifest.placeholders[plate.name] = `data:image/webp;base64,${tiny.toString("base64")}`;
  }

  for (const car of cars) {
    const base = `lr-${car.name}-${CAR_WIDTH}.${VERSION}`;
    const pipeline = () => sharp(path.join(SRC, car.src)).extract(CAR_CROP).resize({ width: CAR_WIDTH, kernel: "lanczos3" });
    await pipeline().avif({ quality: 60, effort: 6 }).toFile(path.join(OUT, `${base}.avif`));
    await pipeline().webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(path.join(OUT, `${base}.webp`));
    record(`${base}.avif`, { source: car.src, width: CAR_WIDTH, alpha: true });
    record(`${base}.webp`, { source: car.src, width: CAR_WIDTH, alpha: true });
  }

  fs.writeFileSync(path.join(root, "docs/homepage-upgrade/runtime-assets.json"), JSON.stringify(manifest, null, 2));
  for (const f of manifest.files) console.log(`${f.file.padEnd(34)} ${(f.bytes / 1024).toFixed(1).padStart(7)} KB`);
  console.log("placeholders:", Object.fromEntries(Object.entries(manifest.placeholders).map(([k, v]) => [k, v.length])));
})();

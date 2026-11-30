#!/usr/bin/env node
/**
 * Downloads all original homepage assets from the Lovable Final preview CDN
 * into `public/boostup/...` so they are served statically by Vite / Vercel.
 *
 * Usage:
 *   node scripts/fetch-lovable-assets.mjs
 *   LOVABLE_ORIGIN=https://<your-published-app>.lovable.app node scripts/fetch-lovable-assets.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_BOOSTUP_DIR = path.resolve(__dirname, "..", "public", "boostup");

const CANDIDATE_ORIGINS = [
  process.env.LOVABLE_ORIGIN,
  "https://id-preview--ea7d6f46-f60f-483e-a55f-56fee12b0c1a.lovable.app",
  "https://id-preview--9279a17e-6a24-49eb-bdf4-368af162a930.lovable.app",
  "https://pixel-perfect-picture-6829.lovable.app",
  "https://ea7d6f46-f60f-483e-a55f-56fee12b0c1a.lovableproject.com",
  "https://9279a17e-6a24-49eb-bdf4-368af162a930.lovableproject.com",
]
  .filter(Boolean)
  .map((u) => u.replace(/\/+$/, ""));

const ASSETS = [
  ["boostup-four-bottles-cropped.png", "d7785523-645b-4a2f-8ef3-6e9ac73421a4/boostup-four-bottles-cropped.png"],
  ["boostup-logo.png", "a7d160e4-83d4-4690-87ce-cfbfbb510400/boostup-logo.png"],
  ["boostup-symbol.png", "dff34b9b-f887-4a30-92e2-2f556c1048a8/boostup-symbol.png"],
  ["boostup-toast-cutout.webp", "dd0dd151-b517-4377-ba77-388c36b64b33/boostup-toast-cutout.webp"],
  ["bottle-ginger-v2.webp", "4559cb30-ba87-45b3-be5b-eaebb93fb9fa/bottle-ginger-v2.webp"],
  ["bottle-apple-v2.webp", "cea414b3-ed63-48a5-afb7-dcd9c8531288/bottle-apple-v2.webp"],
  ["bottle-currant-v2.webp", "f4bc32a0-6810-46b2-97ff-4d95ac98fa9a/bottle-currant-v2.webp"],
  ["bottle-berry-v2.webp", "038bbf0f-e853-472a-b3cf-cb9f99f03aa4/bottle-berry-v2.webp"],
  ["bottle-sketch-light.png", "43e5d1fa-2dc9-496c-b2bf-1086645a58cc/bottle-sketch-light.png"],
  ["vojta-hlavicka.webp", "2bd38c26-afb2-4411-b8f4-5772ad6ab2c3/vojta-hlavicka.webp"],
  ["moment-1.webp", "6b5bcd78-fafe-4da0-9e94-38a4957b7560/moment-1.webp"],
  ["moment-2.webp", "5f35a389-e247-45cc-9203-a0146b45a54f/moment-2.webp"],
  ["moment-3.webp", "37f95f76-253f-45ae-894e-7b8fc27b5a0f/moment-3.webp"],
  ["moment-4.webp", "5ee7b9bc-5022-467d-a6a1-3b81bc9d37ec/moment-4.webp"],
  ["gallery/boostup-photo-01.webp", "3d7ac974-4268-49dc-a14c-a6bbeef9f1f5/boostup-photo-01.webp"],
  ["gallery/boostup-photo-02.webp", "947f2c53-7541-484a-be4f-83359fc20a76/boostup-photo-02.webp"],
  ["gallery/boostup-photo-03.webp", "18848e9d-4690-43ae-bc90-8add15b8c4df/boostup-photo-03.webp"],
  ["gallery/boostup-photo-04.webp", "f17eafa7-7b38-4fd2-a82e-4d726606ea44/boostup-photo-04.webp"],
  ["gallery/boostup-photo-06.webp", "6a7af953-ff1f-46b0-b9ae-d89c958b9cfb/boostup-photo-06.webp"],
  ["gallery/boostup-photo-07.webp", "cf1be3ae-1c75-4519-a2ea-0b171b599fda/boostup-photo-07.webp"],
  ["gallery/boostup-photo-08.webp", "2248750d-02df-44ac-b3a3-e05e04bab8d7/boostup-photo-08.webp"],
  ["gallery/boostup-photo-09.webp", "7c088985-c8c4-48d9-9181-c06c4c189aee/boostup-photo-09.webp"],
  ["gallery/boostup-photo-10.webp", "62c62e56-8185-484c-a763-f2d4a57086f3/boostup-photo-10.webp"],
  ["gallery/boostup-photo-11.webp", "ec5f4a46-dcbc-4df8-8a3a-7bc05158b3c2/boostup-photo-11.webp"],
  ["gallery/boostup-photo-12.webp", "ab178918-d64c-4d5b-87bf-d347c57d23a4/boostup-photo-12.webp"],
  ["gallery/boostup-photo-13.webp", "2ca94bfa-b2f3-4f4f-97f6-3b3b491fc927/boostup-photo-13.webp"],
  ["gallery/boostup-photo-14.webp", "14f7cb51-2046-43cd-9d6a-2df3d4a0156c/boostup-photo-14.webp"],
];

async function fileExistsValid(targetPath) {
  try {
    const stat = await fs.stat(targetPath);
    return stat.isFile() && stat.size > 500;
  } catch {
    return false;
  }
}

async function fetchAssetBuffer(remoteKey) {
  const assetPath = `/__l5e/assets-v1/${remoteKey}`;
  const errors = [];

  for (const origin of CANDIDATE_ORIGINS) {
    const url = `${origin}${assetPath}`;
    try {
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        },
        redirect: "follow",
      });
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (res.ok && (ct.startsWith("image/") || ct.includes("octet-stream"))) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 500) {
          return { buf, origin };
        }
      }
      errors.push(`${origin} -> HTTP ${res.status} (${ct || "no-ct"})`);
    } catch (err) {
      errors.push(`${origin} -> ${err.message}`);
    }
  }

  throw new Error(`Nelze stáhnout ${assetPath}:\n  ${errors.join("\n  ")}`);
}

async function main() {
  await fs.mkdir(path.join(PUBLIC_BOOSTUP_DIR, "gallery"), { recursive: true });

  let downloaded = 0;
  let skipped = 0;
  let failed = 0;

  for (const [localRel, remoteKey] of ASSETS) {
    const targetPath = path.join(PUBLIC_BOOSTUP_DIR, localRel);
    if (await fileExistsValid(targetPath)) {
      skipped++;
      console.log(`[SKIP] ${localRel} (již existuje)`);
      continue;
    }

    try {
      const { buf, origin } = await fetchAssetBuffer(remoteKey);
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.writeFile(targetPath, buf);
      downloaded++;
      console.log(`[OK]   ${localRel} (${(buf.length / 1024).toFixed(1)} kB z ${origin})`);
    } catch (err) {
      failed++;
      console.error(`[ERR]  ${localRel}: ${err.message}`);
    }
  }

  console.log(`\nHotovo: ${downloaded} staženo, ${skipped} přeskočeno, ${failed} chyb.`);
  if (failed > 0) {
    console.error(
      "\nTip: Pokud je Lovable preview zamčený, klikněte v Lovable vpravo nahoře na Publish / Share preview a spusťte:\n" +
        "  LOVABLE_ORIGIN=https://<vase-adresa>.lovable.app node scripts/fetch-lovable-assets.mjs"
    );
    process.exit(1);
  }
}

main();

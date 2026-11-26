// HomeLedger hand-in program (Node 22, standard library only).
//
// The entry itself is the static site in app/: plain HTML, CSS and ES modules
// with no build step and no network loads. This program's only job is to hand
// that site in the way the bounty asks: copy app/ and screenshots/ into the
// output directory and write dossier.json there with the vendored make.fun
// library, so the dossier is exactly the bytes the scorer rebuilds.
//
// Run it locally the same way the grader does, with MAKEFUN_OUTPUT_DIR
// standing in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy the site exactly as it sits in the repository; the run is repeated by
// the grader and must produce the same bytes both times, so nothing here
// depends on the clock, the environment or the order files happen to list in.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'app'), join(outputDir, 'app'), { recursive: true });

mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const shotsDir = join(repoDir, 'screenshots');
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps below are the scorer's own limits for this bounty; buildDossier
// refuses anything past them, which is what we want locally too.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

const shotCount = existsSync(join(outputDir, 'screenshots'))
  ? readdirSync(join(outputDir, 'screenshots')).length
  : 0;
console.log(`HomeLedger handed in: app/ copied, ${shotCount} screenshots, dossier.json ${dossier.length} bytes.`);

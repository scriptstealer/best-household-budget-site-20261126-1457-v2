// Budget Blueprint — hand-in program (Node 22, standard library only).
//
// What it does: takes the finished site from this repo — the static files in
// app/ and the browser renders in screenshots/ — copies them into the output
// folder the grader reads, and writes dossier.json there, the summary the
// judge reads (screenshots, first-load bytes, and the site's source), built
// with the vendored make.fun library in vendor/makefun-frontend.ts.
//
// That library file stays exactly as the kit shipped it: the scorer rebuilds
// the dossier with its own copy and the two must match byte for byte.
//
// The site itself needs no build step: app/index.html opens in desktop Chrome
// and on a phone straight from the files. Serve it locally with `node serve.ts`
// and open http://localhost:8080 to see it.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

// Folder this file lives in, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Copy the site and its screenshots over first.
mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(outputDir, "app"), { recursive: true });
mkdirSync(join(outputDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
}

// Then write the dossier the judge reads, under the scorer's caps:
// at most 4 screenshots, each at most 256 KiB; app/ at most 993 files and
// directories and 16 MiB; the dossier text capped at 160 KiB.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);

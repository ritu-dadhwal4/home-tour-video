#!/usr/bin/env node
/* Packs a tour folder into one HTML file that plays in any browser and has a Save video button. node bundle.mjs <tour-folder> [out.html] */
import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve(process.argv[2] || '.'), out = path.resolve(process.argv[3] || path.join(dir, 'home-tour.html'));
const html = fs.readFileSync(path.join(dir, 'tour.html'), 'utf8').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>' + fs.readFileSync(path.join(dir, f), 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>');
fs.writeFileSync(out, html); console.log(`Page: ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);

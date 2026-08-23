#!/usr/bin/env node
// Minify HTML: remove comments, collapse inter-tag whitespace.
// Preserves content of <pre>, <textarea>, <script>, <style>.

import fs from "node:fs";
import { pathToFileURL } from "node:url";
import process from "node:process";

const VERBATIM_TAGS = new Set(["pre", "textarea", "script", "style"]);

export function minify(html) {
  const protectedSpans = [];
  const lower = html.toLowerCase();

  // find verbatim regions (with their closing tag) and mask them
  for (const tag of VERBATIM_TAGS) {
    const open = `<${tag}`;
    let searchFrom = 0;
    while (true) {
      const start = lower.indexOf(open, searchFrom);
      if (start === -1) break;
      const gt = html.indexOf(">", start);
      if (gt === -1) break;
      const close = lower.indexOf(`</${tag}`, gt);
      if (close === -1) { searchFrom = gt; continue; }
      const end = lower.indexOf(">", close);
      protectedSpans.push([start, (end === -1 ? html.length : end + 1)]);
      searchFrom = end === -1 ? html.length : end + 1;
    }
  }

  const mask = (src) => {
    // replace verbatim spans with sentinels so regex passes can't touch them
    const chunks = [];
    let out = "";
    let cursor = 0;
    for (const [s, e] of protectedSpans.sort((a, b) => a[0] - b[0])) {
      if (s < cursor) continue; // overlapping (nested same-tag) — keep first
      out += src.slice(cursor, s);
      chunks.push(src.slice(s, e));
      out += `\u0000${chunks.length - 1}\u0000`;
      cursor = e;
    }
    out += src.slice(cursor);
    return [out, chunks];
  };

  const [masked, saved] = mask(html);

  let result = masked
    // conditional comments are meaningful — keep them
    .replace(/<!--\[if[^\]]*\]>[\s\S]*?<!\[endif\]-->/gi, (m) => m)
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/>\s+</g, "><")
    .trim();

  // restore verbatim blocks
  result = result.replace(/\u0000(\d+)\u0000/g, (_, i) => saved[Number(i)]);
  return result;
}

function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf("-o");
  const outFile = outIdx >= 0 ? args[outIdx + 1] : null;
  const inputs = args.filter((a, i) => a !== "-o" && !(outIdx >= 0 && i === outIdx + 1));

  if (inputs.length === 0) {
    console.error("usage: node minify.mjs <file.html...> [-o out.html]");
    process.exit(2);
  }

  for (const file of inputs) {
    const src = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    const minified = minify(src);
    const pct = ((1 - minified.length / Math.max(1, src.length)) * 100).toFixed(1);
    console.log(`${file}: ${src.length} -> ${minified.length} bytes (-${pct}%)`);
    if (outFile && inputs.length === 1) {
      fs.writeFileSync(outFile, minified);
      console.log(`written: ${outFile}`);
    } else {
      console.log(minified);
    }
  }
}

const invoked = process.argv[1] ? pathToFileURL(process.argv[1]).href : "";
if (import.meta.url === invoked) {
  main();
}

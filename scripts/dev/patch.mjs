// Development aid: applies exact-text replacements from a JSON file.
// usage: node scripts/dev/patch.mjs <edits.json>
// edits.json: [{ "file": "src/x.ts", "find": "old", "replace": "new", "all": false }]
import { readFileSync, writeFileSync } from 'node:fs';

const edits = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const { file, find, replace, all } of edits) {
  const source = readFileSync(file, 'utf8');
  if (!source.includes(find)) {
    console.error(`NOT FOUND in ${file}:\n${find}`);
    process.exit(1);
  }
  writeFileSync(file, all ? source.split(find).join(replace) : source.replace(find, replace));
  console.log(`patched ${file}`);
}

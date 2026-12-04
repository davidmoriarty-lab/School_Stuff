// Runs every test file in order and reports a total. Needs Playwright (npm i -D playwright) and a built index.html.
import { spawnSync } from 'node:child_process';
let failed = 0;
for (const t of ['t1', 't2', 't3', 't4', 't5', 't6', 't7']) {
  console.log(`\n=== ${t} ===`);
  const r = spawnSync('node', [`tests/${t}.mjs`], { stdio: 'inherit' });
  if (r.status) failed++;
}
console.log(failed ? `\n${failed} test file(s) FAILED` : '\nALL TEST FILES PASSED');
process.exit(failed ? 1 : 0);

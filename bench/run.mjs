// Runs every lab benchmark, then aggregates. The agent eval (P8) is run separately on purpose.
import { spawnSync } from 'node:child_process'

for (const script of ['boot/run.mjs', 'aggregate.mjs']) {
  const r = spawnSync(process.execPath, [script], {
    cwd: new URL('.', import.meta.url),
    stdio: 'inherit',
    env: process.env,
  })
  if (r.status !== 0) process.exit(r.status ?? 1)
}

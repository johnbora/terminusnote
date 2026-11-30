import { spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { arch, cpus, platform, release, totalmem } from 'node:os'
import { fileURLToPath } from 'node:url'

export const resultsDir = fileURLToPath(new URL('./results/', import.meta.url))

/** Every result states the hardware it ran on (SPEC §9). */
export function hardware() {
  const cpu = cpus()
  return {
    platform: `${platform()} ${release()}`,
    arch: arch(),
    cpu: cpu[0]?.model ?? 'unknown',
    cores: cpu.length,
    memoryGB: Math.round((totalmem() / 1024 ** 3) * 10) / 10,
    ci: Boolean(process.env.CI),
  }
}

export function commit() {
  const r = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' })
  return r.status === 0 ? r.stdout.trim() : 'unknown'
}

export function percentile(sorted, p) {
  if (sorted.length === 0) return NaN
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return sorted[idx]
}

export function writeResult(name, result) {
  mkdirSync(resultsDir, { recursive: true })
  const path = `${resultsDir}${name}.json`
  writeFileSync(path, `${JSON.stringify(result, null, 2)}\n`)
  return path
}

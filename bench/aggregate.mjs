// Merges bench/results/*.json into bench/results/metrics.json with stable keys (SPEC F13).
import { readdirSync, readFileSync } from 'node:fs'
import { commit, resultsDir, writeResult } from './lib.mjs'

const metrics = {}
const sources = []
for (const file of readdirSync(resultsDir).filter(
  (f) => f.endsWith('.json') && f !== 'metrics.json',
)) {
  const result = JSON.parse(readFileSync(`${resultsDir}${file}`, 'utf8'))
  sources.push({
    bench: result.bench,
    result: `bench/results/${file}`,
    date: result.date,
    hardware: result.hardware,
  })
  for (const [key, metric] of Object.entries(result.metrics)) {
    metrics[key] = { ...metric, bench: result.bench, script: `bench/${result.bench}/run.mjs` }
  }
}

const out = { generatedAt: new Date().toISOString(), commit: commit(), sources, metrics }
console.log(`wrote ${writeResult('metrics', out)} (${Object.keys(metrics).length} metrics)`)

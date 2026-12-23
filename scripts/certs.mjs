// Creates a locally trusted HTTPS certificate so the iPad can open the dev server over the
// home network in a secure context (microphone, service worker, OPFS). SPEC §8 P0.
// Needs mkcert: Windows `winget install FiloSottile.mkcert`, macOS `brew install mkcert`.
// Re-run when the computer's network address changes.
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { hostname, networkInterfaces } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const certDir = fileURLToPath(new URL('../certs/', import.meta.url))

const lanAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((a) => a && a.family === 'IPv4' && !a.internal)
  .map((a) => a.address)

const names = ['localhost', '127.0.0.1', '::1', `${hostname()}.local`, ...lanAddresses]

function mkcert(args, options = {}) {
  const result = spawnSync('mkcert', args, { stdio: 'inherit', ...options })
  if (result.error) {
    console.error('mkcert was not found on PATH.')
    console.error('  Windows: winget install FiloSottile.mkcert   macOS: brew install mkcert')
    process.exit(1)
  }
  if (result.status !== 0) process.exit(result.status ?? 1)
  return result
}

mkdirSync(certDir, { recursive: true })
mkcert(['-install'])
mkcert([
  '-cert-file',
  join(certDir, 'dev.pem'),
  '-key-file',
  join(certDir, 'dev-key.pem'),
  ...names,
])

const caRoot = spawnSync('mkcert', ['-CAROOT'], { encoding: 'utf8' }).stdout.trim()
const ip = lanAddresses[0] ?? '<your-computer-ip>'
console.log(`
Certificate written to ${certDir}
Covers: ${names.join(', ')}

iPad, one time only:
  1. Send ${join(caRoot, 'rootCA.pem')} to the iPad (AirDrop or email) and open it.
  2. Settings > General > VPN & Device Management: install the downloaded profile.
  3. Settings > General > About > Certificate Trust Settings: turn on full trust for mkcert.

Then run \`pnpm dev:pwa\` and open https://${ip}:5173 in Safari on the iPad.
`)

import fs from 'node:fs'
import path from 'node:path'

const required = ['NEXT_PUBLIC_SUPABASE_DATABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']

function loadDotEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const content = fs.readFileSync(filePath, 'utf8')
  for (const rawLine of content.split('\n')) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const idx = line.indexOf('=')
    if (idx === -1) continue
    const key = line.slice(0, idx).trim()
    let value = line.slice(idx + 1).trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  }
}

loadDotEnvFile(path.join(process.cwd(), '.env.local'))

const missing = required.filter((k) => !process.env[k] || String(process.env[k]).trim() === '')

if (missing.length > 0) {
  console.error(`Missing required environment variables: ${missing.join(', ')}`)
  process.exit(1)
}

import { preview } from 'vite'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
const root = process.env.BOGAN_RUN
if (!root) throw new Error('Use bun run test:game')
const server = await preview({
  preview: { host: '127.0.0.1', port: 0, open: false },
})
try {
  const port = server.httpServer.address().port
  appendFileSync(join(root, 'ports'), port + '\n')
  const bookmark = process.argv[2] === 'bookmark'
  process.argv[2] = 'http://127.0.0.1:' + port + '/'
  console.log('Isolated game', process.argv[2])
  if (bookmark) await import('./bookmark.mjs')
  else await import('./play.mjs')
} finally {
  await server.close()
}

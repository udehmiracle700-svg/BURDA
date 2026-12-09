import { createServer as createViteServer } from 'vite'
import { createApiServer } from './index.js'

const apiPort = Number(process.env.BURDA_API_PORT || 3001)
const apiServer = createApiServer({ serveDist: false })

await new Promise((resolve, reject) => {
  apiServer.once('error', reject)
  apiServer.listen(apiPort, '127.0.0.1', resolve)
})

const viteServer = await createViteServer({
  server: {
    host: '127.0.0.1',
  },
})

await viteServer.listen()
console.log(`BURDA API listening at http://127.0.0.1:${apiPort}/api`)

async function stop() {
  await viteServer.close()
  await new Promise((resolve, reject) => {
    apiServer.close((error) => error ? reject(error) : resolve())
  })
}

process.once('SIGINT', () => {
  stop().then(() => process.exit(0)).catch((error) => {
    console.error('Unable to stop development servers:', error)
    process.exit(1)
  })
})

process.once('SIGTERM', () => {
  stop().then(() => process.exit(0)).catch((error) => {
    console.error('Unable to stop development servers:', error)
    process.exit(1)
  })
})

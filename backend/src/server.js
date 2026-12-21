import { register } from 'tsx/esm/api'

// Prisma 7 generates a TypeScript client. Register tsx before those
// modules load so `node src/server.js` can import the generated client.
register()

const { default: env } = await import('./config/env.js')
const { default: logger } = await import('./utils/logger.js')
const { connectDatabase, disconnectDatabase } = await import('./config/database.js')
const { default: app } = await import('./app.js')

async function startServer() {
  try {
    await connectDatabase()
    logger.info('Database connection established')

    const server = app.listen(env.port, () => {
      logger.info(`Server listening on port ${env.port}`)
    })

    const shutdown = async (signal) => {
      logger.info(`Received ${signal}. Shutting down.`)
      server.close(async () => {
        await disconnectDatabase()
        process.exit(0)
      })
    }

    process.on('SIGINT', () => {
      void shutdown('SIGINT')
    })
    process.on('SIGTERM', () => {
      void shutdown('SIGTERM')
    })
  } catch (error) {
    logger.error('Failed to start the server', {
      reason: error.message,
    })
    process.exit(1)
  }
}

void startServer()

import 'dotenv/config'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { createAuth } from './auth/auth.js'
import { connectDB } from './config/db.js'

const PORT = process.env.PORT || 5000

async function start() {
  try {
    await connectDB()
  } catch (error) {
    console.error(`Failed to connect to MongoDB: ${error.message}`)
    process.exit(1)
  }

  // The sign-in service shares Mongoose's connection (and its client, for transactions).
  const auth = createAuth({ db: mongoose.connection.db, client: mongoose.connection.getClient() })
  const app = createApp({ auth })

  // Express 5 passes listen errors (such as a port already in use) to this callback.
  const server = app.listen(PORT, (error) => {
    if (error) {
      console.error(`Failed to start server on port ${PORT}: ${error.message}`)
      process.exit(1)
    }
    console.log(`Server listening on http://localhost:${PORT}`)
  })

  async function shutdown(signal) {
    console.log(`${signal} received, shutting down...`)
    server.close()
    try {
      await mongoose.connection.close()
    } finally {
      process.exit(0)
    }
  }

  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
}

start()

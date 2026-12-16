import mongoose from 'mongoose'

export async function connectDB() {
  const uri = process.env.MONGODB_URI

  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Add your MongoDB Atlas connection string to server/.env (see server/.env.example).',
    )
  }
  if (/<(user|password|cluster)>/.test(uri)) {
    throw new Error(
      'MONGODB_URI still contains the <user>, <password> or <cluster> placeholders. Paste your real connection string into server/.env.',
    )
  }

  const conn = await mongoose.connect(uri)
  console.log(`MongoDB connected: ${conn.connection.host}`)

  // Registered after the first connect so a failed start is reported once, by server.js.
  mongoose.connection.on('error', (error) => {
    console.error(`MongoDB connection error: ${error.message}`)
  })
  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected')
  })

  return conn
}

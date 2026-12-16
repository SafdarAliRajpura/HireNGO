import cors from 'cors'
import express from 'express'
import errorHandler from './middleware/errorHandler.js'
import notFound from './middleware/notFound.js'
import apiRouter from './routes/index.js'

const app = express()

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '1mb' }))

app.use('/api', apiRouter)

app.use(notFound)
app.use(errorHandler)

export default app

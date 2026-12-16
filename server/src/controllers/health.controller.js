import mongoose from 'mongoose'

// readyState: 0 disconnected, 1 connected, 2 connecting, 3 disconnecting.
export function getHealth(req, res) {
  res.json({
    status: 'ok',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: process.uptime(),
  })
}

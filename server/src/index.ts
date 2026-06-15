import express from 'express'
import { createServer } from 'http'
import path from 'path'
import { Server } from 'socket.io'
import cors from 'cors'
import { setupSocketHandlers } from './socket-handler'

const app = express()
const httpServer = createServer(app)

app.use(cors())

const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
})

setupSocketHandlers(io)

// Serve built client files in production
const clientDir = process.env.CLIENT_DIR || path.join(__dirname, '..', '..', 'client', 'dist')
app.use(express.static(clientDir))

// SPA fallback — serve index.html for all non-API routes
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})
app.get('*', (_req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'))
})

const PORT = process.env.PORT || 3001
httpServer.listen(PORT, () => {
  console.log(`Poker Kill server running on http://localhost:${PORT}`)
  console.log(`Serving client from: ${clientDir}`)
})

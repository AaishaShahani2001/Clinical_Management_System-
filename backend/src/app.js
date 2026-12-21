import cors from 'cors'
import express from 'express'
import corsOptions from './config/cors.js'
import securityConfig from './config/security.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import apiRoutes from './routes/index.js'

const app = express()

app.set('trust proxy', securityConfig.trustProxy)
app.use(cors(corsOptions))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use('/api/v1', apiRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

export default app

import express  from "express"
import cors from 'cors'
import http from 'http'
import https from 'https'
import fs from 'fs'
import { connectDB } from "./config/db.js"
import userRouter from "./routes/userRoute.js"
import foodRouter from "./routes/foodRoute.js"
import 'dotenv/config'
import cartRouter from "./routes/cartRoute.js"
import orderRouter from "./routes/orderRoute.js"
import adminRouter from "./routes/adminRoute.js"
import catalogRouter from "./routes/catalogRoute.js"
import restaurantRouter from "./routes/restaurantRoute.js"
import diningRouter from "./routes/diningRoute.js"
import partnerRouter from "./routes/partnerRoute.js"
import { initSocket } from "./utils/socket.js"

// app config
const app = express()
let useHTTPS = false
let serverOptions = null

// Check if SSL files exist, only use HTTPS if they do
if (process.env.SSL_KEY_PATH && process.env.SSL_CERT_PATH) {
  try {
    if (fs.existsSync(process.env.SSL_KEY_PATH) && fs.existsSync(process.env.SSL_CERT_PATH)) {
      serverOptions = {
        key: fs.readFileSync(process.env.SSL_KEY_PATH),
        cert: fs.readFileSync(process.env.SSL_CERT_PATH),
        ...(process.env.SSL_CA_PATH && fs.existsSync(process.env.SSL_CA_PATH) ? { ca: fs.readFileSync(process.env.SSL_CA_PATH) } : {})
      }
      useHTTPS = true
    }
  } catch (err) {
    console.warn('SSL certificates not found or invalid, falling back to HTTP:', err.message)
  }
}

const httpServer = useHTTPS ? https.createServer(serverOptions, app) : http.createServer(app)
const port = process.env.PORT || 4005;


// middlewares
app.use(express.json())
app.use(cors())

// api endpoints
app.use("/api/user", userRouter)
app.use("/api/food", foodRouter)
app.use("/images",express.static('uploads'))
app.use("/api/cart", cartRouter)
app.use("/api/order",orderRouter)
app.use("/api/admin", adminRouter)
app.use("/api/catalog", catalogRouter)
app.use("/api/restaurant", restaurantRouter)
app.use("/api/dining", diningRouter)
app.use("/api/partner", partnerRouter)

app.get("/", (req, res) => {
    res.send("API Working")
});

// db connection
const protocol = useHTTPS ? 'https' : 'http'

connectDB()
  .then(() => {
    initSocket(httpServer)
    httpServer.listen(port, () => console.log(`Server started at ${protocol}://localhost:${port}`))
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB:', err?.message || err)
    process.exit(1)
  })

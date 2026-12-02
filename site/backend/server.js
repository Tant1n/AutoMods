require("dotenv").config()

const express = require("express")
const cors = require("cors")
const rateLimit = require("express-rate-limit")

const connectDB = require("./config/db")

const auth = require("./middleware/auth")

const modsRouter = require("./routes/modsRouter")
const clientRouter = require("./routes/clientRouter")

const app = express()

const PORT = process.env.PORT || 1488

// Middleware

app.disable("x-powered-by")
if (process.env.VERCEL) app.set("trust proxy", 1)
else if (process.env.TRUST_LOCAL_PROXY === "1") app.set("trust proxy", "loopback")

app.use(cors({
    origin: (process.env.FRONTEND_ORIGINS || "http://localhost:5173").split(",").map(s => s.trim())
}))

app.use(express.json())

// Ограничение попыток авторизации

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,

    message: {
        message: "Слишком много попыток входа"
    },

    standardHeaders: true,
    legacyHeaders: false
})

// Ограничение клиентских запросов

const clientLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,

    message: {
        message: "Слишком много запросов"
    },

    standardHeaders: true,
    legacyHeaders: false
})

// Проверка доступности сервера

app.get("/health", (req, res) => {
    res.json({
        status: "online",
        service: "AutoMods"
    })
})

// Проверка конфигурации и подключение базы для API
app.use((req, res, next) => {
    if (!process.env.TOKEN || !process.env.CLIENT_TOKEN ||
        process.env.TOKEN === process.env.CLIENT_TOKEN) {
        return res.status(503).json({ message: "Ошибка конфигурации токенов" })
    }
    next()
})

async function requireDB(req, res, next) {
    try {
        await connectDB()
        next()
    } catch (error) {
        console.error("MongoDB connection failed:", error.name, error.code || "")
        res.status(503).json({ message: "MongoDB недоступна" })
    }
}

// Авторизация администратора

app.post("/auth", loginLimiter, auth, (req, res) => {
    res.json({
        success: true
    })
})

// Административный API

app.use("/getMods", clientLimiter, auth, requireDB, modsRouter)

app.use("/upload", clientLimiter, auth, requireDB, require("./routes/uploadRouter"))

app.use(
    "/admin/infrastructure",
    clientLimiter,
    auth,
    require("./routes/infrastructureRouter")
)

app.use(
    "/admin/discord",
    clientLimiter,
    auth,
    require("./routes/discordRouter")
)

// Клиентский API

app.use("/client", clientLimiter, require("./middleware/auth").clientAuth, requireDB, clientRouter)

// Обработка неизвестных маршрутов

app.use((req, res) => {
    res.status(404).json({
        message: "Маршрут не найден"
    })
})

// Обработка ошибок

app.use((error, req, res, next) => {
    console.error(error)

    if (res.headersSent) {
        return next(error)
    }

    res.status(error.status || 500).json({
        message: error.status ? error.message : "Ошибка сервера"
    })
})

// Vercel импортирует Express-приложение; локально запускаем HTTP-сервер.
module.exports = app

if (!process.env.VERCEL && require.main === module) {
    app.listen(PORT, process.env.HOST || "127.0.0.1", () => {
        console.log(`AutoMods Backend: http://localhost:${PORT}`)
    })
}

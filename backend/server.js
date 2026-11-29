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

// Проверка конфигурации

if (!process.env.TOKEN || !process.env.CLIENT_TOKEN) {
    console.error("Не настроены токены в .env")
    process.exit(1)
}

if (process.env.TOKEN === process.env.CLIENT_TOKEN) {
    console.error("Токены должны отличаться")
    process.exit(1)
}

// Middleware

app.disable("x-powered-by")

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

// Авторизация администратора

app.post("/auth", loginLimiter, auth, (req, res) => {
    res.json({
        success: true
    })
})

// Административный API

app.use("/getMods", clientLimiter, modsRouter)

// Клиентский API

app.use("/client", clientLimiter, clientRouter)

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

    res.status(400).json({
        message: error.message || "Ошибка запроса"
    })
})

// Запуск сервера

async function start() {
    await connectDB()

    app.listen(PORT, "0.0.0.0", () => {
        console.log("==============================")
        console.log("AutoMods Backend запущен")
        console.log(`Порт: ${PORT}`)
        console.log("Admin API: /getMods")
        console.log("Client API: /client/manifest")
        console.log("==============================")
    })
}

start().catch(error => {
    console.error(error)
    process.exit(1)
})
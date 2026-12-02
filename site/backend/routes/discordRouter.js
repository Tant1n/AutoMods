const express = require("express")
const router = express.Router()

const routes = {
    status: ["GET"],
    monitoring: ["GET"],
    guilds: ["GET"],
    xp: ["GET", "PUT"]
}

const guildRoutes = {
    members: ["GET"],
    roles: ["GET"],
    channels: ["GET"],
    xp: ["PUT"],
    configuration: ["GET", "PUT"],
    panels: ["GET", "POST"]
}

let active = 0

router.use(async (req, res) => {
    res.set("Cache-Control", "no-store")

    const key = process.env.VALE_CONTROL_KEY
    const guildId = process.env.VALE_DISCORD_GUILD_ID

    if (
        process.env.VERCEL ||
        !key || key.length < 32 ||
        !/^\d{17,20}$/.test(guildId || "")
    ) {
        return res.status(503).json({
            message: "Discord Control не настроен"
        })
    }

    const method = req.method
    const path = req.path
    const simple = path.match(/^\/(status|monitoring|guilds|xp)$/)
    const guild = path.match(
        /^\/guilds\/(\d{17,20})\/(members|roles|channels|xp|configuration|panels)$/
    )

    let allowed

    if (simple) {
        allowed = routes[simple[1]]
    } else if (guild) {
        if (guild[1] !== guildId) {
            return res.status(403).json({
                message: "Сервер недоступен"
            })
        }

        allowed = guildRoutes[guild[2]]
    } else {
        return res.status(404).json({
            message: "Маршрут не найден"
        })
    }

    if (!allowed.includes(method)) {
        res.set("Allow", allowed.join(", "))
        return res.status(405).json({
            message: "Метод не разрешён"
        })
    }

    const url = new URL("http://127.0.0.1:1490" + path)

    if (guild && guild[2] === "members") {
        const query = req.query.q
        const after = req.query.after

        if (query !== undefined) {
            if (typeof query !== "string" || query.length > 100) {
                return res.status(400).json({
                    message: "Некорректный поиск"
                })
            }
            url.searchParams.set("q", query)
        }

        if (after !== undefined) {
            if (typeof after !== "string" || !/^\d{17,20}$/.test(after)) {
                return res.status(400).json({
                    message: "Некорректная страница"
                })
            }
            url.searchParams.set("after", after)
        }
    }

    const headers = {
        Authorization: `Bearer ${key}`
    }

    let body

    if (method === "PUT" || method === "POST") {
        if (!req.is("application/json") ||
            !req.body ||
            typeof req.body !== "object" ||
            Array.isArray(req.body)) {
            return res.status(400).json({
                message: "Требуется JSON"
            })
        }

        body = JSON.stringify(req.body)

        if (Buffer.byteLength(body) > 65536) {
            return res.status(413).json({
                message: "Слишком большой запрос"
            })
        }

        headers["Content-Type"] = "application/json"
    }

    if (active >= 8) {
        res.set("Retry-After", "2")
        return res.status(429).json({
            message: "Discord Control перегружен"
        })
    }

    active++

    try {
        const response = await fetch(url, {
            method,
            headers,
            body,
            redirect: "error",
            signal: AbortSignal.timeout(15000)
        })

        if (response.status === 401) {
            return res.status(503).json({
                message: "Ошибка конфигурации Discord Control"
            })
        }

        let data = await response.json()

        if (path === "/guilds" && response.ok) {
            if (!Array.isArray(data)) {
                throw new Error("Invalid guild response")
            }

            data = data.filter(g => g.id === guildId)
        }

        const retryAfter = response.headers.get("retry-after")

        if (retryAfter) {
            res.set("Retry-After", retryAfter)
        }

        return res.status(response.status).json(data)
    } catch {
        return res.status(503).json({
            message: "Discord Control недоступен"
        })
    } finally {
        active--
    }
})

module.exports = router

const express = require("express")

const router = express.Router()

router.get("/", async (req, res) => {
    res.set("Cache-Control", "no-store")

    const key = process.env.VALE_MONITOR_KEY

    if (process.env.VERCEL || !key || key.length < 32) {
        return res.status(503).json({
            message: "ValeMonitor не настроен"
        })
    }

    try {
        const response = await fetch(
            "http://127.0.0.1:1491/metrics",
            {
                headers: {
                    Authorization: `Bearer ${key}`
                },
                signal: AbortSignal.timeout(3000),
                redirect: "error"
            }
        )

        if (!response.ok) {
            throw new Error("Monitor unavailable")
        }

        const metrics = await response.json()

        res.json(metrics)
    } catch {
        res.status(503).json({
            message: "ValeMonitor недоступен"
        })
    }
})

module.exports = router

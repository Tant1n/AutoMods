const { timingSafeEqual } = require("crypto")

function compareTokens(received, expected) {
    if (!received || !expected) {
        return false
    }

    const a = Buffer.from(received)
    const b = Buffer.from(expected)

    if (a.length !== b.length) {
        return false
    }

    return timingSafeEqual(a, b)
}

function getToken(req) {
    const authorization = req.headers.authorization

    if (!authorization?.startsWith("Bearer ")) {
        return null
    }

    return authorization.slice(7)
}

// Авторизация администратора

function auth(req, res, next) {
    const token = getToken(req)

    if (!compareTokens(token, process.env.TOKEN)) {
        return res.status(401).json({
            message: "Неверный административный токен"
        })
    }

    next()
}

// Авторизация Minecraft-клиента

function clientAuth(req, res, next) {
    const token = getToken(req)

    const isAdmin = compareTokens(
        token,
        process.env.TOKEN
    )

    const isClient = compareTokens(
        token,
        process.env.CLIENT_TOKEN
    )

    if (!isAdmin && !isClient) {
        return res.status(401).json({
            message: "Неверный клиентский токен"
        })
    }

    next()
}

module.exports = auth
module.exports.clientAuth = clientAuth
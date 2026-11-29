const Mods = require("../models/Mods")
const crypto = require("crypto")

const {
    downloadMod
} = require("./modsControler")

// Получение манифеста сборки

async function getManifest(req, res) {
    try {
        const mods = await Mods.find()
            .sort({ modId: 1, _id: 1 })
            .lean()

        const invalidMods = mods.filter(mod => {
            return (
                !mod.modId ||
                !mod.filename ||
                !mod.fileId ||
                !/^[a-f0-9]{64}$/i.test(mod.hash || "")
            )
        })

        if (invalidMods.length > 0) {
            return res.status(503).json({
                message: "Манифест сборки не готов"
            })
        }

        const manifest = mods.map(mod => ({
            id: mod._id.toString(),

            modId: mod.modId,
            name: mod.name,
            version: mod.version,

            filename: mod.filename,
            hash: mod.hash,
            size: mod.size,

            loader: mod.loader,
            minecraftVersion: mod.minecraftVersion,

            dependencies: mod.dependencies || {},

            url: `/client/download/${mod._id}`,
            chunkSize: 2097152,
            chunkCount: Math.ceil(mod.size / 2097152),
            chunkUrl: `/client/download/${mod._id}/chunk/{index}?hash=${mod.hash}`
        }))

        const buildHash = crypto
            .createHash("sha256")
            .update(JSON.stringify(manifest))
            .digest("hex")

        res.set("Cache-Control", "no-store")

        res.json({
            schemaVersion: 2,

            buildHash,

            totalMods: manifest.length,

            totalSize: manifest.reduce(
                (sum, mod) => sum + (mod.size || 0),
                0
            ),

            mods: manifest
        })

    } catch (error) {
        console.error(
            "Ошибка формирования манифеста:",
            error
        )

        res.status(500).json({
            message: "Ошибка получения манифеста"
        })
    }
}

module.exports = {
    getManifest,
    downloadMod
}
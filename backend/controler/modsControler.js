const Mods = require("../models/Mods")
const readMod = require("../utils/readMod")
const getHash = require("../utils/getHash")

const mongoose = require("mongoose")
const fs = require("fs/promises")
const path = require("path")

const { constants } = require("fs")
const { randomUUID } = require("crypto")

let mutationQueue = Promise.resolve()
function serialize(handler) {
    return (req, res, next) => {
        const task = mutationQueue.then(() => handler(req, res, next))
        mutationQueue = task.catch(() => {})
        return task.catch(next)
    }
}

const modsDir = path.join(__dirname, "../mods")

function getFilePath(mod) {
    const filename = mod.storedFilename

    if (
        typeof filename !== "string" ||
        !/^[a-zA-Z0-9_.+()-]+\.jar$/i.test(filename)
    ) {
        throw new Error("Некорректное имя файла")
    }

    return path.join(modsDir, filename)
}

// Получение списка модов

async function getMods(req, res) {
    try {
        const filters = {}

        const fields = [
            "name",
            "version",
            "loader",
            "modId",
            "filename",
            "hash"
        ]

        for (const field of fields) {
            if (typeof req.query[field] === "string") {
                filters[field] = req.query[field]
            }
        }

        const mods = await Mods.find(filters)
            .sort({ createdAt: -1 })

        res.json(mods)

    } catch (error) {
        console.error(error)

        res.status(500).json({
            message: "Ошибка получения модов"
        })
    }
}

// Добавление мода

async function postMods(req, res) {
    if (!req.file) {
        return res.status(400).json({
            message: "Выберите JAR-файл"
        })
    }

    const tempPath = req.file.path
    const filename = req.file.originalname

    const destination = path.join(modsDir, filename)

    let fileCopied = false

    try {
        await fs.mkdir(modsDir, {
            recursive: true
        })

        let modInfo

        try {
            modInfo = readMod(tempPath)

        } catch (error) {
            return res.status(400).json({
                message: error.message
            })
        }

        const hash = await getHash(tempPath)

        const existing = await Mods.findOne({
            $or: [
                { hash },
                { filename },
                {
                    modId: modInfo.modId
                }
            ]
        })

        if (existing) {
            return res.status(409).json({
                message: "Такой мод уже существует"
            })
        }

        // Копирование без перезаписи существующего файла

        await fs.copyFile(
            tempPath,
            destination,
            require("fs").constants.COPYFILE_EXCL
        )

        fileCopied = true

        const id = new mongoose.Types.ObjectId()

        const mod = await Mods.create({
            _id: id,

            ...modInfo,

            filename: filename,
            storedFilename: filename,

            hash: hash,
            size: req.file.size,

            url: `/getMods/${id}/download`
        })

        fileCopied = false

        res.status(201).json(mod)

    } catch (error) {
        console.error(error)

        if (fileCopied) {
            await fs.unlink(destination)
                .catch(console.error)
        }

        if (error.code === "EEXIST") {
            return res.status(409).json({
                message: "Файл с таким названием уже существует"
            })
        }

        res.status(500).json({
            message: "Ошибка сохранения мода"
        })

    } finally {
        await fs.unlink(tempPath)
            .catch(console.error)
    }
}

// Обновление существующего мода
async function updateMod(req, res) {
    if (!req.file) {
        return res.status(400).json({ message: "Выберите JAR-файл" })
    }

    const tempPath = req.file.path
    let stagedPath, backupPath, oldPath, destination
    let installed = false, committed = false, samePath = false

    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Некорректный ID" })
        }
        const mod = await Mods.findById(req.params.id)
        if (!mod) return res.status(404).json({ message: "Мод не найден" })

        let info
        try { info = readMod(tempPath) }
        catch (error) { return res.status(400).json({ message: error.message }) }

        if (info.modId !== mod.modId) {
            return res.status(409).json({ message: "modId нового файла не совпадает с исходным модом" })
        }
        const hash = await getHash(tempPath)
        const filename = req.file.originalname
        if (hash === mod.hash && filename === mod.filename) {
            return res.json(mod)
        }
        const others = await Mods.find({ _id: { $ne: mod._id } }).lean()
        if (others.some(other => other.modId === info.modId || other.hash === hash ||
            [other.filename, other.storedFilename].some(name => name?.toLowerCase() === filename.toLowerCase()))) {
            return res.status(409).json({ message: "Конфликт с другим модом" })
        }

        oldPath = getFilePath(mod)
        destination = getFilePath({ storedFilename: filename })
        samePath = oldPath === destination || (process.platform === "win32" && oldPath.toLowerCase() === destination.toLowerCase())
        if (!samePath) {
            try {
                await fs.access(destination)
                return res.status(409).json({ message: "Файл с таким именем уже существует" })
            } catch (error) { if (error.code !== "ENOENT") throw error }
        }

        const backupDir = path.join(__dirname, "../backups", String(mod._id), randomUUID())
        await fs.mkdir(backupDir, { recursive: true })
        backupPath = path.join(backupDir, path.basename(oldPath))
        await fs.copyFile(oldPath, backupPath, constants.COPYFILE_EXCL)
        const oldHash = await getHash(backupPath)
        if (mod.hash && oldHash !== mod.hash) throw new Error("Старый файл не соответствует SHA-256 в базе")
        await fs.writeFile(path.join(backupDir, "metadata.json"), JSON.stringify(mod.toObject(), null, 2))

        stagedPath = path.join(modsDir, randomUUID() + ".tmp")
        await fs.copyFile(tempPath, stagedPath, constants.COPYFILE_EXCL)
        if (await getHash(stagedPath) !== hash) throw new Error("Ошибка проверки нового файла")
        if (samePath) {
            await fs.rename(stagedPath, destination)
        } else {
            await fs.link(stagedPath, destination)
        }
        installed = true
        const updated = await Mods.findOneAndUpdate({ _id: mod._id }, {
            $set: { ...info, filename, storedFilename: filename, hash, size: req.file.size }
        }, { new: true, runValidators: true })
        if (!updated) throw new Error("Запись мода исчезла")
        committed = true
        if (!samePath) await fs.unlink(oldPath).catch(error => console.error("Старый JAR остался:", error))
        res.json(updated)
    } catch (error) {
        console.error(error)
        if (installed && !committed) {
            // При неопределённом результате записи не уничтожаем файл вслепую.
            try {
                const current = await Mods.findById(req.params.id).lean()
                if (current && current.hash === await getHash(destination) && current.storedFilename === req.file.originalname) {
                    return res.json(current)
                }
                if (samePath) {
                    const restore = path.join(modsDir, randomUUID() + ".tmp")
                    await fs.copyFile(backupPath, restore, constants.COPYFILE_EXCL)
                    await fs.rename(restore, oldPath)
                } else await fs.unlink(destination)
            } catch (rollbackError) { console.error("Требуется ручное восстановление:", backupPath, rollbackError) }
        }
        res.status(error.code === "EEXIST" ? 409 : 500).json({ message: "Не удалось обновить мод; проверьте журнал сервера" })
    } finally {
        await fs.unlink(tempPath).catch(() => {})
        if (stagedPath) await fs.unlink(stagedPath).catch(() => {})
    }
}

// Удаление мода

async function deleteMod(req, res) {
    try {
        const { id } = req.params

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Некорректный ID"
            })
        }

        const mod = await Mods.findById(id)

        if (!mod) {
            return res.status(404).json({
                message: "Мод не найден"
            })
        }

        if (mod.storedFilename) {
            const filePath = getFilePath(mod)

            try {
                await fs.unlink(filePath)

            } catch (error) {
                if (error.code !== "ENOENT") {
                    throw error
                }
            }
        }

        await Mods.deleteOne({
            _id: id
        })

        res.json({
            message: "Мод успешно удалён"
        })

    } catch (error) {
        console.error(error)

        res.status(500).json({
            message: "Ошибка удаления мода"
        })
    }
}

// Скачивание мода

async function downloadMod(req, res) {
    try {
        const { id } = req.params

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                message: "Некорректный ID"
            })
        }

        const mod = await Mods.findById(id)

        if (!mod || !mod.storedFilename) {
            return res.status(404).json({
                message: "Мод не найден"
            })
        }

        const filePath = getFilePath(mod)

        await fs.access(filePath)

        res.download(
            filePath,
            mod.filename,
            (error) => {
                if (error) {
                    console.error(error)

                    if (!res.headersSent) {
                        res.status(500).json({
                            message: "Ошибка скачивания"
                        })
                    }
                }
            }
        )

    } catch (error) {
        console.error(error)

        res.status(404).json({
            message: "Файл не найден"
        })
    }
}

// История резервных копий (только администратор).
async function history(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(400)
    const mod = await Mods.findById(req.params.id)
    if (!mod) return res.sendStatus(404)
    const root = path.join(__dirname, "../backups", String(mod._id))
    const entries = await fs.readdir(root, { withFileTypes: true }).catch(e => {
        if (e.code === "ENOENT") return []
        throw e
    })
    const versions = []
    for (const entry of entries) {
        if (!entry.isDirectory() || !/^[a-f0-9-]{36}$/i.test(entry.name)) continue
        try {
            const dir = path.join(root, entry.name)
            const meta = JSON.parse(await fs.readFile(path.join(dir, "metadata.json"), "utf8"))
            if (meta.modId !== mod.modId || !/^[a-zA-Z0-9_.+()-]+\.jar$/i.test(meta.storedFilename || "")) continue
            const stat = await fs.stat(path.join(dir, meta.storedFilename))
            versions.push({ backupId: entry.name, version: meta.version, filename: meta.filename, hash: meta.hash, date: stat.birthtime })
        } catch (e) { console.warn("Некорректная копия", entry.name, e.message) }
    }
    res.json(versions.sort((a,b) => b.date - a.date))
}

async function restore(req, res) {
    if (!mongoose.isValidObjectId(req.params.id) || !/^[a-f0-9-]{36}$/i.test(req.params.backupId)) return res.sendStatus(400)
    const mod = await Mods.findById(req.params.id)
    if (!mod) return res.sendStatus(404)
    const dir = path.join(__dirname, "../backups", String(mod._id), req.params.backupId)
    let tempPath
    try {
        const meta = JSON.parse(await fs.readFile(path.join(dir, "metadata.json"), "utf8"))
        if (meta.modId !== mod.modId || ![meta.filename, meta.storedFilename].every(n => typeof n === "string" && /^[a-zA-Z0-9_.+()-]+\.jar$/i.test(n))) return res.status(409).json({message:"Некорректная копия"})
        const source = path.join(dir, meta.storedFilename)
        const temp = path.join(__dirname, "../temp")
        await fs.mkdir(temp, {recursive:true})
        tempPath = path.join(temp, randomUUID() + ".jar")
        await fs.copyFile(source, tempPath, constants.COPYFILE_EXCL)
        if (await getHash(tempPath) !== meta.hash) return res.status(409).json({message:"SHA-256 копии не совпадает"})
        req.file = {path:tempPath, originalname:meta.filename, size:(await fs.stat(tempPath)).size}
        await updateMod(req,res)
    } catch(e) {
        console.error(e)
        if (!res.headersSent) res.status(e.code === "ENOENT" ? 404 : 500).json({message:"Не удалось восстановить копию"})
    } finally { if(tempPath) await fs.unlink(tempPath).catch(()=>{}) }
}

module.exports = {
    history,
    restore: serialize(restore),
    getMods,
    postMods: serialize(postMods),
    updateMod: serialize(updateMod),
    deleteMod: serialize(deleteMod),
    downloadMod
}
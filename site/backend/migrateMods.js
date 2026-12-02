require("dotenv").config()

const mongoose = require("mongoose")
const fs = require("fs/promises")
const { constants } = require("fs")
const path = require("path")

const Mods = require("./models/Mods")
const getHash = require("./utils/getHash")

const modsDir = path.join(__dirname, "mods")

function isValidFilename(filename) {
    return (
        typeof filename === "string" &&
        /^[a-zA-Z0-9_.+()-]+\.jar$/i.test(filename)
    )
}

async function migrateMods() {
    let success = 0
    let failed = 0

    try {
        await mongoose.connect(process.env.MONGO_URL)

        console.log("MongoDB подключена")

        const mods = await Mods.find()

        console.log(`Найдено модов: ${mods.length}`)

        for (const mod of mods) {
            console.log("\n----------------------------")
            console.log(`Мод: ${mod.name}`)

            let copied = false
            let updated = false
            let newPath

            try {
                if (
                    !isValidFilename(mod.filename) ||
                    !isValidFilename(mod.storedFilename)
                ) {
                    throw new Error("Некорректное имя файла")
                }

                const oldPath = path.join(
                    modsDir,
                    mod.storedFilename
                )

                newPath = path.join(
                    modsDir,
                    mod.filename
                )

                await fs.access(oldPath)

                const hash = await getHash(oldPath)
                const stats = await fs.stat(oldPath)

                console.log(`SHA-256: ${hash}`)

                const needsRename =
                    oldPath !== newPath

                if (needsRename) {
                    const conflict = await Mods.findOne({
                        _id: { $ne: mod._id },
                        storedFilename: mod.filename
                    })

                    if (conflict) {
                        throw new Error(
                            "Название занято другим модом"
                        )
                    }

                    await fs.copyFile(
                        oldPath,
                        newPath,
                        constants.COPYFILE_EXCL
                    )

                    copied = true

                    if (await getHash(newPath) !== hash) {
                        throw new Error(
                            "Контрольные суммы не совпадают"
                        )
                    }
                }

                await Mods.updateOne(
                    { _id: mod._id },
                    {
                        $set: {
                            storedFilename: mod.filename,
                            hash: hash,
                            size: stats.size
                        }
                    },
                    { runValidators: true }
                )

                updated = true

                if (needsRename) {
                    try {
                        await fs.unlink(oldPath)
                    } catch (error) {
                        console.warn(
                            "Старый файл остался на диске:",
                            error.message
                        )
                    }
                }

                console.log(
                    `Имя файла: ${mod.filename}`
                )

                console.log("Миграция успешна")

                success++

            } catch (error) {
                if (copied && !updated) {
                    await fs.unlink(newPath)
                        .catch(console.error)
                }

                console.error(
                    "Ошибка миграции:",
                    error.message
                )

                failed++
            }
        }

        console.log("\n============================")
        console.log("Миграция завершена")
        console.log(`Успешно: ${success}`)
        console.log(`Ошибок: ${failed}`)
        console.log("============================")

        if (failed > 0) {
            process.exitCode = 1
        }

    } catch (error) {
        console.error(error)
        process.exitCode = 1

    } finally {
        await mongoose.disconnect()
    }
}

migrateMods()
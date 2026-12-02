require("dotenv").config()

const mongoose = require("mongoose")
const Mods = require("./models/Mods")

async function checkMods() {
    try {
        await mongoose.connect(process.env.MONGO_URL)

        console.log("MongoDB подключена")

        const mods = await Mods.find().lean()

        console.log(`Всего модов: ${mods.length}`)

        console.table(mods.map(mod => ({
            id: mod._id.toString(),
            name: mod.name || "ОТСУТСТВУЕТ",
            modId: mod.modId || "ОТСУТСТВУЕТ",
            filename: mod.filename || "ОТСУТСТВУЕТ",
            storedFilename: mod.storedFilename || "ОТСУТСТВУЕТ",
            hash: /^[a-f0-9]{64}$/i.test(mod.hash || "")
                ? "OK"
                : "ОШИБКА"
        })))

        const invalidMods = mods.filter(mod =>
            !mod.modId ||
            !mod.filename ||
            !mod.storedFilename ||
            !/^[a-f0-9]{64}$/i.test(mod.hash || "")
        )

        console.log(
            `Некорректных записей: ${invalidMods.length}`
        )

        console.log(JSON.stringify(invalidMods, null, 4))

    } catch (error) {
        console.error(error)

    } finally {
        await mongoose.disconnect()
    }
}

checkMods()
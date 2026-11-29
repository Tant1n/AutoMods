const mongoose = require("mongoose")
const Mods = require("./models/Mods")

const mods = [
    {
        name: "FabricApi",
        version: "1.0",
        url: "./mods/FabricApi.jar"
    }
]

mongoose.connect("mongodb+srv://rodnovkosta800_db_user:6onpqbBeOw9Dq7SN@valesync.f4x6hti.mongodb.net/Automods")
    .then(async () => {
        console.log("Подключение к базе данных успешно")

        const result = await Mods.insertMany(mods)

        console.log("Добавленные моды:", result)
        console.log("База данных:", mongoose.connection.name)
        console.log("Коллекция:", Mods.collection.name)
        console.log("Всего модов:", await Mods.countDocuments())
    })
    .catch(err => console.error("Ошибка:", err))
    .finally(() => mongoose.disconnect())
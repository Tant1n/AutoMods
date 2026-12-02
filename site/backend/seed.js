require('dotenv').config();
const mongoose = require("mongoose")
const Mods = require("./models/Mods")

const mods = [
    {
        name: "FabricApi",
        version: "1.0",
        url: "./mods/FabricApi.jar"
    }
]

mongoose.connect(process.env.MONGO_URL)
    .then(async () => {
        console.log("РџРѕРґРєР»СЋС‡РµРЅРёРµ Рє Р±Р°Р·Рµ РґР°РЅРЅС‹С… СѓСЃРїРµС€РЅРѕ")

        const result = await Mods.insertMany(mods)

        console.log("Р”РѕР±Р°РІР»РµРЅРЅС‹Рµ РјРѕРґС‹:", result)
        console.log("Р‘Р°Р·Р° РґР°РЅРЅС‹С…:", mongoose.connection.name)
        console.log("РљРѕР»Р»РµРєС†РёСЏ:", Mods.collection.name)
        console.log("Р’СЃРµРіРѕ РјРѕРґРѕРІ:", await Mods.countDocuments())
    })
    .catch(err => console.error("РћС€РёР±РєР°:", err))
    .finally(() => mongoose.disconnect())

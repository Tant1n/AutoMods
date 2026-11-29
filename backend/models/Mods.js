const mongoose = require("mongoose")

const modsSchema = new mongoose.Schema({
    modId: String,
    name: String,
    version: String,
    description: String,

    minecraftVersion: mongoose.Schema.Types.Mixed,

    dependencies: mongoose.Schema.Types.Mixed,

    loader: String,

    filename: String,
    storedFilename: String,

    hash: String,
    size: Number,

    url: String

}, {
    timestamps: true
})

const Mods = mongoose.model("Mods", modsSchema)

module.exports = Mods
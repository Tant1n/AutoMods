const AdmZip = require("adm-zip")

function readMod(filePath) {
    const zip = new AdmZip(filePath)

    const entry = zip.getEntry("fabric.mod.json")

    if (!entry) {
        throw new Error(
            "Файл не является модом Fabric"
        )
    }

    if (entry.header.size > 1024 * 1024) {
        throw new Error(
            "Слишком большой файл метаданных"
        )
    }

    const data = JSON.parse(
        zip.readAsText(entry)
    )

    if (
        typeof data.id !== "string" ||
        typeof data.version !== "string"
    ) {
        throw new Error(
            "Некорректные метаданные мода"
        )
    }

    return {
        modId: data.id,

        name: typeof data.name === "string"
            ? data.name
            : data.id,

        version: data.version,

        description: typeof data.description === "string"
            ? data.description
            : "",

        minecraftVersion: data.depends?.minecraft || null,

        dependencies: data.depends || {},

        loader: "fabric"
    }
}

module.exports = readMod
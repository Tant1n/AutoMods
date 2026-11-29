const multer = require("multer")
const path = require("path")
const fs = require("fs")
const { randomUUID } = require("crypto")

const tempDir = path.join(__dirname, "../temp")

fs.mkdirSync(tempDir, {
    recursive: true
})

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, tempDir)
    },

    filename: (req, file, cb) => {
        cb(null, randomUUID() + ".jar")
    }
})

const upload = multer({
    storage,

    fileFilter: (req, file, cb) => {
        const filename = file.originalname

        if (!/^[a-zA-Z0-9_.+()-]+\.jar$/i.test(filename)) {
            return cb(
                new Error("Некорректное название JAR-файла")
            )
        }

        cb(null, true)
    },

    limits: {
        fileSize: 100 * 1024 * 1024,
        files: 1,
        fields: 0
    }
})

module.exports = upload
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");

const tempDir = path.join(os.tmpdir(), "automods");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        fs.mkdir(tempDir, { recursive: true }, (err) => {
            cb(err, tempDir);
        });
    },

    filename: (req, file, cb) => {
        cb(null, `${crypto.randomUUID()}.jar`);
    }
});

const upload = multer({
    storage,

    limits: {
        fileSize: 4 * 1024 * 1024,
        files: 1,
        fields: 0
    },

    fileFilter: (req, file, cb) => {
        const validFilename =
            /^[a-zA-Z0-9_.+()-]+\.jar$/i;

        if (!validFilename.test(file.originalname)) {
            return cb(
                new Error("Разрешены только JAR-файлы")
            );
        }

        cb(null, true);
    }
});

module.exports = upload;
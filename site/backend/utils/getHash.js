const crypto = require("crypto")
const fs = require("fs")

function getHash(filePath) {
    return new Promise((resolve, reject) => {
        const hash = crypto.createHash("sha256")

        const stream = fs.createReadStream(filePath)

        stream.on("data", (data) => {
            hash.update(data)
        })

        stream.on("error", reject)

        stream.on("end", () => {
            resolve(hash.digest("hex"))
        })
    })
}

module.exports = getHash

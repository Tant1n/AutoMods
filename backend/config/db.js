const mongoose = require("mongoose")

let pending = null

async function connectDB() {
    if (mongoose.connection.readyState === 1) return mongoose.connection
    if (!process.env.MONGO_URL) throw new Error("MONGO_URL is missing")

    if (!pending) {
        pending = mongoose.connect(process.env.MONGO_URL, {
            serverSelectionTimeoutMS: 8000
        }).then(() => mongoose.connection).finally(() => {
            pending = null
        })
    }
    return pending
}

module.exports = connectDB

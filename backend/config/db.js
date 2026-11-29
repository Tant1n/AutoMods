require("dotenv").config()

const mongoose = require("mongoose")

async function connectDB() {
    try {
        await mongoose.connect(
            process.env.MONGO_URL
        )

        console.log("MongoDB подключен")

    } catch (error) {
        console.error(
            "Ошибка подключения к MongoDB:",
            error
        )

        process.exit(1)
    }
}

module.exports = connectDB
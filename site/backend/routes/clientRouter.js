const express = require("express")

const {
    clientAuth
} = require("../middleware/auth")

const {
    getManifest,
    downloadMod
} = require("../controler/clientControler")

const router = express.Router()

router.use(clientAuth)

router.get("/manifest", getManifest)

router.get("/download/:id", downloadMod)

router.get("/download/:id/chunk/:index", downloadMod)
module.exports = router
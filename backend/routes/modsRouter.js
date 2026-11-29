const express = require("express")

const auth = require("../middleware/auth")
const upload = require("../middleware/upload")

const {
    history, restore,
    getMods,
    postMods,
    updateMod,
    deleteMod,
    downloadMod
} = require("../controler/modsControler")

const router = express.Router()

// Защищаем все маршруты

router.use(auth)

router.get("/", getMods)

router.post(
    "/",
    upload.single("file"),
    postMods
)

router.put("/:id", upload.single("file"), updateMod)

router.get("/:id/history", history)
router.post("/:id/history/:backupId/restore", restore)

router.delete("/:id", deleteMod)

router.get("/:id/download", downloadMod)

router.get("/:id/download/chunk/:index", downloadMod)
module.exports = router
import { useState, useRef } from "react"
import { uploadMod } from "../api"

export default function UploadMod({
    token,
    onUpload,
    onUnauthorized
}) {
    const [file, setFile] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")
    const [dragging, setDragging] = useState(false)

    const inputRef = useRef(null)

    function selectFile(selectedFile) {
        setError("")
        setSuccess("")
        setFile(null)

        if (!selectedFile) {
            return
        }

        if (
            !selectedFile.name
                .toLowerCase()
                .endsWith(".jar")
        ) {
            setError("Разрешены только JAR-файлы")
            return
        }

        if (selectedFile.size > 100 * 1024 * 1024) {
            setError("Максимальный размер — 100 МБ")
            return
        }

        setFile(selectedFile)
    }

    function handleDrop(event) {
        event.preventDefault()

        setDragging(false)

        if (!loading) {
            selectFile(event.dataTransfer.files[0])
        }
    }

    async function handleUpload(event) {
        event.preventDefault()

        if (!file || loading) {
            return
        }

        setLoading(true)
        setError("")
        setSuccess("")

        try {
            const mod = await uploadMod(token, file)

            setSuccess(
                `${mod.name} ${mod.version} успешно добавлен`
            )

            setFile(null)

            if (inputRef.current) {
                inputRef.current.value = ""
            }

            await onUpload()

        } catch (error) {
            if (error.status === 401) {
                onUnauthorized()
                return
            }

            setError(error.message)

        } finally {
            setLoading(false)
        }
    }

    return (
        <section className="upload-card">

            <h2>Добавить мод</h2>

            <p className="muted">
                Название, версия и зависимости
                определяются автоматически
            </p>

            <form onSubmit={handleUpload}>

                <label
                    htmlFor="modFile"
                    className={
                        `dropzone ${dragging ? "dragging" : ""}`
                    }

                    onDragOver={(event) => {
                        event.preventDefault()
                        setDragging(true)
                    }}

                    onDragLeave={() =>
                        setDragging(false)
                    }

                    onDrop={handleDrop}
                >
                    <span className="upload-icon">
                        ↑
                    </span>

                    <strong>
                        {file
                            ? file.name
                            : "Выберите или перетащите JAR"}
                    </strong>

                    <small>
                        {file
                            ? `${(file.size / 1024 / 1024)
                                .toFixed(2)} МБ`
                            : "Максимальный размер 100 МБ"}
                    </small>

                </label>

                <input
                    ref={inputRef}
                    id="modFile"
                    type="file"
                    accept=".jar"
                    hidden
                    disabled={loading}
                    onChange={(event) =>
                        selectFile(event.target.files[0])
                    }
                />

                <button disabled={!file || loading}>
                    {loading
                        ? "Загрузка мода..."
                        : "Загрузить мод"}
                </button>

            </form>

            {error && (
                <p className="error status">
                    {error}
                </p>
            )}

            {success && (
                <p className="success status">
                    {success}
                </p>
            )}

        </section>
    )
}
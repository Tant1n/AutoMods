import { useState, useRef } from "react"
import { deleteMod, downloadMod, updateMod, getHistory, restoreVersion } from "../api"

export default function ModCard({
    mod,
    token,
    onDelete,
    onUpdate,
    onUnauthorized
}) {
    const [loading, setLoading] = useState(false)
    const [progress, setProgress] = useState(null)
    const transfer = useRef(null)
    const [confirmDelete, setConfirmDelete] = useState(false)
    const [error, setError] = useState("")

    const fileInput = useRef(null)
    const [success, setSuccess] = useState("")

    const [history, setHistory] = useState(null)
    async function showHistory() {
        setLoading(true); setError("")
        try { setHistory(await getHistory(token,mod._id)) }
        catch(e) { if(e.status===401) onUnauthorized(); else setError(e.message) }
        finally { setLoading(false); setProgress(null); transfer.current = null }
    }
    async function restore(backupId) {
        if (!window.confirm("Восстановить эту версию?")) return
        setLoading(true); setError(""); setSuccess("")
        try { onUpdate(await restoreVersion(token,mod._id,backupId)); setSuccess("Версия восстановлена"); setHistory(null) }
        catch(e) { if(e.status===401) onUnauthorized(); else setError(e.message) }
        finally { setLoading(false); setProgress(null); transfer.current = null }
    }
    async function handleUpdate(event) {
        const file = event.target.files?.[0]
        event.target.value = ""
        if (!file) return
        setError("")
        setSuccess("")
        if (!file.name.toLowerCase().endsWith(".jar") || file.size > 100 * 1024 * 1024) {
            setError("Выберите JAR-файл размером до 100 МБ")
            return
        }
        setLoading(true)
        try {
            transfer.current = new AbortController(); setProgress(0)
            const updated = await updateMod(token, mod._id, file, setProgress, transfer.current.signal)
            onUpdate(updated)
            setHistory(null)
            setSuccess("Мод успешно обновлён")
        } catch (error) {
            if (error.status === 401) return onUnauthorized()
            setError(error.message)
        } finally { setLoading(false); setProgress(null); transfer.current = null }
    }

    async function handleDelete() {
        setLoading(true)
        setError("")

        try {
            await deleteMod(token, mod._id)

            onDelete(mod._id)

        } catch (error) {
            if (error.status === 401) {
                onUnauthorized()
                return
            }

            setError(error.message)

        } finally {
            setLoading(false); setProgress(null); transfer.current = null
            setConfirmDelete(false)
        }
    }

    async function handleDownload() {
        setLoading(true)
        setError("")

        try {
            transfer.current = new AbortController(); setProgress(0)
            await downloadMod(token, mod, setProgress, transfer.current.signal)

        } catch (error) {
            if (error.status === 401) {
                onUnauthorized()
                return
            }

            setError(error.message)

        } finally {
            setLoading(false); setProgress(null); transfer.current = null
        }
    }

    const minecraftVersion = Array.isArray(
        mod.minecraftVersion
    )
        ? mod.minecraftVersion.join(", ")
        : typeof mod.minecraftVersion === "string"
            ? mod.minecraftVersion
            : "Не указана"

    const dependencies = Object.entries(
        mod.dependencies || {}
    )

    return (
        <article className="mod-card">

            <div className="mod-header">

                <div className="mod-icon">
                    ⬡
                </div>

                <div>
                    <h3>{mod.name || "Без названия"}</h3>

                    <p className="muted">
                        Версия: {mod.version || "?"}
                    </p>
                </div>

            </div>

            <p className="description">
                {mod.description || "Описание отсутствует"}
            </p>

            <div className="tags">

                <span className="tag">
                    {mod.loader || "Unknown"}
                </span>

                <span className="tag">
                    MC: {minecraftVersion}
                </span>

                <span className="tag">
                    {((mod.size || 0) / 1024 / 1024)
                        .toFixed(2)} МБ
                </span>

            </div>

            {dependencies.length > 0 && (
                <details className="dependencies">

                    <summary>
                        Зависимости ({dependencies.length})
                    </summary>

                    {dependencies.map(([name, version]) => (
                        <div
                            className="dependency"
                            key={name}
                        >
                            <span>{name}</span>

                            <span>
                                {Array.isArray(version)
                                    ? version.join(", ")
                                    : String(version)}
                            </span>
                        </div>
                    ))}

                </details>
            )}

            <button className="secondary" disabled={loading} onClick={() => history === null ? showHistory() : setHistory(null)}>{history === null ? "История версий" : "Скрыть историю"}</button>
            {history !== null && <div className="dependencies">
                {history.length === 0 && <p>Резервных копий пока нет</p>}
                {history.map(v => <div className="dependency" key={v.backupId}>
                    <span>{v.version} — {v.filename}</span>
                    <button className="secondary" disabled={loading} onClick={() => restore(v.backupId)}>Восстановить</button>
                </div>)}
            </div>}
            {success && <p className="success">{success}</p>}
            <input ref={fileInput} type="file" accept=".jar" hidden onChange={handleUpdate} />

            {progress !== null && <div className="transfer-progress"><progress max="100" value={progress}/><span>{progress}%</span><button type="button" className="secondary" disabled={progress >= 99} onClick={() => transfer.current?.abort()}>Отмена</button></div>}
            {error && (
                <p className="error">
                    {error}
                </p>
            )}

            {confirmDelete ? (

                <div className="delete-confirm">

                    <p>
                        Удалить {mod.name} с сервера?
                    </p>

                    <div className="actions">

                        <button
                            className="secondary"
                            disabled={loading}
                            onClick={() =>
                                setConfirmDelete(false)
                            }
                        >
                            Отмена
                        </button>

                        <button
                            className="danger"
                            disabled={loading}
                            onClick={handleDelete}
                        >
                            {loading
                                ? "Удаление..."
                                : "Подтвердить"}
                        </button>

                    </div>

                </div>

            ) : (

                <div className="actions">

                    <button
                        className="secondary"
                        disabled={loading || !mod.fileId}
                        onClick={handleDownload}
                    >
                        Скачать
                    </button>

                    <button className="secondary" disabled={loading}
                        onClick={() => fileInput.current?.click()}>
                        Обновить мод
                    </button>

                    <button
                        className="danger"
                        disabled={loading}
                        onClick={() =>
                            setConfirmDelete(true)
                        }
                    >
                        Удалить
                    </button>

                </div>

            )}

        </article>
    )
}
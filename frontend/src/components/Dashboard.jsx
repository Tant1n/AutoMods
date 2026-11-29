import {
    useState,
    useEffect,
    useCallback
} from "react"

import { getMods } from "../api"

import UploadMod from "./UploadMod"
import ModCard from "./ModCard"

export default function Dashboard({
    token,
    onLogout
}) {
    const [mods, setMods] = useState([])
    const [search, setSearch] = useState("")
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    const loadMods = useCallback(async () => {
        setLoading(true)
        setError("")

        try {
            const data = await getMods(token)

            setMods(data)

        } catch (error) {
            if (error.status === 401) {
                onLogout()
                return
            }

            setError(error.message)

        } finally {
            setLoading(false)
        }

    }, [token, onLogout])

    useEffect(() => {
        loadMods()
    }, [loadMods])

    function handleDelete(id) {
        setMods((previousMods) =>
            previousMods.filter((mod) =>
                mod._id !== id
            )
        )
    }

    function handleUpdate(updated) {
        setMods(previous => previous.map(mod => mod._id === updated._id ? updated : mod))
    }

    const filteredMods = mods.filter((mod) => {
        const text = [
            mod.name,
            mod.modId,
            mod.version,
            mod.description
        ].join(" ").toLowerCase()

        return text.includes(
            search.toLowerCase().trim()
        )
    })

    const totalSize = mods.reduce((sum, mod) =>
        sum + (mod.size || 0), 0
    )

    return (
        <div className="workspace">
            <aside className="sidebar">
                <a className="brand" href="#overview"><span className="brand-mark">◇</span><span>Auto<b>Mods</b><small>CONTROL PANEL</small></span></a>
                <p className="nav-label">УПРАВЛЕНИЕ</p>
                <nav aria-label="Навигация">
                    <a href="#overview">▦ <span>Обзор</span></a>
                    <a href="#library">▤ <span>Библиотека</span></a>
                    <a href="#upload">＋ <span>Добавить мод</span></a>
                </nav>
                <div className="sidebar-bottom"><p className="muted">Администратор</p><button className="secondary" onClick={onLogout}>Выйти ↗</button></div>
            </aside>
            <main className="container workspace-main">
                <div className="topbar"><span>Рабочее пространство / AutoMods</span><span className="connection"><i className={error ? "offline" : loading ? "pending" : "online"}/>{error ? "Ошибка API" : loading ? "Загрузка" : "API доступен"}</span></div>
                <section className="hero" id="overview">

                    <p className="eyebrow">MINECRAFT / FABRIC</p><h2>Панель управления</h2>

                    <p className="muted">
                        Управление библиотекой Minecraft-модов
                    </p>

                </section>

                <section className="stats">

                    <div className="stat-card">
                        <p>Всего модов</p>
                        <strong>{mods.length}</strong>
                    </div>

                    <div className="stat-card">
                        <p>Размер библиотеки</p>

                        <strong>
                            {(totalSize / 1024 / 1024)
                                .toFixed(2)} МБ
                        </strong>
                    </div>

                    <div className="stat-card">
                        <p>Загрузчик</p>
                        <strong>Fabric</strong>
                    </div>

                </section>

                <div id="upload"><UploadMod
                    token={token}
                    onUpload={loadMods}
                    onUnauthorized={onLogout}
                /></div>

                <section className="library" id="library">

                    <div className="library-header">

                        <h2>Установленные моды</h2>

                        <button
                            className="secondary"
                            onClick={loadMods}
                            disabled={loading}
                        >
                            Обновить
                        </button>

                    </div>

                    <input
                        className="search"
                        type="search"
                        placeholder="Поиск модов..."
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                    />

                    {error && (
                        <p className="error status">
                            {error}
                        </p>
                    )}

                    {loading ? (

                        <p className="empty">
                            Загрузка модов...
                        </p>

                    ) : (

                        <div className="mods-grid">

                            {filteredMods.length === 0 && (
                                <p className="empty">
                                    Моды не найдены
                                </p>
                            )}

                            {filteredMods.map((mod) => (

                                <ModCard
                                    key={mod._id}
                                    mod={mod}
                                    token={token}
                                    onDelete={handleDelete}
                                    onUpdate={handleUpdate}
                                    onUnauthorized={onLogout}
                                />

                            ))}

                        </div>

                    )}

                </section>

                <footer>AutoMods — Minecraft Mod Manager</footer>
            </main>
        </div>
    )
}
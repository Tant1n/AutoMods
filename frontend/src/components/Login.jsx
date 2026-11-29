import { useState } from "react"
import { checkToken } from "../api"

export default function Login({ onLogin }) {
    const [token, setToken] = useState("")
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    async function handleSubmit(event) {
        event.preventDefault()

        if (!token.trim()) {
            setError("Введите токен")
            return
        }

        setLoading(true)
        setError("")

        try {
            await checkToken(token.trim())

            onLogin(token.trim())

        } catch (error) {
            setError(error.message)

        } finally {
            setLoading(false)
        }
    }

    return (
        <main className="login-page">

            <div className="login-card">

                <div className="login-icon">
                    ⬡
                </div>

                <h1 className="logo">
                    Auto<span>Mods</span>
                </h1>

                <p className="muted">
                    Закрытая библиотека Minecraft-модов
                </p>

                <form
                    className="login-form"
                    onSubmit={handleSubmit}
                >
                    <h2>Авторизация</h2>

                    <label htmlFor="token">
                        Токен доступа
                    </label>

                    <input
                        id="token"
                        type="password"
                        placeholder="Введите токен"
                        value={token}
                        onChange={(event) =>
                            setToken(event.target.value)
                        }
                        autoComplete="off"
                        required
                    />

                    {error && (
                        <p className="error">
                            {error}
                        </p>
                    )}

                    <button disabled={loading}>
                        {loading
                            ? "Проверка..."
                            : "Войти"}
                    </button>

                </form>

                <p className="login-footer">
                    AutoMods Management System
                </p>

            </div>

        </main>
    )
}
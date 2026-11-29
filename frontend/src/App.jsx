import {
    useState,
    useEffect,
    useCallback
} from "react"

import Login from "./components/Login"
import Dashboard from "./components/Dashboard"

import { checkToken } from "./api"

import "./App.css"

export default function App() {
    const [token, setToken] = useState(
        () => sessionStorage.getItem("token") || ""
    )

    const [authorized, setAuthorized] = useState(false)
    const [checking, setChecking] = useState(true)

    useEffect(() => {
        let cancelled = false

        async function verifyToken() {
            const savedToken =
                sessionStorage.getItem("token")

            if (!savedToken) {
                setChecking(false)
                return
            }

            try {
                await checkToken(savedToken)

                if (!cancelled) {
                    setToken(savedToken)
                    setAuthorized(true)
                }

            } catch {
                if (!cancelled) {
                    sessionStorage.removeItem("token")

                    setToken("")
                    setAuthorized(false)
                }

            } finally {
                if (!cancelled) {
                    setChecking(false)
                }
            }
        }

        verifyToken()

        return () => {
            cancelled = true
        }

    }, [])

    function handleLogin(newToken) {
        sessionStorage.setItem("token", newToken)

        setToken(newToken)
        setAuthorized(true)
    }

    const handleLogout = useCallback(() => {
        sessionStorage.removeItem("token")

        setToken("")
        setAuthorized(false)
    }, [])

    if (checking) {
        return (
            <div className="loading-page">
                <div className="spinner"></div>
                <p>Проверка авторизации...</p>
            </div>
        )
    }

    if (!authorized) {
        return (
            <Login onLogin={handleLogin} />
        )
    }

    return (
        <Dashboard
            token={token}
            onLogout={handleLogout}
        />
    )
}
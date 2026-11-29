const API_URL = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "")

export async function apiFetch(
    endpoint,
    token,
    options = {}
) {
    const headers = new Headers(options.headers)

    headers.set(
        "Authorization",
        `Bearer ${token}`
    )

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            headers
        }
    )

    if (!response.ok) {
        const data = await response.json()
            .catch(() => ({}))

        const error = new Error(
            data.message || "Ошибка сервера"
        )

        error.status = response.status

        throw error
    }

    return response
}

export async function checkToken(token) {
    await apiFetch("/auth", token, {
        method: "POST"
    })
}

export async function getMods(token) {
    const response = await apiFetch(
        "/getMods",
        token
    )

    return response.json()
}

export async function uploadMod(token, file) {
    const formData = new FormData()

    formData.append("file", file)

    const response = await apiFetch(
        "/getMods",
        token,
        {
            method: "POST",
            body: formData
        }
    )

    return response.json()
}

export async function deleteMod(token, id) {
    const response = await apiFetch(
        `/getMods/${id}`,
        token,
        {
            method: "DELETE"
        }
    )

    return response.json()
}

export async function downloadMod(token, mod) {
    const response = await apiFetch(
        `/getMods/${mod._id}/download`,
        token
    )

    const blob = await response.blob()

    const url = URL.createObjectURL(blob)

    const link = document.createElement("a")

    link.href = url

    link.download = mod.filename
        || `${mod.modId || "mod"}.jar`

    document.body.appendChild(link)

    link.click()
    link.remove()

    setTimeout(() => {
        URL.revokeObjectURL(url)
    }, 1000)
}

export async function updateMod(token, id, file) {
    const body = new FormData()
    body.append("file", file)
    const response = await apiFetch(`/getMods/${id}`, token, { method: "PUT", body })
    return response.json()
}

export async function getHistory(token,id) { return (await apiFetch(`/getMods/${id}/history`,token)).json() }
export async function restoreVersion(token,id,backupId) { return (await apiFetch(`/getMods/${id}/history/${backupId}/restore`,token,{method:"POST"})).json() }

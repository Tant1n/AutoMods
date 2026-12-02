const BASE = (import.meta.env.VITE_API_URL || 'https://sync.valeverse.fun').replace(/\/+$/, '')

export async function discordRequest(path, options = {}) {
    const token = sessionStorage.getItem('token')

    if (!token) {
        throw new Error('Требуется авторизация')
    }

    const url = new URL(
        BASE + '/admin/discord' + path,
        window.location.origin
    )

    if (url.searchParams.get('after') === '') {
        url.searchParams.delete('after')
    }

    const headers = new Headers(options.headers)
    headers.set('Authorization', 'Bearer ' + token)

    if (options.body != null) {
        headers.set('Content-Type', 'application/json')
    }

    const timeout = AbortSignal.timeout(20000)

    const response = await fetch(url, {
        ...options,
        headers,
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        signal: options.signal
            ? AbortSignal.any([options.signal, timeout])
            : timeout
    })

    const type = response.headers.get('content-type') || ''

    if (!type.includes('application/json')) {
        throw new Error('Discord Control недоступен')
    }

    const data = await response.json()

    if (!response.ok) {
        throw new Error(data.message || 'Discord API: HTTP ' + response.status)
    }

    return data
}

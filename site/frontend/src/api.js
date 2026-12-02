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

export async function uploadMod(token,file,progress=()=>{},signal,targetId=null) {
    const json = {'Content-Type':'application/json'}
    const session = await (await apiFetch('/upload/init',token,{method:'POST',headers:json,body:JSON.stringify({filename:file.name,size:file.size,targetId}),signal})).json()
    try {
        for(let start=0,i=0;start<file.size;start+=session.chunkSize,i++) {
            await apiFetch(`/upload/${session.id}/chunk/${i}`,token,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body:file.slice(start,start+session.chunkSize),signal})
            progress(Math.min(99,Math.round((start+session.chunkSize)/file.size*100)))
        }
        const result=await (await apiFetch(`/upload/${session.id}/complete`,token,{method:'POST'})).json()
        progress(100);return result
    } catch(e) {await apiFetch(`/upload/${session.id}`,token,{method:'DELETE'}).catch(()=>{});throw e}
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

export async function downloadMod(token, mod, progress=()=>{}, signal) {
    const parts=[]
    for(let i=0;i<Math.ceil(mod.size/2097152);i++) {
        const response=await apiFetch(`/getMods/${mod._id}/download/chunk/${i}?hash=${mod.hash}`,token,{signal})
        parts.push(await response.arrayBuffer());progress(Math.min(99,Math.round((i+1)*2097152/mod.size*100)))
    }
    const blob=new Blob(parts)
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
    if(digest!==mod.hash || blob.size!==mod.size)throw new Error('Ошибка SHA-256')
    progress(100)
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

export async function updateMod(token,id,file,progress,signal) {return uploadMod(token,file,progress,signal,id)}

export async function getHistory(token,id) { return (await apiFetch(`/getMods/${id}/history`,token)).json() }
export async function restoreVersion(token,id,backupId) { return (await apiFetch(`/getMods/${id}/history/${backupId}/restore`,token,{method:"POST"})).json() }

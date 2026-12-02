import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
    plugins: [react()],
    server: {
        host: "127.0.0.1",
        port: 5173,
        strictPort: true,
        proxy: {
            "/api": {
                target: "https://sync.valeverse.fun",
                changeOrigin: true,
                secure: true,
                rewrite: path => path.slice(4)
            }
        }
    }
})

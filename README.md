# AutoMods

Local: copy backend/.env.example to backend/.env (or keep existing configuration), generate two different tokens, run npm ci and npm start in backend; npm ci and npm run dev in frontend. Keep existing mods and backups directories and MongoDB data. Do not copy .env.example over .env.

Production: deploy backend as a single Node.js process on a persistent disk, with MongoDB and HTTPS reverse proxy. Set FRONTEND_ORIGINS to exact Vercel site origin, plus localhost if needed. Preserve backend/mods and backend/backups across deployments. Set VITE_API_URL to HTTPS backend origin in Vercel, root directory frontend, Vite preset, npm run build, dist output. Redeploy after changing environment variables. Do not expose MongoDB publicly. Do not put tokens in VITE variables. Rotate previously shared tokens.

Client: GET /client/manifest and GET /client/download/:id with Authorization: Bearer CLIENT_TOKEN. Verify SHA-256 after downloading; refetch manifest if mismatched. Admin history: GET /getMods/:id/history; POST /getMods/:id/history/:backupId/restore. Restore creates a backup of current version. History only for existing mod IDs. Back up database and files before deployment. No automatic migration or data transfer included.

Limitations: single process only; filesystem and database are not one transaction; backups need retention policy; client token is extractable; no server/client filtering or multi-build support. Test upload, download, update, rollback and auth before public launch.

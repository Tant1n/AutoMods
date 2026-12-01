const fs = require('node:fs/promises')
const {createReadStream, createWriteStream} = require('node:fs')
const {createHash, randomUUID} = require('node:crypto')
const {Transform} = require('node:stream')
const {pipeline} = require('node:stream/promises')
const path = require('node:path')
const root = () => !process.env.VERCEL && process.env.MOD_STORAGE_DIR
const valid = m => /^[a-f0-9]{64}$/.test(m.hash || '') && Number.isSafeInteger(m.size) && m.size > 0 && m.size <= 100*1024*1024
const location = m => path.join(root(), `${m.hash}.jar`)
async function lookup(m) {
 if (!root() || !valid(m)) return null
 try { const s = await fs.lstat(location(m)); return s.isFile() && s.size === m.size ? location(m) : null } catch { return null }
}
let queue = Promise.resolve()
async function store(m, source) {
 if (!root() || !valid(m)) return null
 const job = queue.then(async () => {
  if (await lookup(m)) return location(m)
  await fs.mkdir(root(), {recursive:true, mode:0o750})
  const stat = await fs.statfs(root())
  if (stat.bavail * stat.bsize < m.size + 2*1024**3) return null
  let used = 0
  for (const name of await fs.readdir(root())) {
   if (/^[a-f0-9]{64}\.jar$/.test(name)) used += (await fs.stat(path.join(root(),name))).size
  }
  if (used + m.size > 5*1024**3) return null
  const temp = path.join(root(), `.part-${randomUUID()}`)
  const digest = createHash('sha256'); let size = 0
  try {
   await pipeline(source(), new Transform({transform(chunk, enc, cb) {
    size += chunk.length; if (size > m.size) return cb(new Error('Invalid size'))
    digest.update(chunk); cb(null,chunk)
   }}), createWriteStream(temp,{flags:'wx',mode:0o640}))
   if (size !== m.size || digest.digest('hex') !== m.hash) throw new Error('Invalid SHA-256 or size')
   await fs.rename(temp,location(m)); return location(m)
  } finally { await fs.unlink(temp).catch(()=>{}) }
 })
 queue = job.catch(()=>{})
 try { return await job } catch(e) { console.warn('Local storage:', e.code || e.message); return null }
}
module.exports = {lookup,store,createReadStream}

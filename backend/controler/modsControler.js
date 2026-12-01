const local = require('../utils/localStorage')
const Mods = require('../models/Mods')
const mongoose = require('mongoose')
const readMod = require('../utils/readMod')
const {createHash} = require('crypto')
const {Readable} = require('stream')
const {pipeline} = require('stream/promises')
const CHUNK = 2*1024*1024, MAX = 100*1024*1024
const db = () => mongoose.connection.db
const bucket = () => new mongoose.mongo.GridFSBucket(db(), {bucketName:'jars'})
const sessions = () => db().collection('uploadSessions')
const parts = () => db().collection('uploadParts')
const oid = s => {if (!/^[a-f0-9]{24}$/i.test(String(s))) throw fail(400,'Некорректный ID'); return new mongoose.Types.ObjectId(s)}
function fail(status,message){return Object.assign(new Error(message),{status})}
const hash = b => createHash('sha256').update(b).digest('hex')
const wrap = fn => async(req,res,next)=>{try{await fn(req,res)}catch(e){if(e.code===11000)e=fail(409,'Конфликт мода или загрузки'); if(res.headersSent || res.destroyed)return next(e); if(e.status)res.status(e.status).json({message:e.message});else next(e)}}
async function find(id){const m=await Mods.findById(oid(id)).lean();if(!m)throw fail(404,'Мод не найден');return m}
const snapshot = m => Object.fromEntries(['modId','name','version','description','minecraftVersion','dependencies','loader','filename','storedFilename','hash','size','fileId'].map(k=>[k,m[k]]))
async function indexes() {
    await Promise.all([
        sessions().createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0 }
        ),

        parts().createIndex(
            { expiresAt: 1 },
            { expireAfterSeconds: 0 }
        ),

        parts().createIndex(
            { uploadId: 1, index: 1 }
        ),

        Mods.collection.createIndex(
            { modId: 1 },
            { unique: true }
        ),

        Mods.collection.createIndex(
            { filename: 1 },
            {
                unique: true,
                collation: {
                    locale: 'en',
                    strength: 2
                }
            }
        )
    ])
}
async function save(buffer,filename,target){
 let info;try{info=readMod(buffer)}catch(e){throw fail(400,e.message)}
 const digest=hash(buffer), old=target?await find(target):null
 if(old && old.modId!==info.modId)throw fail(409,'modId не совпадает')
 if(old?.fileId && old.hash===digest && old.filename===filename){await local.store(old,()=>Readable.from([buffer]));return old}
 const stream=bucket().openUploadStream(filename); await pipeline(Readable.from([buffer]),stream)
 const data={...info,filename,storedFilename:filename,hash:digest,size:buffer.length,fileId:stream.id}
 await local.store(data,()=>Readable.from([buffer]))
 // Не удаляем новый файл при неопределённом результате записи БД.
 if(!old){const id=new mongoose.Types.ObjectId();return Mods.create({...data,_id:id,url:`/getMods/${id}/download`})}
 const update={$set:data};if(old.fileId)update.$push={versions:{...snapshot(old),backupId:new mongoose.Types.ObjectId(),date:new Date()}}
 const result=await Mods.findOneAndUpdate({_id:old._id,revision:old.revision??{$exists:false}}, {...update,$inc:{revision:1}},{new:true});if(!result)throw fail(409,'Мод изменился, повторите операцию');return result
}
const init=wrap(async(req,res)=>{await indexes();const {filename,size,targetId}=req.body||{};if(typeof filename!=='string'||filename.length>240||! /^[a-zA-Z0-9_.+()-]+\.jar$/i.test(filename)||!Number.isSafeInteger(size)||size<1||size>MAX)throw fail(400,'Некорректный файл');if(targetId)await find(targetId);const expiresAt=new Date(Date.now()+3600000);const result=await sessions().insertOne({filename,size,targetId:targetId||null,expiresAt,state:'open'});res.json({id:String(result.insertedId),chunkSize:CHUNK})})
async function session(id){const s=await sessions().findOne({_id:oid(id),expiresAt:{$gt:new Date()}});if(!s)throw fail(404,'Загрузка истекла');return s}
const chunk=wrap(async(req,res)=>{const s=await session(req.params.id),i=Number(req.params.index);if(s.state!=='open')throw fail(409,'Загрузка закрыта');if(!Number.isInteger(i)||i<0||i>=Math.ceil(s.size/CHUNK)||!Buffer.isBuffer(req.body)||req.body.length!==Math.min(CHUNK,s.size-i*CHUNK))throw fail(400,'Некорректная часть');await parts().replaceOne({_id:`${s._id}:${i}`},{_id:`${s._id}:${i}`,uploadId:s._id,index:i,data:req.body,expiresAt:s.expiresAt},{upsert:true});res.json({ok:true})})
const complete=wrap(async(req,res)=>{const s=await session(req.params.id);if(s.state==='done')return res.json(await find(s.resultId));const lock=await sessions().updateOne({_id:s._id,state:'open'},{$set:{state:'processing'}});if(!lock.modifiedCount)throw fail(409,'Загрузка обрабатывается');try{const buffers=[];let i=0;for await(const p of parts().find({uploadId:s._id}).sort({index:1})){if(p.index!==i++)throw fail(400,'Не хватает частей');buffers.push(Buffer.from(p.data.buffer))}const buffer=Buffer.concat(buffers);if(buffer.length!==s.size||i!==Math.ceil(s.size/CHUNK))throw fail(400,'Не хватает частей');const m=await save(buffer,s.filename,s.targetId);await sessions().updateOne({_id:s._id},{$set:{state:'done',resultId:m._id}});await parts().deleteMany({uploadId:s._id});res.json(m)}catch(e){await sessions().updateOne({_id:s._id,state:'processing'},{$set:{state:'open'}});throw e}})
const cancel=wrap(async(req,res)=>{const id=oid(req.params.id);const r=await sessions().deleteOne({_id:id,state:'open'});if(!r.deletedCount)throw fail(409,'Загрузка уже завершена или обрабатывается');await parts().deleteMany({uploadId:id});res.json({ok:true})})
const getMods=wrap(async(req,res)=>{const q={};for(const k of ['name','version','loader','modId','filename','hash'])if(typeof req.query[k]==='string')q[k]=req.query[k];res.json(await Mods.find(q).select('-versions').sort({createdAt:-1}).lean())})
const direct=wrap(async(req,res)=>{if(!req.file)throw fail(400,'Выберите JAR');const fs=require('fs/promises');try{await indexes();res.json(await save(await fs.readFile(req.file.path),req.file.originalname,req.params.id))}finally{await fs.unlink(req.file.path).catch(()=>{})}})
const history=wrap(async(req,res)=>{const m=await find(req.params.id);res.json((m.versions||[]).map(({backupId,version,filename,hash,date})=>({backupId,version,filename,hash,date})).reverse())})
const restore=wrap(async(req,res)=>{const m=await find(req.params.id),v=(m.versions||[]).find(v=>String(v.backupId)===req.params.backupId);if(!v)throw fail(404,'Копия не найдена');const buffers=[];for await(const b of bucket().openDownloadStream(v.fileId))buffers.push(b);if(hash(Buffer.concat(buffers))!==v.hash)throw fail(409,'Ошибка SHA-256');await local.store(v,()=>Readable.from(buffers));const update={$set:snapshot(v),$inc:{revision:1},$push:{versions:{...snapshot(m),backupId:new mongoose.Types.ObjectId(),date:new Date()}}};const r=await Mods.findOneAndUpdate({_id:m._id,revision:m.revision??{$exists:false}},update,{new:true});if(!r)throw fail(409,'Мод изменился');res.json(r)})
const deleteMod=wrap(async(req,res)=>{const m=await find(req.params.id);const r=await Mods.deleteOne({_id:m._id,revision:m.revision??{$exists:false}});if(!r.deletedCount)throw fail(409,'Мод изменился');const ids=new Set([m.fileId,...(m.versions||[]).map(v=>v.fileId)].filter(Boolean).map(String));for(const id of ids)await bucket().delete(oid(id)).catch(e=>console.error('GridFS cleanup',id,e.message));res.json({message:'Мод удалён'})})
const downloadMod=wrap(async(req,res)=>{
 const m=await find(req.params.id);if(!m.fileId)throw fail(404,'Загрузите JAR повторно');if(req.query.hash&&req.query.hash!==m.hash)throw fail(409,'Версия изменилась');
 let start=0,end=m.size;const chunked=req.params.index!==undefined;
 if(chunked){const i=Number(req.params.index);if(!Number.isInteger(i)||i<0||i>=Math.ceil(m.size/CHUNK))throw fail(416,'Некорректная часть');start=i*CHUNK;end=Math.min(start+CHUNK,m.size)}
 else if((process.env.VERCEL || !process.env.MOD_STORAGE_DIR) && m.size>4*1024*1024)throw fail(413,'Используйте скачивание по частям');
 const file=await local.lookup(m) || await local.store(m,()=>bucket().openDownloadStream(m.fileId));
 res.set('Cache-Control','no-store').attachment(m.filename);
 if(file && !chunked && process.env.NGINX_ACCEL==='1') {res.set('X-Accel-Redirect',`/_protected_mods/${m.hash}.jar`);return res.end()}
 if(file){res.set('Content-Length',String(end-start));return pipeline(local.createReadStream(file,{start,end:end-1}),res)}
 if(!process.env.VERCEL && process.env.MOD_STORAGE_DIR){res.set('Content-Length',String(end-start));return pipeline(bucket().openDownloadStream(m.fileId,{start,end}),res)}
 const buffers=[];for await(const b of bucket().openDownloadStream(m.fileId,{start,end}))buffers.push(b);const data=Buffer.concat(buffers);if(data.length!==end-start)throw fail(500,'Неполный файл');res.send(data)
})
module.exports={init,chunk,complete,cancel,getMods,postMods:direct,updateMod:direct,history,restore,deleteMod,downloadMod,CHUNK}

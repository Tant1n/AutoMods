require('dotenv').config()
const mongoose = require('mongoose')
const connect = require('../config/db')
const Mods = require('../models/Mods')
const local = require('../utils/localStorage')
async function main(){
 if(!process.env.MOD_STORAGE_DIR || process.env.VERCEL) throw new Error('Set MOD_STORAGE_DIR on VPS')
 await connect();const bucket=new mongoose.mongo.GridFSBucket(mongoose.connection.db,{bucketName:'jars'});let ok=0,skip=0
 for await(const mod of Mods.find().lean().cursor()){
  if(mod.fileId && await local.store(mod,()=>bucket.openDownloadStream(mod.fileId)))ok++;else skip++
 }
 console.log({cached:ok,skipped:skip});if(skip)process.exitCode=1
}
main().catch(e=>{console.error(e.name,e.code||'');process.exitCode=1}).finally(()=>mongoose.disconnect())

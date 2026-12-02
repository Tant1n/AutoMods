const {openDb}=require('../db');
const defaults=Object.freeze({min:15,max:25,cooldown:60,voice:5,daily:100});
function table(db){db.exec('CREATE TABLE IF NOT EXISTS control_xp (id INTEGER PRIMARY KEY CHECK(id=1), settings TEXT NOT NULL)');}
function getSettings(db=openDb()){table(db);const row=db.prepare('SELECT settings FROM control_xp WHERE id=1').get();return row?JSON.parse(row.settings):{...defaults};}
function saveSettings(value){
 if(!value||Object.keys(defaults).some(k=>!Number.isSafeInteger(value[k])||value[k]<1||value[k]>(k==='cooldown'?86400:10000))||value.min>value.max)throw new Error('Invalid XP settings');
 const clean=Object.fromEntries(Object.keys(defaults).map(k=>[k,value[k]]));const db=openDb();table(db);db.prepare('INSERT INTO control_xp VALUES (1,?) ON CONFLICT(id) DO UPDATE SET settings=excluded.settings').run(JSON.stringify(clean));return clean;
}
module.exports={getSettings,saveSettings};

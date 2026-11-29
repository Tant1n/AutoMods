const express=require('express')
const c=require('../controler/modsControler')
const router=express.Router()
router.post('/init',c.init)
router.put('/:id/chunk/:index',express.raw({type:'application/octet-stream',limit:'2mb'}),c.chunk)
router.post('/:id/complete',c.complete)
router.delete('/:id',c.cancel)
module.exports=router

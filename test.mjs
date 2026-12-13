import {check} from './cli.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync,spawnSync} from 'node:child_process'
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'budget-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 fs.mkdirSync(path.join(root,'public'))
 fs.writeFileSync(path.join(root,'public/a.webp'),'RIFFxxxxWEBP')
 return root
}
test('bytes',t=>assert.equal(check(fixture(t),false,10,['webp'])[0].reason,'size'))
test('format',t=>assert.equal(check(fixture(t),false,100,['avif'])[0].reason,'format'))
test('inclusive limit and validated formats',t=>{
 const root=fixture(t)
 assert.deepEqual(check(root,false,12,[' WEBP ']),[])
 for(const value of [0,1.5,Infinity,100000001])assert.throws(()=>check(root,false,value,['webp']))
 for(const list of [[],[''],['web'],['webp','']])assert.throws(()=>check(root,false,12,list))
})
test('AVIF compatible brand must be aligned and inside ftyp',t=>{
 const root=fixture(t)
 const file=path.join(root,'public/card.avif')
 for(const [brand,expected] of [['avif',0],['avis',0],['mif1',1]]){
  fs.writeFileSync(file,'\0\0\0\x14ftypmif1avif'+brand+'avif')
  assert.equal(check(root,false,100,['webp','avif']).length,expected)
 }
})
test('nested mixed case JPEG and renamed PNG',t=>{
 const root=fixture(t)
 fs.mkdirSync(path.join(root,'assets','a b'),{recursive:true})
 const file=path.join(root,'assets/a b/HERO.JPEG')
 fs.writeFileSync(file,Buffer.from([255,216,255]))
 assert.deepEqual(check(root,false,100,['jpeg','webp']),[])
 fs.writeFileSync(file,Buffer.from('89504e470d0a1a0a','hex'))
 const [issue]=check(root,false,100,['png','webp'])
 assert.equal(issue.observed,'png')
 assert.equal(issue.extension,'jpg')
})
test('CLI reports violations and bad configuration separately',t=>{
 const cwd=fixture(t)
 const run=(...args)=>spawnSync(process.execPath,[path.resolve('cli.ts'),...args],{cwd,encoding:'utf8'})
 assert.equal(run().status,0)
 const result=run('--bytes','11')
 assert.equal(result.status,1)
 assert.equal(JSON.parse(result.stdout)[0].limit,11)
 assert.equal(run('--allow','wepb').status,2)
})
test('staged differs from working copy',t=>{
 const root=fixture(t)
 execFileSync('git',['-C',root,'init','-q'])
 execFileSync('git',['-C',root,'add','public'])
 fs.writeFileSync(path.join(root,'public/a.webp'),'not webp')
 assert.equal(check(root,false,100,['webp']).length,1)
 assert.equal(check(root,true,100,['webp']).length,0)
})

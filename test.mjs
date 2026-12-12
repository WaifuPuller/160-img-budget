import {check} from './cli.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'budget-'))
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
 fs.mkdirSync(path.join(root,'public'))
 fs.writeFileSync(path.join(root,'public/a.webp'),'RIFFxxxxWEBP')
 return root
}
test('bytes',t=>assert.equal(check(fixture(t),false,10,['webp'])[0].reason,'size'))
test('format',t=>assert.equal(check(fixture(t),false,100,['avif'])[0].reason,'format'))
test('staged differs from working copy',t=>{
 const root=fixture(t)
 execFileSync('git',['-C',root,'init','-q'])
 execFileSync('git',['-C',root,'add','public'])
 fs.writeFileSync(path.join(root,'public/a.webp'),'not webp')
 assert.equal(check(root,false,100,['webp']).length,1)
 assert.equal(check(root,true,100,['webp']).length,0)
})

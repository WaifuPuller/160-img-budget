import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'

function format(buf:Buffer){
  const str=buf.toString('latin1',0,32)
  if(str.startsWith('RIFF')&&str.slice(8,12)==='WEBP')return 'webp'
  if(str.slice(4,8)==='ftyp'&&/avif|avis/.test(str.slice(8)))return 'avif'
  if(str.startsWith('\x89PNG\r\n\x1a\n'))return 'png'
  if(str.startsWith('\xff\xd8\xff'))return 'jpg'
  if(str.startsWith('GIF8'))return 'gif'
  return 'unknown'
}

export function check(root:string,staged:boolean,limit:number,allow:string[]){
  const git=(...args:string[])=>execFileSync('git',['-C',root,...args],{maxBuffer:128*1024*1024})
  const files:string[]=[]
  if(staged){
    if(git('rev-parse','--show-prefix').toString().trim())throw Error('Run from repository root')
    files.push(...git('diff','--cached','--name-only','--diff-filter=ACMR','-z','--','public','assets').toString().split('\0'))
  }else{
    function walk(dir:string){
      const full=path.join(root,dir)
      if(!fs.existsSync(full)||!fs.lstatSync(full).isDirectory())return
      for(const e of fs.readdirSync(full,{withFileTypes:true})){
        if(e.isDirectory())walk(dir+'/'+e.name)
        if(e.isFile())files.push(dir+'/'+e.name)
      }
    }
    walk('public');walk('assets')
  }
  const issues=[]
  for(const name of files){
    if(!/\.(jpg|jpeg|webp|avif|gif|png)$/i.test(name))continue
    const bytes=staged?Number(git('cat-file','-s',':'+name)):fs.statSync(path.join(root,name)).size
    if(bytes>limit){issues.push({name,bytes,reason:'size'});continue}
    const data=staged?git('cat-file','blob',':'+name):fs.readFileSync(path.join(root,name))
    const observed=format(data)
    const extension=path.extname(name).slice(1).toLowerCase().replace(/^jpeg$/,'jpg')
    if(observed!==extension||!allow.includes(observed))issues.push({name,bytes,observed,reason:'format'})
  }
  return issues
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{
    const {values}=parseArgs({options:{staged:{type:'boolean'},bytes:{type:'string',default:'250000'},allow:{type:'string',default:'webp,avif'}}})
    const limit=Number(values.bytes)
    if(!Number.isInteger(limit)||limit<=0||limit>100000000)throw Error('Choose 1–100000000 bytes')
    const issues=check('.',!!values.staged,limit,values.allow!.split(','))
    console.log(JSON.stringify(issues,null,2))
    if(issues.length)process.exitCode=1
  }catch(e){console.error((e as Error).message);process.exitCode=2}
}

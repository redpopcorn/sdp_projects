const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {randomBytes} = require('node:crypto')
const {Client} = require('pg')
const root = path.resolve(__dirname, '..', 'pgdata')
const bin = process.env.KIET_PG_BIN || (process.platform==='win32' ? 'C:/Program Files/PostgreSQL/18/bin' : '')
const port = 55438
const run = (cmd,args)=>execFileSync(path.join(bin,cmd+(process.platform==='win32'?'.exe':'')),args,{windowsHide:true,stdio:'ignore',encoding:'utf8',timeout:90000})
function start(){
  const dir=path.join(root,'cluster')
  try{run('pg_ctl',['status','-D',dir]);return}catch{}
  run('pg_ctl',['start','-w','-D',dir,'-l',path.join(root,'server.log')])
}
async function setup(){
  fs.mkdirSync(root,{recursive:true,mode:0o700})
  const dir=path.join(root,'cluster')
  const env=path.join(__dirname,'.env')
  if(fs.existsSync(env)&&/^KIET_DATABASE_URL=.+/m.test(fs.readFileSync(env,'utf8')))throw Error('A mentor database is already configured.')
  const pw=path.join(root,'admin-password')
  if(!fs.existsSync(pw))fs.writeFileSync(pw,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'})
  if(!fs.existsSync(path.join(dir,'PG_VERSION'))){
    run('initdb',['-D',dir,'-U','mentor_admin','--encoding=UTF8','--locale=C','--auth=scram-sha-256','--pwfile='+pw])
    fs.appendFileSync(path.join(dir,'postgresql.conf'),"\nlisten_addresses='127.0.0.1'\nport=55438\n")
  }
  start()
  const admin=new Client({host:'127.0.0.1',port,database:'postgres',user:'mentor_admin',password:fs.readFileSync(pw,'utf8')})
  await admin.connect()
  try{
    const password=randomBytes(32).toString('hex')
    if(!(await admin.query("SELECT 1 FROM pg_roles WHERE rolname='mentor_app'")).rowCount)
      await admin.query('CREATE ROLE mentor_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE')
    await admin.query("ALTER ROLE mentor_app PASSWORD '"+password+"'")
    if(!(await admin.query("SELECT 1 FROM pg_database WHERE datname='mentor_chats'")).rowCount)
      await admin.query('CREATE DATABASE mentor_chats OWNER mentor_app')
    fs.appendFileSync(env,'\nKIET_LOCAL_PG=1\nKIET_DATABASE_URL=postgresql://mentor_app:'+password+'@127.0.0.1:'+port+'/mentor_chats\n',{mode:0o600})
    console.log('Created local mentor_chats database.')
  }finally{await admin.end()}
}
if(require.main===module)setup().catch(e=>{console.error(e.code,e.stderr||e.message);process.exitCode=1})
module.exports=start

const fs=require('node:fs')
const {randomBytes,createHash}=require('node:crypto')
const {Pool}=require('pg')
const schema=fs.readFileSync(__dirname+'/history.sql','utf8')

function history(connectionString){
  const pool=new Pool({connectionString,max:5,connectionTimeoutMillis:4000})
  pool.on('error',()=>console.warn('PostgreSQL connection interrupted'))
  let ready
  async function handle(req,res,json){
    if(req.headers['x-kiet-history']!=='1'||(req.method!=='GET'&&req.headers.origin!=='http://127.0.0.1:8765')){
      res.writeHead(403);return res.end()
    }
    res.setHeader('Cache-Control','no-store')
    let token=req.headers.cookie?.match(/(?:^|;\s*)kietSession=([0-9a-f]{64})(?:;|$)/)?.[1]
    if(!token){
      if(req.method!=='GET'){res.writeHead(401);return res.end()}
      token=randomBytes(32).toString('hex')
      res.setHeader('Set-Cookie','kietSession='+token+'; HttpOnly; SameSite=Strict; Path=/history; Max-Age=31536000')
    }
    const owner=createHash('sha256').update(token).digest('hex')
    try{
      if(!ready)ready=pool.query(schema).catch(e=>{ready=null;throw e})
      await ready
      if(req.method==='GET'){
        const {rows}=await pool.query(
          "SELECT c.id,c.scope,jsonb_agg(t.metadata || jsonb_build_object('question',t.question,'answer',t.answer) ORDER BY t.position) AS turns "+
          'FROM mentor_chats c JOIN mentor_turns t ON t.owner_hash=c.owner_hash AND t.chat_id=c.id '+
          'WHERE c.owner_hash=$1 GROUP BY c.owner_hash,c.id ORDER BY c.updated_at DESC',[owner])
        return json(rows)
      }
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>300000){res.writeHead(413);return res.end()}}
      const {id,all,scope,position,turn}=JSON.parse(raw)
      if(req.method==='DELETE'&&all===true){
        await pool.query('DELETE FROM mentor_chats WHERE owner_hash=$1',[owner])
        return json({ok:true})
      }
      if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id)){res.writeHead(400);return res.end()}
      if(req.method==='DELETE'){
        await pool.query('DELETE FROM mentor_chats WHERE owner_hash=$1 AND id=$2',[owner,id])
        return json({ok:true})
      }
      if(!['ord0','ord1','all'].includes(scope)){res.writeHead(400);return res.end()}
      if(req.method==='PATCH'){
        await pool.query('UPDATE mentor_chats SET scope=$3 WHERE owner_hash=$1 AND id=$2',[owner,id,scope])
        return json({ok:true})
      }
      if(req.method!=='PUT'||!Number.isSafeInteger(position)||position<0||!turn||
         typeof turn.question!=='string'||turn.question.length>350||typeof turn.answer!=='string'||!Array.isArray(turn.hits)){
        res.writeHead(400);return res.end()
      }
      const {question,answer,...meta}=turn
      await pool.query(
        'WITH chat AS (INSERT INTO mentor_chats(owner_hash,id,scope) VALUES($1,$2,$3) '+
        'ON CONFLICT(owner_hash,id) DO UPDATE SET scope=EXCLUDED.scope,updated_at=now() RETURNING owner_hash,id) '+
        'INSERT INTO mentor_turns(owner_hash,chat_id,position,question,answer,metadata) '+
        'SELECT owner_hash,id,$4,$5,$6,$7 FROM chat ON CONFLICT(owner_hash,chat_id,position) '+
        'DO UPDATE SET answer=EXCLUDED.answer,metadata=EXCLUDED.metadata WHERE mentor_turns.question=EXCLUDED.question RETURNING position',
        [owner,id,scope,position,question,answer,meta]).then(r=>{if(!r.rowCount)throw Error('Concurrent edit')})
      return json({ok:true})
    }catch(e){res.writeHead(503);res.end('{"error":"History unavailable"}')}
  }
  return handle
}
module.exports=history

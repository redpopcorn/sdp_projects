const test=require('node:test')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const origin='http://127.0.0.1:8765'

test('Postgres history separates profiles, updates in place and cascades deletion',async()=>{
  assert.equal((await (await fetch(origin+'/config')).json()).postgres,true)
  async function browser(){
    let cookie=''
    return async function request(method='GET',body){
      const res=await fetch(origin+'/history',{method,headers:{Origin:origin,'X-KIET-History':'1',Cookie:cookie,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})
      assert.equal(res.status,200)
      if(!cookie)cookie=res.headers.get('set-cookie').split(';')[0]
      return res.json()
    }
  }
  const a=await browser(),b=await browser()
  const id=randomUUID()
  assert.deepEqual(await a(),[])
  assert.deepEqual(await b(),[])
  const payload={id,scope:'all',position:0,turn:{question:'When is my exam?',answer:'Pending',hits:[]}}
  try{
    await a('PUT',payload)
    payload.turn.answer='Which semester?'
    await a('PUT',payload)
    await a('PUT',{...payload,position:1,turn:{question:'Semester 5',answer:'Check the exam notice.',hits:[]}})
    await a('PATCH',{id,scope:'ord0'})
    assert.deepEqual(await b(),[])
    await b('DELETE',{id})
    const [chat]=await a()
    assert.equal(chat.scope,'ord0')
    assert.deepEqual(chat.turns.map(t=>t.question),['When is my exam?','Semester 5'])
    assert.equal(chat.turns[0].answer,'Which semester?')
  }finally{await a('DELETE',{id})}
  assert.deepEqual(await a(),[])
})

const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const test=require('node:test')
const data=require('./index.json')
const ask=require('./search')(data)
const generate=require('./server')
test('campus conduct questions stay local even with AI configured',async()=>{
  const q='can i have sex in college'
  const result=ask(q,'ord1')
  assert.equal(result.local,true)
  assert.match(result.answer,/consent/)
  assert.match(result.hits[0][3],/#page=5/)
  assert.equal(await generate(q,'ord1',()=>assert.fail()),null)
})
test('Gemini receives retrieved evidence with the key in a header',async()=>{
  const old=process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY='fixture-key'
  try{
    const result=await generate('who is dean of academics','all',async(url,p)=>{
      assert.ok(url.startsWith('https://generativelanguage.googleapis.com/'))
      assert.ok(!url.includes('fixture-key'))
      assert.equal(p.headers['x-goog-api-key'],'fixture-key')
      assert.match(p.body,/Adesh Kumar Pandey/)
      return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'Director Academics [1]'}]}}]})}
    })
    assert.equal(result,'Director Academics [1]')
  }finally{
    if(old===undefined)delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY=old
  }
})

test('cohort separation, pass marks and retakes',()=>{
  assert.equal(ask('what is back criterion').hits.length,4)
  assert.match(ask('back','ord0').hits[0][2],/FF/)
  assert.match(ask('back','ord1').hits[0][2],/^F /)
  assert.match(ask('passing marks','ord0').hits[0][2],/30%/)
  assert.match(ask('attendance','ord1').hits[0][2],/75%/)
  assert.match(ask('vacation exam','ord1').hits[0][2],/B\+/)
  assert.equal(ask('AKTU back criteria').hits.length,0)
})
test('directory roles, Moodle evidence and manual',()=>{
  const result=ask('Who heads CSE?')
  assert.match(result.answer,/Program Head/)
  assert.match(ask('Who teaches DBMS?').hits[0][3],/course\/view/)
  assert.match(ask('Library hours').answer,/8 pm/)
  assert.match(ask('sgpa').hits[0][2],/7.6/)
  assert.equal(ask('quasar xylophone').hits.length,0)
  assert.ok(data.rows.every(r=>/^https?:\/\/(www|moodle|lms)\.kiet\.edu\//.test(r[3])))
})
test('model request uses retrieved evidence and rejects invalid citation numbers',async()=>{
  function stub(content){
    return async(_,params)=>{
      assert.match(params.body,/FF \(failed/)
      return {ok:true,json:async()=>({choices:[{message:{content}}]})}
    }
  }
  assert.equal(await generate('back','ord0',stub('FF [1]')),'FF [1]')
  assert.equal(await generate('back','ord0',stub('FF [4]')),null)
  assert.equal(await generate('unknownxyz','all',()=>assert.fail()),null)
})
test('standalone HTML can answer with no network',async()=>{
  const html=fs.readFileSync(__dirname+'/../frontend/public/mentor.html','utf8')
  const script=html.split('<script>')[1].split('</script>')[0]
  new vm.Script(script)
  const offline=vm.runInNewContext(script.split('const $=id=>')[0]+';ask',{atob})
  assert.equal(offline('back').hits.length,4)
  assert.match(offline('who is dean of academics').answer,/Adesh Kumar Pandey/)
})
test('follow-ups after a reload keep the right evidence',async()=>{
  const question='Who is the dean of academics?'
  const history=[{question,answer:ask(question).answer}]
  const follow='Which departments are they from?'
  const result=ask(follow,'all',history)
  assert.match(result.answer,/Parita Jain is listed under CSE/)
  assert.match(result.answer,/Analp Pathak is listed under IT/)
  assert.ok(result.hits.every(r=>r[0]==='office'))
  assert.ok(ask('And for university?','all',[{question:'attendance requirements'}]).hits.every(r=>r[0]==='ord1'))
  assert.match(ask('What about ECE?','all',[{question:'Who is dean of CSE?'}]).answer,/Sachan/)
  await generate(follow,'all',async(_,p)=>{
    const input=JSON.parse(JSON.parse(p.body).messages[1].content)
    assert.equal(input.context[0].question,question)
    assert.match(JSON.stringify(input.evidence),/Analp Pathak/)
    return {ok:false}
  },history)
})
test('official roles retain titles and sources',()=>{
  for(const q of ['who is dean of academics','Who leads academics?', 'Academic director']){
    const {answer,hits}=ask(q)
    assert.match(answer,/Director Academics/)
    assert.match(answer,/Parita Jain and Dr. Analp Pathak/)
    assert.ok(hits.every(r=>r[3]==='https://www.kiet.edu/academics/team/'))
  }
  assert.match(ask('dean of student welfare').answer,/Anurag Gupta/)
  assert.match(ask('who is the registrar').answer,/Anup Srivastava/)
})
test('persisted embeddings align with source rows and retrieve relevant text',()=>{
  const similarity=require('./vector')(data.vectors)
  const scores=similarity('hostel accommodation')
  assert.equal(scores.length,data.rows.length)
  assert.equal(data.vectors.dim,192)
  const best=scores.indexOf(Math.max(...scores))
  assert.match(data.rows[best].join(' '),/hostel|accommodation/i)
  assert.ok(scores[best]>.35)
})

test('personal questions can use Gemini without invented KIET citations',async()=>{
  const old=process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY='fixture-key'
  try{
    for(const [question,kind] of [['i like a girl','relationship'],['i am feeling dipressed','distress'],['am facing bullying','bullying'],['help me with time management','general']]){
      const result=ask(question)
      assert.equal(result.support,kind)
      assert.doesNotMatch(result.answer,/exam cell/)
      const advice=await generate(question,'all',async(_,p)=>{
        const body=JSON.parse(p.body)
        assert.match(body.systemInstruction.parts[0].text,/boundaries/)
        assert.equal(JSON.parse(body.contents[0].parts[0].text).support,kind)
        return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'What would help most today?'}]}}]})}
      })
      assert.equal(advice,'What would help most today?')
    }
  }finally{
    if(old===undefined)delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY=old
  }
})
test('student resources, immediate safety, and personal follow-ups',async()=>{
  const bully=ask('My seniors keep bullying me')
  assert.ok(bully.hits.some(r=>r[3].endsWith('/anti-ragging/')))
  assert.match(ask('I feel depressed').hits[0][3],/counselling-support/)
  const prior=[{question:'I like a girl',support:'relationship'}]
  assert.equal(ask('What should I say to her?','all',prior).support,'relationship')
  assert.equal(ask('Who is dean of academics?','all',prior).support,undefined)
  for(const question of ['I might hurt myself tonight','They are hitting me right now','I want to die']){
    assert.equal(ask(question).local,true)
    assert.match(ask(question).answer,/112/)
    assert.equal(await generate(question,'all',()=>assert.fail()),null)
  }
  assert.equal(ask('What is the attendance requirement?').support,undefined)
})
test('personal wording preserves KIET lookups and study coaching',()=>{
  for(const q of ['tell me about DBMS','how can i apply for a transcript','what about my batch?','I need help with attendance']){
    assert.equal(ask(q).support,undefined)
  }
  assert.equal(ask('How do I improve my grades?').support,'general')
  assert.equal(ask('how to talk to girls').support,'relationship')
})

test('failed eam, BTech year and date stay together after loading history',()=>{
  const history=[]
  for(const question of ['ok what if i failed my eam','i am in btech 3rd year','date']){
    const result=ask(question,'all',JSON.parse(JSON.stringify(history)))
    assert.ok(result.schedule&&result.local)
    if(history.length){
      assert.match(result.answer,/16 January 2027.*31 January 2027/)
      assert.match(result.answer,/Semester 5/)
      assert.deepEqual(result.hits.map(h=>h[0]),['calendar','exam','notice'])
    }
    history.push({question,answer:result.answer})
  }
  for(const input of ['I was absent','6th sem','I was detained','MSE1','previous year']){
    assert.doesNotMatch(ask(input,'all',history).answer,/31 January 2027/)
  }
  assert.match(ask('when is my regular exam, BTech 3rd year?').answer,/14 Dec 2026.*28 Dec 2026/)
  assert.match(ask('date').answer,/Which date/)
})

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
  const elements={}
  function make(){return {children:[],append(n){this.children.push(n)},replaceChildren(){this.children=[]}}}
  const document={getElementById:id=>elements[id]??=make(),createElement:make,querySelector:make,querySelectorAll:()=>[]}
  const context={document,atob,location:{protocol:'file:'}}
  vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
  elements.q={value:'back'}
  elements.scope.value='all'
  await context.run()
  assert.equal(elements.result.children.length,6)
  elements.q.value='who is dean of academics'
  await context.run()
  assert.match(elements.result.children[0].textContent,/Adesh Kumar Pandey/)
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

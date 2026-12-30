const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const test=require('node:test')
const data=require('./index.json')
const ask=require('./search')(data)
const generate=require('./server')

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
  const context={document,location:{protocol:'file:'}}
  vm.runInNewContext(html.split('<script>')[1].split('</script>')[0],context)
  elements.q={value:'back'}
  elements.scope.value='all'
  await context.run()
  assert.equal(elements.result.children.length,6)
})

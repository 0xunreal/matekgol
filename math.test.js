const test = require('node:test')
const assert = require('node:assert/strict')
const {round,answers,selection} = require('./math.js')

test('default, legacy and empty selections',()=>{
  assert.equal(selection(null),'+−')
  assert.deepEqual(['0','1','2','3','4','5'].map(selection),['+−','+','−','×','÷','+−×÷'])
  assert.equal(selection('÷+'),'+÷')
  assert.equal(selection(''),'')
  assert.throws(()=>round('',0),RangeError)
})

const calculate = {
  '+': (a,b)=>a+b,
  '−': (a,b)=>a-b,
  '×': (a,b)=>a*b,
  '÷': (a,b)=>a/b
}
for (const [level,max] of [10,100,1000].entries()) {
  test('All 15 selections up to '+max,()=>{
    for(let mask=1;mask<16;mask++) {
      const ops = Object.keys(calculate).filter((_,i)=>mask & (1<<i)).join('')
      for(let trial=0;trial<100;trial++) {
        const questions = round(ops,level)
        assert.equal(questions.length,5)
        assert.equal(new Set(questions.map(q=>q.a+q.op+q.b)).size,5)
        assert.deepEqual(new Set(questions.map(q=>q.op)),new Set(ops))
        for(const {a,b,op,result} of questions) {
          assert.ok([a,b,result].every(n=>Number.isInteger(n) && n>=1 && n<=max))
          assert.equal(result,calculate[op](a,b),a+op+b)
          const options = answers(result,level)
          assert.equal(options.length,3)
          assert.equal(new Set(options).size,3)
          assert.ok(options.includes(result))
          assert.ok(options.every(n=>Number.isInteger(n) && n>=0 && n<=max))
        }
      }
    }
  })
}

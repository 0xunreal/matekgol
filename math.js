const operations = '+−×÷'
const limits = [10,100,1000]
const random = size => Math.floor(Math.random()*size)

function selection(saved) {
  const legacy = ['+−','+','−','×','÷',operations]
  if (saved===null) return '+−'
  if (/^[0-5]$/.test(saved)) return legacy[Number(saved)]
  return [...operations].filter(op=>saved.includes(op)).join('')
}

function task(op,level) {
  const pick = (min,max)=>min+random(max-min+1)
  const limit = limits[level]
  if (op==='×' || op==='÷') {
    const b = pick([2,2,11][level],[5,10,25][level])
    const factor = pick([1,2,10][level],Math.min([5,10,40][level],Math.floor(limit/b)))
    const product = factor*b
    return op==='×' ? {a:factor,b,op,result:product} : {a:product,b,op,result:factor}
  }
  const min = [1,10,100][level]
  const total = pick(2*min,limit)
  const b = pick(min,total-min)
  return op==='+' ? {a:total-b,b,op,result:total} : {a:total,b,op,result:total-b}
}

function round(ops,level) {
  if (!ops.length) throw new RangeError('Select an operation')
  const problems = []
  let pool = []
  while (problems.length<5) {
    if (!pool.length) pool = [...ops]
    const [op] = pool.splice(random(pool.length),1)
    let q
    do { q = task(op,level) }
    while (problems.some(p=>p.op===op && p.a===q.a && p.b===q.b))
    problems.push(q)
  }
  return problems
}

function answers(result,level) {
  const choices = new Set([result])
  while (choices.size<3) {
    const step = [1,10,100][random(1+level)]
    const n = result+(random(7)-3)*step
    if (n>=0 && n<=limits[level]) choices.add(n)
  }
  return [...choices]
}

if (typeof module !== 'undefined') module.exports = {selection,round,answers}

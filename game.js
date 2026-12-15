const $ = selector => document.querySelector(selector)
const buttons = [...document.querySelectorAll('#choices button')]
const teams = [['HUN','hu'],['BRA','br'],['FRA','fr'],['JPN','jp'],['ARG','ar']]
const translations = {
  hu:['MATEK','GÓL','VILÁGKUPA','Segítség','Hang','English','Próbáld újra!','Bajnok vagy!','Következő meccs','Kupák'],
  en:['MATH','GOAL','WORLD CUP','Hint','Sound','Magyar','Try again!','Champion!','Next match','Trophies']
}
function read(key) {
  try { return localStorage.getItem('mathgoal.' + key) } catch { return null }
}
function save(key,value) {
  try { localStorage.setItem('mathgoal.' + key,value) } catch {}
}
let language = read('lang') === 'en' ? 'en' : 'hu'
let audioOn = read('sound') !== 'off'
let trophies = Number(read('cups')) || 0
let score, problems, problem, busy = false, hint = false, message = '', audio
const random = size => Math.floor(Math.random()*size)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const wait = ms => new Promise(resolve => setTimeout(resolve,ms))

const menuText = {
  hu:['Válassz csapatot!', 'Nehézség', 'Művelet', 'Kezdőrúgás', 'Könnyű', 'Közepes', 'Nehéz', 'Vegyes', 'Csapatváltás', 'Magyarország', 'Brazília', 'Franciaország', 'Japán', 'Argentína'],
  en:['Choose your team!', 'Difficulty', 'Operation', 'Kick off', 'Easy', 'Medium', 'Hard', 'Mixed', 'Change team', 'Hungary', 'Brazil', 'France', 'Japan', 'Argentina']
}
const modes = ['+−','+','−','×','÷','+−×÷']
const limits = [10,100,1000]
const settings = {}
for (const [key,count] of Object.entries({teams:teams.length,levels:3,ops:modes.length})) {
  const value = Number(read(key))
  settings[key] = Number.isInteger(value) && value>=0 && value<count ? value : 0
}
function menu() {
  const t = menuText[language]
  document.querySelectorAll('#menu h3').forEach((el,i)=>el.textContent=t[i])
  $('#play').textContent = t[3]+' ▶'
  $('#match small').textContent = '↶ '+t[8]
  const groups = {
    teams:teams.map(([code,flag],i)=>'<i class="'+flag+'"></i>'+t[9+i]),
    levels:limits.map((limit,i)=>t[4+i]+'<small>1–'+limit+'</small>'),
    ops:['+ −','+','−','×','÷',t[7]]
  }
  for(const [key,items] of Object.entries(groups)) {
    const row = $('#'+key)
    row.replaceChildren()
    items.forEach((item,i)=>{
      const button = document.createElement('button')
      button.innerHTML = item
      button.ariaPressed = String(settings[key]===i)
      button.onclick = ()=>{
        settings[key] = i
        save(key,i)
        menu()
        row.children[i].focus({preventScroll:true})
      }
      row.append(button)
    })
  }
  const examples = [['4 + 3','8 − 5','2 × 4','9 ÷ 3'],['34 + 28','72 − 36','7 × 8','54 ÷ 6'],['347 + 286','812 − 456','24 × 16','384 ÷ 12']]
  $('output').textContent = examples[settings.levels].filter((_,i)=>modes[settings.ops].includes('+−×÷'[i])).join('  •  ')
}
function labels() {
  const t = translations[language]
  document.documentElement.lang = language
  document.title = t[0]+t[1]
  $('h1 span').textContent = t[0]
  $('h1 em').textContent = t[1]
  menu()
  $('#hint span').textContent = t[3]
  $('#hint').ariaLabel = t[3]
  $('#sound').ariaLabel = t[4]
  $('#sound').ariaPressed = String(audioOn)
  $('#waves').setAttribute('d', audioOn ? 'M21 11Q26 16 21 21M25 6Q35 16 25 26' : 'M21 12L29 20M29 12L21 20')
  $('#lang').ariaLabel = t[5]
  $('#lang span').textContent = language.toUpperCase()
  $('#lang i').className = language
  $('h2').textContent = t[7]
  $('#again').textContent = t[8]
  $('dialog p').textContent = '5 / 5 · '+t[9]+' × '+trophies
  showTip()
}
function showTip() {
  const tip = $('#tip')
  tip.hidden = !hint && !message
  $('#hint').ariaPressed = String(hint)
  if (message) {
    tip.textContent = translations[language][message] + (message===1?'!':'')
    return
  }
  if (!hint) return
  const {a,b,op,result} = problem
  if (op==='÷' || op==='×' || Math.max(a,result)>10) {
    const place = b>=100 ? 100 : 10
    const part = b>=10 ? Math.floor(b/place)*place : Math.ceil(b/2)
    if (op==='÷') tip.textContent = b+' × ? = '+a
    else if (op==='×') tip.textContent = a+' × '+part+' + '+a+' × '+(b-part)
    else tip.textContent = a+' '+op+' '+part+' '+op+' '+(b-part)
    return
  }
  const minus = op==='−'
  const icon = '<img src="ball.svg" alt="">'
  tip.innerHTML = minus
    ? icon.repeat(a-b) + '<img class="gone" src="ball.svg" alt="">'.repeat(b)
    : icon.repeat(a)+' + '+icon.repeat(b)
}
function updateScore() {
  $('#stars').innerHTML = Array.from({length:5},(_,i) =>
    '<svg class="'+(i<score?'won':'')+'"><use href="#star"/></svg>').join('')
  $('#score').ariaLabel = score+' / 5'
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
function start() {
  $('main').classList.remove('setup')
  const home = teams[settings.teams]
  $('#match strong').textContent = home[0]
  $('#match i').className = home[1]
  const opponents = teams.filter(team=>team!==home)
  const [name,flag] = opponents[trophies%opponents.length]
  $('#match span').textContent = name
  $('#match i:last-child').className = flag
  score = 0
  problems = []
  const ops = modes[settings.ops]
  for (let i=0;i<5;i++) {
    let q
    do { q = task(ops[i%ops.length],settings.levels) }
    while (problems.some(p=>p.op===q.op && p.a===q.a && p.b===q.b))
    problems.push(q)
  }
  updateScore()
  next()
}
function next() {
  problem = problems[score]
  const {a,b,op,result} = problem
  $('#problem').innerHTML = a+' '+op+' '+b+' = <span>?</span>'
  $('#problem').classList.toggle('long',settings.levels===2)
  const choices = new Set([result])
  while (choices.size<3) {
    const step = [1,10,100][random(1+settings.levels)]
    const n = result+(random(7)-3)*step
    if (n>=0 && n<=limits[settings.levels]) choices.add(n)
  }
  const numbers = [...choices]
  for (const button of buttons) {
    button.textContent = numbers.splice(random(numbers.length),1)[0]
    button.style.fontSize = button.textContent.length>=3 ? 'min(4.5dvh,5.6vw)' : ''
    button.className = ''
    button.disabled = false
  }
  hint = false
  showTip()
}

// Short filtered noise bursts for the kick and the crowd.
function effect(cheer) {
  if (!audioOn || !window.AudioContext) return
  audio ??= new AudioContext()
  audio.resume()
  const seconds = cheer ? .88 : .14
  const buffer = audio.createBuffer(1,audio.sampleRate*seconds,audio.sampleRate)
  const data = buffer.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=(Math.random()*2-1)*(1-i/data.length)**2
  const source = audio.createBufferSource()
  source.buffer = buffer
  const filter = audio.createBiquadFilter()
  filter.frequency.value = cheer ? 1200 : 240
  const volume = audio.createGain()
  volume.gain.value = cheer ? .22 : .95
  source.connect(filter).connect(volume).connect(audio.destination)
  source.start()
}
async function shoot(button) {
  if (busy) return
  busy = true
  const correct = Number(button.textContent) === problem.result
  hint = false
  showTip()
  const ball = $('#ball')
  const target = button.getBoundingClientRect()
  const origin = ball.getBoundingClientRect()
  const x = target.x + target.width/2 - origin.x - origin.width/2
  const y = target.y + target.height/2 - origin.y - origin.height/2
  const duration = reduced.matches ? 1 : 550
  const animations = []
  function move(el,frames) {
    if (!reduced.matches) animations.push(el.animate(frames,{duration,fill:'forwards',easing:'ease-out'}))
  }
  effect(false)
  move($('#player'),[{translate:'0 0'},{translate:'6dvh -5dvh',rotate:'14deg',offset:.35},{translate:'4dvh -3dvh'}])
  move(ball,[{translate:'0 0'},{translate:x*.55+'px '+y*.75+'px'},{translate:x+'px '+y+'px',rotate:'540deg',scale:.53}])
  const dive = correct ? (x>1?-1:1)*$('#goal').clientWidth*.27 : x
  move($('#keeper'),[{translate:'0 0'},{translate:dive*.75+'px -8dvh',rotate:Math.sign(dive)*38+'deg'}])
  await wait(duration)
  button.className = correct?'right':'wrong'
  if (correct) {
    score++
    updateScore()
    $('#problem span').textContent = problem.result
    effect(true)
  } else button.disabled = true
  message = correct?1:6
  showTip()
  await wait(970)
  animations.forEach(a=>a.cancel())
  message = ''
  if (score===5) {
    save('cups',++trophies)
    labels()
    $('dialog').showModal()
  } else if (correct) next()
  else {
    hint = true
    showTip()
  }
  busy = false
}
buttons.forEach(button=>button.onclick=()=>shoot(button))
$('#lang').onclick=()=>{
  language = language==='hu'?'en':'hu'
  save('lang',language)
  labels()
}
$('#sound').onclick=()=>{
  audioOn = !audioOn
  save('sound',audioOn?'on':'off')
  labels()
  if (audioOn) effect(false)
}
$('#hint').onclick=()=>{
  if (!busy) { hint = !hint; showTip() }
}
$('#again').onclick=()=>$('dialog').close()
$('dialog').onclose=start
$('#play').onclick=start
$('#match').onclick=()=>{
  if (!busy) {
    hint = false
    showTip()
    $('main').classList.add('setup')
  }
}
labels()

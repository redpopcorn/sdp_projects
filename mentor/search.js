function createMentor({rows,urls,verified,vectors,private:localOnly}) {
  const similarities=(typeof module==='undefined'?vectorSearch:require('./vector'))(vectors)
  const stop = new Set('a an the and or of at in from on to is are were was with can my i do does how why when where what which who about for tell me please give show kiet college students student ka ke ki hai kya hain me kab kitna kitni batao sir maam dr mr ms prof'.split(' '))
  const words = s => [...new Set(s.toLowerCase().replace(/\bheads\b/g,'head').replace(/([bm])\.\s*(tech|sc|pharm)/g,'$1$2')
    .replace(/computer science (?:and |& )?engineering/g,'cse').replace(/information technology/g,'informationtechnology')
    .replace(/\bIT\b/gi,'informationtechnology').replace(/ai\s*&?\s*ml/g,'aiml')
    .replace(/\b(?:teachers?|professors?|faculties)\b/g,'faculty').replace(/database management systems?/g,'dbms')
    .replace(/data structures?/g,'dsa').replace(/\bexams?\b/g,'examination')
    .match(/[a-z0-9]+/g)?.filter(w=>!stop.has(w)) || [])]
  const counts=new Map()
  const index=rows.map(([type,title,body])=>{
    const terms=words(title+' '+body+' '+type)
    for(const t of terms) counts.set(t,(counts.get(t)||0)+1)
    return terms
  })
  const policy={
    sgpa:[
      [29,'Multiply each course’s credits by its grade points. Add those products, then divide by total semester credits. For example, 3 credits at 8 and 2 credits at 7 give 38 ÷ 5 = 7.6.'],
      [31,'SGPA is a credit-weighted semester average. Divide the sum of credits × grade points by the sum of semester credits.']],
    back:[
      [29,'FF (failed evaluation) and AB (absent from the end-semester exam) count as backlogs. FF requires a re-exam. DT means detention.'],
      [30,'F (failed evaluation) and AB (absent from the end-semester exam) count as backlogs. F requires a re-exam. DT means detention.']],
    pass:[
      [27,'B.Tech, MBA and MCA theory or blended courses require both 30% in the end-semester exam and 40% overall. Labs and projects require 50% overall. M.Tech theory requires 40% in the final and 50% overall. See §15 for other assessments.'],
      [28,'Absolute grading requires 50% overall, including internal and end-semester marks. It covers PG courses, practicals and projects, among others. For relative grading, the passing band depends on class performance.']],
    attendance:[
      [22,'Attendance is checked per course. MSE 1 requires 70%, MSE 2 and the end-semester exam require 75%. If there is only one mid-semester exam, it requires 75%.'],
      [17,'The standard is 75% per course for mid-semester and end-semester exams. An approved relaxation has conditions. Ask your department before relying on it.']],
    retake:[
      [32,'Vacation exams cover FF from the immediately preceding end-semester exam. Apply during the announced window. An unfair-means FF is excluded for that session. AB and detention fall outside this route.'],
      [33,'Vacation exams cover F from the immediately preceding end-semester exam. Apply during the announced window. An unfair-means F is excluded for that session. The maximum vacation exam grade is B+.']]
  }
  return function ask(question,scope='all',history=[]){
    const current=lookup(question,scope)
    if(current.local||!history.length)return current
    const last=history.at(-1)
    const previous=last.topic||last.question
    const continuation=/^(and\b|what about|how about|for\b|then\b|why\b|explain|tell me more|give (me )?an example|more\b|so\b)|\b(he|him|she|her|they|them|their|that|this|those|these|his|same|it|its)\b/i.test(question)
    if(last.local&&continuation)return {...lookup(previous,scope),local:true,topic:previous}
    if(continuation&&/department|branch/i.test(question)){
      const prior=lookup(previous,scope)
      const roles=prior.hits.filter(r=>r[0]==='office'&&r[2].includes(' · '))
      if(roles.length)return {...prior,topic:previous,answer:roles.map(r=>r[2].replace(' · ',' is listed under ')+'.').join(' ')}
    }
    const branch=question.match(/\b(cse|csit|ece|eee|mca|mba|IT)\b/i)
    if(branch&&continuation&&/dean|head|faculty/i.test(previous)&&branch[0]!=='it'){
      const topic=(/faculty/i.test(previous)?'faculty ':'dean ')+branch[0]
      return {...lookup(topic,scope),topic}
    }
    const change=/\b(autonomous|university|deemed|202[4-9])\b/i.test(question)
    if(change&&/attendance|exam|pass|back|sgpa/i.test(previous)&&!/attendance|exam|pass|back|sgpa/i.test(question)){
      const next=/autonomous|202[45]/i.test(question)?'ord0':'ord1'
      const topic=previous.replace(/autonomous|university|deemed|202[4-9]/gi,'')+(next==='ord0'?' autonomous':' university')
      return {...lookup(topic,next),topic}
    }
    if(continuation||(!current.hits.length&&question.split(/\s+/).length<=5)){
      const prior=lookup(previous,scope)
      if(!current.hits.length||/^(explain|why|tell me more|give (me )?an example|what does that|how does that)/i.test(question)){
        return {...prior,topic:previous}
      }
      if(/\b(he|him|she|her|they|them|their|his|those|these|its)\b/i.test(question)&&prior.hits.length){
        return {...prior,topic:previous,hits:[...prior.hits.slice(0,4),...current.hits.filter(h=>!prior.hits.includes(h)).slice(0,4)]}
      }
      const hits=[...current.hits.slice(0,4),...prior.hits.filter(h=>!current.hits.includes(h)).slice(0,4)]
      return {...current,hits}
    }
    return current
  }
  function lookup(question,scope){
    const q=question.toLowerCase(), terms=words(question)
    if(!localOnly&&/\b(sex|sexual activity|pda|public display of affection|make out|kiss(ing)?|intimacy|hook up)\b/.test(q)&&!/harass|assault|forced|abuse|education|ratio|gender/.test(q)){
      const hits=rows.filter(r=>r[0]==='conduct')
      return {local:true,answer:'Avoid sexual activity in public or shared campus spaces. KIET lists public displays of affection as a disciplinary issue. This rule does not establish permission for private rooms. Check with Student Welfare or your warden about hostel rules.\n\nAny intimacy requires freely given, ongoing consent. Respect privacy and stop if anyone is unsure or wants to stop.',hits}
    }
    const none={answer:'I couldn’t verify that. Try a faculty name, course code or topic with your programme and admission year. For individual results, contact the exam cell.',hits:[]}
    let cohort=scope
    if (/university|deemed|(?:batch|intake|admitted in) 202[6-9]/.test(q)) cohort='ord1'
    else if (/autonomous|(?:batch|intake|admitted in) 202[45]/.test(q)) cohort='ord0'
    if(verified.includes('hand0')&&/library|krc/.test(q)&&/hours|timing|open|close|time/.test(q)){
      const hit=rows.find(r=>r[0]==='hand0'&&r[3].endsWith('#page=79')&&r[2].includes('Library 9:00'))
      if(hit)return {answer:'The 2025 manual lists library hours as 9 am–8 pm on working days and 9 am–5 pm on holidays or non-academic days. Check the library notice for changes.',hits:[hit]}
    }
    const topic=/sgpa/.test(q)&&!/cgpa/.test(q)?'sgpa':/vacation|re[- ]?exam|retake|clear.*back/.test(q)?'retake':
      /attendance|attendence/.test(q)?'attendance':
      /\b(back(s|log[s]?)?|supply|ff|ab|fail(ed)?|kt)\b/.test(q)?'back':
      /\b(pass(ing)?|cutoff|minimum marks)\b/.test(q)?'pass':''
    if(!localOnly&&topic && !/promotion|promoted|carry over|summer|form date|fees?|scholarship|placement|hostel|medical|deadline|grace|condonation/.test(q)){
      if(!(cohort==='all'?['ord0','ord1']:[cohort]).every(k=>verified.includes(k)))
        return {...none,answer:'A rulebook is missing or changed. Check the official ordinances before using a cutoff.'}
      if(/pharm|ph\.?d|aktu|affiliated|202[0-3]/.test(q))return {...none,answer:'These quick rules do not cover that programme or batch. Check with your programme office before applying a cutoff.'}
      const hits=[]
      for(const [i,key] of ['ord0','ord1'].entries()){
        if(cohort!=='all'&&key!==cohort)continue
        for(const t of topic==='back'?['back','pass']:[topic]){
          const [p,text]=policy[t][i]
          if(rows.some(r=>r[0]===key&&r[3].endsWith('#page='+p)))
            hits.push([key,(i?'University · 2026 intake onward':'Autonomous · V1.2')+' · PDF '+p,text,urls[key+'.pdf']+'#page='+p])
        }
      }
      return hits.length?{answer:cohort==='all'?'Check which ordinance applies to your admission batch. The rules differ.':'Use these rules only if your programme follows the selected ordinance. Confirm individual eligibility with the exam cell.',hits}:none
    }
    if(!terms.length)return none
    const semantic=similarities(q)
    const leadership=/\b(deans?|heads?|director|academic leadership|in charge|leads?|manages?|oversees?)\b/.test(q)
    if(leadership&&/\bacademics?\b/.test(q)&&!/planning|council|calendar|ranking|welfare/.test(q)){
      const hits=rows.filter(r=>r[0]==='office'&&r[3].endsWith('/academics/team/')&&/^(Associate Dean|Director) Academics$/.test(r[1]))
      const director=hits.find(r=>r[1]==='Director Academics')
      const associates=hits.filter(r=>r!==director).map(r=>r[2].split(' · ')[0])
      if(director&&associates.length)return {answer:'KIET lists '+director[2]+' as Director Academics. '+associates.join(' and ')+' are listed as Associate Deans Academics. The academic team page does not list a separate “Dean of Academics” title.',hits}
    }
    const teach=/\b(teaches|teach|taught|teaching|instructor|moodle|course code)\b/.test(q)
    const faculty=!teach&&/faculty|professor|dean|head|hod|teacher|\bdr\b/.test(q)
    const tokens=terms.filter(t=>!['get','apply','find','faculty','teaches','teach','teaching','taught','moodle','instructor','course','code','list','name','details','criterion','criteria','rules','rule','hod','batch','university','autonomous'].includes(t))
    if(faculty&&!tokens.length)return {...none,answer:'Which department or faculty member? Try “CSE faculty” or enter a name.'}
    const ranked=[]
    rows.forEach((r,i)=>{
      const [type]=r
      if(cohort!=='all'&&['ord0','ord1'].includes(type)&&type!==cohort)return
      if(!localOnly&&(faculty&&!['faculty','office','web'].includes(type)||teach&&!['course','folder'].includes(type)))return
      if(!tokens.length&&!teach&&!faculty)return
      const matched=tokens.filter(t=>index[i].includes(t))
      if(matched.length<Math.ceil(tokens.length*.55)&&!(matched.length&&semantic[i]>.58))return
      let score=matched.reduce((a,t)=>a+Math.log(1+rows.length/counts.get(t)),0)
      score/=1+index[i].length/160
      score+=4*semantic[i]
      if(type==='web')score+=1.5
      if(type==='office')score+=4
      if(type==='office'&&tokens.every(t=>words(r[1]).includes(t)))score+=4
      if(type==='course'&&teach){
        score+=2
        if(/\b(dr|prof|mr|ms)\b/i.test(r[1]))score+=2
        if(/do not use/i.test(r[2]))return
        const year=r[2].match(/202[0-9]/)
        if(year)score+=(Number(year[0])-2020)*.7
      }
      if(r[2].includes('........'))score*=.1
      if(type==='faculty'&&r[1].toLowerCase()===tokens[0])score+=2
      if(type==='faculty'&&/head|hod|dean/.test(q)&&/head|dean/i.test(r[2]))score+=4
      if(type.startsWith('ord')&&/credit|grade|cgpa|sgpa|promotion|semester|detention/.test(q))score+=2
      ranked.push([score,r])
    })
    ranked.sort((a,b)=>b[0]-a[0])
    const hits=[],seen=new Set()
    for(const [,r] of ranked){
      const id=['office','faculty','private'].includes(r[0])?r[1]+r[2]:r[3]
      if(!seen.has(id))hits.push(r)
      seen.add(id)
      if(hits.length===8)break
    }
    if(!hits.length)return none
    const [type,label,body]=hits[0]
    let answer
    if(type==='office')answer='KIET lists '+body+' as '+label+'.'
    else if(type==='faculty'&&/head|hod|dean/.test(q))answer='KIET lists roles by programme and year. '+hits.filter(r=>/head|dean/i.test(r[2])&&r[1]===label).map(r=>r[2]).join('. ')
    else if(type==='faculty')answer=label+' lists '+body+'. Check the linked directory for the full team.'
    else if(['course','folder'].includes(type))answer='Moodle lists “'+body+'” under '+label+'. A folder name alone cannot confirm your current instructor. Check the term and section.'
    else {
      const sentences=body.split(/(?<=[.?])\s+|[●•]/).filter(s=>s.length>24)
      const relevance=s=>tokens.filter(t=>words(s).includes(t)).length
      const best=sentences.sort((a,b)=>relevance(b)-relevance(a))[0]||body
      answer='Closest passage in '+label+' — '+best.slice(0,360)+(best.length>360?'…':'')
    }
    return {answer,hits}
  }
}
if(typeof module!=='undefined')module.exports=createMentor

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
  // Personal guidance is distinct from institutional facts. These resources are
  // curated to avoid pulling names, phone numbers or navigation text into advice.
  const counselling=['support','KIET counselling support','KIET explains how students can access YourDOST for emotional support.','https://www.kiet.edu/student-welfare/counselling-support/']
  const reporting=[
    ['support','KIET anti-ragging team','Find the anti-ragging squad and committee for concerns involving ragging.','https://www.kiet.edu/student-welfare/anti-ragging/'],
    ['support','Student grievance redressal','Review the process for raising concerns with KIET.','https://www.kiet.edu/academics/student-grievance-redressal/']
  ]
  const fallback={
    crisis:'I’m glad you told me. Are you in danger right now, or have you already taken something or hurt yourself?\n\nIf you’ve already acted or might act soon, call 112 in India or go to the nearest emergency department now. Elsewhere, call your local emergency number. Don’t wait for another message here.\n\nMove away from anything you could use to hurt yourself. Ask someone nearby to stay with you. You can say, “I’m worried I might hurt myself. Please stay with me and help me get support.”',
    danger:'Your safety comes first. If you can, get to a staffed place with other people. If someone is threatening or hurting you now, call 112 in India or your local emergency number elsewhere. Ask someone nearby to call if you can’t. Avoid confronting them. Can you reach a trusted person or campus security safely?',
    bullying:'I’m sorry this is happening. You don’t deserve it. Are you somewhere safe right now?\n\nIf there’s an immediate threat, move toward other people and get urgent help. Otherwise, tell someone you trust today, such as a faculty mentor or warden. Ask them to come with you to report it. If safe, keep dates and screenshots privately. You can ask for help even without proof.\n\nYou could start with “I’m being targeted and I need help making it stop. Can we talk privately?”',
    distress:'That sounds hard to carry alone. Are you safe right now? If you’re thinking of hurting yourself, tell someone nearby who can stay with you and help you get urgent care.\n\nFor today, try one small step. Message someone you trust, “I’ve been having a rough time. Could you sit with me for a bit?” A counsellor can also help you work through this. What’s been the hardest part lately?',
    relationship:'If you’d like to get to know them, start with a small conversation about something you share. If they seem interested, try “I enjoy talking with you. Want to get tea after class?” Give them room to say no and respect their answer. Do you already talk to each other?',
    general:'Let’s take it one step at a time. What would you like to change, and what’s getting in the way? You can leave out names and identifying details.'
  }
  function support(question,history){
    const q=question.toLowerCase().replace(/[’']/g,'').trim()
    const last=history.at(-1)
    const prior=last?.support
    const urgent=/\b(suicid\w*|kill myself|hurt myself|harm myself|self[- ]?harm\w*|end (my life|it all)|want to die|wanna die|dont want to (live|be alive)|cant go on|better off without me|overdos\w*|took too many pills|dont wanna live|wish i was dead|wish i were dead|want to end it|cut myself|taking my own life|no reason to live|marna chahta|marna chahti|jeena nahi)\b/.test(q)
    const danger=/\b(not safe|unsafe right now|in immediate danger|being attacked|attacking me|hitting me|threatening me now|threatened to kill|going to (hurt|kill) (me|someone)|beating me|being beaten|not safe right now|theyre following me|going to attack me|outside my (room|door)|have a weapon)\b/.test(q)
    const bullying=/\b(bull(y|ies|ied|ying|ing)|cyberbull\w*|ragging|harass\w*|stalk\w*|blackmail\w*|threaten\w*|assault\w*|molest\w*|picking on me|pick on me|mocking me|making fun of me|make fun of me|touching me|abusing me|abused|pareshan kar)\b/.test(q)
    const distress=/\b(d[ei]press\w*|anxi\w*|lonely|loneliness|alone|feeling low|sad|miserable|worthless|hopeless|overwhelmed|burnt out|burnout|panic\w*|stressed|crying|homesick|mental health|cant sleep|hate myself|struggling|scared|no friends|not okay|not ok|udas|udaas|tension hai)\b/.test(q)
    const relationship=/\b(crush|dating|girlfriend|boyfriend|heartbreak|break[ -]?up|broke up|(?:she|he|they) (?:said no|rejected me|doesnt like me|left me)|friendship advice|(?:talk|speak) to (?:a |my )?(?:girls?|boys?|guys?|crush)|relationship advice|like (a |this |the |that )?(girl|boy|guy|person|someone|her|him|them)|in love|ask (her|him|them) out|rejected me|mujhe .+ pasand)\b/.test(q)
    const academic=/\b(ordinance|criteria|cutoff|syllabus|attendance|sgpa|cgpa|grades?|passing marks|dean|hod|registrar|fees?|faculty|exam dates?|timetable|calendar|library hours|vacation exam|backlog rules|who teaches|moodle|anti.ragging (squad|committee|form)|counselling (support|services))\b/.test(q)
    const coaching=/\b(improve (my )?(grades?|marks|cgpa|confidence|communication)|prepare for (my )?(exam|interview|placement)|study (better|more effectively)|handle (failure|rejection|stress)|deal with (failure|rejection|stress))\b/.test(q)
    const personal=/\b(i|im|ive|my|me|mine|we|feeling|facing|help|friend)\b/.test(q)
    let kind
    if(urgent)kind='crisis'
    else if(danger)kind='danger'
    else if((prior==='crisis'||prior==='danger')&&!academic&&!bullying){
      if(/\b(im safe|i am safe|safe now|with a friend|got help)\b/.test(q)){
        return {support:'distress',local:true,hits:[counselling],answer:'I’m glad you’re safer now. Stay with someone you trust and let them know what happened. If you’ve taken something or been injured, get urgent medical care even if you feel better. Who could help you get support today?'}
      }
      kind=prior
    }
    else if(bullying&&(personal||!academic))kind='bullying'
    else if(distress&&(personal||!academic))kind='distress'
    else if(relationship)kind='relationship'
    else if(coaching)kind='general'
    else if(!academic&&prior&&Object.hasOwn(fallback,prior)&&!/^what (is|are) |^who (is|are) |^where is /.test(q))kind=prior
    else if(!academic&&/\b(advi[cs]e|guidance|motivation|procrastinat\w*|study tips|study plan|time management|make friends|peer pressure|exam stress|career advice|talk to someone|need help|help me cope|what should i do|i feel|how do i deal|i am feeling|im feeling)\b/.test(q))kind='general'
    else if(!academic&&/\b(i feel|i want to be|im|ive|myself|yaar|mujhe|i dont know how|i need someone|i cant|i have trouble|im having trouble|my parents|my friends?|my roommate)\b/.test(q)&&!/\b(kiet|exam|grade|back|backlog|rule|result|form|deadline|transcript|batch|intake|dbms|holidays|hostel|course|semester|programme|syllabus|cgpa|admission|scholarship|teacher|library|permission|pda|sex|allowed|college|campus|fee|leave|department|class|rank|placement)\b/.test(q))kind='general'
    if(!kind)return null
    const local=kind==='crisis'||kind==='danger'
    const hits=kind==='bullying'||kind==='danger'?[...reporting,counselling]:kind==='distress'||kind==='crisis'?[counselling]:[]
    let answer=fallback[kind]
    if(kind==='relationship'&&/said no|rejected|not interested/.test(q))answer='Rejection can sting. Respect their answer and give them space. If you need a reply, “Thanks for being honest. I understand” is enough. What part feels hardest right now?'
    if(kind==='crisis'&&/\b(my friend|my roommate|my classmate)\b/.test(q))answer='Is your friend safe right now? If they may act soon or have already hurt themselves, call 112 in India or your local emergency number now. Stay with them if it’s safe, or get someone nearby to help. Ask directly if they’re thinking about suicide and listen without judging. Involve a trusted adult or professional, even if they asked you to keep it secret.'
    return {support:kind,local,hits,answer}
  }

  // Dates are calculated from the indexed calendar and the exam cell's rule.
  // Preserve short clarifications, including those from chats saved by older builds.
  const calendar=rows.filter(r=>r[0]==='cal1').map(r=>r[2]).join(' ')
  const examURL='https://www.kiet.edu/academics/examinations/'
  const exams=rows.filter(r=>r[3]===examURL).map(r=>r[2]).join(' ')
  function schedule(question,history,scope){
    const normalize=s=>s.toLowerCase().replace(/\b(?:eam|exm|exma|examms)\b/g,'exam')
    const q=normalize(question)
    const timing=/\b(date[s]?|when|schedule|time ?table|kab|which day|how soon|how many days|happen|held|time frame|by what day|exact day|date ?sheet)\b/
    const failed=/\b(failed|fail|failing|flunked|ff|backlogs?|back paper|supplementary|re[- ]?exam\w*|retake|vacation exam\w*|carry[- ]?over|repeat exam)\b/
    const test=/\b(exams?|examinations?|ese|mse[12]?|end sem\w*|mid sem\w*|results?|paper|back)\b/
    const detail=/\b(b\.?\s?tech|[1-8](?:st|nd|rd|th)?\s*(?:year|yr|sem\w*)|(?:first|second|third|fourth|fifth|sixth|final)\s+(?:year|yr|sem\w*)|sem\w* ?[1-8]|autonomous|university|batch|intake|20[2-3]\d|cse|ece|csit|theory|practical|ab|dt|ufm|absent|detained|missed)\b/
    const unrelated=/\b(placement|admission|library|holiday|fees?|cost|scholarship|attendance|faculty|internship|registration deadline|passing marks|last date to apply|form date|application deadline)\b/
    if(unrelated.test(q)||(!timing.test(q)&&!detail.test(q)&&!failed.test(q)&&!test.test(q)))return
    const messages=[q]
    for(const turn of history.slice(-4).reverse()){
      const prev=normalize(turn.question)
      if(turn.support||unrelated.test(prev)||!(failed.test(prev)||test.test(prev)||timing.test(prev)||detail.test(prev)))break
      messages.unshift(prev)
    }
    const text=messages.join(' ')
    const retake=failed.test(text)||/\bback\b/.test(text)
    const needsDate=timing.test(text)
    if(!test.test(text)&&!retake){
      if(/^date[?!. ]*$/.test(q))return {schedule:true,local:true,hits:[],answer:'Which date do you need? For an exam, tell me your programme, semester and whether it’s a regular paper or a re-exam.'}
      return
    }
    if(!needsDate&&!(retake&&(detail.test(text)||/failed.*exam|failed.*paper/.test(text))))return
    const hits=[]
    const result=answer=>({answer,hits,schedule:true,local:true})
    const links=()=>hits.push(['notice','KIET circulars & notices','Check for the latest Controller of Examinations notice.','https://www.kiet.edu/academics/circulars-notices/'])
    const btech=/\bb\.?\s?tech\b/.test(text)
    const year3=/\b(?:3rd|3|third)\s*(?:year|yr)\b/.test(text)
    const year2=/\b(?:2nd|2|second)\s*(?:year|yr)\b/.test(text)
    const sem5=/\b(5th|fifth)\s*sem\w*|sem\w* ?5\b/.test(text)
    const sem3=/\b(3rd|third)\s*sem\w*|sem\w* ?3\b/.test(text)
    const excluded=/\b(mba|mca|m\.?\s?tech|pharm\w*|aktu|affiliated|university|deemed|even sem\w*|(?:first|fourth|final|1st|4th)\s*(?:year|yr)|(?:first|second|fourth|sixth|seventh|eighth|[124678](?:st|nd|th)?)\s*sem\w*|sem\w* ?[124678]|20(?:2[0-5]|2[7-9])[-/]\d+|2026 intake|batch 2026)\b/.test(text)||scope==='ord1'
    if(excluded){
      links()
      return result('I can’t confirm an exam date for that batch or semester from this schedule. Check the latest exam-cell date sheet for your programme and paper code. [1]')
    }
    if(/\b(ab|dt|ufm|absent|detained|older|previous year|carry[- ]?over|missed)\b/.test(text)){
      hits.push(['exam','KIET examinations · Eligibility','Absent, detained and unfair-means cases have separate requirements.',examURL])
      links()
      return result('I can’t confirm a date for this case. The vacation exam window applies only to eligible FF grades from the most recent end-semester exam. [1] Check your course code in the relevant exam notice. [2]')
    }
    const mid=/\b(mse[12]?|mid[- ]?sem\w*|midterm|internal)\b/.test(text)
    if(mid&&retake){links();return result('The vacation exam rule covers end-semester failures. I couldn’t verify a mid-semester retest date. Check the exam notice or ask your department. [1]')}
    if(!btech||!(year3||year2||sem5||sem3)){
      if(retake&&/within 15 days of the result announcement/i.test(exams)){
        hits.push(['exam','KIET examinations · Vacation Exam','The 15-day rule covers eligible FF grades in the most recent autonomous end-semester exam.',examURL])
        return result('If this is an FF in your latest autonomous end-semester exam, KIET schedules the vacation exam within 15 days of results. [1] What’s your programme and semester or year?')
      }
      return result('Which programme and semester are you in, and do you mean the regular exam or a re-exam?')
    }
    const semester=sem5?5:sem3?3:year3?5:3
    const label='B.Tech Semester '+semester+' · Autonomous · Odd 2026–27'
    if(!calendar.includes('3rd and 5th Sem')||!calendar.includes('2026-27')||!urls['cal1.pdf']){
      links();return result('I couldn’t verify the current calendar. Please check the exam-cell date sheet. [1]')
    }
    const format=d=>d.toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'long',year:'numeric'})
    const match=calendar.match(/Result Publication by COE\s*-+>\s*(\d+)(?:st|nd|rd|th)\s+([A-Za-z]+)'(\d{4})/)
    const published=match&&new Date(match[1]+' '+match[2]+' '+match[3]+' 00:00:00 UTC')
    const rule=exams.match(/within (\d+) days of the result announcement/i)
    if(!published||!Number.isFinite(+published)||!rule||!exams.includes('only FF grades')){
      links();return result('I couldn’t verify the result date and vacation-exam rule together. Check the current exam notice. [1]')
    }
    const dates=format(published)
    const due=format(new Date(+published+Number(rule[1])*86400000))
    const doc=info=>hits.push(['calendar','Academic calendar · Years 2 & 3 · 2026–27 (PDF)',info,urls['cal1.pdf']+'#page=1'])
    const regular=/\b(regular|original|main exam)\b/.test(q)
    if(!retake||regular||/result (date|out)|when.*results?/.test(q)){
      const results=/\bresults?\b/.test(q)
      const event=mid?(/mse ?1/.test(text)?'MSE1 Examination Central Level':/mse ?2/.test(text)?'MSE2-Pen Paper Exam) Central Level':null):'End Semester Examination (ESE)'
      const entry=event&&calendar.includes(event)&&calendar.split(event)[1].slice(0,80)
      const window=entry&&entry.match(/(\d+)(?:st|nd|rd|th)\s+([A-Za-z]+)'(\d{4}) to (\d+)(?:st|nd|rd|th)\s+([A-Za-z]+)'(\d{4})/)
      if(!results&&(!window||/practical|make[- ]?up/.test(text))){
        links();return result('I couldn’t verify that exam window. Check the paper-specific notice. [1]')
      }
      const range=results?'':window[1]+' '+window[2]+' '+window[3]+' – '+window[4]+' '+window[5]+' '+window[6]
      doc(results?'Scheduled result publication: '+dates:'Scheduled exam window: '+range)
      return result('**'+(results?'Results scheduled for '+dates:'Regular exam window: '+range)+'** [1]\n\n'+label+'. '+(results?'':'Check the date sheet for the individual paper.'))
    }
    doc('Scheduled publication of results for semesters 3 and 5: '+dates+'.')
    hits.push(['exam','KIET examinations · Vacation Exam','Eligible FF grades from the latest end-semester exam qualify for a vacation exam within '+rule[1]+' days of the actual result announcement.',examURL])
    links()
    return result('**Estimated re-exam window: after '+dates+' and by '+due+'.** [1] [2]\n\nThis assumes '+label+' and an eligible FF grade. KIET schedules the vacation exam within '+rule[1]+' days of results. If results move, the window moves too.\n\nI couldn’t verify your exact paper date. Check the exam-cell notice for your course code and registration deadline. [3]')
  }

  return function ask(question,scope='all',history=[]){
    const advice=!localOnly&&support(question,history)
    if(advice&&advice.support!=='general')return advice
    const dates=!localOnly&&schedule(question,history,scope)
    if(dates||advice)return dates||advice
    const current=lookup(question,scope)
    if(history.at(-1)?.support)return current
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

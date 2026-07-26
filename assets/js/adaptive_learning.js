/* Local adaptive learning helper for STAT 102 lesson 5.4. Offline-first. */
(function(){
  if(window.AdaptiveLearning&&window.AdaptiveLearning.__lesson54)return;
  const KEY='stat102_5_4_training_events_v1', MKEY='stat102_5_4_bkt_mastery_v1';
  let models={bkt:null,lr:null},loaded=false,memoryEvents=[];
  let mastery={};try{mastery=JSON.parse(localStorage.getItem(MKEY)||'{}')||{}}catch(e){mastery={}}
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function saveMastery(){try{localStorage.setItem(MKEY,JSON.stringify(mastery))}catch(e){}}
  function loadEvents(){try{return JSON.parse(localStorage.getItem(KEY)||JSON.stringify(memoryEvents))||memoryEvents.slice()}catch(e){return memoryEvents.slice()}}
  function saveEvents(events){memoryEvents=events.slice(-1500);try{localStorage.setItem(KEY,JSON.stringify(memoryEvents))}catch(e){}}
  function difficultyValue(v){v=String(v||'').toLowerCase();if(v.includes('متقدم')||v.includes('صعب')||v==='hard')return 1;if(v.includes('سهل')||v==='easy')return 0;return .5}
  function sigmoid(z){return 1/(1+Math.exp(-clamp(z,-30,30)))}
  window.AdaptiveLearning={__lesson54:true,
    updateBKT:function(skillId,isCorrect){const id=String(skillId||'general'),cfg=models.bkt||{},prior=mastery[id]==null?Number(cfg.prior_mastery||.35):Number(mastery[id]);const learn=Number(cfg.learn_rate||.12),slip=Number(cfg.slip||.10),guess=Number(cfg.guess||.20);const num=isCorrect?prior*(1-slip):prior*slip,den=isCorrect?(prior*(1-slip)+(1-prior)*guess):(prior*slip+(1-prior)*(1-guess));let post=den?num/den:prior;post=post+(1-post)*learn;mastery[id]=clamp(post,.01,.99);saveMastery();return{skill_id:id,prior:prior,mastery:mastery[id]};},
    predictMastery:function(payload){payload=payload||{};const w=(models.lr&&models.lr.weights)||{bias:-.25,difficulty:-.35,attempts_count:-.2,used_help:-.3,time_spent_sec:.12,showed_solution:-.4,bkt_mastery:1.8};const f={difficulty:difficultyValue(payload.difficulty),attempts_count:Math.max(0,Number(payload.attempts_count||1)-1),used_help:payload.used_help?1:0,time_spent_sec:clamp(Number(payload.time_spent_sec||0),0,300)/300,showed_solution:payload.showed_solution?1:0,bkt_mastery:clamp(Number(payload.bkt_mastery==null?.35:payload.bkt_mastery),0,1)};let z=Number(w.bias||0);Object.keys(f).forEach(k=>z+=Number(w[k]||0)*f[k]);const p=clamp(sigmoid(z),.01,.99);return{probability_mastered:p,recommended_support:p>=.75?'none':(p>=.5?'hint':'guided_steps'),features:f,linear_score:z,model_loaded:!!models.lr};},
    collectStudentEvent:function(payload){const events=loadEvents();events.push(Object.assign({lesson:'5.4',timestamp:new Date().toISOString()},payload||{}));saveEvents(events);return{ok:true,count:events.length};},
    exportTrainingData:function(){const events=loadEvents(),blob=new Blob([JSON.stringify({course:'STAT102',lesson:'5.4',events:events},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='stat102_lesson_5_4_training_events.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);return{ok:true,count:events.length};},
    loadModelWeights:function(paths){paths=paths||{};return Promise.all(['bktPath','lrPath'].map(k=>paths[k]?fetch(paths[k]).then(r=>{if(!r.ok)throw new Error(k);return r.json()}):Promise.resolve(null))).then(res=>{models.bkt=res[0]||models.bkt;models.lr=res[1]||models.lr;loaded=!!(models.bkt&&models.lr);if(!loaded)throw new Error('model files not loaded');return{ok:true,loaded:true,bkt_version:models.bkt.version,lr_version:models.lr.version};});},
    getModelStatus:function(){return{loaded:loaded,bkt:!!models.bkt,lr:!!models.lr,bkt_version:models.bkt&&models.bkt.version,lr_version:models.lr&&models.lr.version}},
    getEvents:function(){return loadEvents().slice()},getMastery:function(){return Object.assign({},mastery)}
  };
})();

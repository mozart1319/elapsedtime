(function(){
'use strict';
var LIMITS={seedMax:999999,seedChars:6,totalProblems:12};
var MODES={
  toHour:{label:'To the hour',short:'To the hour'},
  toHalfHour:{label:'To the half hour',short:'To the half hour'},
  toFive:{label:'To the nearest 5 minutes',short:'To the nearest 5 minutes'},
  toMinute:{label:'To the nearest minute',short:'To the nearest minute'},
  mixed:{label:'Mixed — hour, half hour, 5 minutes and minute'}
};
var ALL_KEYS=['toHour','toHalfHour','toFive','toMinute'];
var PER_PAGE=[4,6,9];
function el(id){return document.getElementById(id);}
function mulberry32(seed){var a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
function fmtTime(totalMin){var h=Math.floor(totalMin/60);var m=totalMin%60;if(h===0)h=12;return h+':'+String(m).padStart(2,'0');}
function fmtElapsed(min){if(min<60)return min+' min';var h=Math.floor(min/60),m=min%60;return m?h+' h '+m+' min':h+' h';}
function makeOne(rnd,modeKey){
  var tries=0;
  while(tries<800){
    tries++;
    var startHour=1+Math.floor(rnd()*9); // 1..9
    var startMin=0, elapsed=0;
    if(modeKey==='toHour'){
      startMin=0;
      elapsed=60*(1+Math.floor(rnd()*4)); //1-4h
    }else if(modeKey==='toHalfHour'){
      startMin=rnd()<0.5?0:30;
      elapsed=30*(1+Math.floor(rnd()*7)); //30..210
    }else if(modeKey==='toFive'){
      startMin=5*Math.floor(rnd()*12);
      elapsed=5*(2+Math.floor(rnd()*21)); //10..110 step5
    }else if(modeKey==='toMinute'){
      startMin=Math.floor(rnd()*60);
      elapsed=7+Math.floor(rnd()*126); //7..132
    }else return null;
    var start=startHour*60+startMin;
    var end=start+elapsed;
    if(end>12*60+59) continue;
    // toHour/toHalfHour constraints already by construction; toFive end minute multiple 5
    return {mode:modeKey,start:start,startHour:startHour,startMin:startMin,elapsed:elapsed,end:end};
  }
  return null;
}
function makeProblems(modeKey,seed){
  if(!MODES[modeKey])return [];
  var rnd=mulberry32(seed),seen={},out=[],attempts=0;
  while(out.length<LIMITS.totalProblems&&attempts<10000){
    attempts++;
    var sk=modeKey==='mixed'?ALL_KEYS[Math.floor(rnd()*ALL_KEYS.length)]:modeKey;
    var made=makeOne(rnd,sk);
    if(!made)continue;
    var key=sk+':'+made.start+'+'+made.elapsed;
    if(seen[key])continue;
    seen[key]=1;
    out.push({mode:sk,modeLabel:MODES[sk].short,label:MODES[sk].short,start:made.start,startText:fmtTime(made.start),end:made.end,endText:fmtTime(made.end),elapsed:made.elapsed,elapsedText:fmtElapsed(made.elapsed),elapsedHours:Math.floor(made.elapsed/60),elapsedMins:made.elapsed%60});
  }
  return out;
}
function parseSeed(raw){var s=String(raw||'').trim();if(!s)return{valid:false,error:'Type a seed from 0 to 999999.'};if(!/^[0-9]{1,6}$/.test(s))return{valid:false,error:'Use a seed from 0 to 999999 (digits only).'};return{valid:true,seed:parseInt(s,10)};}
function collect(){
  var modeKey=el('modeSelect').value;
  var perPage=parseInt(el('perPageSelect').value,10);
  var paper=el('paperSelect').value;
  var showHeader=!!el('headerCheck').checked;
  var showAnswerKey=!!el('answerKeyCheck').checked;
  var seedParsed=parseSeed(el('seedInput').value);
  var error='';
  if(!MODES[modeKey])error='Pick a problem type.';
  else if(!seedParsed.valid)error=seedParsed.error;
  else if(PER_PAGE.indexOf(perPage)<0)error='Pick 4, 6 or 9 problems per page.';
  else if(paper!=='Letter'&&paper!=='A4')error='Pick US Letter or A4 paper.';
  var problems=error?[]:makeProblems(modeKey,seedParsed.seed);
  if(!error&&problems.length<LIMITS.totalProblems)error='Could not generate 12 problems for this seed. Try another seed.';
  var problemPages=problems.length?Math.ceil(problems.length/perPage):0;
  var pages=problemPages+(showAnswerKey?problemPages:0);
  return {valid:!error,error:error,mode:modeKey,modeLabel:MODES[modeKey]?MODES[modeKey].label:'',seed:seedParsed.valid?seedParsed.seed:null,perPage:perPage,paper:paper,showHeader:showHeader,showAnswerKey:showAnswerKey,problems:problems,problemPages:problemPages,pages:pages};
}
function addHeader(page,state,title){
  if(state.showHeader){var nd=document.createElement('div');nd.className='name-date';var n=document.createElement('span');n.className='nd';n.textContent='Name:';var dd=document.createElement('span');dd.className='nd date';dd.textContent='Date:';nd.appendChild(n);nd.appendChild(dd);page.appendChild(nd);}
  var head=document.createElement('div');head.className='page-head';var ht=document.createElement('span');ht.className='head-title';ht.textContent=title;head.appendChild(ht);page.appendChild(head);
}
function makeProblemCard(p,num,answer){
  var card=document.createElement('div');card.className='problem-card elapsed-card';
  card.setAttribute('data-start',String(p.start));card.setAttribute('data-end',String(p.end));card.setAttribute('data-elapsed',String(p.elapsed));card.setAttribute('data-mode',p.mode);
  var top=document.createElement('div');top.className='problem-top';
  var no=document.createElement('span');no.className='problem-no';no.textContent=String(num)+'.';
  var expr=document.createElement('span');expr.className='problem-number elapsed-label';expr.textContent=p.label;
  top.appendChild(no);top.appendChild(expr);card.appendChild(top);
  function row(label,value,kind){
    var r=document.createElement('div');r.className='time-row';
    var l=document.createElement('span');l.className='time-label';l.textContent=label;r.appendChild(l);
    var v=document.createElement('span');v.className='time-value'+(answer&&kind!=='start'?' filled':'');v.setAttribute('data-kind',kind);
    v.textContent=kind==='start'?value:(answer?value:'');
    r.appendChild(v);return r;
  }
  card.appendChild(row('Start',p.startText,'start'));
  card.appendChild(row('End',p.endText,'end'));
  card.appendChild(row('Elapsed',p.elapsedText,'elapsed'));
  return card;
}
function makePage(state,problems,startIndex,answer){
  var page=document.createElement('div');page.className='sheet-page per-'+state.perPage+(answer?' answer-page':'');page.setAttribute('data-paper',state.paper);
  addHeader(page,state,answer?'Answer key — elapsed time':'Elapsed time practice');
  var grid=document.createElement('div');grid.className='problem-grid';
  problems.forEach(function(p,i){grid.appendChild(makeProblemCard(p,startIndex+i+1,answer));});
  page.appendChild(grid);return page;
}
function render(){
  var state=collect();var sheet=el('sheet');sheet.setAttribute('data-paper',state.paper);
  document.getElementById('pageRule').textContent='@page { size: '+state.paper+' portrait; margin: 0; }';
  var err=el('formError');if(state.error){err.textContent=state.error;err.hidden=false;}else{err.hidden=true;err.textContent='';}
  el('printBtn').disabled=!state.valid;
  while(sheet.firstChild)sheet.removeChild(sheet.firstChild);
  if(!state.valid){var box=document.createElement('div');box.className='chart-error';box.textContent=state.error;sheet.appendChild(box);el('sheetInfo').textContent='Fix the highlighted field and the sheet will redraw.';window.__elapsedState=state;return state;}
  for(var start=0;start<state.problems.length;start+=state.perPage){sheet.appendChild(makePage(state,state.problems.slice(start,start+state.perPage),start,false));}
  if(state.showAnswerKey){for(var a=0;a<state.problems.length;a+=state.perPage){sheet.appendChild(makePage(state,state.problems.slice(a,a+state.perPage),a,true));}}
  el('sheetInfo').textContent=state.problems.length+' problems ('+state.perPage+' per page, '+state.problemPages+' problem page'+(state.problemPages===1?'':'s')+(state.showAnswerKey?', plus '+state.problemPages+' answer key page'+(state.problemPages===1?'':'s'):'')+') for '+state.modeLabel.toLowerCase()+'.';
  window.__elapsedState=state;return state;
}
['modeSelect','seedInput','perPageSelect','paperSelect','headerCheck','answerKeyCheck'].forEach(function(id){var n=el(id);if(!n)return;n.addEventListener('input',render);n.addEventListener('change',render);n.addEventListener('click',function(){setTimeout(render,0);});});
el('printBtn').addEventListener('click',function(){if((window.__elapsedState||collect()).valid)window.print();});
window.ElapsedTime={getState:function(){return window.__elapsedState||collect();},parseSeed:parseSeed,makeProblems:makeProblems,fmtTime:fmtTime,fmtElapsed:fmtElapsed,limits:LIMITS,modes:MODES};
if('serviceWorker' in navigator&&location.protocol.indexOf('http')===0){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}
render();
})();

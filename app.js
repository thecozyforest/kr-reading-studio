'use strict';
const el=id=>document.getElementById(id);
const safe=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=value=>JSON.parse(JSON.stringify(value));
let toastTimer;
function say(message){el('toast').textContent=message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el('toast').textContent='',4400)}
function fileActions(type,name,read,validate,load) {
  el('save').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({type,version:1,data:read()},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);say('작업 파일을 저장했습니다.')};
  el('open').onclick=()=>el('file').click();
  el('file').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>4000000)throw Error();const v=JSON.parse((await file.text()).replace(/^\uFEFF/,''));if(v.type!==type||v.version!==1||!validate(v.data))throw Error();if(confirm('현재 작업을 이 파일의 내용으로 바꿀까요?')){load(v.data);say('작업 파일을 열었습니다.')}}catch{say('이 앱에서 저장한 작업 파일을 선택해 주세요.')}finally{e.target.value=''}};
}
document.addEventListener('submit',e=>e.preventDefault());
window.addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden';document.querySelectorAll('input:not([type=checkbox]),textarea').forEach(f=>f.value='')});
window.addEventListener('pageshow',e=>{if(e.persisted||performance.getEntriesByType('navigation')[0]?.type==='back_forward')location.reload()});
const demo={titleField:'자리를 옮긴 안내판',passage:'점심시간이면 학생들은 | 운동장 창고에서 줄넘기를 빌렸다. 반납함은 창고 안쪽에 있어서 | 문을 닫은 뒤에는 줄넘기를 돌려주기 어려웠다.\n담당 학생들은 반납함을 복도로 옮기고 | 창고 문에는 새 위치를 알리는 안내판을 붙였다. 이튿날에는 늦게 온 학생도 | 기다리지 않고 줄넘기를 반납했다.',question:'학생들이 반납함을 옮긴 까닭을 글에서 찾아 한 문장으로 쓰세요.',glossary:'반납 = 빌린 물건을 돌려줌\n위치 = 어떤 것이 있는 자리',steps:'무엇을 옮겼는지 동그라미를 치세요.\n옮기기 전에 겪은 불편이 나오는 구절에 밑줄을 그으세요.\n그 구절을 바탕으로 까닭을 한 문장으로 쓰세요.',chunk:true,words:true,actions:true,mode:'help',transfer:'도서실의 우산 대출 공책은 사서 선생님 책상 위에 있었다. 점심시간에는 여러 학생이 한꺼번에 책상 앞으로 몰렸다. 도서부는 우산꽂이 옆에 작은 받침대를 놓고 그 위에 공책을 옮겼다.',transferQ:'도서부가 공책을 옮긴 까닭을 글에서 찾아 한 문장으로 쓰세요.'};

const fields=['titleField','passage','question','glossary','steps','transfer','transferQ'],checks=['chunk','words','actions'];
const captions={help:'읽기 도움판',solo:'같은 글 · 혼자 읽기',transfer:'새 지문 · 혼자 읽기'};
let project=clone(demo);
function valid(p){return p&&fields.every(k=>typeof p[k]==='string')&&checks.every(k=>typeof p[k]==='boolean')&&['help','solo','transfer','pair'].includes(p.mode)}
function activate(pane){document.querySelectorAll('[data-pane]').forEach(b=>{const on=b.dataset.pane===pane;b.setAttribute('aria-pressed',String(on));el(b.dataset.pane).hidden=!on})}
document.querySelectorAll('[data-pane]').forEach(b=>b.onclick=()=>activate(b.dataset.pane));
function sheet(kind){
 const help=kind==='help',fresh=kind==='transfer',p=project,paragraph=fresh?p.transfer:p.passage,q=fresh?p.transferQ:p.question;
 const lines=text=>text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 const vocab=lines(p.glossary).map(v=>{const i=v.indexOf('=');return i<0?'<p>'+safe(v)+'</p>':'<p><b>'+safe(v.slice(0,i).trim())+'</b>　'+safe(v.slice(i+1).trim())+'</p>'}).join('');
 const steps=lines(p.steps).map(v=>'<li>'+safe(v)+'</li>').join('');
 return '<article class="reading-sheet"><div class="edition"><span>'+captions[kind]+'</span><span>국어 읽기 활동지</span></div><h2>'+safe(p.titleField||'제목 없는 활동지')+'</h2><div class="excerpt">'+safe(paragraph).replace(/\s*\|\s*/g,help&&p.chunk?' <b class="pause">/</b> ':' ')+'</div>'+(help&&p.words&&vocab?'<section class="lexicon"><h3>낱말 풀이</h3>'+vocab+'</section>':'')+'<section class="stanza"><h3>읽고 답하기</h3><p class="text">'+safe(q)+'</p></section>'+(help&&p.actions&&steps?'<section class="stanza"><h3>문제 풀이 단계</h3><ol>'+steps+'</ol></section>':'')+'<section class="stanza"><h3>글에서 찾은 근거</h3><div class="rule"></div><h3>나의 답 한 문장</h3><div class="rule"></div></section></article>';
}
function paint(){const mode=project.mode;const pages=(mode==='pair'?['help','solo']:[mode]).map(sheet).join('');el('paper').innerHTML=pages;el('preview').innerHTML=pages;document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));const ready=mode==='transfer'?project.transfer.trim()&&project.transferQ.trim():project.passage.trim()&&project.question.trim();el('print').disabled=!ready;el('note').textContent=ready?(mode==='pair'?'두 활동지를 각각 새 쪽에서 인쇄합니다.':'선택한 판을 인쇄하거나 PDF로 저장할 수 있습니다.'):(mode==='transfer'?'새 지문과 질문을 입력하세요.':'함께 읽을 글과 공통 질문을 입력하세요.')}
function load(p){project=clone(p);for(const k of fields)el(k).value=p[k];for(const k of checks)el(k).checked=p[k];paint()}
for(const k of fields)el(k).oninput=()=>{project[k]=el(k).value;paint()};for(const k of checks)el(k).onchange=()=>{project[k]=el(k).checked;paint()};
el('modes').onclick=e=>{const b=e.target.closest('[data-mode]');if(b){project.mode=b.dataset.mode;paint()}};
el('print').onclick=()=>window.print();
el('markPause').onclick=()=>{const p=el('passage');p.setRangeText(' | ',p.selectionEnd,p.selectionEnd,'end');project.passage=p.value;p.focus();paint()};
el('blank').onclick=()=>{if(!confirm('현재 내용을 비우고 새 활동지를 만들까요?'))return;const p=clone(demo);fields.forEach(k=>p[k]='');load(p);activate('original');el('titleField').focus()};
el('demo').onclick=()=>{if(confirm('현재 내용을 예시 활동지로 바꿀까요?')){load(demo);activate('original')}};
fileActions('korean-field-20261202-reading','읽는 사이_활동지',()=>project,valid,load);load(project);

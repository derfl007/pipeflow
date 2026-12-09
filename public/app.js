const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]; let settings, rows=[], filter='all', timer, selectedRepo='', selectedPipeline='', jobRequest=0;
const demo=[{id:'2841',name:'Build & deploy',project:'acme / storefront',branch:'main',status:'running',provider:'GitHub',created:new Date(Date.now()-154000).toISOString(),estimateSeconds:260},{id:'2840',name:'Tests & quality',project:'acme / design-system',branch:'feature/new-tokens',status:'running',provider:'GitLab',created:new Date(Date.now()-78000).toISOString(),estimateSeconds:180},{id:'2839',name:'Production release',project:'acme / api-service',branch:'main',status:'success',provider:'GitHub',created:new Date(Date.now()-1200000).toISOString(),updated:new Date(Date.now()-900000).toISOString()},{id:'2838',name:'Integration tests',project:'acme / dashboard',branch:'fix/auth-flow',status:'failed',provider:'GitLab',created:new Date(Date.now()-2400000).toISOString(),updated:new Date(Date.now()-2200000).toISOString()}];
const safeUrl=x=>{try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ago(date){let n=Math.max(0,Math.floor((Date.now()-Date.parse(date))/1000));return n<60?'just now':n<3600?`${Math.floor(n/60)}m ago`:n<86400?`${Math.floor(n/3600)}h ago`:`${Math.floor(n/86400)}d ago`}
function remaining(r){if(r.status==='running'&&r.estimateSeconds){let n=Math.max(0,r.estimateSeconds-(Date.now()-Date.parse(r.created))/1000);return n?`~${Math.ceil(n/60)} min left (${r.estimateBasis||'history'})`:'Taking longer';}return r.status==='running'?'Estimating…':r.status==='pending'?'Waiting to start':ago(r.updated||r.created)}
function render(){const shown=rows.filter(r=>filter==='all'||r.status===filter); $('#total').textContent=String(rows.length).padStart(2,'0');$('#running').textContent=String(rows.filter(r=>r.status==='running').length).padStart(2,'0');$('#passed').textContent=String(rows.filter(r=>r.status==='success').length).padStart(2,'0');$('#failed').textContent=String(rows.filter(r=>r.status==='failed').length).padStart(2,'0');$('#flow-count').textContent=String(shown.length).padStart(2,'0');$('#demo-tag').classList.toggle('hidden',settings.accounts.length>0);$('#pipe-list').classList.toggle('paused',!settings.appearance.motion);$('#pipe-list').innerHTML=shown.slice(0,8).map(r=>{let color=r.status==='failed'?'#f4a16d':r.status==='success'?'#6ddba5':r.status==='pending'?'#91a293':'var(--flow)',fill=r.status==='running'?Math.min(90,Math.max(14,r.estimateSeconds?(Date.now()-Date.parse(r.created))/1000/r.estimateSeconds*100:45)):r.status==='pending'?8:100;return `<div class="pipe-row" style="--pipe-color:${color};--fill:${fill}%;--speed:${Number(settings.appearance.speed)||1}"><div class="pipe-name">${esc(r.name)}<small>${esc(r.project)} · ${esc(r.branch||'unknown')}</small></div><div class="pipe-track"><div class="pipe-liquid"></div></div><div class="pipe-end"><div class="orb"></div><div><strong>${esc(r.status)}</strong><small>${esc(remaining(r))}</small></div></div></div>`}).join('')||'<div class="empty">No pipelines to show here yet.</div>';updatePipelineSelect(shown);$('#activity').innerHTML=rows.slice(0,6).map(r=>`<div class="activity-row"><div><strong>${esc(r.name)}</strong><small>${esc(r.project)} ${safeUrl(r.url)?`· <a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener" style="color:var(--action)">Open ↗</a>`:''}</small></div><span>⑂ &nbsp; ${esc(r.branch||'unknown')}</span><span>${esc(ago(r.created))}</span><span class="badge ${esc(r.status)}">● &nbsp;${esc(r.status)}</span></div>`).join('')||'<div class="empty">Connect a project to see its recent activity.</div>'}
const pipelineId=r=>JSON.stringify([r.accountId,r.project,r.id]);
function publishScene(scene){
 window.pipelineSceneData={...scene,appearance:settings.appearance};
 window.dispatchEvent(new CustomEvent('pipeline-scene-update',{detail:window.pipelineSceneData}));
}
function updatePipelineSelect(shown){
 const select=$('#pipeline-select'), repos=new Map(), accounts=new Map(settings.accounts.map(a=>[a.id,a]));
 function addRepo(host,project,provider){
  const key=JSON.stringify([host,project]);
  if(!repos.has(key))repos.set(key,{key,name:project,provider,count:0});
  return key;
 }
 for(const a of settings.accounts)for(const project of a.projects)addRepo(a.url,project,a.name);
 const matches=[];
 for(const r of rows){
  const key=addRepo(accounts.get(r.accountId)?.url||r.provider,r.project,r.provider);
  if(!shown.includes(r))continue;
  repos.get(key).count++;
  if(key===selectedRepo)matches.push(r);
 }
 if(!repos.has(selectedRepo))selectedRepo='';
 if(!matches.some(r=>pipelineId(r)===selectedPipeline))selectedPipeline='';
 const repo=repos.get(selectedRepo);
 $('label[for="pipeline-select"]').textContent=repo?'PIPELINE':'REPOSITORY';
 const available=[...repos.values()].filter(r=>filter==='all'||r.count);
 if(!repo){
  select.replaceChildren(new Option('Repository overview',''),...available.map(r=>new Option(r.name+' · '+r.provider,r.key)));
  $('#jobs-note').textContent=available.length?'Select a repository to explore its pipelines':'No repositories match this view';
  $('#map-label').textContent='REPOSITORIES';
  jobRequest++;
  publishScene({repositories:available});
  return;
 }
 select.replaceChildren(new Option('Repository pipelines',''),...matches.map(r=>new Option(`${r.name} · ${r.review||r.branch||'Unknown branch'} · #${r.id}`,pipelineId(r))));
 select.value=selectedPipeline;
 if(!selectedPipeline){
  jobRequest++;
  $('#jobs-note').textContent=matches.length?'Click a pipeline to explore its jobs':'No pipelines match this view';
  $('#map-label').textContent=repo.name;
  publishScene({pipelines:matches,repositoryKey:repo.key});
 }

}
function selectPipeline(id){
 const run=rows.find(r=>pipelineId(r)===id);
 if(!id || !run){
  selectedPipeline='';
  updatePipelineSelect(rows.filter(r=>filter==='all'||r.status===filter));
  return;
 }
 selectedPipeline=id;
 $('#pipeline-select').value=id;
 $('#map-label').textContent=[run.project,run.name,run.review||run.branch].filter(Boolean).join(' / ');
 publishScene({pipeline:run,jobs:[],loading:true});
 loadJobs();
}
async function loadJobs(){const request=++jobRequest,r=rows.find(x=>pipelineId(x)===selectedPipeline);if(!r)return;
$('#jobs-note').textContent='Loading jobs…';let data;try{if(!settings.accounts.length){const releasing=r.id==='2840';
 const states=r.status==='success'?Array(5).fill('success'):r.status==='failed'?['success','success','failed','success','pending']:['success','success',releasing?'success':'running','success',releasing?'running':'pending'];
 const names=['Checkout','Build app','Unit tests','Lint','Deploy'], stages=['prepare','build','test','test','deploy'];
 data={ordering:'stage',jobs:names.map((name,i)=>({id:String(i+1),name,stage:stages[i],status:states[i],started:new Date(Date.parse(r.created)+45000).toISOString(),estimateSeconds:releasing?80:150}))}}else{const response=await fetch(`/api/jobs?account=${encodeURIComponent(r.accountId)}&project=${encodeURIComponent(r.project)}&pipeline=${encodeURIComponent(r.id)}`);data=await response.json();if(!response.ok)throw Error(data.error||'Could not load jobs');}if(request!==jobRequest)return;$('#jobs-note').textContent=data.ordering==='stage'?'Jobs grouped by GitLab stage · dependencies may differ':'Job dependencies unavailable from provider';publishScene({pipeline:r,jobs:data.jobs,ordering:data.ordering});}catch(e){if(request!==jobRequest)return;$('#jobs-note').textContent=`Could not load jobs: ${e.message}`;publishScene({pipeline:r,jobs:[]});}}
function selectRepository(key){
 selectedRepo=key;
 selectPipeline('');
}
$('#pipeline-select').onchange=e=>selectedRepo?selectPipeline(e.target.value):selectRepository(e.target.value);
$('#workspace-back').onclick=()=>selectedPipeline?selectPipeline(''):selectRepository('');
window.addEventListener('repository-open',e=>selectRepository(e.detail.key));
window.addEventListener('pipeline-open',e=>selectPipeline(pipelineId(e.detail)));

function apply(){document.documentElement.style.setProperty('--accent',settings.appearance.accent);document.documentElement.style.setProperty('--flow',settings.appearance.flow);$('#accent').value=settings.appearance.accent;$('#flow').value=settings.appearance.flow;$('#speed').value=settings.appearance.speed;$('#motion').checked=settings.appearance.motion;$('#interval').value=settings.interval;renderAccounts()}
const repositoryBrowsers=new WeakMap();
const restartMessage='Pipeflow’s local server is running an older version. Quit Pipeflow completely and reopen it to browse and save repositories.';
function showNotice(message){
 $('#notice').textContent=message;
 $('#notice').classList.remove('hidden');
}
async function readSettings(response){
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Could not load settings');
 if(!Array.isArray(data.accounts))throw Error('Pipeflow returned unexpected settings');
 return {...data,accounts:data.accounts.map(account=>({
  ...account,projects:Array.isArray(account.projects)?account.projects:account.project?[account.project]:[]
 }))};
}
function renderAccounts(){
 $('#empty-account').classList.toggle('hidden',settings.accounts.length>0);
 $('#accounts').innerHTML=settings.accounts.map((account,index)=>`
  <div class="account" data-index="${index}">
   <div class="account-title"><strong>Account ${index+1}</strong><button class="remove" data-action="remove-account">Remove account</button></div>
   <div class="account-grid">
    <label>Display name<input data-field="name" value="${esc(account.name)}" placeholder="My team"></label>
    <label>Provider<select data-field="type">
     <option value="github" ${account.type==='github'?'selected':''}>GitHub</option>
     <option value="gitlab" ${account.type==='gitlab'?'selected':''}>GitLab</option>
     <option value="forgejo" ${account.type==='forgejo'?'selected':''}>Forgejo</option>
    </select></label>
    <label>Instance URL<input data-field="url" value="${esc(account.url)}" placeholder="https://git.example.com"></label>
    <label>Access token<input data-field="token" type="password" value="${esc(account.token)}" placeholder="${account.hasToken?'Saved · leave blank to keep':'Enter a read-only token'}"></label>
   </div>
   <div class="repository-picker">
    <div class="account-title"><strong>Monitored repositories</strong><button class="outline" data-action="browse">Browse repositories</button></div>
    <div class="selected-repositories"></div>
    <details class="manual-repository">
     <summary>Add by path</summary>
     <label>Repository path<input data-manual placeholder="owner/repository"><button class="outline" data-action="manual-add">Add</button></label>
    </details>
    <p class="repository-status" role="status"></p>
    <div class="repository-results"></div>
   </div>
  </div>`).join('');
 $$('#accounts .account').forEach((row,index)=>renderRepositories(row,settings.accounts[index]));
}
function renderRepositories(row,account){
 const browser=repositoryBrowsers.get(account);
 const results=row.querySelector('.repository-results');
 const scrollTop=results.querySelector('.repository-options')?.scrollTop||0;
 row.querySelector('.selected-repositories').innerHTML=account.projects.map(project=>`
  <div><span>${esc(project)}</span><button class="remove" data-action="remove-project" data-project="${esc(project)}" aria-label="Remove ${esc(project)}">Remove</button></div>`).join('')||'<p>No repositories selected.</p>';
 row.querySelector('[data-action="browse"]').disabled=!!browser?.loading;
 row.querySelector('.repository-status').textContent=browser?.loading?'Fetching repositories…':
  browser?.error || (browser?.projects.length?'Select repositories to monitor, then save changes.':browser?'No repositories found.':'');
 results.innerHTML=browser?`
  <div class="repository-options">${browser.projects.map(project=>`
   <label><input type="checkbox" data-project="${esc(project)}" ${account.projects.includes(project)?'checked':''}>${esc(project)}</label>`).join('')}</div>
  ${browser.nextPage?`<button class="outline" data-action="more" ${browser.loading?'disabled':''}>Load more</button>`:''}`:'';
 if(browser)results.querySelector('.repository-options').scrollTop=scrollTop;
}
async function browseRepositories(account,page){
 if(!settings.supportsRepositoryBrowsing){showNotice(restartMessage);return}
 const browser=page===1?{projects:[],nextPage:null}:repositoryBrowsers.get(account);
 repositoryBrowsers.set(account,browser);
 function update(){
  const index=settings.accounts.indexOf(account);
  if(index>=0 && repositoryBrowsers.get(account)===browser)
   renderRepositories($('#accounts').children[index],account);
 }
 browser.loading=true;
 browser.error='';
 update();
 try{
  const response=await fetch('/api/repositories',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id:account.id,type:account.type,url:account.url,token:account.token,page})
  });
  if(response.status===404)throw Error(restartMessage);
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Could not fetch repositories');
  if(!Array.isArray(result.repositories))throw Error('Pipeflow returned an unexpected repository list');
  browser.projects=[...new Set([...browser.projects,...result.repositories])];
  browser.nextPage=result.nextPage;
 }catch(error){browser.error=error.message}
 finally{browser.loading=false;update()}
}
function setProject(row,account,project,selected){
 if(!project)return;
 account.projects=selected?[...new Set([...account.projects,project])]:account.projects.filter(path=>path!==project);
 renderRepositories(row,account);
}
async function load(){let r=await fetch('/api/pipelines'),data=await r.json();if(!r.ok||!Array.isArray(data.pipelines)){const label=$('#live-label');label.textContent='REFRESH FAILED';label.title=data.error||'Pipeflow returned an unexpected pipeline list';return}rows=settings.accounts.length?data.pipelines:demo;$('#live-label').textContent=data.errors?.length?`${data.errors.length} CONNECTION ERROR`:'LIVE MONITORING';$('#live-label').title=(data.errors||[]).map(e=>`${e.account} · ${e.project}: ${e.error}`).join('\n');render();if(selectedPipeline)await loadJobs()}
function schedule(){clearInterval(timer);timer=setInterval(load,settings.interval*1000)}
function view(name){$$('.view').forEach(x=>x.classList.toggle('hidden',x.id!==name));$$('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===name));$('#crumb').textContent=name.toUpperCase()}
$$('.nav').forEach(b=>b.onclick=()=>view(b.dataset.view));$('#customize').onclick=()=>view('settings');$('#refresh').onclick=load;$$('.filter').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;$$('.filter').forEach(x=>x.classList.toggle('active-filter',x===b));render()});$('#add-account').onclick=()=>{
 settings.accounts.push({name:'',type:'github',url:'https://github.com',projects:[]});
 renderAccounts();
};
const accountFor=row=>settings.accounts[Number(row.dataset.index)];
$('#accounts').oninput=e=>{
 const {field}=e.target.dataset;
 if(!field)return;
 const row=e.target.closest('.account'),account=accountFor(row);
 account[field]=e.target.value;
 if(field==='url'||field==='token'){
  repositoryBrowsers.delete(account);
  renderRepositories(row,account);
 }
};
$('#accounts').onchange=e=>{
 const row=e.target.closest('.account'),account=accountFor(row);
 if(e.target.dataset.field==='type'){
  account.url={github:'https://github.com',gitlab:'https://gitlab.com',forgejo:''}[account.type];
  account.token='';
  account.hasToken=false;
  repositoryBrowsers.delete(account);
  renderAccounts();
 }else if(e.target.matches('input[data-project]')){
  setProject(row,account,e.target.dataset.project,e.target.checked);
  for(const checkbox of row.querySelectorAll('input[data-project]')){
   if(checkbox.dataset.project===e.target.dataset.project){checkbox.focus();break}
  }
 }
};
$('#accounts').onclick=e=>{
 const {action,project}=e.target.dataset;
 if(!action)return;
 const row=e.target.closest('.account'),account=accountFor(row);
 if(action==='remove-account'){
  settings.accounts.splice(Number(row.dataset.index),1);
  renderAccounts();
 }else if(action==='remove-project'){
  setProject(row,account,project,false);
 }else if(action==='browse'){
  browseRepositories(account,1);
 }else if(action==='more'){
  browseRepositories(account,repositoryBrowsers.get(account).nextPage);
 }else if(action==='manual-add'){
  const input=row.querySelector('[data-manual]');
  setProject(row,account,input.value.trim(),true);
  input.value='';
  input.focus();
 }
};
$('#save').onclick=async()=>{
 if(!settings)return;
 if(!settings.supportsRepositoryBrowsing){showNotice(restartMessage);return}
 const draft={...settings,appearance:{
  accent:$('#accent').value,flow:$('#flow').value,speed:Number($('#speed').value),motion:$('#motion').checked
 },interval:Number($('#interval').value)};
 $('#save').disabled=true;
 try{
  settings=await readSettings(await fetch('/api/settings',{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)
  }));
  apply();
  schedule();
  showNotice('Settings saved. Your workspace is ready.');
  await load();
 }catch(error){showNotice(error.message)}
 finally{$('#save').disabled=false}
};
(async()=>{
 try{
  settings=await readSettings(await fetch('/api/settings'));
  apply();
  if(!settings.supportsRepositoryBrowsing)showNotice(restartMessage);
  await load();
  schedule();
 }catch(error){showNotice(error.message)}
})();

const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = __dirname, dataDir = process.env.PIPEFLOW_DATA || path.join(root,'.pipeflow');
const file = () => path.join(dataDir,'settings.json');
const defaults = { accounts: [], appearance: { accent:'#487f7a', flow:'#acd687', speed:1, motion:true }, interval:60 };
let state; try { state = {...defaults,...JSON.parse(fs.readFileSync(file(),'utf8'))}; } catch { state = structuredClone(defaults); }
state.accounts = state.accounts.map(({project, ...account}) => ({
 ...account, projects: account.projects ?? (project ? [project] : [])
}));
const cache = new Map(), pending = new Map();
function save(next){ fs.mkdirSync(dataDir,{recursive:true,mode:0o700}); fs.writeFileSync(file(),JSON.stringify(next,null,2),{mode:0o600}); }
function safe(){ return {...state,supportsRepositoryBrowsing:true,accounts:state.accounts.map(({token,...a})=>({...a,hasToken:!!token}))}; }
function json(res,code,value){res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));}
async function api(url,account,withPagination=false){
 const key=JSON.stringify([account.id,account.type,crypto.createHash('sha256').update(account.token||'').digest('hex'),url,withPagination]), old=cache.get(key), now=Date.now();
 if(old && now<old.until) return old.data;
 if(pending.has(key)) return pending.get(key);
 const task=(async()=>{const headers={'Accept':'application/json','User-Agent':'Pipeflow'}; if(account.token) headers[account.type==='gitlab'?'PRIVATE-TOKEN':'Authorization']=account.type==='gitlab'?account.token:`Bearer ${account.token}`;
 const response=await fetch(url,{headers,signal:AbortSignal.timeout(15000),redirect:'error'}); if(!response.ok){ const error=new Error(`Provider returned ${response.status}${response.status===429?' (rate limited)':''}`); if(old){old.until=now+60000;return old.data;} throw error; }
 const body=await response.json();
 if(withPagination && !Array.isArray(body))throw Error("Provider returned an unexpected repository list");
 const data=withPagination ? {
  items:body,
  hasNext:response.headers.has('link') ? /rel="next"/.test(response.headers.get('link')) :
   response.headers.has('x-next-page') ? !!response.headers.get('x-next-page') : body.length===50
 } : body;
 let ttl=Math.max(30000,(Number(state.interval)||60)*1000); const remaining=Number(response.headers.get('x-ratelimit-remaining')); if(response.headers.has('x-ratelimit-remaining') && remaining<20) ttl=Math.max(ttl,300000); cache.set(key,{data,until:now+ttl}); return data;})().finally(()=>pending.delete(key)); pending.set(key,task); return task;
}
function normalizeStatus(s){s=(s||'').toLowerCase(); if(['success','passed','completed'].includes(s)) return 'success'; if(['failure','failed','error','timed_out','action_required'].includes(s)) return 'failed'; if(['running','in_progress'].includes(s)) return 'running'; if(['pending','queued','waiting','created','requested','scheduled','manual','blocked','waiting_for_resource','preparing'].includes(s)) return 'pending'; return 'stopped';}
function providerApi({type,url}){
 if(type==='gitlab') return `${url}/api/v4`;
 if(type==='github') return url==='https://github.com'?'https://api.github.com':`${url}/api/v3`;
 return `${url}/api/v1`;
}

function connection(input){
 const url=new URL(input.url);
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash) throw Error('Invalid provider URL');
 if(!['github','gitlab','forgejo'].includes(input.type)) throw Error('Invalid provider');
 const normalizedUrl=url.href.replace(/\/+$/,'');
 const saved=state.accounts.find(account=>account.id===input.id);
 const sameProvider=saved?.type===input.type && saved.url===normalizedUrl;
 return {
  id:saved?.id||crypto.randomUUID(),
  name:String(input.name||input.type),
  type:input.type,
  url:normalizedUrl,
  token:String(input.token||(sameProvider && saved.token)||'')
 };
}

async function repositories(input){
 const account=connection(input);
 if(!account.token) throw Error('Enter an access token to browse repositories');
 const page=input.page??1;
 if(!Number.isSafeInteger(page)||page<1) throw Error('Invalid page');
 const endpoint=account.type==='gitlab'?'projects?membership=true&per_page=50':
  account.type==='forgejo'?'user/repos?limit=50':'user/repos?per_page=50';
 const {items,hasNext}=await api(`${providerApi(account)}/${endpoint}&page=${page}`,{
  ...account,id:input.id||'discovery'
 },true);
 return {
  repositories:[...new Set(items.map(item=>item.path_with_namespace||item.full_name).filter(Boolean))],
  nextPage:hasNext?page+1:null
 };
}

async function readJson(req){
 let body='';
 for await(const chunk of req){
  body+=chunk;
  if(body.length>100000) throw Error('Request too large');
 }
 return JSON.parse(body);
}

async function pipelines(a){
 const prefix=providerApi(a); let items,repo=a.project;
 if(a.type==='gitlab') {const p=encodeURIComponent(repo); const project=await api(`${prefix}/projects/${p}`,a); items=await api(`${prefix}/projects/${p}/pipelines?per_page=30`,a); return items.map(x=>({defaultBranch:project.default_branch,id:String(x.id),name:x.name||`Pipeline #${x.iid||x.id}`,branch:x.ref,review:x.merge_request?.title,status:normalizeStatus(x.status),created:x.created_at,updated:x.updated_at,url:x.web_url,sha:x.sha,provider:a.name,project:repo,accountId:a.id}));}
 const [owner,name]=repo.split('/'); if(!owner||!name) throw Error('Project must be owner/repository');
 const project=await api(`${prefix}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,a); const data=await api(`${prefix}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions/runs?per_page=30&limit=30`,a); items=data.workflow_runs||data.runs||[];
 return items.map(x=>({defaultBranch:project.default_branch,id:String(x.id),workflow:x.workflow_id||x.path,name:x.name||x.display_title||`Run #${x.run_number||x.id}`,branch:x.head_branch||x.branch,review:x.pull_requests?.[0]?.title||(x.event==='pull_request'?x.display_title:undefined),status:normalizeStatus(x.conclusion||x.status),created:x.created_at,updated:x.updated_at,url:x.html_url||x.url,sha:x.head_sha||x.sha,provider:a.name,project:repo,accountId:a.id}));
}
async function pipelineJobs(a, id){
 const prefix=providerApi(a); let jobs;
 if(a.type==='gitlab') {const data=await api(`${prefix}/projects/${encodeURIComponent(a.project)}/pipelines/${encodeURIComponent(id)}/jobs?per_page=100`,a); jobs=data.slice().reverse().map(j=>({id:String(j.id),name:j.name,stage:j.stage||'jobs',status:normalizeStatus(j.status),started:j.started_at,finished:j.finished_at,duration:j.duration,url:j.web_url})); return {jobs,ordering:'stage'};}
 const [owner,name]=a.project.split('/');
 const data=await api(`${prefix}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/actions/runs/${encodeURIComponent(id)}/jobs?per_page=100&limit=100`,a);
 jobs=(data.jobs||[]).map(j=>({id:String(j.id),name:j.name,stage:'Jobs',status:normalizeStatus(j.conclusion||j.status),started:j.started_at,finished:j.completed_at,url:j.html_url}));return {jobs,ordering:'unknown'};
}

async function jobsWithHistory(account, id) {
 const current = await pipelineJobs(account, id);
 if (!current.jobs.some(job => job.status === 'running')) return current;
 let runs;
 try { runs = await pipelines(account); } catch { return current; }
 const run = runs.find(row => row.id === id);
 if (!run) return current;
 const previous = runs.filter(row => row.status === 'success' && row.id !== id &&
  Date.parse(row.created) < Date.parse(run.created) &&
  (!run.workflow || row.workflow === run.workflow));
 previous.sort((a,b) => Number(b.branch === run.branch) - Number(a.branch === run.branch) ||
  Date.parse(b.created) - Date.parse(a.created));
 const samples = await Promise.allSettled(previous.slice(0,3).map(row => pipelineJobs(account,row.id)));
 const history = samples.filter(sample => sample.status === 'fulfilled').flatMap(sample => sample.value.jobs);
 for (const job of current.jobs) {
  if (job.status !== 'running') continue;
  const times = history.filter(old => old.status === 'success' && old.name === job.name && old.stage === job.stage)
   .map(old => old.duration || (Date.parse(old.finished)-Date.parse(old.started))/1000)
   .filter(seconds => Number.isFinite(seconds) && seconds > 0).sort((a,b) => a-b);
  if (times.length) job.estimateSeconds = (times[Math.floor((times.length-1)/2)] + times[Math.floor(times.length/2)])/2;
 }
 return current;
}

function estimate(rows){for(const r of rows){if(r.status!=='running'&&r.status!=='pending')continue; const durations=branch=>rows.filter(x=>x.project===r.project && x.accountId===r.accountId && x.branch===branch && ['success','failed'].includes(x.status) && x.created && x.updated).map(x=>(Date.parse(x.updated)-Date.parse(x.created))/1000).filter(x=>x>0&&x<86400).sort((a,b)=>a-b); let history=durations(r.branch), basis='branch history'; if(!history.length && r.defaultBranch){history=durations(r.defaultBranch);basis='default branch history';} if(history.length){r.estimateSeconds=history[Math.floor(history.length/2)];r.estimateBasis=basis;}}return rows;}

const vendorModules=new Map([
 ['/vendor/three.module.js','build/three.module.js'],
 ['/vendor/three.core.js','build/three.core.js'],
 ['/vendor/loaders/GLTFLoader.js','examples/jsm/loaders/GLTFLoader.js'],
 ['/vendor/utils/BufferGeometryUtils.js','examples/jsm/utils/BufferGeometryUtils.js'],
 ['/vendor/utils/SkeletonUtils.js','examples/jsm/utils/SkeletonUtils.js'],
]);
function start(port=process.env.PORT||3000,cb){return http.createServer(async(req,res)=>{try {
 const u=new URL(req.url,'http://localhost'), origin=req.headers.origin;
 if(origin && origin!==`http://${req.headers.host}`)return json(res,403,{error:'Origin not allowed'});
 if(req.method==='POST' && (!origin || req.headers['content-type']!=='application/json'))return json(res,403,{error:'Invalid request'});
 if(req.method==='GET'&&u.pathname==='/api/settings')return json(res,200,safe());
 if(req.method==='GET'&&u.pathname==='/api/jobs'){
  const account=state.accounts.find(a=>a.id===u.searchParams.get('account'));
  if(!account)return json(res,404,{error:'Connection not found'});
  const id=u.searchParams.get('pipeline');
  if(!id)return json(res,400,{error:'Pipeline required'});
  const project=u.searchParams.get('project')||(account.projects.length===1?account.projects[0]:null);
  if(!account.projects.includes(project))return json(res,404,{error:'Repository not found'});
  return json(res,200,await jobsWithHistory({...account,project},id));
 }
 if(req.method==='GET'&&u.pathname==='/api/pipelines'){
  const results=await Promise.all(state.accounts.flatMap(account=>account.projects.map(async project=>{
   try{return {rows:await pipelines({...account,project})}}
   catch(error){return {account:account.name,project,error:error.message,rows:[]}}
  })));
  const rows=estimate(results.flatMap(result=>result.rows)).sort((a,b)=>Date.parse(b.created)-Date.parse(a.created));
  return json(res,200,{pipelines:rows,errors:results.filter(result=>result.error)});
 }
 if(req.method==='POST'&&u.pathname==='/api/repositories')return json(res,200,await repositories(await readJson(req)));
 if(req.method==='POST'&&u.pathname==='/api/settings'){
  const input=await readJson(req);
  const accounts=(input.accounts||[]).map(account=>({
   ...connection(account),
   projects:[...new Set((account.projects??[account.project]).map(project=>String(project??'').trim()).filter(Boolean))]
  }));
  const next={accounts,appearance:{...defaults.appearance,...input.appearance},interval:Math.max(30,Number(input.interval)||60)};
  save(next);
  state=next;
  cache.clear();
  return json(res,200,safe());
 }
 if(req.method==='GET'){
  const vendor=vendorModules.get(u.pathname);
  const asset=/^\/assets\/machines\/(build|test|security|package|publish|deploy|release|generic)\.glb$/.exec(u.pathname)?.[1];
  const parkKit=u.pathname==='/assets/park/park-kit.glb';
  if(vendor || asset || parkKit){
   const target=asset ? path.join(root,'assets','machines',asset,asset+'.glb') :
     parkKit ? path.join(root,'assets','park','park-kit.glb') : path.join(root,'node_modules','three',vendor);
   if(!fs.existsSync(target))return json(res,404,{});
   res.writeHead(200,{'Content-Type':asset||parkKit?'model/gltf-binary':'text/javascript'});
   return fs.createReadStream(target).pipe(res);
  }
  const name=u.pathname==='/'?'index.html':u.pathname.slice(1);
  if(!/^[a-zA-Z0-9._-]+$/.test(name))return json(res,404,{});
  const target=path.join(root,'public',name);
  if(!fs.existsSync(target))return json(res,404,{});
  res.writeHead(200,{
   'Content-Type':name.endsWith('.html')?'text/html':name.endsWith('.css')?'text/css':'text/javascript',
   'Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; script-src 'self' 'sha256-y0joblgLTLFGhbj/xXhGS1SyGmxly/oZpyENyx9LBXI='"
  });
  return fs.createReadStream(target).pipe(res);
 } json(res,404,{});
 }catch(e){json(res,400,{error:e.message});}}).listen(port,'127.0.0.1',cb);}
if(require.main===module)start(undefined,()=>console.log('Pipeflow running at http://127.0.0.1:3000')); module.exports={start};

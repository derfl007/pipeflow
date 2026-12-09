const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium, _electron } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.cwd();
const mode = process.argv[2] || 'browser';
const output = process.argv[3] || path.join(os.tmpdir(), 'pipeflow-live-' + mode);
assert(['baseline', 'browser', 'fallback', 'electron'].includes(mode), 'Choose baseline, browser, fallback, or electron');
const swift = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
const now = Date.parse('2026-12-09T08:30:00Z');
const jobs = [
  { id: 'build', name: 'Build application', stage: 'build', status: 'running', started: new Date(now - 30000).toISOString(), estimateSeconds: 100 },
  { id: 'test', name: 'Test application', stage: 'test', status: 'pending' },
  { id: 'package', name: 'Package application', stage: 'package', status: 'pending' },
];
const variants = [
  ['build', 'Build application', 'PIVOT_RAM', 'position', 'y'],
  ['test', 'Run unit tests', 'PIVOT_SAMPLE_TRAY', 'rotation', 'y'],
  ['security', 'Scan dependencies', 'PIVOT_SCAN', 'position', 'x'],
  ['package', 'Bundle application', 'PIVOT_TAPE_ROLL', 'position', 'x'],
  ['publish', 'Upload release', 'PIVOT_DIVERTER', 'rotation', 'z'],
  ['deploy', 'Roll out to staging', 'PIVOT_DISPATCH_LIFT', 'position', 'y'],
  ['generic', 'Synchronize metadata with a deliberately long job name', 'PIVOT_FLOW_ROTOR', 'rotation', 'z'],
];
async function reviewFamily(page, dispatch) {
  const family = variants.map(([id, name]) => ({id, name, stage:id, status:'running'}));
  await dispatch(family, false);
  await page.waitForFunction(names => names.every(name => window.measuredScene?.getObjectByName(name)),
    variants.map(([, ,name]) => name));
  const readPivots = () => page.evaluate(entries => entries.map(([, ,name, property, axis]) =>
    window.measuredScene.getObjectByName(name)[property][axis]), variants);
  const rest = await readPivots();
  await dispatch(family, true);
  await page.waitForFunction(({variants, rest}) => variants.every(([, ,name, property, axis], i) =>
    Math.abs(window.measuredScene.getObjectByName(name)[property][axis] - rest[i]) > .01), {variants, rest});
  await dispatch(family, false);
  assert.deepEqual(await readPivots(), rest);
  await dispatch(family.map((job, i) => ({...job, status:['success','failed','stopped','pending'][i%4]})), true);
  assert.deepEqual(await readPivots(), rest);
  const capture = async (id, suffix) => {
    if (await page.locator('#camera-view').isVisible()) await page.locator('#camera-view').selectOption(id);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.locator('#scene').screenshot({path:output + '-' + suffix + '.png', timeout:120000});
  };
  if (process.argv[4] === 'family' && mode === 'browser') {
    for (const [id] of variants) await capture(id, id);
  }

  await dispatch([jobs[0]], false);
  await capture('', 'short');
  await dispatch(family, false);
  await capture('', 'long');

  const branches = [
    {...family[0],status:'success'},
    {...family[1],stage:'validation',status:'running'},
    {...family[2],stage:'validation',status:'failed'},
    {...family[3],status:'pending'},
    {...family[4],stage:'delivery',status:'stopped'},
    {...family[5],stage:'delivery',status:'pending'},
  ];
  await dispatch(branches, false);
  assert(await page.evaluate(() => window.measuredScene.getObjectByName('PIVOT_DISPATCH_LIFT') !== undefined));
  await capture('', 'branch');

  const dense = Array.from({length:81}, (_,i) => {
    const source=family[i%family.length];
    const column=Math.floor(i/9)+1;
    return {...source,id:'dense-'+i,stage:'stage '+column,status:'pending'};
  });
  await dispatch(dense, false);
  const count = () => page.evaluate(() => {
    let count=0;
    window.measuredScene.traverse(node => {if(node.name==='MCH_ROOT')count++});
    return count;
  });
  assert.equal(await count(), 64);
  await capture('', 'dense');
  const metrics = await page.evaluate(() => window.renderMetrics);
  await page.locator('#camera-view').selectOption('dense-0');
  const bounds = await page.locator('#scene').boundingBox();
  await page.mouse.move(bounds.x + bounds.width * .5, bounds.y + bounds.height * .5);
  await page.waitForFunction(() => document.querySelector('#scene-tooltip').textContent.includes('Build application'));
  await page.locator('#camera-view').selectOption('dense-8');
  assert.equal(await count(), 57);
  await page.locator('#camera-view').selectOption('dense-80');
  assert.equal(await count(), 1);
  await page.locator('#camera-view').selectOption('');
  assert.equal(await count(), 64);
  const workspace = detail => page.evaluate(detail => {
    window.dispatchEvent(new CustomEvent('pipeline-scene-update', {detail}));
  }, detail);
  const repos = ['Field instruments','Meadow controller','Weather station','Release tools'];
  await workspace({repositories:repos.map((name,i)=>({key:'repo-'+i,name,provider:'Demo',count:i+1}))});
  await capture('', 'repositories');
  assert.equal(await count(), 0);
  assert(await page.locator('#job-controls').isHidden());
  const runs = ['Build and deploy','Quality checks','Package application','Publish release'];
  await workspace({pipelines:runs.map((name,i)=>({id:String(2841-i),name,branch:i%2?'feature/garden':'main',status:['running','success','failed','stopped'][i]}))});
  await capture('', 'pipelines');
  await captureUi(page);
  assert(await page.locator('#job-controls').isHidden());
  await dispatch(branches, false);
  assert.equal(await count(), branches.length);
  assert(await page.locator('#job-controls').isVisible());
  console.log(mode, 'all assets, state-bound motion, branch fixture and dense paging passed', JSON.stringify(metrics));
}
async function captureUi(page) {
  await page.evaluate(async () => {
    const {appearance,...view}=window.pipelineSceneData;
    window.dispatchEvent(new CustomEvent('pipeline-scene-update',{detail:{...view,appearance:{...appearance,motion:false}}}));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await page.screenshot({path:output + '-dashboard.png', fullPage:true, timeout:120000});
  await page.locator('[data-view="settings"]').click();
  await page.screenshot({path:output + '-settings.png', fullPage:true, timeout:120000});
  await page.locator('[data-view="overview"]').click();
}

async function reviewRelease(page, dispatch) {
  // Keep the dashboard's periodic demo refresh from replacing the synthetic run.
  await page.route('**/api/pipelines', route => route.fulfill({status:503, json:{}}));
  const packageJob = {id:'package', name:'Package application', stage:'package', status:'running'};
  const release = {id:'release', name:'Release', stage:'release', status:'running'};
  const fixture = status => [packageJob, {...release, status}];
  const frame = async time => {
    await page.evaluate(time => { window.fixtureFrame=time; }, time);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  };
  const read = () => page.evaluate(() => {
    const scene=window.measuredScene;
    const rocket=scene.getObjectByName('RELEASE_ROCKET');
    return {
      reel: scene.getObjectByName('PIVOT_TAPE_ROLL').position.x,
      prime: scene.getObjectByName('PIVOT_RELEASE_PRIME').position.y,
      height: rocket.position.y,
      visible: rocket.visible,
    };
  });
  const capture = suffix => page.locator('#scene').screenshot({path:output + '-' + suffix + '.png'});
  const focus = id => page.locator('#camera-view').selectOption(id);

  await frame(0);
  await dispatch(fixture('running'), false);
  await page.waitForFunction(() => window.measuredScene?.getObjectByName('RELEASE_ROCKET') &&
    window.measuredScene.getObjectByName('PIVOT_TAPE_ROLL')?.userData.stroke_m);
  const rest=await read();
  await focus('package');
  await capture('package-rest');
  await dispatch(fixture('running'), true);
  await frame(1496);
  assert(Math.abs((await read()).reel - rest.reel - .52) < .001);
  await capture('package-travel');
  await frame(2992);
  assert(Math.abs((await read()).reel - rest.reel) < .001);
  assert((await read()).prime > rest.prime+.2);
  assert.equal((await read()).height, rest.height);

  await focus('release');
  await capture('release-preparing');
  await dispatch(fixture('failed'), true);
  await frame(3100);
  assert.equal((await read()).height, rest.height);
  assert.equal((await read()).prime, rest.prime);
  assert.equal((await read()).visible, true);
  await dispatch(fixture('running'), true);
  await frame(3200);
  await dispatch(fixture('success'), true);
  await frame(4030);
  const halfway=await read();
  assert(halfway.visible && halfway.height > rest.height+.7);
  await capture('release-liftoff');
  await dispatch(fixture('success'), true);
  await frame(4400);
  assert((await read()).height > halfway.height);
  await capture('release-ascent');
  await frame(4900);
  assert.equal((await read()).visible, false);
  await capture('release-complete');
  await dispatch(fixture('success'), true);
  await frame(5000);
  assert.equal((await read()).visible, false);

  await dispatch(fixture('success'), true, 'historical-release');
  await frame(5100);
  assert.equal((await read()).visible, false);
  await dispatch(fixture('running'), false, 'motion-off-release');
  await frame(5200);
  assert.equal((await read()).visible, true);
  await dispatch(fixture('success'), false, 'motion-off-release');
  await frame(5300);
  assert.equal((await read()).visible, false);
  await dispatch(fixture('success'), true, 'motion-off-release');
  await frame(5400);
  assert.equal((await read()).visible, false);
  await dispatch(fixture('pending'), true, 'fast-release');
  await frame(5500);
  assert.equal((await read()).height, rest.height);
  await dispatch(fixture('success'), true, 'fast-release');
  await frame(6300);
  assert((await read()).height > rest.height+.7);
  await dispatch([{...release,name:'Publish release',status:'running'}], false);
  await page.waitForFunction(() => window.measuredScene?.getObjectByName('PIVOT_DIVERTER') &&
    !window.measuredScene.getObjectByName('RELEASE_ROCKET'));
  console.log(mode, 'reel travel, release transitions, and publish routing passed');
}

async function reviewFinish(page, dispatch) {
  const inspect = () => page.evaluate(() => {
    const windows=[];
    window.measuredScene.traverse(node => {
      if(node.name !== 'LiquidWindow') return;
      const {travel,activity,moving,span}=node.material.uniforms;
      windows.push({travel:travel.value,activity:activity.value,moving:moving.value,span:span.value});
    });
    return windows;
  });
  const scene=page.locator('#scene');
  const fixedFrame = time => page.evaluate(async time => {
    window.fixtureFrame=time;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  },time);
  const capture = suffix => scene.screenshot({path:output + '-' + suffix + '.png', timeout:120000});
  await dispatch(jobs,false);
  await page.locator('#camera-view').selectOption('build');
  await fixedFrame(0);
  const still=await inspect();
  assert(still.some(window=>window.activity===1));
  assert(still.some(window=>window.activity===0));
  assert(still.every(window=>window.moving===0 && window.travel===0 && window.span>0 && window.span<=1.38));
  await dispatch(jobs,true);
  await fixedFrame(1000);
  const first=await inspect();
  assert(first.filter(window=>window.activity===1).every(window=>window.moving===1 && window.travel===1.15));
  assert(first.filter(window=>window.activity===0).every(window=>window.moving===0));
  await capture('flow-a');
  await fixedFrame(1250);
  const second=await inspect();
  assert(second.every(window=>window.travel===1.25*1.15));
  await capture('flow-b');
  await dispatch(jobs.map(job=>({...job,status:'pending'})),true);
  await fixedFrame(2000);
  assert((await inspect()).every(window=>window.activity===0 && window.moving===0));
  await capture('idle');
  await fixedFrame(null);

  const updateWorkspace = data => page.evaluate(detail => {
    window.dispatchEvent(new CustomEvent('pipeline-scene-update',{detail}));
  },data);
  await updateWorkspace({repositories:Array.from({length:10},(_,i)=>({key:String(i),name:'Repository '+i,provider:'Demo',count:1}))});
  assert.equal(await page.locator('#page-count').textContent(),'1 / 2');
  await page.locator('#next-page').click();
  assert.equal(await page.locator('#page-count').textContent(),'2 / 2');
  await page.locator('#prev-page').click();
  assert.equal(await page.locator('#page-count').textContent(),'1 / 2');

  await page.locator('[data-filter=failed]').click();
  assert.equal(await page.locator('#flow-count').textContent(),'01');
  await page.locator('[data-filter=all]').click();
  assert.equal(await page.locator('#flow-count').textContent(),'04');
  const pickSign = async name => {
    const coordinates = await page.evaluate(async name => {
      const {Vector3}=await import('/vendor/three.module.js');
      let sign;
      window.measuredScene.traverse(node=>{
        const item=node.userData.repository||node.userData.pipeline;
        if(item?.name===name && node.material?.map) sign=node;
      });
      const point=sign.getWorldPosition(new Vector3()).project(window.measuredCamera);
      const rect=document.querySelector('#scene').getBoundingClientRect();
      return [rect.left+(point.x*.5+.5)*rect.width,rect.top+(.5-point.y*.5)*rect.height];
    }, name);
    await page.mouse.move(...coordinates);
    await page.waitForFunction(name=>document.querySelector('#scene-tooltip').textContent.includes(name),name);
    await page.mouse.click(...coordinates);
  };
  await pickSign('acme / storefront');
  await page.waitForFunction(()=>window.pipelineSceneData?.pipelines?.length===1);
  await fixedFrame(null);
  await pickSign('Build & deploy');
  await page.waitForFunction(()=>window.pipelineSceneData?.jobs?.length>0);
  await page.locator('#workspace-back').click();
  await page.waitForFunction(()=>window.pipelineSceneData?.pipelines?.length===1);
  await page.locator('#workspace-back').click();
  await page.waitForFunction(()=>window.pipelineSceneData?.repositories?.length===4);
  console.log(mode, 'flow uniforms, repository paging, filters and scene picking passed');
}

async function reviewBuffers(page, dispatch, verify) {
  const branch = [
    jobs[0],
    {id:'test-a',name:'Unit tests',stage:'test',status:'pending'},
    {id:'test-b',name:'Integration tests',stage:'test',status:'pending'},
    jobs[2],
  ];
  const capture = async (position, target, suffix) => {
    await page.evaluate(({position,target}) => {
      window.measuredScene.onBeforeRender = (_renderer,_scene,camera) => {
        camera.position.set(...position);
        camera.lookAt(...target);
        camera.updateMatrixWorld();
      };
    }, {position,target});
    await page.locator('#camera-view').selectOption('');
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.locator('#scene').screenshot({path:output + '-' + suffix + '.png', timeout:120000});
  };
  await dispatch(branch,false);
  await page.waitForFunction(() => window.measuredScene.getObjectByName('PIVOT_SAMPLE_TRAY'));
  await capture([0,24,17],[0,1,0],'transfer-overview');
  await capture([-6.7,4.6,6.3],[-7,1,0],'transfer-detail');

  if(verify){
    const read=()=>page.evaluate(()=>{
      const transfers=[],caps=[];
      window.measuredScene.traverse(node=>{
        if(node.name==='PortCap')caps.push(node.getWorldPosition(node.position.clone()).x);
        if(node.name!=='BufferTransfer')return;
        const activity=side=>node.getObjectByName(side)?.getObjectByName('LiquidWindow')?.material.uniforms.activity.value ?? 0;
        transfers.push({level:node.getObjectByName('BufferLiquid').scale.y,
          intake:activity('IncomingPipe'),outlet:activity('OutgoingPipe')});
      });
      return {transfers,caps};
    });
    let {transfers,caps}=await read();
    assert.equal(transfers.length,2);
    assert.deepEqual(transfers.map(({intake,outlet})=>[intake,outlet]),[[1,0],[0,0]]);
    assert(transfers[0].level>transfers[1].level);
    const heldLevel=transfers[0].level;
    assert.equal(caps.length,2);
    assert(caps[0]<0&&caps[1]>0);

    const waiting=branch.map((job,index)=>index===0?{...job,status:'success'}:job);
    await dispatch(waiting,false);
    ({transfers}=await read());
    assert.equal(transfers[0].level,heldLevel);
    assert.equal(transfers[0].outlet,0);
    await capture([-6.7,4.6,6.3],[-7,1,0],'transfer-waiting');

    await dispatch(waiting.map((job,index)=>index===1?{...job,status:'running'}:job),false);
    ({transfers}=await read());
    assert(transfers[0].level<heldLevel);
    assert.equal(transfers[0].outlet,1);
    assert.equal(transfers[1].intake,1);
    assert.equal(transfers[1].outlet,0);
  }

  await dispatch([jobs[0]],false);
  await capture([0,5.7,10],[0,1.05,0],'terminal-caps');
  if(verify){
    await capture([-8.5,4.7,7.3],[-4,1.05,0],'source-cap-detail');
    await capture([8.5,4.7,7.3],[4,1.05,0],'collector-cap-detail');
  }
  await page.evaluate(async () => {
    window.measuredScene.onBeforeRender=()=>{};
    const pipelines=[
      {id:'2841',name:'Build and deploy',branch:'main',status:'running'},
      {id:'2840',name:'Quality checks',branch:'main',status:'success'},
    ];
    window.dispatchEvent(new CustomEvent('pipeline-scene-update',{detail:{pipelines,appearance:{motion:false}}}));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await page.locator('#scene').screenshot({path:output + '-terminal-overview.png', timeout:120000});
  console.log(mode, 'buffer fixture captures and port checks passed');
}

async function run() {
  let app, browser, server;
  try {
    let page;
    if (mode === 'electron') {
      const storage = await fs.mkdtemp(path.join(os.tmpdir(), 'pipeflow-electron-'));
      const entry = path.join(storage, 'entry.cjs');
      await fs.writeFile(entry, 'require("electron").app.setPath("userData", ' + JSON.stringify(storage) + '); require(' + JSON.stringify(path.join(root, 'electron.cjs')) + ');');
      app = await _electron.launch({ executablePath: path.join(root, 'node_modules/electron/dist/electron'), timeout: 12000, args: ['--ozone-platform=x11', '--no-sandbox', ...swift, entry] });
      page = await app.firstWindow({timeout: 12000});
      await page.setViewportSize({width:1500,height:980});
    } else {
      process.env.PIPEFLOW_DATA = '/dev/null';
      server = await new Promise(resolve => {
        const s = require(path.join(root, 'server.cjs')).start(0, () => resolve(s));
      });
      browser = await chromium.launch({ args: swift });
      page = await browser.newPage({ viewport: { width: 1500, height: 980 } });
      if (mode === 'fallback') await page.route('**/assets/machines/build.glb', route => route.fulfill({ status: 404 }));
      await page.goto('http://127.0.0.1:' + server.address().port);
    }
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', message => {
      if(/Shader Error|VALIDATE_STATUS|GL_INVALID_OPERATION|Using editable park kit geometry/.test(message.text())) errors.push(message.text());
    });
    await page.waitForFunction(() => window.pipelineSceneData && document.querySelector('#scene canvas'));
    await page.clock.setFixedTime(now);
    if (process.argv[4]==='ui') {
      await captureUi(page);
      return;
    }
    const assetResponse = mode === 'baseline' ? null :
      page.waitForResponse(r => r.url().endsWith('/assets/machines/build.glb'));
    const display = () => page.evaluate(() => window.captionCalls ?? []);
    await page.evaluate(async () => {
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=callback=>raf(time=>callback(window.fixtureFrame ?? time));
      const {Object3D} = await import('/vendor/three.module.js');
      const update = Object3D.prototype.updateMatrixWorld;
      Object3D.prototype.updateMatrixWorld = function(force) {
        update.call(this, force);
        if (this.isScene) {
          window.measuredScene = this;
          window.ramPosition = this.getObjectByName('PIVOT_RAM')?.position.y;
          this.onAfterRender = (renderer,_scene,camera) => {
            window.measuredCamera=camera;
            const {calls, triangles} = renderer.info.render;
            window.renderMetrics = {calls, triangles};
          };
        }
      };
      const original = CanvasRenderingContext2D.prototype.fillText;
      window.captionCalls = [];
      CanvasRenderingContext2D.prototype.fillText = function(text, ...rest) {
        window.captionCalls.push(String(text));
        return original.call(this, text, ...rest);
      };
    });
    const dispatch = (fixture, motion, runId='fixture') => page.evaluate(({fixture, motion, runId}) => {
      window.dispatchEvent(new CustomEvent('pipeline-scene-update', {detail:{
        jobs: fixture, appearance:{motion,speed:1}, pipeline:{id:runId},
      }}));
    }, {fixture, motion, runId});
    // Seed a synthetically populated pipeline; retain the production scene, controls and server.
    await dispatch(jobs, false);
    await page.locator('#camera-view').selectOption('build');
    if (assetResponse) {
      assert.equal((await assetResponse).status(), mode === 'fallback' ? 404 : 200);
      if (mode === 'fallback') {
        assert.equal(await page.evaluate(() => window.ramPosition), undefined);
      } else {
        await page.waitForFunction(() => Number.isFinite(window.ramPosition));
        const resting = await page.evaluate(() => window.ramPosition);
        await page.waitForTimeout(200);
        assert.equal(await page.evaluate(() => window.ramPosition), resting);
        await dispatch(jobs, true);
        await page.waitForFunction(rest => Math.abs(window.ramPosition - rest) > .01, resting);
        await dispatch(jobs, false);
        await page.waitForFunction(rest => window.ramPosition === rest, resting);
      }
    }
    await page.locator('#scene').screenshot({ path: output + '-detail.png' });
    assert((await display()).some(t => t.includes('1:10 left')));
    const bounds = await page.locator('#scene').boundingBox();
    await page.mouse.move(bounds.x + bounds.width * .5, bounds.y + bounds.height * .5);
    await page.waitForFunction(() => document.querySelector('#scene-tooltip').textContent.includes('Build application'));
    await page.locator('#next-job').click();
    assert.equal(await page.locator('#camera-view').inputValue(), 'test');
    await page.locator('#camera-view').selectOption('');
    await page.locator('#scene').screenshot({ path: output + '-overview.png' });
    await dispatch(jobs.map((j,i) => i ? j : {...j, estimateSeconds: 10}), true);
    assert((await display()).some(t => t.includes('Over estimate')));
    for (const [status, caption] of [['success','Complete'],['failed','Failed'],['stopped','Stopped'],['pending','Standby']]) {
      await dispatch(jobs.map((j,i) => i ? j : {...j,status}), false);
      assert((await display()).includes(caption));
    }
    await dispatch(jobs.map((j,i) => i ? j : {...j,started:undefined,estimateSeconds:undefined}), false);
    assert((await display()).some(t => t.includes('Timing unknown')));
    if (['family','world','finish'].includes(process.argv[4])) await reviewFamily(page, dispatch);
    if (process.argv[4]==='finish') await reviewFinish(page, dispatch);
    if (process.argv[4]==='release') await reviewRelease(page, dispatch);
    if (['buffers','buffer-baseline'].includes(process.argv[4])) {
      await reviewBuffers(page,dispatch,process.argv[4]==='buffers');
    }
    assert.deepEqual(errors, []);
    console.log(mode, 'frame, state captions, hover and camera checks passed');
  } finally { await app?.close(); await browser?.close(); server?.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });

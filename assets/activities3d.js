/* Activities page: a small 3D workroom (Three.js r160, vendored). Click the monitor (or "Sit down") and the camera
   flies in to the screen, which is a retro desktop built in HTML/CSS with one icon per activity. Without WebGL the
   same desktop is shown flat. Without JavaScript the plain card grid under it is all there is. */
(function(){
  var root=document.querySelector('.act3d');if(!root)return;
  var stage=root.querySelector('.room-stage'),canvas=root.querySelector('canvas'),os=root.querySelector('.os'),
      cta=root.querySelector('.room-cta'),icons=root.querySelector('.os-icons'),win=root.querySelector('.os-win'),
      menu=root.querySelector('.os-menu'),startBtn=root.querySelector('.os-start'),backBtn=root.querySelector('.os-back'),
      clock=root.querySelector('.os-clock');
  var cards=[].slice.call(document.querySelectorAll('.act-card'));if(!cards.length)return;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the desktop (HTML) ---------- */
  var COLORS=['#e0a526','#2f8f78','#c8452f','#3a6ea5','#8a5aa8','#d9742b','#2f8f78','#e0a526','#3a6ea5','#c8452f'];
  cards.forEach(function(c,i){
    var b=document.createElement('button');b.type='button';b.className='os-icon';
    b.innerHTML='<span class="os-glyph" style="background:'+COLORS[i%COLORS.length]+'">'+(c.dataset.icon||'★')+'</span><span class="os-label"></span>';
    b.querySelector('.os-label').textContent=c.dataset.title;
    b.addEventListener('click',function(){openWin(i,b)});icons.appendChild(b);
  });
  var lastIcon=null;
  function openWin(i,from){
    var c=cards[i];lastIcon=from||lastIcon;
    win.querySelector('.os-title span').textContent=c.dataset.title+'.txt';
    var im=win.querySelector('img');im.src=c.dataset.img;im.alt=c.dataset.title;im.style.objectPosition=c.dataset.pos||'50% 50%';
    win.querySelector('.os-text').innerHTML='<h3></h3>'+c.querySelector('.act-text').innerHTML;
    win.querySelector('.os-text h3').textContent=c.dataset.title;
    win.hidden=false;[].forEach.call(icons.children,function(b,k){b.setAttribute('aria-pressed',String(k===i))});
    win.querySelector('.os-close').focus({preventScroll:true});
  }
  function closeWin(){
    if(win.hidden)return false;win.hidden=true;
    [].forEach.call(icons.children,function(b){b.removeAttribute('aria-pressed')});
    if(lastIcon)lastIcon.focus({preventScroll:true});return true;
  }
  win.querySelector('.os-close').addEventListener('click',closeWin);
  startBtn.addEventListener('click',function(){var h=menu.hidden;menu.hidden=!h;startBtn.setAttribute('aria-expanded',String(h))});
  os.addEventListener('click',function(e){if(!e.target.closest('.os-startwrap')){menu.hidden=true;startBtn.setAttribute('aria-expanded','false')}});
  function tickClock(){var d=new Date();clock.textContent=d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}
  tickClock();setInterval(tickClock,30000);

  /* ---------- the room (WebGL) ---------- */
  var renderer;
  if(typeof THREE==='undefined'){root.classList.add('is-2d');backBtn.hidden=true;return}
  try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:'high-performance'})}
  catch(e){root.classList.add('is-2d');backBtn.hidden=true;return}
  root.classList.add('is-3d');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;

  var scene=new THREE.Scene();scene.background=new THREE.Color(0x0a1f17);scene.fog=new THREE.Fog(0x0a1f17,9,18);
  var camera=new THREE.PerspectiveCamera(38,1,0.1,60);

  function std(c,r,m){return new THREE.MeshStandardMaterial({color:c,roughness:r==null?.7:r,metalness:m||0})}
  function box(w,h,d,mat,x,y,z,par){var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;(par||scene).add(m);return m}
  function cvs(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}
  function tex(c){var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
  function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}

  /* lights */
  scene.add(new THREE.HemisphereLight(0xcfe9dc,0x2b1d12,0.75));
  var sun=new THREE.DirectionalLight(0xfff0d0,0.7);sun.position.set(-3,6,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-3,near:1,far:20});scene.add(sun);
  var lampLight=new THREE.PointLight(0xffc27a,9,7,1.6);lampLight.position.set(1.5,2.2,-0.2);scene.add(lampLight);
  var screenLight=new THREE.PointLight(0x7fe8c8,2.2,4,1.5);screenLight.position.set(0,1.75,0.1);scene.add(screenLight);

  /* floor, rug, walls */
  var floorC=cvs(512,512),fx=floorC.getContext('2d');
  for(var i=0;i<8;i++){fx.fillStyle=i%2?'#7a5535':'#85603c';fx.fillRect(0,i*64,512,64);fx.fillStyle='#00000033';fx.fillRect(0,i*64,512,3)}
  var floorT=tex(floorC);floorT.wrapS=floorT.wrapT=THREE.RepeatWrapping;floorT.repeat.set(4,3);
  var floor=new THREE.Mesh(new THREE.PlaneGeometry(14,10),new THREE.MeshStandardMaterial({map:floorT,roughness:.85}));
  floor.rotation.x=-Math.PI/2;floor.position.set(0,0,2);floor.receiveShadow=true;scene.add(floor);
  [[1.9,0x0b3d2e],[1.45,0xc9972b],[1.0,0x14614a]].forEach(function(r,k){
    var m=new THREE.Mesh(new THREE.CircleGeometry(r[0],64),new THREE.MeshStandardMaterial({color:r[1],roughness:.95}));
    m.rotation.x=-Math.PI/2;m.position.set(0,0.004+k*0.003,1.1);m.receiveShadow=true;scene.add(m);
  });
  var wallMat=std(0x1c5a46,.9);
  var back=new THREE.Mesh(new THREE.PlaneGeometry(14,5),wallMat);back.position.set(0,2.5,-1.25);back.receiveShadow=true;scene.add(back);
  var left=new THREE.Mesh(new THREE.PlaneGeometry(10,5),wallMat);left.rotation.y=Math.PI/2;left.position.set(-5,2.5,2);left.receiveShadow=true;scene.add(left);
  var wain=std(0x0f3a2c,.8);box(14,0.9,0.06,wain,0,0.45,-1.22);box(14,0.06,0.1,std(0xc9972b,.5,.3),0,0.92,-1.2);

  /* posters on the wall (drawn, so they work from any origin) */
  function poster(t1,t2,c1,c2,x,y,w,h,rz){
    var c=cvs(300,Math.round(300*h/w)),g=c.getContext('2d');
    var gr=g.createLinearGradient(0,0,c.width,c.height);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(0,0,c.width,c.height);
    g.strokeStyle='#f0cf7a';g.lineWidth=8;g.strokeRect(14,14,c.width-28,c.height-28);
    g.fillStyle='#fff';g.textAlign='center';g.font='800 38px Inter,system-ui,sans-serif';g.fillText(t1,c.width/2,c.height*0.46);
    g.fillStyle='#f0cf7a';g.font='600 22px Inter,system-ui,sans-serif';g.fillText(t2,c.width/2,c.height*0.46+40);
    var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:tex(c),roughness:.8}));
    m.position.set(x,y,-1.2);m.rotation.z=rz||0;scene.add(m);box(w+0.1,h+0.1,0.03,std(0x2a1d12,.6),x,y,-1.225).rotation.z=rz||0;
  }
  poster('MATH','OLYMPIAD','#1f4e9a','#0b1f4d',-2.5,2.75,1.0,1.35,-0.03);
  poster('MEANT','FEST','#a8326a','#3d1050',2.55,2.8,1.0,1.35,0.02);
  poster('WE BUILD','LEADERS','#0b3d2e','#14614a',-1.2,3.2,0.8,0.55,0.0);

  /* desk */
  var wood=std(0xa97b4f,.55),dark=std(0x4a3320,.6);
  box(3.9,0.08,1.55,wood,0,0.96,-0.45);
  [[-1.8,-1.1],[1.8,-1.1],[-1.8,0.15],[1.8,0.15]].forEach(function(p){box(0.09,0.96,0.09,dark,p[0],0.48,p[1])});
  box(0.9,0.7,1.3,dark,1.35,0.55,-0.45);box(0.05,0.05,0.05,std(0xc9972b,.3,.8),0.9,0.7,0.2);
  box(0.9,0.04,0.04,dark,0,0.5,-1.1);

  /* monitor (a chunky CRT) */
  var mon=new THREE.Group();mon.position.set(0,0,0);scene.add(mon);
  var beige=std(0xd9d2bf,.55);
  box(0.9,0.1,0.8,beige,0,1.06,-0.7,mon);box(0.35,0.12,0.4,beige,0,1.12,-0.62,mon);
  box(1.5,1.22,0.22,beige,0,1.76,-0.56,mon);box(1.05,0.85,0.7,beige,0,1.74,-0.95,mon).scale.set(1,1,1);
  box(1.25,0.98,0.02,std(0x15110f,.3),0,1.76,-0.449,mon); /* dark inset bezel */
  var scrC=cvs(512,384),sx=scrC.getContext('2d'),scrT=tex(scrC);
  function drawScreen(){
    sx.fillStyle='#0b6b5a';sx.fillRect(0,0,512,384);
    sx.fillStyle='#ffffff10';for(var y=0;y<384;y+=4)sx.fillRect(0,y,512,1);
    for(var i=0;i<Math.min(cards.length,12);i++){var cx=22+(i%6)*82,cy=30+Math.floor(i/6)*100;sx.fillStyle=COLORS[i%COLORS.length];rr(sx,cx,cy,50,50,8);sx.fill();
      sx.fillStyle='#fff';sx.font='22px system-ui';sx.textAlign='center';sx.fillText(cards[i].dataset.icon||'★',cx+25,cy+34);
      sx.font='600 11px system-ui';sx.fillText(cards[i].dataset.title.replace('MEANT ','').slice(0,13),cx+25,cy+70)}
    sx.fillStyle='#c9c4b6';sx.fillRect(0,352,512,32);sx.fillStyle='#0b3d2e';sx.font='800 16px system-ui';sx.textAlign='left';sx.fillText('▣ MEANT',10,374);
    sx.font='600 14px system-ui';sx.fillText('Click to sit down  ▮',330,374);
    scrT.needsUpdate=true;
  }
  drawScreen();
  var screenMat=new THREE.MeshBasicMaterial({map:scrT,toneMapped:false});
  var screen=new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.9),screenMat);screen.position.set(0,1.76,-0.438);mon.add(screen);
  var glass=new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.9),new THREE.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.07,roughness:.05,clearcoat:1}));
  glass.position.set(0,1.76,-0.433);mon.add(glass);
  box(0.05,0.03,0.02,std(0x22d37a,.3),0.55,1.2,-0.445,mon);
  /* keyboard + mouse */
  var kC=cvs(512,170),kg=kC.getContext('2d');kg.fillStyle='#cfc8b4';kg.fillRect(0,0,512,170);
  for(var r=0;r<5;r++)for(var k=0;k<15;k++){kg.fillStyle='#efe9d6';rr(kg,10+k*33.2,10+r*31,28,26,4);kg.fill()}
  kg.fillStyle='#efe9d6';rr(kg,110,10+4*31,260,26,4);kg.fill();
  var kb=box(1.3,0.045,0.45,std(0xcfc8b4,.6),0,1.045,0.02);kb.material=[std(0xcfc8b4,.6),std(0xcfc8b4,.6),new THREE.MeshStandardMaterial({map:tex(kC),roughness:.6}),std(0xcfc8b4,.6),std(0xcfc8b4,.6),std(0xcfc8b4,.6)];kb.rotation.x=0.06;
  box(0.11,0.04,0.17,beige,0.95,1.04,0.05);
  /* tower pc */
  box(0.5,1.1,0.95,beige,-1.45,1.55,-0.7);box(0.4,0.06,0.02,std(0x8a8472,.5),-1.45,1.95,-0.22);box(0.4,0.06,0.02,std(0x8a8472,.5),-1.45,1.82,-0.22);
  box(0.04,0.04,0.02,std(0x22d37a,.3),-1.3,1.25,-0.22);
  /* lamp */
  var brass=std(0xc9972b,.35,.7);
  box(0.28,0.04,0.28,brass,1.55,1.02,-0.2);
  var arm1=box(0.04,0.8,0.04,brass,1.55,1.42,-0.2);
  var arm2=box(0.04,0.55,0.04,brass,1.38,1.86,-0.2);arm2.rotation.z=1.0;
  var shade=new THREE.Mesh(new THREE.ConeGeometry(0.2,0.25,24,1,true),new THREE.MeshStandardMaterial({color:0x14614a,roughness:.5,side:THREE.DoubleSide,emissive:0x331d00}));
  shade.position.set(1.15,2.02,-0.2);shade.rotation.z=0.2;scene.add(shade);
  var bulb=new THREE.Mesh(new THREE.SphereGeometry(0.06,16,12),new THREE.MeshBasicMaterial({color:0xffe2a8}));bulb.position.set(1.17,1.95,-0.2);scene.add(bulb);
  /* trophy (Math Olympiad) */
  var gold=std(0xe0b33a,.25,.9),tro=new THREE.Group();tro.position.set(1.0,1.0,-0.85);scene.add(tro);
  box(0.26,0.06,0.26,dark,0,0.03,0,tro);
  var stem=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.05,0.2,16),gold);stem.position.y=0.16;stem.castShadow=true;tro.add(stem);
  var cup=new THREE.Mesh(new THREE.CylinderGeometry(0.14,0.06,0.2,20,1,true),new THREE.MeshStandardMaterial({color:0xe0b33a,roughness:.25,metalness:.9,side:THREE.DoubleSide}));cup.position.y=0.36;cup.castShadow=true;tro.add(cup);
  /* mug + books + notebook */
  var mug=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.055,0.1,20),std(0xf4efe2,.4));mug.position.set(-0.85,1.09,0.15);mug.castShadow=true;scene.add(mug);
  box(0.45,0.05,0.32,std(0x2f8f78,.6),-0.6,1.045,0.25).rotation.y=0.2;box(0.42,0.05,0.3,std(0xc8452f,.6),-0.6,1.095,0.25).rotation.y=0.05;
  /* plant */
  var pot=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.22,0.5,20),std(0xb4562f,.8));pot.position.set(2.9,0.25,-0.6);pot.castShadow=true;scene.add(pot);
  for(var p=0;p<9;p++){var lf=new THREE.Mesh(new THREE.SphereGeometry(0.22,12,10),std(p%2?0x2f8f78:0x1f7a63,.8));
    var a=p/9*Math.PI*2;lf.scale.set(1,1.6,0.5);lf.position.set(2.9+Math.cos(a)*0.18,0.85+(p%3)*0.12,-0.6+Math.sin(a)*0.18);lf.rotation.z=Math.cos(a)*0.5;lf.rotation.x=Math.sin(a)*0.5;lf.castShadow=true;scene.add(lf)}
  /* guitar leaning on the left wall (Music Night) */
  var gtr=new THREE.Group();gtr.position.set(-3.7,0,-0.5);gtr.rotation.z=-0.16;gtr.rotation.y=0.2;scene.add(gtr);
  var body=new THREE.Mesh(new THREE.SphereGeometry(0.36,24,16),std(0xb4562f,.4));body.scale.set(1,1.2,0.28);body.position.y=0.5;gtr.add(body);
  var body2=new THREE.Mesh(new THREE.SphereGeometry(0.27,24,16),std(0xb4562f,.4));body2.scale.set(1,1.1,0.28);body2.position.y=1.05;gtr.add(body2);
  box(0.09,1.2,0.05,dark,0,1.75,0,gtr);box(0.14,0.25,0.05,dark,0,2.45,0,gtr);
  var hole=new THREE.Mesh(new THREE.CircleGeometry(0.1,20),new THREE.MeshBasicMaterial({color:0x1a0f08}));hole.position.set(0,0.78,0.1);gtr.add(hole);
  /* chair, pushed aside */
  var ch=new THREE.Group();ch.position.set(-2.4,0,1.3);ch.rotation.y=0.7;scene.add(ch);
  var cm=std(0x14614a,.7);box(0.9,0.1,0.9,cm,0,0.7,0,ch);box(0.9,0.95,0.1,cm,0,1.2,-0.45,ch);box(0.08,0.7,0.08,std(0x333333,.4,.6),0,0.35,0,ch);box(0.8,0.05,0.08,std(0x333333,.4,.6),0,0.04,0,ch);box(0.08,0.05,0.8,std(0x333333,.4,.6),0,0.04,0,ch);
  /* dust in the lamplight */
  var D=120,dp=new Float32Array(D*3);for(var d=0;d<D;d++){dp[d*3]=(Math.random()-.5)*7;dp[d*3+1]=0.6+Math.random()*3;dp[d*3+2]=-1+Math.random()*4}
  var dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  var dust=new THREE.Points(dg,new THREE.PointsMaterial({color:0xffe2a8,size:0.02,transparent:true,opacity:.5,depthWrite:false}));scene.add(dust);

  /* ---------- camera: wide <-> screen ---------- */
  var WIDE=new THREE.Vector3(2.9,2.5,4.1),WIDE_AT=new THREE.Vector3(0,1.55,-0.3),AT_SCREEN=new THREE.Vector3(0,1.76,-0.44);
  var closeZ=1.4,zoomP=0,target=0,mx=0,my=0,sx0=0,sy0=0,shown=false;
  function fit(){var w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    var t=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),dv=0.62/t,dh=0.7/(t*camera.aspect);closeZ=-0.44+Math.max(dv,dh,0.9);
    if(camera.aspect<0.8){WIDE.set(2.3,2.3,6.6)}else WIDE.set(2.9,2.5,4.1)}
  window.addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);fit();

  function sit(){if(target===1)return;target=1;cta.classList.add('gone');if(reduce)zoomP=1}
  function stand(){if(target===0)return;target=0;os.classList.remove('on');shown=false;menu.hidden=true;win.hidden=true;cta.classList.remove('gone');if(reduce)zoomP=0}
  root.querySelector('.room-sit').addEventListener('click',sit);
  backBtn.addEventListener('click',stand);
  document.addEventListener('keydown',function(e){if(e.key!=='Escape'||target!==1)return;if(!menu.hidden){menu.hidden=true;return}if(!closeWin())stand()});

  var ray=new THREE.Raycaster(),mv=new THREE.Vector2();
  function overMonitor(e){var r=canvas.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(mv,camera);return ray.intersectObject(mon,true).length>0}
  canvas.addEventListener('pointermove',function(e){
    var r=canvas.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;
    if(target===0)canvas.style.cursor=overMonitor(e)?'pointer':'default';
  });
  canvas.addEventListener('click',function(e){if(target===0&&overMonitor(e))sit()});

  /* ---------- loop ---------- */
  var clock3=new THREE.Clock(),visible=true,raf=0,tmp=new THREE.Vector3(),at=new THREE.Vector3();
  if(window.IntersectionObserver)new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible&&!raf)raf=requestAnimationFrame(tick)}).observe(stage);
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&visible&&!raf)raf=requestAnimationFrame(tick)});
  function ease(t){return t*t*(3-2*t)}
  function tick(){
    raf=0;if(!visible||document.hidden)return;
    var dt=Math.min(clock3.getDelta(),.05),t=clock3.elapsedTime;
    if(!reduce){var step=dt/1.7;zoomP+=zoomP<target?Math.min(step,target-zoomP):-Math.min(step,zoomP-target)}
    var e=ease(zoomP);
    sx0+=(mx-sx0)*Math.min(1,dt*3);sy0+=(my-sy0)*Math.min(1,dt*3);
    tmp.set(0,1.76,closeZ);camera.position.lerpVectors(WIDE,tmp,e);
    camera.position.x+=sx0*0.7*(1-e);camera.position.y+=-sy0*0.35*(1-e)+Math.sin(t*0.4)*0.03*(1-e);
    at.lerpVectors(WIDE_AT,AT_SCREEN,e);camera.lookAt(at);
    if(zoomP>=1&&target===1&&!shown){shown=true;os.classList.add('on');var f=icons.querySelector('button');if(f)f.focus({preventScroll:true})}
    if(!reduce){
      tro.rotation.y=t*0.6;dust.rotation.y=t*0.02;dust.position.y=Math.sin(t*0.3)*0.05;
      var fl=0.94+0.06*Math.sin(t*37)*Math.sin(t*3.1);screenMat.color.setScalar(fl);lampLight.intensity=9+Math.sin(t*1.7)*0.25;
    }
    renderer.render(scene,camera);raf=requestAnimationFrame(tick);
  }
  if(location.hash==='#desk'){reduce=true;sit()}
  raf=requestAnimationFrame(tick);
})();

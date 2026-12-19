/* 3D activities showcase (Three.js r160, vendored). Reads the .act-card list on the page, so the same content
   stays available as plain HTML when WebGL, JavaScript or motion is not available. */
(function(){
  var root=document.querySelector('.act3d');
  if(!root||typeof THREE==='undefined')return;
  var stage=root.querySelector('.act3d-stage'),canvas=root.querySelector('canvas');
  var panelTitle=root.querySelector('.act3d-panel h2'),panelText=root.querySelector('.act3d-text'),
      panelCount=root.querySelector('.act3d-count'),dots=root.querySelector('.act3d-dots');
  var cards=[].slice.call(document.querySelectorAll('.act-card'));
  if(!cards.length)return;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var renderer;
  try{renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){return}
  root.classList.add('is-3d');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputColorSpace=THREE.SRGBColorSpace;

  var scene=new THREE.Scene();
  var camera=new THREE.PerspectiveCamera(38,1,0.1,100);
  var N=cards.length,STEP=Math.PI*2/N,CW=2.5,CH=3.3,R=Math.max(4.4,(CW+0.55)*N/(Math.PI*2));

  /* lights for the gears */
  scene.add(new THREE.AmbientLight(0xffffff,0.85));
  var key=new THREE.DirectionalLight(0xfff1cf,1.4);key.position.set(4,6,8);scene.add(key);
  var gold=new THREE.PointLight(0xf0cf7a,40,30);gold.position.set(-6,3,3);scene.add(gold);
  var teal=new THREE.PointLight(0x2fb5a0,30,30);teal.position.set(7,-1,-2);scene.add(teal);

  /* background gears */
  function gearShape(teeth,ro,ri,hole){
    var s=new THREE.Shape(),n=teeth*4;
    for(var i=0;i<n;i++){
      var a=i/n*Math.PI*2,r=(i%4===1||i%4===2)?ro:ri;
      var x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y);
    }
    s.closePath();
    var h=new THREE.Path();h.absarc(0,0,hole,0,Math.PI*2,true);s.holes.push(h);
    return s;
  }
  var gears=[];
  function addGear(x,y,z,teeth,ro,color,speed){
    var g=new THREE.Mesh(new THREE.ExtrudeGeometry(gearShape(teeth,ro,ro*0.84,ro*0.32),{depth:ro*0.22,bevelEnabled:true,bevelSize:0.04,bevelThickness:0.04,bevelSegments:1}),
      new THREE.MeshStandardMaterial({color:color,metalness:0.65,roughness:0.38}));
    g.position.set(x,y,z);g.rotation.x=0.35;g.rotation.y=-0.35;g.userData.speed=speed;scene.add(g);gears.push(g);
  }
  addGear(-9,3.6,-9,14,3.2,0xc9972b,0.18);
  addGear(-4.6,1.1,-10.5,10,2.0,0x1f7a63,-0.28);
  addGear(10,-2.2,-11,16,4.2,0x2b8ea1,-0.12);
  addGear(6,5.2,-13,9,1.9,0xc9972b,0.3);
  addGear(-12,-4.5,-12,12,2.6,0x1f7a63,0.2);

  /* golden dust */
  var P=380,pos=new Float32Array(P*3);
  for(var i=0;i<P;i++){pos[i*3]=(Math.random()-.5)*34;pos[i*3+1]=(Math.random()-.4)*16;pos[i*3+2]=-Math.random()*22+4}
  var dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xf0cf7a,size:0.06,transparent:true,opacity:0.75,depthWrite:false}));
  scene.add(dust);

  /* floor rings */
  var floor=new THREE.Group();floor.position.y=-CH/2-0.35;
  [[R-.2,R+.05,0xf0cf7a,.55],[R+.5,R+.55,0xc9972b,.35],[R-1.4,R-1.35,0x2fb5a0,.35]].forEach(function(r){
    var m=new THREE.Mesh(new THREE.RingGeometry(r[0],r[1],128),new THREE.MeshBasicMaterial({color:r[2],transparent:true,opacity:r[3],side:THREE.DoubleSide,depthWrite:false}));
    m.rotation.x=-Math.PI/2;floor.add(m);
  });
  var disc=new THREE.Mesh(new THREE.CircleGeometry(R+.6,96),new THREE.MeshBasicMaterial({color:0x04170f,transparent:true,opacity:.55,depthWrite:false}));
  disc.rotation.x=-Math.PI/2;disc.position.y=-.01;floor.add(disc);
  scene.add(floor);

  /* the ring of activity cards */
  var ring=new THREE.Group();scene.add(ring);
  var meshes=[];
  function wrap(ctx,text,maxW,maxLines){
    var words=text.split(' '),lines=[],line='';
    words.forEach(function(w){var t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){lines.push(line);line=w}else line=t});
    lines.push(line);return lines.slice(0,maxLines);
  }
  function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
  function paint(card,i,img,noPhoto){
    var W=512,H=Math.round(512*CH/CW),c=document.createElement('canvas');c.width=W;c.height=H;
    var x=c.getContext('2d');
    x.fillStyle='#fffaf0';rr(x,0,0,W,H,34);x.fill();
    x.save();rr(x,10,10,W-20,H*0.64,26);x.clip();
    if(img&&img.naturalWidth&&!noPhoto){var s=Math.max((W-20)/img.naturalWidth,(H*0.64)/img.naturalHeight),dw=img.naturalWidth*s,dh=img.naturalHeight*s;
      x.drawImage(img,10+(W-20-dw)/2,10+(H*0.64-dh)/2,dw,dh)}else{x.fillStyle='#0b3d2e';x.fillRect(10,10,W-20,H*0.64)}
    x.restore();
    var g=x.createLinearGradient(0,H*0.5,0,H*0.66);g.addColorStop(0,'rgba(11,61,46,0)');g.addColorStop(1,'rgba(11,61,46,.55)');
    x.fillStyle=g;x.fillRect(10,H*0.5,W-20,H*0.16);
    x.fillStyle='#c9972b';x.font='700 24px Inter,system-ui,sans-serif';x.fillText(('0'+(i+1)).slice(-2)+' / '+('0'+N).slice(-2),34,H*0.64+52);
    x.fillStyle='#0b3d2e';x.font='800 44px Inter,system-ui,sans-serif';
    wrap(x,card.dataset.title,W-68,3).forEach(function(l,k){x.fillText(l,34,H*0.64+104+k*52)});
    x.strokeStyle='#c9972b';x.lineWidth=8;rr(x,4,4,W-8,H-8,32);x.stroke();
    if(img&&!noPhoto){try{x.getImageData(0,0,1,1)}catch(e){return paint(card,i,img,true)}} /* tainted canvas (page opened from file://): draw the card without the photo */
    var tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=renderer.capabilities.getMaxAnisotropy();return tex;
  }
  cards.forEach(function(card,i){
    var geo=new THREE.PlaneGeometry(CW,CH);
    var mat=new THREE.MeshBasicMaterial({map:paint(card,i,null),toneMapped:false});
    var m=new THREE.Mesh(geo,mat);
    var th=i*STEP;m.position.set(Math.sin(th)*R,0,Math.cos(th)*R);m.rotation.y=th;m.userData.i=i;
    ring.add(m);meshes.push(m);
    var im=new Image();im.onload=function(){mat.map.dispose();mat.map=paint(card,i,im);mat.needsUpdate=true};im.src=card.dataset.img;
  });

  /* state */
  var angle=0,target=0,vel=0,active=0,dragging=false,moved=0,lastX=0,idle=0,hovered=false;
  function setActive(i){
    i=((i%N)+N)%N;if(i===active&&panelTitle.dataset.i==String(i))return;
    active=i;panelTitle.dataset.i=String(i);
    panelTitle.textContent=cards[i].dataset.title;panelText.innerHTML=cards[i].querySelector('.act-text').innerHTML;
    panelCount.textContent=(i+1)+' of '+N;
    [].forEach.call(dots.children,function(b,k){b.setAttribute('aria-current',String(k===i))});
  }
  cards.forEach(function(card,i){
    var b=document.createElement('button');b.type='button';b.setAttribute('aria-label',card.dataset.title);b.title=card.dataset.title;
    b.addEventListener('click',function(){goTo(i)});dots.appendChild(b);
  });
  function goTo(i){ /* shortest way round */
    var cur=Math.round(target/STEP),d=((i-cur)%N+N)%N;if(d>N/2)d-=N;target=(cur+d)*STEP;idle=0;
  }
  function step(d){target=(Math.round(target/STEP)+d)*STEP;idle=0}
  root.querySelector('.act3d-prev').addEventListener('click',function(){step(-1)});
  root.querySelector('.act3d-next').addEventListener('click',function(){step(1)});
  stage.addEventListener('keydown',function(e){
    if(e.key==='ArrowLeft'){step(-1);e.preventDefault()}else if(e.key==='ArrowRight'){step(1);e.preventDefault()}
  });

  /* pointer: drag to spin, tap a card to bring it forward */
  var ray=new THREE.Raycaster(),mouse=new THREE.Vector2();
  function pick(e){
    var r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);
    ray.setFromCamera(mouse,camera);var h=ray.intersectObjects(meshes,false);return h.length?h[0].object.userData.i:-1;
  }
  canvas.addEventListener('pointerdown',function(e){dragging=true;moved=0;lastX=e.clientX;vel=0;canvas.setPointerCapture(e.pointerId);idle=0});
  canvas.addEventListener('pointermove',function(e){
    if(dragging){var dx=e.clientX-lastX;lastX=e.clientX;moved+=Math.abs(dx);var d=dx/canvas.clientWidth*Math.PI*1.6;angle-=d;target=angle;vel=-d}
    else canvas.style.cursor=pick(e)>=0?'pointer':'grab';
  });
  function release(e){
    if(!dragging)return;dragging=false;
    if(moved<6){var i=pick(e);if(i>=0)goTo(i);else target=Math.round(angle/STEP)*STEP}
    else target=Math.round((angle+vel*8)/STEP)*STEP;
  }
  canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
  stage.addEventListener('mouseenter',function(){hovered=true});stage.addEventListener('mouseleave',function(){hovered=false});
  stage.addEventListener('focusin',function(){hovered=true});stage.addEventListener('focusout',function(){hovered=false});

  /* sizing */
  function resize(){
    var w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;
    var d=R+(w/h<0.9?12.5:7.6);camera.position.set(0,0.9,d);camera.lookAt(0,-0.1,0);camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',resize);
  if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);
  resize();

  /* loop (paused when off screen or tab hidden) */
  var visible=true,clock=new THREE.Clock(),raf=0;
  if(window.IntersectionObserver)new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible&&!raf)raf=requestAnimationFrame(tick)}).observe(stage);
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&visible&&!raf)raf=requestAnimationFrame(tick)});
  function tick(){
    raf=0;if(!visible||document.hidden)return;
    var dt=Math.min(clock.getDelta(),0.05),t=clock.elapsedTime;
    if(!dragging){
      if(!reduce&&!hovered){idle+=dt;if(idle>4.5){step(1);idle=0}}
      angle+=(target-angle)*Math.min(1,dt*(reduce?30:6));
    }
    ring.rotation.y=-angle;
    var cur=Math.round(angle/STEP);setActive(cur);
    meshes.forEach(function(m){
      var th=m.userData.i*STEP-angle,f=Math.cos(th);              /* 1 = facing the camera */
      var s=1+Math.max(0,f-0.9)*1.2;m.scale.setScalar(s);
      var b=0.38+0.62*Math.max(0,f);m.material.color.setScalar(b);
      m.position.y=reduce?0:Math.sin(t*0.9+m.userData.i)*0.06;
    });
    if(!reduce){
      gears.forEach(function(g){g.rotation.z+=g.userData.speed*dt});
      dust.rotation.y=Math.sin(t*0.05)*0.12;dust.position.y=Math.sin(t*0.3)*0.15;
    }
    renderer.render(scene,camera);
    raf=requestAnimationFrame(tick);
  }
  setActive(0);raf=requestAnimationFrame(tick);
})();

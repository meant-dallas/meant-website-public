/* 2026 Events gallery: photos are loaded from Google Drive in the visitor's browser (nothing is stored in this repo). */
(function(){
  var root=document.querySelector('.event-gallery'),dataEl=document.getElementById('gallery-data');
  if(!root||!dataEl)return;
  var data=JSON.parse(dataEl.textContent),events=data.events,ev=0,idx=0;
  var tabs=root.querySelector('.eg-tabs'),img=root.querySelector('.eg-stage img'),cap=root.querySelector('figcaption'),
      thumbs=root.querySelector('.eg-thumbs'),more=root.querySelector('.eg-more a'),stage=root.querySelector('.eg-stage'),
      err=root.querySelector('.eg-error');
  var url=function(id,w){return 'https://drive.google.com/thumbnail?id='+id+'&sz=w'+w};
  events.forEach(function(e,n){
    var b=document.createElement('button');b.type='button';b.setAttribute('role','tab');b.textContent=e.title;
    b.addEventListener('click',function(){pick(n)});tabs.appendChild(b);
  });
  function pick(n){
    ev=n;idx=0;
    [].forEach.call(tabs.children,function(b,i){b.setAttribute('aria-selected',String(i===n));b.tabIndex=i===n?0:-1});
    var e=events[n];
    thumbs.innerHTML='';
    e.ids.forEach(function(id,i){
      var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Photo '+(i+1));
      var t=document.createElement('img');t.loading='lazy';t.alt='';t.referrerPolicy='no-referrer';t.src=url(id,200);
      b.appendChild(t);b.addEventListener('click',function(){show(i)});thumbs.appendChild(b);
    });
    more.href=e.drive;more.textContent='See all '+e.total.toLocaleString()+' photos from '+e.title+' on Google Drive →';
    show(0);
    var active=tabs.children[n];if(active&&active.scrollIntoView)active.scrollIntoView({block:'nearest',inline:'center'});
  }
  function show(i){
    var e=events[ev];idx=(i+e.ids.length)%e.ids.length;
    err.hidden=true;stage.classList.add('loading');
    img.alt=e.title+', photo '+(idx+1);img.src=url(e.ids[idx],1400);
    cap.textContent=e.title+' · '+(idx+1)+' / '+e.ids.length+(e.total>e.ids.length?' (selection of '+e.total.toLocaleString()+')':'');
    [].forEach.call(thumbs.children,function(b,k){b.setAttribute('aria-current',String(k===idx))});
    var cur=thumbs.children[idx];if(cur&&thumbs.scrollTo)thumbs.scrollTo({left:cur.offsetLeft-thumbs.clientWidth/2+cur.clientWidth/2,behavior:'smooth'});
    [1,-1].forEach(function(d){var p=new Image();p.referrerPolicy='no-referrer';p.src=url(e.ids[(idx+d+e.ids.length)%e.ids.length],1400)});
  }
  img.referrerPolicy='no-referrer';
  img.addEventListener('load',function(){stage.classList.remove('loading')});
  img.addEventListener('error',function(){stage.classList.remove('loading');err.hidden=false;err.querySelector('a').href=events[ev].drive});
  root.querySelector('.eg-prev').addEventListener('click',function(){show(idx-1)});
  root.querySelector('.eg-next').addEventListener('click',function(){show(idx+1)});
  root.addEventListener('keydown',function(e){
    if(e.target.closest('.eg-tabs'))return;
    if(e.key==='ArrowLeft'){show(idx-1);e.preventDefault()}else if(e.key==='ArrowRight'){show(idx+1);e.preventDefault()}
  });
  var x0=null;
  stage.addEventListener('touchstart',function(e){x0=e.touches[0].clientX},{passive:true});
  stage.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)show(idx+(dx<0?1:-1))});
  pick(0);
})();

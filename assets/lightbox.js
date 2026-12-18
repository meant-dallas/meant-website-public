(function(){
  var imgs=[].slice.call(document.querySelectorAll('.gallery img'));
  if(!imgs.length)return;
  var i=0,last=null;
  var box=document.createElement('div');
  box.className='lb';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Image viewer');
  box.innerHTML='<button class="lb-close" aria-label="Close">✕</button><button class="lb-nav lb-prev" aria-label="Previous image">‹</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-nav lb-next" aria-label="Next image">›</button>';
  document.body.appendChild(box);
  var big=box.querySelector('img'),cap=box.querySelector('figcaption');
  function show(n){
    i=(n+imgs.length)%imgs.length;
    big.src=imgs[i].currentSrc||imgs[i].src;big.alt=imgs[i].alt;
    cap.textContent=(i+1)+' / '+imgs.length+(imgs[i].alt?' · '+imgs[i].alt:'');
  }
  function open(n){last=document.activeElement;show(n);box.hidden=false;document.body.classList.add('lb-open');box.querySelector('.lb-close').focus()}
  function close(){box.hidden=true;document.body.classList.remove('lb-open');if(last)last.focus()}
  imgs.forEach(function(im,n){
    im.tabIndex=0;im.setAttribute('role','button');im.style.cursor='zoom-in';
    im.addEventListener('click',function(){open(n)});
    im.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open(n)}});
  });
  box.querySelector('.lb-prev').addEventListener('click',function(){show(i-1)});
  box.querySelector('.lb-next').addEventListener('click',function(){show(i+1)});
  box.querySelector('.lb-close').addEventListener('click',close);
  box.addEventListener('click',function(e){if(e.target===box)close()});
  document.addEventListener('keydown',function(e){
    if(box.hidden)return;
    if(e.key==='Escape')close();
    else if(e.key==='ArrowLeft')show(i-1);
    else if(e.key==='ArrowRight')show(i+1);
  });
})();

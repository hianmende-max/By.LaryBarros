/* Grade de marcas: duas fileiras equilibradas, recalculadas ao adicionar marcas */
(function(){
  const grid=document.querySelector('.brand-grid');
  if(!grid)return;
  const update=()=>{
    const total=grid.querySelectorAll(':scope > .brand').length;
    const columns=total>3?Math.ceil(total/2):Math.max(total,1);
    grid.style.setProperty('--brand-columns',columns);
  };
  update();
  new MutationObserver(update).observe(grid,{childList:true});
})();

document.getElementById('ano').textContent = new Date().getFullYear();
 
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 
/* Palavra rotativa no hero */
(function(){
  const el=document.getElementById('rot'); if(!el||reduce) return;
  const w=['Stories','Reels','Feed','Eventos','Marcas']; let i=0;
  setInterval(()=>{el.classList.add('out');setTimeout(()=>{i=(i+1)%w.length;el.textContent=w[i];el.classList.remove('out');},250);},2200);
})();
 
/* Revelar ao rolar + contadores */
(function(){
  const targets=document.querySelectorAll('.card,.post,.why-item,.head,.cta-box,.reveal');
  const count=el=>{
    const end=+el.dataset.count; if(reduce){el.textContent=end.toLocaleString('pt-BR');return;}
    const t0=performance.now(),d=1400;
    const tick=t=>{const p=Math.min((t-t0)/d,1),e=1-Math.pow(1-p,3);el.textContent=Math.round(end*e).toLocaleString('pt-BR');if(p<1)requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
  };
  if(!('IntersectionObserver' in window)){document.querySelectorAll('[data-count]').forEach(count);return;}
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;
    e.target.classList.add('in');
    const t=e.target;setTimeout(()=>{t.classList.remove('reveal','in');t.style.transitionDelay='';},1000);
    e.target.querySelectorAll('[data-count]').forEach(count);
    io.unobserve(e.target);
  }),{threshold:.15});
  targets.forEach((el,i)=>{if(!el.classList.contains('reveal'))el.classList.add('reveal');el.style.transitionDelay=(i%4)*70+'ms';io.observe(el);});
})();
 
/* Demo de Stories */
(function(){
  const screen=document.getElementById('sscreen'); if(!screen) return;
  const slides=[...screen.querySelectorAll('.slide')], bars=[...document.querySelectorAll('#sbars i')];
  const steps=[...document.querySelectorAll('#steps button')];
  const phone=document.getElementById('sphone');
  const DUR=5000; let idx=0,timer=null,visible=false,holdTimer=null,wasHeld=false;

  const go=n=>{
    idx=(n+slides.length)%slides.length;
    slides.forEach((s,i)=>s.classList.toggle('on',i===idx));
    steps.forEach((b,i)=>b.classList.toggle('on',i===idx));
    bars.forEach((b,i)=>{b.classList.remove('act');b.classList.toggle('done',i<idx);});
    screen.classList.remove('paused');
    void screen.offsetWidth; bars[idx].classList.add('act');
    clearTimeout(timer);
    if(!reduce&&visible) timer=setTimeout(()=>go(idx+1),DUR);
  };

  document.getElementById('next').onclick=()=>{if(!wasHeld)go(idx+1);};
  document.getElementById('prev').onclick=()=>{if(!wasHeld)go(idx-1);};
  steps.forEach((b,i)=>b.onclick=()=>go(i));

  /* Segurar para pausar o Story */
  const startHold=e=>{
    if(e.target.closest('.poll, a')) return;
    wasHeld=false;
    holdTimer=setTimeout(()=>{
      wasHeld=true;
      screen.classList.add('paused');
      clearTimeout(timer);
    },180);
  };
  const endHold=()=>{
    clearTimeout(holdTimer);
    if(screen.classList.contains('paused')){
      screen.classList.remove('paused');
      if(!reduce&&visible) timer=setTimeout(()=>go(idx+1),2500);
    }
  };
  screen.addEventListener('pointerdown',startHold);
  window.addEventListener('pointerup',endHold);
  window.addEventListener('pointercancel',endHold);

  new IntersectionObserver(es=>{visible=es[0].isIntersecting;go(idx);},{threshold:.4}).observe(phone);

  document.querySelectorAll('#poll button').forEach(b=>b.onclick=e=>{
    e.stopPropagation();const p=b.parentElement; if(p.dataset.done)return; p.dataset.done=1;
    p.querySelectorAll('button').forEach(x=>{x.querySelector('.bar').style.width=x.dataset.v+'%';x.querySelector('b').textContent=x.dataset.v+'%';});
  });
})();
 
/* Curtir, salvar e coração em duplo toque */
(function(){
  const rise=(x,y)=>{
    if(reduce)return;
    for(let i=0;i<5;i++){
      const h=document.createElement('span');h.className='fh';h.textContent='❤️';
      h.style.left=(x-10)+'px';h.style.top=(y-10)+'px';h.style.setProperty('--dx',(Math.random()*60-30)+'px');
      h.style.animationDelay=(i*70)+'ms';document.body.appendChild(h);setTimeout(()=>h.remove(),1300);
    }
  };
  const setLike=(btn,on,fx)=>{
    const b=btn.querySelector('b'),base=+b.dataset.base;
    btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',on);b.textContent=base+(on?1:0);
    if(on&&fx){const r=btn.getBoundingClientRect();rise(r.left+r.width/2,r.top);}
  };
  document.querySelectorAll('.like').forEach(b=>b.onclick=()=>setLike(b,!b.classList.contains('on'),true));
  document.querySelectorAll('.save').forEach(b=>b.onclick=()=>b.classList.toggle('on'));
})();
 
/* Posts em carrossel: arrastar, setas, vídeos em autoplay e ampliar */
(function(){
  const posts=[...document.querySelectorAll('.post')]; if(!posts.length) return;
  const noMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lb=document.getElementById('lb'),stage=document.getElementById('lbStage'),
        lbTitle=document.getElementById('lbTitle'),lbDesc=document.getElementById('lbDesc');
  let lbOpen=false, lbPost=null, lbSlides=[], lbPos=0;
 
  const vidUrls=src=>{
    const m=src.match(/^(.*\/)?([^\/]+?)(\.[^.\/]+)?$/), dir=m[1]||'', name=m[2];
    return {preview:dir+'preview/'+name+'.mp4', web:dir+'web/'+name+'.mp4', original:src};
  };
  const playChain=(v,list)=>{
    let i=0;
    v.addEventListener('error',()=>{
      if(i>=list.length-1)return;
      i++; v.src=list[i];
      if(v._want){const p=v.play(); if(p&&p.catch)p.catch(()=>{});}
    });
    v.src=list[0];
  };
 
  posts.forEach(post=>{
    const car=post.querySelector('.car'), slides=[...car.children];
    const prev=post.querySelector('.prev'), next=post.querySelector('.next');
    const count=post.querySelector('.pcount'), dotsBox=post.querySelector('.pdots'), vol=post.querySelector('.pvol');
    const vids=slides.map(s=>s.querySelector('video'));
    const box=post.querySelector('.pc-text'); let firstCap=true;
    const setCaption=sl=>{
      const tipos={video:'Vídeo',design:'Design',foto:'Foto'};
      const apply=()=>{box.querySelector('.pc-type').textContent=tipos[sl.dataset.type]||'Foto';box.querySelector('.pc-title').textContent=sl.dataset.cap||'';box.querySelector('.pc-desc').textContent=sl.dataset.desc||'';box.style.opacity=1;};
      if(firstCap||noMotion){firstCap=false;apply();return;}
      box.style.opacity=0;setTimeout(apply,140);
    };
    let idx=0,last=-1,inView=false,near=false,muted=true,moved=false,timer=null,ticking=false;
 
    const dots=slides.map((_,i)=>{const d=document.createElement('button');d.type='button';d.setAttribute('aria-label','Ir para o item '+(i+1));d.onclick=()=>goTo(i);dotsBox.appendChild(d);return d;});
    dotsBox.removeAttribute('aria-hidden');
    if(slides.length<2)post.classList.add('single');
 
    const load=i=>{const v=vids[i]; if(v&&!v.dataset.ready){v.dataset.ready=1;v.preload='metadata';const u=vidUrls(v.dataset.src);playChain(v,[u.preview,u.web,u.original]);}};
    const goTo=i=>{i=Math.max(0,Math.min(slides.length-1,i));car.scrollTo({left:i*car.clientWidth,behavior:noMotion?'auto':'smooth'});};
 
    const sync=()=>{
      if(near){load(idx);}
      vids.forEach((v,i)=>{
        if(!v)return;
        v.muted=muted;
        const play=inView&&!lbOpen&&!document.hidden&&i===idx&&!noMotion;
        v._want=play;
        if(play){const p=v.play(); if(p&&p.catch)p.catch(()=>{});} else v.pause();
      });
    };
    const update=()=>{
      ticking=false;
      idx=Math.max(0,Math.min(slides.length-1,Math.round(car.scrollLeft/car.clientWidth)));
      if(idx===last)return; last=idx;
      count.textContent=(idx+1)+'/'+slides.length;
      prev.hidden=idx===0; next.hidden=idx===slides.length-1;
      dots.forEach((d,i)=>d.classList.toggle('on',i===idx));
      post.dataset.vid=vids[idx]?'1':'0';
      setCaption(slides[idx]);
      sync();
    };
    car.addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(update);}},{passive:true});
    update();
 
    prev.onclick=e=>{e.stopPropagation();goTo(idx-1);};
    next.onclick=e=>{e.stopPropagation();goTo(idx+1);};
    car.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();goTo(idx-1);}if(e.key==='ArrowRight'){e.preventDefault();goTo(idx+1);}});
    vol.onclick=()=>{muted=!muted;vol.textContent=muted?'🔇':'🔊';vol.setAttribute('aria-label',muted?'Ligar o som':'Desligar o som');sync();};
    document.addEventListener('lbchange',sync);
    document.addEventListener('visibilitychange',sync);
 
    new IntersectionObserver(es=>{inView=es[0].isIntersecting;sync();},{threshold:.25}).observe(post);
    new IntersectionObserver(es=>{near=es[0].isIntersecting;sync();},{rootMargin:'500px 0px'}).observe(post);
 
    /* arrastar com o mouse (no celular o deslize é nativo) */
    car.addEventListener('dragstart',e=>e.preventDefault());
    car.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='mouse'||e.button!==0)return;
      const x0=e.clientX,s0=car.scrollLeft,i0=idx; moved=false; car.classList.add('drag');
      const mv=ev=>{const dx=ev.clientX-x0; if(Math.abs(dx)>6)moved=true; car.scrollLeft=s0-dx;};
      const up=ev=>{
        window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',up);
        const dx=ev.clientX-x0; car.classList.remove('drag');
        goTo(dx<-50?i0+1:dx>50?i0-1:i0);
        setTimeout(()=>{moved=false;},0);
      };
      window.addEventListener('pointermove',mv);window.addEventListener('pointerup',up);
    });
 
    /* clique = ampliar; duplo clique = curtir */
    slides.forEach((sl,i)=>{
      sl.addEventListener('click',()=>{
        if(moved)return;
        clearTimeout(timer);timer=setTimeout(()=>openLb(post,slides,i),260);
      });
      sl.addEventListener('dblclick',()=>{
        clearTimeout(timer);
        const h=document.createElement('span');h.className='burst';h.textContent='❤️';sl.appendChild(h);setTimeout(()=>h.remove(),850);
        const lk=post.querySelector('.like'); if(!lk.classList.contains('on'))lk.click();
      });
    });
  });
 
  /* visualizador */
  function showLb(i){
    lbPos=(i+lbSlides.length)%lbSlides.length;
    const sl=lbSlides[lbPos]; stage.innerHTML='';
    let el;
    if(sl.dataset.type==='video'){
      el=document.createElement('video');
      el.controls=true;el.loop=true;el.playsInline=true;el.poster=sl.dataset.poster;el._want=true;{const u=vidUrls(sl.dataset.src);playChain(el,[u.web,u.original]);}
      stage.appendChild(el);
      const p=el.play(); if(p&&p.catch)p.catch(()=>{el.muted=true;el.play();});
    }else{
      el=document.createElement('img');el.src=sl.dataset.src;el.alt=sl.dataset.alt||'';stage.appendChild(el);
    }
    lbTitle.textContent=(sl.dataset.cap||lbPost.dataset.title)+' · '+(lbPos+1)+'/'+lbSlides.length;
    lbDesc.textContent=sl.dataset.desc||'';
  }
  function openLb(post,slides,i){
    lbPost=post;lbSlides=slides;lbOpen=true;document.dispatchEvent(new Event('lbchange'));
    showLb(i); if(!lb.open)lb.showModal();
  }
  function closeLb(){
    const v=stage.querySelector('video'); if(v)v.pause();
    stage.innerHTML='';lb.close();lbOpen=false;document.dispatchEvent(new Event('lbchange'));
  }
  document.getElementById('lbClose').onclick=closeLb;
  document.getElementById('lbPrev').onclick=()=>showLb(lbPos-1);
  document.getElementById('lbNext').onclick=()=>showLb(lbPos+1);
  lb.addEventListener('click',e=>{if(e.target===lb)closeLb();});
  lb.addEventListener('cancel',e=>{e.preventDefault();closeLb();});
  lb.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showLb(lbPos-1);if(e.key==='ArrowRight')showLb(lbPos+1);});
})();
 
/* Comentar abre o WhatsApp; Enviar compartilha o link */
(function(){
  const toast=document.getElementById('toast');
  const say=m=>{toast.textContent=m;toast.classList.add('on');clearTimeout(say.t);say.t=setTimeout(()=>toast.classList.remove('on'),2200);};
  document.querySelectorAll('.post').forEach(post=>{
    const title=post.dataset.title;
    const [,cm,sh]=post.querySelectorAll('.sbar button');
    cm.onclick=()=>window.open('https://wa.me/5579996889650?text='+encodeURIComponent('Oi Lary! Vi o post "'+title+'" no seu portfólio e quero saber mais.'),'_blank','noopener');
    sh.onclick=async()=>{
      try{
        if(navigator.share){await navigator.share({title:'By.LaryBarros: '+title,url:location.href});return;}
        await navigator.clipboard.writeText(location.href);say('Link copiado!');
      }catch(e){if(e.name!=='AbortError')say('Não foi possível compartilhar');}
    };
  });
})();
/* ===== ÁLBUM DE FOTOGRAFIAS ===== */
(function(){
  /* EDITE AQUI: nome, capa e fotos de cada álbum (a ordem aqui é a ordem na tela) */
  const foto=([arquivo,legenda])=>({src:'media/fotos/'+arquivo,legenda,data:'2026',abertura:'f/1.8',iso:'ISO 100'});
  const ALBUNS=[
    {nome:'Mercado Municipal',capa:'media/fotos/mercado_2.jpg',
     fotos:[
       ['mercado_2.jpg','Escultura de sanfoneiro nordestino'],
       ['mercado.jpg','Artesanato colorido em barro'],
       ['mercado_3.jpg','Bonecos típicos e cerâmica'],
       ['Mercado_4.jpg','Torre do relógio histórico']
     ].map(foto)},
    {nome:'Sementeira',capa:'media/fotos/Sementeira.jpg',
     fotos:[
       ['Sementeira.jpg','Gato tigrado em descanso'],
       ['Sementeira_2.jpg','Mangueira florida ao entardecer'],
       ['Sementeira_3.jpg','Gata tricolor na grama'],
       ['Sementeira_4.jpg','Coqueiros e galhos secos'],
       ['Sementeira_5.jpg','Gato caramelo no parque'],
       ['Sementeira_6.jpg','Gato caminhando na areia']
     ].map(foto)},
    {nome:'Vila Caju',capa:'media/fotos/Vila_Caju.jpg',
     fotos:[
       ['Vila_Caju.jpg','Barista preparando drinque gelado'],
       ['Vila_Caju_2.jpg','Prateleira de cafés especiais'],
       ['Vila_Caju_3.jpg','Máquina de café espresso'],
       ['Vila_Caju_4.jpg','Discos de vinil retrô'],
       ['Vila_Caju_5.jpg','Estante retrô e música'],
       ['Vila_Caju_6.jpg','Puff decorativo de porquinho'],
       ['Vila_Caju_7.jpg','Clássicos da música brasileira']
     ].map(foto)}
  ];
  const shelf=document.getElementById('albShelf'); if(!shelf)return;
  const MODELO=`<div class="alb-finder"><i class="alb-c"></i><i class="alb-c"></i><i class="alb-c"></i><i class="alb-c"></i>
    <div class="alb-book" data-a="albBook" tabindex="0" role="group">
      <div class="alb-page alb-under" data-a="albUnder"></div><div class="alb-cast" data-a="albCast"></div>
      <div class="alb-leaf" data-a="albLeaf" hidden>
        <div class="alb-face"><div class="alb-page" data-a="albFront"></div><div class="alb-shade" data-a="albShade"></div></div>
        <div class="alb-face alb-back"></div>
      </div>
    </div></div>
    <div class="alb-bar">
      <button type="button" class="alb-btn" data-a="albPrev" aria-label="Página anterior">&lsaquo;</button>
      <span class="alb-count" data-a="albCount" aria-live="polite"></span>
      <button type="button" class="alb-btn" data-a="albNext" aria-label="Próxima página">&rsaquo;</button>
    </div>`;
  ALBUNS.forEach(album=>{
    const root=document.createElement('div');root.innerHTML=MODELO;shelf.appendChild(root);
    montar(album,root);
  });

  function montar(album,root){
  const FOTOS=album.fotos;
  const $=id=>root.querySelector('[data-a="'+id+'"]');
  const book=$('albBook');
  book.setAttribute('aria-label','Álbum '+album.nome+'. Use as setas do teclado para folhear.');
  const under=$('albUnder'),leaf=$('albLeaf'),
        cast=$('albCast'),prev=$('albPrev'),next=$('albNext'),count=$('albCount');
  const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad=n=>String(n).padStart(2,'0');
  let idx=0,turn=null,busy=false,start=null;

  /* cada página é montada uma vez e depois clonada */
  const pages=FOTOS.map((f,i)=>{
    const t=document.createElement('template');
    t.innerHTML='<div class="alb-window"><div class="alb-print"><img alt=""><i></i><i></i><i></i><i></i></div></div><div class="alb-cap"><strong></strong><div class="alb-meta"><span></span><span></span><span></span></div></div>';
    const c=t.content, img=c.querySelector('img'), print=c.querySelector('.alb-print');
    c.querySelector('strong').textContent=f.legenda;
    c.querySelectorAll('.alb-meta span').forEach((s,k)=>s.textContent=[f.data,f.abertura,f.iso][k]);
    img.alt=f.legenda;
    const probe=new Image();
    probe.onload=()=>{
      const r=probe.naturalWidth/probe.naturalHeight;
      print.style.setProperty('--r',r);
      root.querySelectorAll('.alb-print[data-i="'+i+'"]').forEach(p=>p.style.setProperty('--r',r));
    };
    probe.onerror=()=>{
      const msg='<span class="alb-empty">Foto '+pad(i+1)+'</span>';
      img.remove();print.insertAdjacentHTML('beforeend',msg);
      root.querySelectorAll('.alb-print[data-i="'+i+'"]').forEach(p=>{const m=p.querySelector('img');if(m){m.remove();p.insertAdjacentHTML('beforeend',msg);}});
    };
    print.dataset.i=i; img.src=f.src; probe.src=f.src;
    c.querySelector('.alb-print').style.setProperty('--tilt',[-1.4,1.1,-.6,1.5][i%4]+'deg');
    return c;
  });
  const capa=document.createElement('template');
  capa.innerHTML='<div class="alb-cover"><img alt=""><div><strong></strong><span>By.LaryBarros</span></div></div>';
  const foto0=capa.content.querySelector('img');foto0.src=album.capa;foto0.alt='Capa do álbum '+album.nome;
  capa.content.querySelector('strong').textContent=album.nome;
  pages.unshift(capa.content);
  const page=i=>{
    const d=document.createElement('div');d.className='alb-page'+(i===0?' is-cover':'');
    d.appendChild(pages[i].cloneNode(true));return d;
  };
  const fill=(el,i)=>el.replaceChildren(...page(i).childNodes)||el.classList.toggle('is-cover',i===0);

  const front=$('albFront'),shade=$('albShade');

  const ui=()=>{
    count.textContent=idx?pad(idx)+' / '+pad(FOTOS.length):'Capa';
    prev.disabled=idx===0; next.disabled=idx===pages.length-1;
    /* espessura das folhas já viradas e das que faltam */
    book.style.setProperty('--done',(2+idx*1.5)+'px');
    book.style.setProperty('--rest',(2+(pages.length-1-idx)*1.5)+'px');
  };

  /* p vai de 0 a 1; avançar gira 0 → -180°, voltar faz o caminho inverso */
  const draw=p=>{
    turn.p=p;
    const a=turn.dir>0?p:1-p, curve=Math.sin(a*Math.PI);
    leaf.style.transform='rotateY('+(-180*a)+'deg)';
    shade.style.opacity=curve*.7;
    cast.style.opacity=a>0&&a<1?(1-a)*.8:0;
    leaf.querySelectorAll('.alb-face').forEach(f=>f.style.opacity=a>.85?(1-a)/.15:1);
  };
  const begin=dir=>{
    if(busy||turn||idx+dir<0||idx+dir>=pages.length)return false;
    turn={dir,p:0,to:idx+dir};
    const f=dir>0?idx:turn.to;
    fill(front,f);
    fill(under,dir>0?turn.to:idx);
    leaf.hidden=false; draw(0);
    return true;
  };
  const settle=done=>{
    busy=true;
    const from=turn.p,to=done?1:0,t0=performance.now(),d=still?0:850*Math.abs(to-from);
    const tick=now=>{
      const k=d?Math.min(Math.max((now-t0)/d,0),1):1;
      const e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
      draw(from+(to-from)*e);
      if(k<1)return requestAnimationFrame(tick);
      if(done)idx=turn.to;
      fill(under,idx); leaf.hidden=true; cast.style.opacity=0;
      turn=null; busy=false; ui();
    };
    requestAnimationFrame(tick);
  };
  const flip=dir=>{if(begin(dir))settle(true);};

  prev.onclick=()=>flip(-1);
  next.onclick=()=>flip(1);
  book.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'){e.preventDefault();flip(1);}
    if(e.key==='ArrowLeft'){e.preventDefault();flip(-1);}
  });

  /* arrastar (mouse e toque) e clique nas bordas */
  book.addEventListener('pointerdown',e=>{
    if(busy||e.button!==0)return;
    start={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
  });
  window.addEventListener('pointermove',e=>{
    if(!start||e.pointerId!==start.id)return;
    const dx=e.clientX-start.x;
    if(!turn){
      if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(e.clientY-start.y))return;
      start.moved=true;
      if(!begin(dx<0?1:-1))return;
    }
    draw(Math.min(Math.max(-dx*turn.dir/book.clientWidth,0),1));
  });
  const release=e=>{
    if(!start||e.pointerId!==start.id)return;
    const s=start; start=null;
    if(turn){settle(e.type==='pointerup'&&turn.p>.2);return;}
    if(e.type!=='pointerup'||s.moved||Math.abs(e.clientY-s.y)>8)return;
    const r=book.getBoundingClientRect(), x=(e.clientX-r.left)/r.width;
    if(x>.7)flip(1); else if(x<.3)flip(-1);
  };
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);

  fill(under,0); ui();
  }
})();

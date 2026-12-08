{
/* Scroll engine. Each <section class="scrolly"> needs data-src (image folder prefix) and data-count.
   window.STORY[id] = [{t,l,slow,fade}] text per step.
   window.SEQ[i] = animation ops played when scrolling forward into step i (built from Figma keyframes);
   ops: fade, cells, objs, boxes (noise blocks grow), plants (powerplant.png rises, map untouched), hollow (glow outlines), pixels (last frame).
   keep:true = do not swap the frame after the op (the next op, usually a fade, does it).
   window.END[i] = frame shown at rest on step i (default step-XX). */
// Map cells measured on the frames (1920 px wide): cell (c,r) starts at x=-59.24+c*109.04, y=34.84+r*109.04. Values below are in cqw.
const P=109.04/19.2, X0=-59.24/19.2, Y0=34.84/19.2, px=v=>v/19.2, V='?v=76'; // V: bump when images change so browsers do not show cached ones
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
for(const sec of document.querySelectorAll('.scrolly')){
  const story=(window.STORY||{})[sec.id]||[], pre=sec.dataset.src, dir=pre.slice(0,pre.lastIndexOf('/')+1);
  const SEQ=window.SEQ||{}, END=window.END||{}, C=window.CLOUDS||{};
  const url=k=>dir+k+'.jpg'+V, asset=n=>dir+'../'+n+'.png'+V, frameOf=i=>(story[i]&&story[i].o)?(story[i].o<4?'bg15':'grid'):(story[i]&&story[i].res)?'grid':END[i]||'step-'+String(i).padStart(2,'0');
  const stage=sec.querySelector('.g-stage'), stepsEl=sec.querySelector('.g-steps');
  const frame=document.createElement('div');frame.className='frame';stage.appendChild(frame);
  // whole-pixel frame (width a multiple of 8 so the height is whole too): tiles and full frames then land on exactly the same pixels
  // dark cloud photo 'behind' the grid: see .bgc in the css
  const bgc=document.createElement('div');bgc.className='bgc';stage.appendChild(bgc);
  // photo scenes (last two): the wide photo around the frame and the cloud backdrop change in the same moment, with the same duration and
  // easing, as the frame itself fades, so the photo arrives as one picture (not a small and a large one at different strengths)
  let photoOn=false;
  const photoTo=(k,d)=>{const on=/step-1[56]|bg15/.test(k);if(on===photoOn)return;photoOn=on;
    wide.style.transition=bgc.style.transition=`opacity ${d}s ease`;stage.classList.toggle('nobg',on);};
  const capbox=document.createElement('div');capbox.className='capbox';stage.appendChild(capbox);
  const cite=document.createElement('p');cite.className='cite';capbox.appendChild(cite);
  // closing slides (story items with o): 1-3 keep the last photo scene's own photo (frame 'bg15' + .wide) under a dark dim, 4 is fully dark, 5 the turbine photo;
  // dim and turbine photo are in .outro, texts and squares in the caption box; all switched by stage[data-o]
  const O=(window.STORY||{}).outro;
  if(O&&sec.id==='grace'){const outro=document.createElement('div');outro.className='outro';outro.innerHTML='<i class="o-bg o-dim"></i><i class="o-bg o-tb"></i>';stage.insertBefore(outro,capbox);
    const esc=t=>{const p=document.createElement('p');p.textContent=t;return p.innerHTML.replace(/\*(.+?)\*/g,'<b>$1</b>');};
    const pxs=document.createElement('div');pxs.className='o-px';pxs.innerHTML=O.px.map(([x,y,w])=>`<i style="left:${x}px;top:${y}px;width:${w}px;height:${w}px;--d:${(Math.random()*1.5).toFixed(2)}s"></i>`).join('');capbox.appendChild(pxs);
    const ta=document.createElement('div');ta.className='ot ot-a';ta.innerHTML=O.a.map(esc).map(t=>`<p>${t}</p>`).join('');capbox.appendChild(ta);
    const tb=document.createElement('div');tb.className='ot ot-b';tb.innerHTML=`<h3>${esc(O.h)}</h3><ol>${O.list.map((t,i)=>`<li><span>0${i+1}</span>${esc(t)}</li>`).join('')}</ol>`;capbox.appendChild(tb);} // credit, bottom right of the window (story item 'c')
  const fit=()=>{const vw=document.documentElement.clientWidth, vh=window.innerHeight, W=Math.max(8,Math.floor(Math.min(vw,vh*1.6)/8)*8), H=W*.625;
    const l=Math.round((vw-W)/2), t=Math.round((vh-H)/2), f=Math.min(vw/1920,vh/1080);
    frame.style.cssText=`left:${l}px;top:${t}px;width:${W}px;height:${H}px;transform:none;--mx:${l>2?7:0}%;--my:${t>2?7:0}%`;
    capbox.style.setProperty('--cx',Math.max(0,(window.innerWidth-Math.round((vw-1920*f)/2))/f-1920)+'px');capbox.style.setProperty('--cy',Math.max(0,(vh/f-1080)/2)+'px'); // window edge, in stage px
    capbox.style.setProperty('--capy',((t+143.88*W/1920-Math.round((vh-1080*f)/2))/f+20)+'px'); // text starts 20px under the frame's second grid line, whatever the window shape (frame and text scale differently in wide windows)
    capbox.style.transform=`translate3d(${Math.round((vw-1920*f)/2)}px,${Math.round((vh-1080*f)/2)}px,0) scale(${f})`; // own layer at a whole-pixel offset: the text is drawn the same way whether or not something animates under it
};
  fit();addEventListener('resize',fit);
  const bleed=document.createElement('div');bleed.className='bleed';frame.appendChild(bleed);
  // last photo scenes: the uncropped photo sits under the frame and continues it past the frame edges, so wide windows have no empty sides (.wide in the css)
  const wide=document.createElement('div');wide.className='wide';frame.appendChild(wide);
  let base=new Image();base.className='base';base.alt='';frame.appendChild(base);
  const mk=c=>{const d=document.createElement('div');d.className='layer '+c;frame.appendChild(d);return d;};
  const under=mk('under'), layer=mk('main'), fx=mk('fx'); // under: glow boxes, main: animation tiles, fx: smoke
  const preload=new Set(['blank',...story.map((_,i)=>frameOf(i)),...Object.keys(C).map(k=>'step-'+k+'nc')]);
  Object.values(SEQ).flat().forEach(o=>o.to&&preload.add(o.to));
  // images are fetched only when the section is about two screens away, so a part placed before this one is not slowed down by them
  const warm=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;warm.disconnect();
    ['plant','captive','cloud-texas','cloud-ohio','cloud-virginia'].forEach(n=>{new Image().src=asset(n);});
    preload.forEach(k=>{new Image().src=url(k);});},{rootMargin:'200% 0px'});warm.observe(sec);
  const caps=story.map((s,i)=>{
    const c=document.createElement('div');c.className='cap';
    if(s.res){c.classList.add('res');c.innerHTML=(document.getElementById('resources')||{}).innerHTML||'';}
    if(s.t){const p=document.createElement('p');p.textContent=s.t;p.innerHTML=p.innerHTML.replace(/\*\*(.+?)\*\*/g,'<b class="y">$1</b>').replace(/\*(.+?)\*/g,'<b>$1</b>');c.appendChild(p);} // *words* = emphasis
    if(s.l){const sm=document.createElement('small');sm.textContent=s.l;c.appendChild(sm);}
    if(s.scale){c.classList.add('has-scale');c.insertAdjacentHTML('beforeend',(document.getElementById('scale')||{}).innerHTML||'');}
    capbox.appendChild(c);
    const d=document.createElement('div');d.className='g-step';d.dataset.i=i;stepsEl.appendChild(d);return c;});
  if(story[0]&&story[0].join&&caps[1]){caps[0].remove();caps[0]=caps[1];} // intro shows the first text already (no blink between 0 and 1)

  // ---- power plants: the plant asset itself (powerplant.png), placed on its blue tower [x,y,w,h] in Figma px ----
  const PL={}; // (old: animated smoke per plant; the new plant icons carry their own smoke)
  const smoke=(p,d)=>{const [x,y,w]=p;const s=new Image();s.src=asset('smoke');s.className='smoke';
    s.style.cssText=`left:${px(x-w*.5)}cqw;top:${px(y-w*1.3)}cqw;width:${px(w*2.2)}cqw;animation-delay:${d}s`;fx.appendChild(s);};
  const plant=(p,d)=>{const k=p[2]/166*1.06, im=new Image();im.src=asset('powerplant');im.className='pl'; // 1.06 = tower outline; (280,350) = tower centre in the png
    im.style.cssText=`left:${px(p[0]+p[2]/2-280*k)}cqw;top:${px(p[1]+p[3]/2-350*k)}cqw;width:${px(805*k)}cqw;animation-delay:${d}s`;layer.appendChild(im);return im;};

  // ---- animation ops ----
  // tiles are snapped to device pixels so a tile shows exactly the pixels the full frame shows there (no jump when the frame is swapped in)
  const tile=(k,x,y,w,h,cls,d,extra='')=>{const W=frame.getBoundingClientRect().width, q=window.devicePixelRatio||1, R=v=>Math.round(v*W/100*q)/q;
    const l=R(x)-1, t0=R(y)-1, t=document.createElement('div');t.className='g-t '+cls; // 1px bleed so neighbours leave no seam
    t.style.cssText=`left:${l}px;top:${t0}px;width:${R(x+w)+1-l}px;height:${R(y+h)+1-t0}px;background-image:url(${url(k)});background-size:${W}px ${W*.625}px;background-position:${-l}px ${-t0}px;animation-delay:${d}s;${extra}`;
    layer.appendChild(t);return t;};
  const OPS={
    fade:o=>{photoTo(o.to,o.d||.3);const im=new Image();im.src=url(o.to);im.className='xf';im.style.animationDuration=(o.d||.3)+'s';if(o.top)im.style.zIndex=8;layer.appendChild(im);return (o.d||.3)*1000;},
    // clouds drift in softly at their places in the frame (positions from window.CLOUDS)
    clouds:o=>{C[o.k].forEach((c,i)=>{const im=new Image();im.src=asset('cloud-'+c.n);im.className='g-cl cin';
        im.style.cssText=`left:${c.x}cqw;top:${c.y}cqw;width:${c.w}cqw;animation-delay:${i*.18}s`;layer.appendChild(im);});return 1150+(C[o.k].length-1)*180;},
    // o.g=[x0,y0,w,h] (px) overrides the cell geometry; o.spread = seconds over which the cells start
    cells:o=>{const [gx,gy,gw,gh]=o.g?o.g.map(px):[X0,Y0,P,P], sp=o.spread||.25, pad=px(o.pad||0);o.c.forEach(([c,r])=>tile(o.to,gx+c*gw-pad,gy+r*gh-pad,gw+2*pad,gh+2*pad,'in',Math.random()*sp));return 500+sp*1000;},
    objs:o=>{o.o.forEach((b,i)=>tile(o.to,px(b[0]),px(b[1]),px(b[2]),px(b[3]),'obj',i*o.gap));return o.o.length*o.gap*1000+550;},
    // noise blocks on the plant states: a CSS block fades in on its cell and grows to the Figma box size (shadow grows with it)
    boxes:o=>{const els=o.c.map(([c,r],i)=>{const b=document.createElement('i');b.className='nb';
        b.style.cssText=`left:${X0+c*P}cqw;top:${Y0+r*P}cqw;width:${P}cqw;height:${P}cqw;background-image:url(${asset('box-noise')});animation-delay:${i*.07}s;transition-delay:${i*.07}s`;layer.appendChild(b);return b;});
      requestAnimationFrame(()=>requestAnimationFrame(()=>o.c.forEach(([c,r],i)=>{const s=els[i].style;
        s.left=X0+c*P-px(21)+'cqw';s.top=Y0+r*P-px(26)+'cqw';s.width=px(151)+'cqw';s.height=px(152)+'cqw';})));
      return 950+o.c.length*70;},
    // last frame: the solid map breaks up cell by cell, then the small squares switch on one by one, some flickering before they stay
    pixels:o=>{const g=gen, lead=o.now?200:1150; // o.now: no solid map before it (the squares start right away on the photo)
      if(!o.now)OPS.cells({to:o.bg,c:o.c,g:o.g,spread:.8,pad:3}); // the white state boxes go out one by one (tiles of the frame without the map)
      // then the whole map-less frame, so no white hairline of a box edge can stay behind
      if(!o.now)setTimeout(()=>{if(g!==gen)return;const im=new Image();im.src=url(o.bg);im.className='xf';im.style.zIndex=3;layer.appendChild(im);},1250);
      const cv=document.createElement('canvas');cv.width=1920;cv.height=1200;cv.className='g-cv';layer.appendChild(cv);
      const A=new Image();A.src=url(o.to);
      A.decode().then(()=>{if(g!==gen)return;
        const S=12, OX=-5, OY=-3, nx=161, ny=101, ctx=cv.getContext('2d');
        const t=document.createElement('canvas');t.width=1920;t.height=1200;const tc=t.getContext('2d',{willReadFrequently:true});tc.drawImage(A,0,0);
        const d=tc.getImageData(0,0,1920,1200).data, ev=[];
        for(let cy=0;cy<ny;cy++)for(let cx=0;cx<nx;cx++){const x=OX+cx*S, y=OY+cy*S, mx=Math.min(1919,Math.max(0,x+6)), my=Math.min(1199,Math.max(0,y+6));
          if(d[(my*1920+mx)*4]>185){let t1=lead+(.3*cx/nx+.7*Math.random())*2500;ev.push([t1,x,y,1]);
            for(let k=0;k<2&&Math.random()<(k?.3:.45);k++){ev.push([t1+=40+Math.random()*90,x,y,0]);ev.push([t1+=60+Math.random()*200,x,y,1]);}}}
        ev.sort((a,b)=>a[0]-b[0]);let n=0;const t0=performance.now();
        const tick=()=>{if(g!==gen)return;const el=performance.now()-t0;
          for(;n<ev.length&&ev[n][0]<=el;n++){const [,x,y,on]=ev[n];on?ctx.drawImage(A,x,y,S,S,x,y,S,S):ctx.clearRect(x,y,S,S);}
          if(n<ev.length)requestAnimationFrame(tick);};
        requestAnimationFrame(tick);});
      return o.now?3750:4700;},
    // the same plants travel from where they stand to their stacked place (haze trimmed on the way); o.p = [[from,to],...], o.bg = frame without plants
    glide:o=>{const bg=new Image();bg.src=url(o.bg);bg.className='xf';bg.style.cssText='animation-duration:.3s;z-index:1';layer.appendChild(bg);
      // separate assets: the smoke stays where it is and only fades, the tower travels on its own
      const tw=(im,p)=>{const k=p[2]/166*1.06, s=im.style;s.left=px(p[0]+p[2]/2-90*k)+'cqw';s.top=px(p[1]+p[3]/2-90*k)+'cqw';s.width=px(180*k)+'cqw';};
      const hz=o.p.map(([a])=>{const k=a[2]/166*1.06, im=new Image();im.src=asset('plant-smoke');im.className='hz';
        im.style.cssText=`left:${px(a[0]+a[2]/2-280*k)}cqw;top:${px(a[1]+a[3]/2-350*k)}cqw;width:${px(805*k)}cqw`;layer.appendChild(im);return im;});
      const els=o.p.map(([a])=>{const im=new Image();im.src=asset('plant-tower');im.className='tw';tw(im,a);layer.appendChild(im);return im;});
      setTimeout(()=>{hz.forEach(h=>{h.style.opacity=0;});o.p.forEach(([,b],i)=>tw(els[i],b));},380);
      return 380+1100;},
    // icon assets (plant.png / captive.png) rise in at [left,top,width,opacity] in frame px; the next op fades to the frame that has them baked in
    icons:o=>{o.p.forEach((p,i)=>{const im=new Image();im.src=asset(o.n);im.className='pl';
        im.style.cssText=`left:${px(p[0])}cqw;top:${px(p[1])}cqw;width:${px(p[2])}cqw;opacity:${p[3]||1};animation-delay:${i*o.gap}s`;layer.appendChild(im);});return o.p.length*o.gap*1000+700;},
    plants:o=>{o.p.forEach((p,i)=>{plant(p,i*o.gap);smoke(p,i*o.gap+.3);});return o.p.length*o.gap*1000+700;},
    // everything fades back to the plain map while glowing outlines appear on the plant states and settle onto their cells
    hollow:o=>{const im=new Image();im.src=url(o.to);im.className='xf';im.style.animationDuration='.8s';under.appendChild(im);
      const g=0, els=o.c.map(([c,r])=>{const b=document.createElement('i');b.className='gb';
        b.style.cssText=`left:${X0+c*P-g}cqw;top:${Y0+r*P-g}cqw;width:${P+2*g}cqw;height:${P+2*g}cqw`;under.appendChild(b);return b;});
      return 1300;},
  };
  // The frame under the animation is only ever swapped after the new image is decoded, in the same paint as clearing the tiles: no flash.
  let cur=-1, timer=0, gen=0, shown=null;
  const commit=(k,cb,all)=>{photoTo(k,0);const g=gen, im=new Image();im.className='base';im.alt='';im.src=url(k);
    (im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(()=>{if(g!==gen)return;
      base.replaceWith(im);base=im;shown=k;layer.replaceChildren();if(all)under.replaceChildren();cb&&cb();});};
  const clean=()=>!layer.firstChild&&!under.firstChild;
  const freeze=()=>{for(const l of [layer,under])for(const e of l.children)e.style.animationPlayState='paused';};
  const run=ops=>{const g=gen;let n=0;
    const next=()=>{if(g!==gen||n>=ops.length)return;const o=ops[n++], ms=OPS[o.op](o)+(o.hold||0);
      timer=setTimeout(()=>o.keep?next():commit(o.to,next,o.clear),ms);};
    next();};
  // the fading frame lies above everything a cut-short transition left behind (gliding clouds, tiles, squares), so nothing of an earlier scene
  // can stay visible on top of a later one while the reader scrolls on quickly
  const fadeTo=(k,slow)=>{photoTo(k,slow?.9:.35);const im=new Image();im.src=url(k);im.className='xf'+(slow?' slow':'');im.style.zIndex=20;layer.appendChild(im);
    timer=setTimeout(()=>commit(k,null,true),slow?950:400);};
  // emissions: the three clouds glide between frames 8 and 9
  const glide=(a,b,k)=>{const g=gen;
    const els=C[a].map(o=>{const im=new Image();im.src=asset('cloud-'+o.n);im.className='g-cl'+(a>b?' dim':'');
      im.style.cssText=`left:${o.x}cqw;top:${o.y}cqw;width:${o.w}cqw`;layer.appendChild(im);return im;});
    // the frame under the cloud images is first swapped for its copy without clouds ("...nc"), so the old cloud shapes cannot linger while it fades
    const nc=new Image();nc.className='base';nc.alt='';nc.src=url('step-'+a+'nc');
    (nc.decode?nc.decode().catch(()=>{}):Promise.resolve()).then(()=>{if(g!==gen)return;base.replaceWith(nc);base=nc;shown=null;
      layer.replaceChildren(...els);under.replaceChildren(); // anything left from a sequence that was still playing (half-faded clouds, tiles) goes now
      const bl=new Image();bl.src=url('blank');bl.className='xf';layer.prepend(bl);
      requestAnimationFrame(()=>requestAnimationFrame(()=>C[b].forEach((o,i)=>{const e=els[i];
        e.style.left=o.x+'cqw';e.style.top=o.y+'cqw';e.style.width=o.w+'cqw';e.classList.toggle('dim',b>a);})));
      const im=new Image();im.src=url(k);im.className='xf late';layer.appendChild(im);
      timer=setTimeout(()=>{if(g===gen)commit(k,null,true);},2100);});
  };

  // Text follows the scroll at once; the picture waits until a step has been current for a moment. Fast scrolling then skips the steps in
  // between (one calm fade to where you stop) instead of starting and cutting a transition per step, which made grid and map jump.
  let drawn=-1, deb=0;
  const show=i=>{
    if(i===cur)return;cur=i;
    caps.forEach(c=>c.classList.toggle('on',c===caps[i]));sec.dataset.step=i;
    {const o=(story[i]||{}).o;if(o)stage.dataset.o=o;else delete stage.dataset.o;}
    {const c=(story[i]||{}).c;if(c)cite.textContent=c;cite.classList.toggle('on',!!c);}
    stage.classList.toggle('resv',!!(story[i]||{}).res); // resources: the whole picture (frame, tiles, canvases) just fades out fast, the plain grid behind stays
    clearTimeout(deb);if(drawn<0)draw(i);else deb=setTimeout(()=>draw(i),170);
  };
  const draw=i=>{
    if(i===drawn)return;const from=drawn;drawn=i;gen++;clearTimeout(timer);
    const s=story[i]||{}, k=frameOf(i), fwd=i===from+1, was=frameOf(from);
    if(!(fwd&&PL[from]&&PL[i]))fx.replaceChildren(); // plants already on screen keep their smoke
    if(reduce){commit(k,null,true);return;}
    const ck=n=>frameOf(n).replace('step-',''), a=ck(from), b=ck(i); // cloud positions are keyed by frame number
    const smokes=()=>(PL[i]||[]).forEach((p,j)=>smoke(p,j*.2));
    if(Math.abs(i-from)===1&&C[a]&&C[b]){freeze();return glide(a,b,k);}
    if(fwd&&SEQ[i]){ // play the step's sequence from a clean previous frame
      if(shown===was&&clean()){run(SEQ[i]);return;}} // previous picture still mid-transition: no hard cut back to it, just fade to this step's frame below
    if(fwd&&was===k&&shown===k&&clean()){smokes();return;}
    freeze();fadeTo(k,!s.res&&(s.slow||(story[from]||{}).slow));smokes();
  };

  // intro: horizontal grid lines from both sides, then vertical from top and bottom, then the map
  (()=>{
    cur=0;caps[0]&&caps[0].classList.add('on');sec.dataset.step=0;
    const dim=document.createElement('div');dim.className='veil';stage.prepend(dim);
    const g=document.createElement('div');g.className='grid';g.innerHTML='<i class="hx"></i><i class="vy"></i>';frame.appendChild(g);
    const q=document.getElementById('tL'); // team page: the question of the part before, sitting top left by now
    // Intro in scroll phases while the stage is pinned on step 0 (in the team page it is see-through over the photo of the part before):
    // 1 horizontal lines come in from the right  2 photo dims, text  3 vertical lines rise, dimmer  4 plain grid, map builds
    let ph=-1;
    const setPh=n=>{if(n===ph)return;const was=ph;ph=n;stage.classList.toggle('out',n<1);
      for(let k=1;k<=4;k++)stage.classList.toggle('ph'+k,n>=k);stage.classList.toggle('lit',n>=4);q&&q.classList.toggle('gone',n>=1);
      if(n>=4&&was<4&&cur===0){gen++;clearTimeout(timer);const im=new Image();im.className='base';im.alt='';base.replaceWith(im);base=im;shown=null;
        layer.replaceChildren();under.replaceChildren();fx.replaceChildren();reduce?commit(frameOf(0),null,true):run(SEQ[0]||[]);}
      if(n<4&&was>=4){gen++;clearTimeout(timer);}};
    // lead: screens the stage stays pinned but invisible first, so it never fades while still sliding in or out (team page)
    const lead=+sec.dataset.lead||0;stepsEl.firstElementChild.style.height=(340+lead*100)+'vh';
    const wait=+sec.dataset.wait||0; // screens after the lead before the first lines (team page: the question stands alone on its stop first)
    const pin=()=>{const p=-sec.getBoundingClientRect().top/innerHeight-lead-wait;setPh(p<-.002?0:p<.8?1:p<1.6?2:p<2.4?3:4);};
    addEventListener('scroll',pin,{passive:true});addEventListener('resize',pin);pin();
  })();

  const stepObserver=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)show(+e.target.dataset.i);}),{rootMargin:'-50% 0px -50% 0px'});
  stepsEl.querySelectorAll('.g-step').forEach(el=>stepObserver.observe(el));
}
}

// Runs inside each FigJam SVG. Opening the asset on its own keeps the original view.
(() => {
  if (window === parent || location.hash !== '#interactive') return;
  const svg = document.documentElement;
  const {width: W, height: H} = svg.viewBox.baseVal;
  const blueprint = H > W;
  const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
  const make = tag => document.createElementNS(svg.namespaceURI, tag);
  const items = new Map();
  const pointers = new Map();
  // Left edge and first card centre for each region of the blueprint.
  const presets = blueprint ? {
    student: [55, 288, 1505], front: [55, 288, 1857],
    back: [55, 288, 2646], scenarios: [55, 290, 3128]
  } : {};
  let scale, left, top, mode, drag;
  svg.setAttribute('width','100%');
  svg.setAttribute('height','100%');
  svg.style.cssText='display:block;background:#f5f5f5;cursor:grab;user-select:none;overflow:hidden';
  svg.setAttribute('tabindex','0');
  svg.querySelectorAll('a').forEach(link => {
    link.removeAttribute('href');
    link.removeAttributeNS('http://www.w3.org/1999/xlink','href');
  });

  // A card consists of its background shape, its outlined text and any adjacent stickers.
  const groups = Array.from(svg.querySelectorAll('g'));
  for (const group of groups) {
    if (group.children.length !== 2 || !group.children[1].id.startsWith('Text')) continue;
    const box = group.getBBox();
    if (!box.width || !box.height) continue;
    const item = {box,x:0,y:0,parts:[],links:[]};
    group.style.cursor='move';
    group.style.touchAction='none';
    group.setAttribute('role','img');
    const title=group.id.replace(/_\d+$/,'');
    group.setAttribute('aria-label',new TextDecoder().decode(Uint8Array.from(title,c=>c.charCodeAt(0))));
    items.set(group,item);
  }
  function nearest(x,y,radius){
    let best;
    for(const item of items.values()){
      const b=item.box;
      const dx=x-clamp(x,b.x,b.x+b.width), dy=y-clamp(y,b.y,b.y+b.height);
      const distance=Math.hypot(dx,dy);
      if (distance<radius) {radius=distance; best=item;}
    }
    return best;
  }
  for(const stamp of svg.querySelectorAll('g[id^="sticker-"]')){
    const transform=stamp.getAttribute('transform');
    const match=transform.match(/translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+) /);
    if(!match) continue;
    const [,x,y,size]=match.map(Number);
    if(y<1250) continue;
    const card=nearest(x+size*56,y+size*56,22);
    if(card){
      card.parts.push({stamp,transform});
      stamp.style.pointerEvents='none';
    }
  }

  // The exported connectors are filled outlines. Their first two subpaths
  // describe the tail and arrowhead. Only reroute an edge when its card moves.
  const marker=make('marker');
  marker.id='nb-head';
  for(const [key,value] of Object.entries({viewBox:'0 0 8 8',refX:8,refY:4,markerWidth:6,markerHeight:6,orient:'auto'})) marker.setAttribute(key,value);
  const triangle=make('path');
  triangle.setAttribute('d','M0 0L8 4L0 8Z');
  triangle.setAttribute('fill','#647579');
  marker.append(triangle);
  const defs=make('defs');
  defs.append(marker);
  svg.append(defs);
  for(const g of groups){
    if(!g.id.startsWith('Connector line')) continue;
    g.style.pointerEvents='none';
    const d=g.firstElementChild.getAttribute('d') || '';
    const ends=Array.from(d.matchAll(/M([\d.]+) ([\d.]+)/g)).slice(0,2);
    if(ends.length!==2) continue;
    const [a,b]=ends.map(([,x,y])=>({x:+x,y:+y,card:nearest(+x,+y,blueprint?9:5)}));
    if((!a.card && !b.card) || a.card===b.card) continue;
    const line=make('path');
    line.setAttribute('stroke','#647579');
    line.setAttribute('stroke-width',blueprint?'1.8':'1');
    line.setAttribute('fill','none');
    line.setAttribute('marker-end','url(#nb-head)');
    line.style.pointerEvents='none';
    g.after(line);
    const wire={a,b,line,g};
    a.card?.links.push(wire);
    b.card?.links.push(wire);
  }
  function route({a,b,line,g}){
    if(!a.card?.x && !a.card?.y && !b.card?.x && !b.card?.y){
      line.removeAttribute('d');
      g.style.display='';
      return;
    }
    g.style.display='none';
    const at=p=>[p.x+(p.card?.x||0),p.y+(p.card?.y||0)];
    const [x,y]=at(a),[u,v]=at(b);
    const mid=(x+u)/2;
    line.setAttribute('d','M'+x+' '+y+' C'+mid+' '+y+' '+mid+' '+v+' '+u+' '+v);
  }
  // Some sections have opaque backgrounds. Keep a moved card above them,
  // then restore the original painting order when it returns to its origin.
  const placeholders=new Map();
  function lift(node){
    if (!placeholders.has(node)){
      const slot=document.createComment('original position');
      node.before(slot);
      placeholders.set(node,slot);
    }
    svg.append(node);
  }
  function restore(node){
    const slot=placeholders.get(node);
    if(slot){
      slot.replaceWith(node);
      placeholders.delete(node);
    }
  }
  function move(group,x,y){
    const card=items.get(group), b=card.box;
    card.x=clamp(x,-b.x,W-b.x-b.width);
    card.y=clamp(y,-b.y,H-b.y-b.height);
    const shift='translate('+card.x+' '+card.y+')';
    if(card.x || card.y) {
      if(!placeholders.has(group)){
        lift(group);
        card.parts.forEach(({stamp})=>lift(stamp));
      }
      group.setAttribute('transform',shift);
      card.parts.forEach(({stamp,transform})=>stamp.setAttribute('transform',shift+' '+transform));
    }else{
      restore(group);
      group.removeAttribute('transform');
      card.parts.forEach(({stamp,transform})=>{
        restore(stamp);
        stamp.setAttribute('transform',transform);
      });
    }
    card.links.forEach(route);
  }

  function fit(){return Math.min(innerWidth/W,innerHeight/H);}
  function announce(){
    parent.postMessage({type:'quest-map',mode},'*');
  }
  let announced;
  function render(){
    if(announced!==mode){announce(); announced=mode;}
    const w=innerWidth/scale,h=innerHeight/scale;
    left=w>=W?(W-w)/2:clamp(left,0,W-w);
    top=h>=H?(H-h)/2:clamp(top,0,H-h);
    svg.setAttribute('viewBox',[left,top,w,h].join(' '));
    svg.style.touchAction=h>=H?'pan-y':'none';
  }
  function zoom(factor,x=innerWidth/2,y=innerHeight/2,px=x,py=y){
    const next=clamp(scale*factor,fit(),Math.max(4,innerWidth/W));
    left+=px/scale-x/next;
    top+=py/scale-y/next;
    scale=next;
    mode='manual';
    render();
  }
  function command(name){
    if(name==='status') return announce();
    if(name==='in' || name==='out') return zoom(name==='in'?1.6:1/1.6);
    if(name==='reset'){
      items.forEach((card,node)=>move(node,0,0));
      name='width';
    }
    if(name==='fit' || name==='width'){
      scale=name==='fit'?fit():innerWidth/W;
      left=top=0;
    }else if(Object.hasOwn(presets,name)){
      const [edge,x,y]=presets[name];
      scale=Math.min(1.5,innerWidth/225,innerHeight/185);
      left=Math.max(edge,x-innerWidth/(2*scale));
      top=y-innerHeight/(2*scale);
    }else return;
    mode=name;
    render();
  }
  addEventListener('message',e=>{
    if(e.source===parent && typeof e.data?.questMap==='string') command(e.data.questMap);
  });
  addEventListener('resize',()=>mode==='manual'?zoom(1):command(mode));
  command('width');
  const getPair=()=>{
    const [a,b]=pointers.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};
  };
  svg.addEventListener('pointerdown',e=>{
    if(e.button!==0 || pointers.size>=2) return;
    svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===2){drag=null;return;}
    let group=e.target;
    while(group && !items.has(group)) group=group.parentElement;
    const card=items.get(group);
    drag={group,x:e.clientX,y:e.clientY,startX:card?card.x:left,startY:card?card.y:top};
    svg.style.cursor='grabbing';
  });
  svg.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId)) return;
    const before=pointers.size===2 && getPair();
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(before){
      const after=getPair();
      if(before.d && after.d) zoom(after.d/before.d,after.x,after.y,before.x,before.y);
      return;
    }
    if(!drag) return;
    const dx=(e.clientX-drag.x)/scale, dy=(e.clientY-drag.y)/scale;
    if(drag.group) move(drag.group,drag.startX+dx,drag.startY+dy);
    else {
      mode='manual';
      left=drag.startX-dx;
      top=drag.startY-dy;
      render();
    }
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    svg.addEventListener(type,e=>{
      pointers.delete(e.pointerId);
      drag=null;
      svg.style.cursor='grab';
    });
  }
  svg.addEventListener('wheel',e=>{
    if(e.ctrlKey){
      e.preventDefault();
      zoom(Math.exp(-e.deltaY*.01),e.clientX,e.clientY);
    }else if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){
      e.preventDefault();
      left+=e.deltaX/scale;
      mode='manual';
      render();
    }
  },{passive:false});
  addEventListener('keydown',e=>{
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta){
      left+=delta[0]*80/scale;
      top+=delta[1]*80/scale;
      mode='manual';
      render();
    }else if(['+','=','-','0'].includes(e.key)) command(e.key==='0'?'reset':e.key==='-'?'out':'in');
    else return;
    e.preventDefault();
  });
})();

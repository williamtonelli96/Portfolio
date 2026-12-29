// Local demonstrations only. No account, upload or persistent storage.
(() => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  function choiceBar(bar, change, labels, initial = 0) {
    if (labels) labels.forEach(label => {
      const button = el('button',label);
      button.type = 'button';
      bar.append(button);
    });
    const buttons = all('button',bar);
    function select(i) {
      buttons.forEach((b,j) => b.setAttribute('aria-pressed',String(i===j)));
      change(i);
    }
    buttons.forEach((b,i) => b.addEventListener('click',() => select(i)));
    select(initial);
  }
  const pins = all('.nb-screen .pin');
  const notes = all('.nb-notes details');
  function highlight() {
    pins.forEach((pin,i) => pin.setAttribute('aria-pressed',String(notes[i].open)));
  }
  notes.forEach((note,i) => {
    pins[i].addEventListener('click',() => {
      notes.forEach((n,j) => n.open = i === j);
      highlight();
    });
    note.addEventListener('toggle',highlight);
  });
  highlight();

  // Keep the map controls in the article and the SVG viewBox in its own document.
  for (const map of all('.nb-map')) {
    const frame = one('iframe',map);
    const buttons = all('button',map);
    buttons.forEach(button => {
      button.disabled=true;
      button.addEventListener('click',() => {
        frame.contentWindow?.postMessage({questMap:button.dataset.map},'*');
      });
    });
    function ready() { buttons.forEach(button=>button.disabled=false); }
    frame.addEventListener('load',ready);
    window.addEventListener('message',e=>{
      if(e.source!==frame.contentWindow || e.data?.type!=='quest-map') return;
      ready();
      buttons.forEach(button=>{
        if (!['in','out','reset'].includes(button.dataset.map)) {
          button.setAttribute('aria-pressed',String(e.data.mode===button.dataset.map));
        }
      });
    });
    frame.contentWindow?.postMessage({questMap:'status'},'*');
  }
  const highlights = [
    [16,58,14,8,'Applicants can compare the deadline with their academic calendar while checking the other requirements.'],
    [39,51,17,8,'The location and hybrid work arrangement help applicants plan how much time to spend on site.'],
    [60,51,23,16,'Applicants can check whether their field of study is eligible before reading the full brief.'],
    [39,59,15,7,'The number of applications appears next to the number of available places.'],
    [63,73,21,9,'The Apply now button is visible without scrolling through the full description.']
  ];
  choiceBar(one('.nb-focus'), i => {
    const [x,y,w,h,body] = highlights[i];
    const frame = one('.nb-overview .open-figure');
    Object.entries({x,y,w,h}).forEach(([key,value]) => frame.style.setProperty('--'+key,value+'%'));
    one('.nb-explanation').textContent = body;
  });

  // A swipe on an input must not navigate away from the embedded case study.
  for (const type of ['touchstart','touchend','wheel']) {
    all('.nb-demo:not(.nb-form)').forEach(demo => demo.addEventListener(type, event => {
      if (event.target.closest('input, textarea, select, .nb-scroll')) event.stopPropagation();
    }, {passive:true}));
  }

  // Stage is exclusive. A second click on a status clears that filter.
  const quests = [
    ['Socioeconomic impacts of Andøya Space growth','Searching','In progress','Andøy','MA Thesis'],
    ['Aquaculture monitoring with AI','Searching','Draft','Bodø','Research'],
    ['Island mobility in winter','Searching','Suspended','Lofoten','Internship'],
    ['Future value chains for salmon','Ongoing','In progress','Tromsø','Research'],
    ['Coastal energy sharing','Ongoing','Suspended','Bodø','MA Thesis'],
    ['Circular use of fishing gear','Archived','Completed','Lofoten','Research'],
    ['Winter tourism and local housing','Archived','Cancelled','Andøy','MA Thesis']
  ];
  function dashboard() {
    const results = one('.nb-results');
    let stage='All', status='';
    function controls(selector, labels, click) {
      return labels.map(label => {
        const button = el('button');
        const icon = selector==='.nb-stage'?'quest':label==='Suspended'?'cross':'folder';
        const title = label==='All'?'All Quests':label;
        button.append(el('i',undefined,'glyph '+icon),el('b',title));
        const count = el('span');
        button.append(count);
        button.addEventListener('click',() => { click(label); update(); });
        one(selector).append(button);
        return (selected,rows) => {
          button.setAttribute('aria-pressed',String(selected===label));
          count.textContent=' '+rows.filter(q=>label==='All'?q[1]!=='Archived':q.includes(label)).length;
        };
      });
    }
    const stages = controls('.nb-stage',['All','Searching','Ongoing','Archived'],s=>{stage=s; if (s==='Archived') status='';});
    const statuses = controls('.nb-status',['In progress','Draft','Suspended'],s=>{if (stage==='Archived') stage='All'; status=status===s?'':s;});
    function update() {
      const byStage = quests.filter(q=>stage==='All'?q[1]!=='Archived':q[1]===stage);
      const byStatus = quests.filter(q=>!status||q[2]===status);
      stages.forEach(updateCount=>updateCount(stage,quests));
      statuses.forEach(updateCount=>updateCount(status,stage==='Archived'?quests:byStage));
      results.replaceChildren();
      for (const q of byStage.filter(q=>byStatus.includes(q))) {
        const [title,phase,state,place,type]=q;
        const row = el('div',undefined,'nb-row');
        row.append(el('span',type+' · '+place),el('strong',title),el('span',phase+' · '+state));
        results.append(row);
      }
      if (!results.childElementCount) {
        results.append(el('p','No matching Quests. Select '+status+' again to clear this filter.'));
      }
    }
    update();
  }
  dashboard();

  function timeline() {
    const root = one('.nb-timeline');
    const chart = one('.nb-milestones',root);
    const edit = one('.nb-period button',root);
    const actions = one('.nb-actions',root);
    const [undo, confirm] = all('button',actions);
    const message = one('output',root);
    const address = one('input',root);
    const changeMail = one('.nb-contact button',root);
    const labels = ['Topic submissions open','Application deadline','Affiliation check','Kick-off and planning','Topic submissions close','…','Final submission'];
    const markers = ['','', '', '2','3','…','9'];
    const shapes = ['start','done','pending','pending','square','',''];
    let saved = [15,9,10,13,15], days = saved.slice(), editing = false;

    function editIcon(button, open, label) {
      one('i',button).className = 'glyph '+(open?'cross':'pencil');
      button.setAttribute('aria-label',open?'Cancel changes':label);
    }
    function toggleMail() {
      if (!address.readOnly && !address.reportValidity()) return;
      address.readOnly = !address.readOnly;
      one('i',changeMail).className = 'glyph '+(address.readOnly?'pencil':'check');
      changeMail.setAttribute('aria-label',address.readOnly?'Edit reminder address':'Save reminder address');
      if (!address.readOnly) address.focus();
      else message.textContent='Address updated for this demo only.';
    }
    changeMail.onclick = toggleMail;
    address.onkeydown = e => { if (!address.readOnly && e.key==='Enter') toggleMail(); };

    const points = labels.map((name,i) => {
      const item = el('div',undefined,'nb-point');
      const marker = el('i',markers[i],'dot '+shapes[i]);
      if (i===1) marker.append(el('i',undefined,'glyph complete'));
      item.append(marker,el('span',i===5?'':name));
      if (i!==5) {
        const alarm = el('button');
        alarm.append(el('i',undefined,'glyph alarm'));
        alarm.setAttribute('aria-label','Reminder for '+name);
        alarm.setAttribute('aria-pressed',String(i===2 || i===4));
        alarm.onclick=()=>{
          const on=alarm.getAttribute('aria-pressed')!=='true';
          alarm.setAttribute('aria-pressed',String(on));
          message.textContent=name+' reminder '+(on?'on':'off')+' for this demo.';
        };
        item.append(alarm);
      }
      chart.append(item);
      if (i>=5) return {item};
      const movable = i===2 || i===3;
      const date=el('div',undefined,'nb-date'+(movable?' movable':''));
      const weekday=el('span'), day=el('b');
      date.append(weekday,day,el('span','Nov'));
      item.append(date);
      if (!movable) return {item,day,weekday};
      const handle=el('input');
      handle.type='range';
      handle.setAttribute('aria-label',name+' date in November 2026');
      handle.oninput=()=>move(i,+handle.value);
      date.append(handle);
      const arrows=[-1,1].map(delta=>{
        const arrow=el('button',delta<0?'◂':'▸');
        arrow.setAttribute('aria-label',name+(delta<0?' earlier':' later'));
        arrow.onclick=()=>move(i,days[i]+delta);
        date.append(arrow);
        return arrow;
      });
      // Keep the drag anchored to its starting date as the marker moves.
      let drag;
      handle.onpointerdown=e=>{
        if (!editing || e.button!==0) return;
        e.preventDefault();
        handle.focus({preventScroll:true});
        handle.setPointerCapture(e.pointerId);
        drag={x:e.clientX,day:days[i],id:e.pointerId};
      };
      handle.onpointermove=e=>{
        if (drag?.id!==e.pointerId) return;
        move(i,drag.day+Math.round((e.clientX-drag.x)/(chart.clientWidth*.03)));
      };
      handle.onlostpointercapture=()=>{drag=null;};
      return {item,day,weekday,handle,arrows};
    });

    function move(i,value) {
      if (!editing) return;
      days[i]=Math.max(days[i-1]+1,Math.min(days[i+1]-1,value));
      render();
    }
    function render() {
      actions.hidden=!editing;
      undo.disabled=days.every((d,i)=>d===saved[i]);
      editIcon(edit,editing,'Edit dates');
      chart.classList.toggle('editing',editing);
      points.forEach(({item,day,weekday,handle,arrows},i)=>{
        // Keep enough room between adjacent labels even on consecutive dates.
        let pos=(i+.5)*100/7;
        if (editing && handle) {
          pos+=3*(days[i]-(i===2?10:13));
          if (days[3]-days[2]<3) pos+=(i===2?-.65:.65)*(3-days[3]+days[2]);
        }
        item.style.left=pos+'%';
        if (!day) return;
        day.textContent=days[i];
        weekday.textContent=new Date(2026,10,days[i]).toLocaleDateString('en-GB',{weekday:'short'});
        if (!handle) return;
        handle.hidden=!editing;
        handle.min=days[i-1]+1;
        handle.max=days[i+1]-1;
        handle.value=days[i];
        handle.setAttribute('aria-valuetext',days[i]+' November 2026');
        arrows.forEach((b,j)=>{
          b.hidden=!editing;
          b.disabled=days[i]===Number(j?handle.max:handle.min);
        });
      });
    }
    edit.onclick=()=>{
      editing=!editing;
      days=saved.slice();
      message.textContent='';
      render();
      if (editing) {
        const scroller = chart.parentElement;
        scroller.scrollLeft = chart.clientWidth * .43 - scroller.clientWidth / 2;
      }
    };
    undo.onclick=()=>{days=saved.slice(); render();};
    confirm.onclick=()=>{
      saved=days.slice();
      editing=false;
      render();
      edit.focus({preventScroll:true});
      message.textContent='Dates updated for this demo.';
    };
    render();
  }
  timeline();

  function playground() {
    const root=one('.nb-system');
    const editor=one('.nb-editor',root), sample=one('.nb-sample',root), out=one('output',root);
    const palette={'Primary 600':'#155DFC','Neutral 800':'#1E2939','Success 600':'#008236','Warning 600':'#DF930A','Danger 600':'#E7000B'};
    const icons={
      Search:'M16 16l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
      Check:'M4 13l5 5L21 5',
      Add:'M3 12h18 M12 3v18',
      Calendar:'M3 5h18v16H3z M3 10h18 M7 2v5 M17 2v5',
      Edit:'M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4',
      Forward:'M3 12h18 M14 5l7 7-7 7'
    };
    function control(name,values) {
      const field=el('label',name);
      const select=el('select');
      for(const value of values) select.append(el('option',value));
      field.append(select);
      editor.append(field);
      return select;
    }
    function configure(i) {
      editor.replaceChildren();
      sample.replaceChildren();
      out.textContent='';
      const card=el('div','Explore Quests','nb-token');
      sample.append(card);
      let update;
      if (i===0) {
        const variant=control('Variant',['Primary','Secondary','Danger','Outline']);
        const size=control('Height',[36,44,52]);
        const state=control('State',['Default','Hover','Focus','Pressed','Disabled']);
        const btn=el('button','Explore Quests','nb-example');
        sample.replaceChildren(btn);
        update=()=>{
          btn.dataset.variant=variant.value;
          btn.dataset.state=state.value;
          btn.style.height=size.value+'px';
          btn.disabled=state.value==='Disabled';
          out.textContent=[variant.value,size.value+' px',state.value].join(' · ');
        };
        btn.onclick=()=>{state.value=state.value==='Pressed'?'Default':'Pressed';update();};
      } else if (i===1) {
        sample.replaceChildren();
        const swatches=el('div',undefined,'nb-choices nb-swatches');
        sample.append(swatches);
        const keys=Object.keys(palette);
        choiceBar(swatches,j=>{out.textContent=keys[j]+' · '+palette[keys[j]];},keys);
        all('button',swatches).forEach((b,j)=>b.style.setProperty('--swatch',palette[keys[j]]));
      } else if (i===2) {
        const style=control('Text style',['Page title','Section title','Body','Label']);
        const copy=el('label','Preview text');
        const input=el('input'); input.value='Explore Quests'; input.maxLength=55;
        copy.append(input);editor.append(copy);
        update=()=>{
          const [size,weight]=[[36,800],[24,700],[16,400],[14,500]][style.selectedIndex];
          card.style.fontSize=size+'px';card.style.fontWeight=weight;
          card.textContent=input.value;
          out.textContent=style.value+' · '+size+' px · '+weight;
        };
      } else if (i===3) {
        const space=control('Gap in px',[4,8,12,16,24,32,48,64]);
        space.value='16';
        card.classList.add('nb-space');
        card.replaceChildren(el('i'),el('i'),el('i'));
        update=()=>{card.style.gap=space.value+'px';out.textContent='Gap · '+space.value+' px';};
      } else if (i===4) {
        const radius=control('Radius in px',[0,4,8,12,16,24,32]);
        const shadow=control('Shadow',['None','Small','Medium','Large']);
        radius.value='12';shadow.value='Medium';
        update=()=>{
          card.style.borderRadius=radius.value+'px';
          const depth=shadow.selectedIndex*4;
          card.style.boxShadow='0 '+depth+'px '+depth*2+'px #10182826';
          out.textContent=radius.value+' px · '+shadow.value;
        };
      } else if (i===5) {
        const symbol=control('Icon',Object.keys(icons));
        const size=control('Size in px',[16,20,24,32,48]);
        size.value='24';
        const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
        svg.setAttribute('viewBox','0 0 24 24');
        svg.setAttribute('aria-hidden','true');
        const path=document.createElementNS(svg.namespaceURI,'path');svg.append(path);
        card.replaceChildren(svg);
        update=()=>{
          path.setAttribute('d',icons[symbol.value]);
          svg.setAttribute('width',size.value);svg.setAttribute('height',size.value);
          out.textContent=symbol.value+' · '+size.value+' px';
        };
      } else {
        const width=control('Viewport in px',[375,640,768,1024,1280,1536]);
        card.classList.add('nb-breakpoint');
        card.replaceChildren(el('strong','Explore Quests'),el('span','All Nordics'),el('span','Advanced filters'));
        update=()=>{
          const n=+width.value;
          card.style.width=Math.max(50,n/15.36)+'%';
          card.style.flexDirection=n<768?'column':'row';
          out.textContent='Layout preview · '+['Base','sm','md','lg','xl','2xl'][width.selectedIndex]+' · '+n+' px';
        };
      }
      editor.oninput=update||null;
      if(update) update();
    }
    choiceBar(one('.nb-choices',root),configure,['Buttons','Colours','Typography','Spacing','Corners & shadows','Icons','Breakpoints']);
  }
  playground();
})();

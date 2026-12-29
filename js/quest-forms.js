// Two local prototypes. Only static interface strings go into HTML templates.
(() => {
  const original = document.querySelector('.original-form');
  const proposed = document.querySelector('.new-form');
  const types = ['MA Thesis','BA Thesis','PhD research','Innovation Project','Educational Activity','Open call'];
  const subjects = ['Computer Science, Data and Digital Systems','Engineering and Applied Technologies','Business, Economics and Management','Health, Welfare and Life Sciences','Education and Pedagogy','Environmental, Climate and Sustainability Studies','Marine, Fisheries and Aquaculture Sciences','Agriculture, Bioeconomy and Animal Sciences','Tourism, Hospitality and Experience Economies','Social Sciences, Governance and Regional Studies','Arts, Design, Media and Cultural Studies'];
  const steps = ['General info','Eligibility','Details','Attachments','Summary'];
  const setup = ['Hybrid','On site','Remote'];
  const tag = title => title.replace('*','<em>*</em>');
  const field = (name,title,placeholder='',attributes='') =>
    `<label>${tag(title)}<input name="${name}" placeholder="${placeholder}" ${title.endsWith('*')?'required':''} ${attributes}></label>`;
  const select = (name,title,list) =>
    `<label>${tag(title)}<select name="${name}">${list.map(item=>`<option>${item}</option>`).join('')}</select></label>`;
  const checks = (name,title,options,selected) =>
    `<fieldset class="q-multi"><legend>${tag(title)}</legend>
      <details open><summary>${name==='type'?'Select collaborations':'Select academic subjects'}</summary>
        ${name==='subject'?'<input type="search" aria-label="Search academic subjects" placeholder="Search academic subjects…">':''}
        ${options.map((option,i)=>`<label><input type="checkbox" name="${name}" value="${option}" ${selected.includes(i)?'checked':''}>${option}</label>`).join('')}
      </details></fieldset>`;
  const tools = [
    ['B','Bold','bold'],['I','Italic','italic'],['H2','Heading 2','formatBlock','h2'],
    ['H3','Heading 3','formatBlock','h3'],['¶','Paragraph','formatBlock','p'],
    ['☷','Bulleted list','insertUnorderedList'],['≣','Numbered list','insertOrderedList'],
    ['▧','Insert image','insertImage'],['−','Horizontal rule','insertHorizontalRule']
  ];
  const editor = title => `<div class="q-editor">${tag(title)}
    <div role="group" aria-label="Text formatting">${tools.map(([text,label])=>`<button type="button" aria-label="${label}" title="${label}">${text}</button>`).join('')}</div>
    <div contenteditable="true" role="textbox" aria-multiline="true" aria-label="${title.replace('*','')}" aria-required="${title.endsWith('*')}" data-placeholder="Describe the challenge or project… Use headings, paragraphs, and images to tell the full story."></div>
  </div>`;
  const examples = ['Background Research Report.pdf','Regional data.csv'];
  let attachments;
  function buildOriginal(){
    original.innerHTML=`
      <div class="q-card">
        <h5>Post a New Quest</h5>
        <p>Create a new initiative or challenge for universities and students. Fill out all the details to ensure accurate matching.</p>
        ${field('title','Quest Title','e.g. Sustainable Packaging Alternatives','required')}
        ${editor('Description')}
        <div class="q-grid">
          ${field('company','Organisation Name','Company or Entity Name')}
          ${select('orgType','Organisation Type',['Company','University','Public sector','Community'])}
          ${field('contact','Contact Name','Full Name')}
          ${field('email','Contact Email','email@example.com','type="email"')}
          ${field('deadline','Deadline','','type="date"')}
          ${select('funding','Funding Status / Budget',['Unpaid','Paid'])}
        </div>
        <div class="q-grid thirds">
          ${select('country','Country',['Finland','Norway','Iceland','Ireland'])}
          ${field('region','Region','e.g. Uusimaa')}
          ${select('setup','Work Setup',setup)}
        </div>
        <div class="q-grid">
          ${select('type','Collaboration Type',['Open Call',...types.slice(0,-1)])}
          ${field('seats','Places Available','','type="number" min="1" value="1"')}
        </div>
        ${select('subject','Academic Subjects',['Select primary subject',...subjects])}
        ${field('tags','Keywords / Tags (comma separated)','e.g. AI, Sustainability, Design')}
        <div class="q-footer"><button type="button" class="q-reset">Cancel</button><button class="primary">Post Quest</button></div>
      </div>`;
    bindEditors(original);
    original.querySelector('.q-reset').onclick=resetOriginal;
    original.onsubmit=e=>{e.preventDefault(); finish(original,resetOriginal);};
  }
  // Each editor owns its selection. Pasting and dropping never insert external HTML.
  function bindEditors(form) {
    for(const box of form.querySelectorAll('.q-editor')){
      const area=box.querySelector('[contenteditable]');
      area.onpaste=e=>{e.preventDefault(); document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));};
      area.ondrop=e=>e.preventDefault();
      area.oninput=()=>area.removeAttribute('aria-invalid');
      box.querySelectorAll('button').forEach((button,i)=>{
        const [, ,command,value]=tools[i];
        button.onmousedown=e=>e.preventDefault();
        button.onclick=()=>{
          area.focus();
          if(command!=='insertImage') return document.execCommand(command,false,value);
          const picker=document.createElement('input');
          picker.type='file';
          picker.accept='image/png,image/jpeg,image/webp';
          picker.onchange=()=>{
            const file=picker.files[0];
            if (!file || !['image/png','image/jpeg','image/webp'].includes(file.type)) return;
            const reader=new FileReader();
            reader.onload=()=>{area.focus(); document.execCommand('insertImage',false,reader.result);};
            reader.readAsDataURL(file);
          };
          picker.click();
        };
      });
    }
  }
  function finish(form,restart){
    form.innerHTML='<div class="q-card"><h5>Quest ready</h5><p>Demo complete. Nothing was sent or published.</p><button class="primary" type="button">Start again</button></div>';
    const button=form.querySelector('button');
    button.onclick=restart;
    button.focus();
  }
  function resetOriginal(){buildOriginal(); original.querySelector('input').focus();}

  function buildProposed(){
    attachments=examples.slice();
    proposed.innerHTML=`
      <div class="q-steps">${steps.map(name=>`<button type="button">${name}</button>`).join('')}</div>
      <fieldset class="q-card">
        <h5>Organisation details</h5>
        <div class="q-grid thirds">
          ${field('company','Organisation Name','','value="Lofotkraft" readonly')}
          ${field('email','Contact Email','','value="Lofotkraft@example.com" readonly')}
          ${field('orgType','Organisation Type','','value="Company" readonly')}
        </div>
        ${field('contact','Contact Name*','e.g. Ewan McMillan','value="Ewan McMillan"')}
      </fieldset>
      <fieldset class="q-card">
        <h5>Who are you looking for?</h5>
        <div class="q-grid criteria">
          ${field('seats','Places available*','','type="number" value="1" min="1"')}
          ${checks('type','Collaboration type*',types,[0,2])}
          ${checks('subject','Academic Subjects*',subjects,[0,1,2,9])}
        </div>
        <div class="q-calendar">
          ${field('deadline','Quest application deadline*','','type="date" value="2026-12-15"')}
          <div class="q-month" role="group" aria-label="Calendar"></div>
        </div>
        <h5>Choose the period</h5>
        <div class="q-date" aria-live="polite"></div>
        <div class="q-seasons">
          <label><input type="radio" name="season" value="Spring" checked><span>Spring</span></label>
          <label><input type="radio" name="season" value="Autumn"><span>Autumn</span></label>
        </div>
        <div class="q-grid periods">
          <div><b>Spring 2027</b><p>10 academic programmes</p><small>8 open · 2 closing soon</small>
            <strong>Nord University</strong>Faculty of Social Sciences
            <strong>Lapland University of Applied Sciences</strong>Business, Economics and Management
            <strong>Hólar University</strong>Faculty of Social Sciences</div>
          <div><b>Autumn 2027</b><p>32 faculties</p><strong>Norway</strong>Nord University
            <strong>Finland</strong>Lapland University of Applied Sciences<strong>Iceland</strong>Hólar University</div>
        </div>
      </fieldset>
      <fieldset class="q-card">
        <h5>Quest details</h5>
        <div class="q-grid">
          <div>
            ${field('title','Quest Title*','e.g. Socioeconomic Impacts of Andøya Space Growth','value="Socioeconomic Impacts of Andøya Space Growth"')}
            <label>Short Description<em>*</em><small>Max 150 characters</small><textarea name="short" required maxlength="150" rows="3">Analyse how Andøya Space’s growth affects local employment, housing, public services and the regional economy.</textarea></label>
            ${editor('Description*')}${editor('Problem')}
          </div>
          <div>
            <div class="q-grid">
              ${select('funding','Funding Status / Budget',['Paid','Unpaid'])}
              ${select('amount','Amount',['20,000–30,000 NOK','Under 20,000 NOK','Above 30,000 NOK'])}
            </div>
            <label>What is offered<textarea name="offer" rows="2">Research fund and reimbursement for stakeholder interviews</textarea></label>
            ${select('setup','Work setup*',setup)}
            <div class="q-grid">
              ${['language','location'].map((name,i)=>`<div>${select(name,i?'Country and region*':'Work language*',i?['Andøy, Norway','Bodø, Norway','Uusimaa, Finland']:['English','Norwegian','Finnish'])}
                <button type="button" class="q-add" data-name="${name}">Add ${i?'location':'language'} ＋</button></div>`).join('')}
            </div>
          </div>
        </div>
      </fieldset>
      <fieldset class="q-card">
        <h5>Attachments</h5>
        <label class="q-drop"><span>⇧</span>Drop your file here or <u>select a file</u><input type="file" multiple></label>
        <div>Attachment list<em>*</em></div><div class="q-files"></div>
        <small>Only file names appear in this demo.</small>
      </fieldset>
      <fieldset class="q-card summary"></fieldset>
      <div class="q-footer">
        <button type="button">← Previous section</button><button class="primary">Next</button>
      </div>
      <button class="q-leave" type="button">Leave form</button>`;
    bindEditors(proposed);
    const get=selector=>proposed.querySelector(selector);
    const all=selector=>Array.from(proposed.querySelectorAll(selector));
    const cards=all('.q-card'), tabs=all('.q-steps button');
    const [back,next]=all('.q-footer button');
    const description=get('[contenteditable]');
    description.textContent='Examine how new infrastructure and activity at Andøya Space affect the local community. Combine regional data with stakeholder interviews.';
    const search=get('input[type=search]');
    search.oninput=()=>all('input[name=subject]').forEach(item=>{
      item.parentElement.hidden=!item.value.toLowerCase().includes(search.value.trim().toLowerCase());
    });
    const funding=get('select[name=funding]');
    funding.onchange=()=>{get('select[name=amount]').disabled=funding.value==='Unpaid';};
    all('.q-add').forEach(button=>{
      button.onclick=()=>{
        const input=document.createElement('input');
        input.name=button.dataset.name;
        input.placeholder=input.name==='language'?'Other language':'Other location';
        input.setAttribute('aria-label',input.placeholder);
        button.before(input);
        input.focus();
      };
    });

    const date=get('input[type=date]');
    function calendar(){
      if (!date.value){
        get('.q-month').replaceChildren();
        get('.q-date').textContent='Choose an application deadline.';
        return;
      }
      const selected=new Date(date.value+'T12:00:00');
      const month=get('.q-month');
      month.replaceChildren();
      get('.q-date').textContent='Your Quest deadline · '+selected.toLocaleDateString('en-GB',{dateStyle:'long'});
      const cursor=new Date(selected);
      cursor.setDate(1);
      const start=(cursor.getDay()+6)%7;
      for (const name of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){
        const label=document.createElement('small'); label.textContent=name; month.append(label);
      }
      while (cursor.getMonth()===selected.getMonth()){
        const day=cursor.getDate(),button=document.createElement('button');
        button.type='button';
        button.textContent=day;
        if(day===1) button.style.gridColumnStart=start+1;
        button.setAttribute('aria-pressed',String(day===selected.getDate()));
        button.onclick=()=>{
          date.value=date.value.slice(0,-2)+String(day).padStart(2,'0');
          calendar();
          get('.q-month [aria-pressed=true]').focus({preventScroll:true});
        };
        month.append(button);
        cursor.setDate(day+1);
      }
    }
    date.onchange=calendar;
    calendar();
    const picker=get('.q-drop input'), drop=get('.q-drop');
    function listFiles(){
      const list=get('.q-files');
      list.replaceChildren();
      attachments.forEach((name,i)=>{
        const file=document.createElement('div'), remove=document.createElement('button');
        file.textContent=name;
        remove.type='button';
        remove.textContent='×';
        remove.setAttribute('aria-label','Remove '+name);
        remove.onclick=()=>{attachments.splice(i,1); listFiles();};
        file.append(remove);list.append(file);
      });
      picker.setCustomValidity(attachments.length?'':'Choose at least one attachment.');
    }
    function addFiles(files){
      for(const file of files) if (!attachments.includes(file.name)) attachments.push(file.name);
      picker.value='';
      listFiles();
    }
    picker.onchange=()=>addFiles(picker.files);
    drop.ondragover=e=>e.preventDefault();
    drop.ondrop=e=>{e.preventDefault(); addFiles(e.dataTransfer.files);};
    listFiles();

    function summary(){
      const data=new FormData(proposed);
      const value=key=>data.getAll(key).filter(Boolean).join(', ');
      const root=get('.summary');
      root.replaceChildren();
      function text(parent,tag,copy){
        const node=document.createElement(tag);
        node.textContent=copy;
        parent.append(node);
        return node;
      }
      text(root,'small',value('type'));
      text(root,'h5',value('title'));
      text(root,'p',value('short'));
      text(root,'strong',[value('company'),value('orgType'),value('contact'),value('email')].join(' · '));
      const facts=text(root,'dl','');
      for(const [key,name] of [['funding','Funding'],['amount','Budget'],['location','Location'],['setup','Work setup'],['deadline','Deadline'],['seats','Places']]){
        const content=value(key);
        if (!content) continue;
        text(facts,'dt',name);
        text(facts,'dd',key==='deadline'?new Date(content+'T12:00:00').toLocaleDateString('en-GB'):content);
      }
      const body=text(root,'div','');
      const context=text(body,'div',''), detail=text(body,'div','');
      text(context,'strong','Context and info');
      attachments.forEach(file=>text(context,'p',file));
      text(detail,'strong','Quest Details');
      text(detail,'p',value('subject'));
      text(detail,'p','Working languages · '+value('language'));
      text(detail,'p','Academic period · '+value('season')+' 2027');
      all('[contenteditable]').forEach(area=>{
        if (area.textContent || area.querySelector('img')) {
          text(detail,'strong',area.getAttribute('aria-label'));
          const copy=area.cloneNode(true);
          copy.removeAttribute('contenteditable');
          copy.removeAttribute('role');
          detail.append(copy);
        }
      });
      text(detail,'p',value('offer'));
    }
    let current=0;
    function show(i,focus=true){
      const direction=Math.sign(i-current);
      current=i;
      cards.forEach((card,j)=>{
        card.hidden=i!==j;
        card.disabled=i!==j && i!==4;
        tabs[j].setAttribute('aria-current',i===j?'step':'false');
      });
      if (i===4) summary();
      back.disabled=!i;
      next.textContent=i===4?'Submit Quest':'Next';
      if (focus){
        if(direction && cards[i].animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
          cards[i].animate([{transform:'translateX('+direction*6+'%)',opacity:.4},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'});
        }
        tabs[i].focus({preventScroll:true});
        if(tabs[i].getBoundingClientRect().top<95) tabs[i].scrollIntoView({block:'center'});
      }
    }
    function advance(i){
      if(i>current){
        for(let j=current;j<i;j++){
          if (j!==current) show(j,false);
          if(j===1){
            for(const name of ['type','subject']){
              if(!get('input[name='+name+']:checked')){
                search.value='';
                search.oninput();
                const box=get('input[name='+name+']');
                box.closest('details').open=true;
                box.setCustomValidity('Choose at least one option.');
                box.reportValidity();
                box.setCustomValidity('');
                return;
              }
            }
          }
          if(!proposed.reportValidity()) return;
          if(j===2 && !description.textContent.trim()){
            description.setAttribute('aria-invalid','true');
            description.focus();
            return;
          }
        }
      }
      show(i);
    }
    tabs.forEach((tab,i)=>tab.onclick=()=>advance(i));
    back.onclick=()=>show(current-1);
    proposed.onsubmit=e=>{
      e.preventDefault();
      if(current===4) finish(proposed,buildProposed);
      else advance(current+1);
    };
    get('.q-leave').onclick=()=>{buildProposed(); proposed.querySelector('button').focus();};
    show(0,false);
  }
  buildOriginal();
  buildProposed();
})();

function mountPC6(api,initial,preview,readonly) {
  const host=document.createElement('div'),root=document.createElement('div');
  host.attachShadow({mode:'open'}).append(root);
  root.className='p6';
  const svg=(body,n=22,cls='',v='0 0 24 24') => '<svg aria-hidden="true" class="'+cls+'" width="'+n+'" height="'+n+'" viewBox="'+v+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
  const icons={
    refresh:'M4 9a8.6 8.6 0 0 1 15-3l1 2m0-5v6l-5-1M20 15c-1.6 6-11 8-15 3l-1-2m0 5v-6l5 1',
    target:'M3 4l18 1-.4 12-17 .3zM8 21l9-.2M12 18v3',
    settings:'M4 6h4m4 0h8M3 12h10m4 0 4 .2M4 18h3m4 0h9M8 4l4 .1-.2 4H8zM13 10h4v4h-4zM7 16l4-.1V20H7z',
    search:'M15 15l6 6M17 10a7 7 0 1 1-14-.2 7 7 0 1 1 14 .2Z',
    copy:'M8 8l12-1 .2 14-12 .2zM16 7V3H4l-.3 13H8',
    check:'M4 12l5 5L21 4',alert:'M12 3 1.8 20l20-.2zM12 10v4m0 3v.3',
    save:'M4 3h13l4 4v14L3 20zM8 3v6h8V3M8 20v-7h9v7',
    plus:'M3 12h18M12 3l.2 18'
  };
  const icon=(k,n)=>svg('<path d="'+icons[k]+'"/>',n);
  const mascot=svg('<path fill="#ffdc48" stroke-width="3" d="M12 34Q42 30 72 32l8 11-2 13Q51 59 7 56L5 44z"/><path stroke-width="3" d="M16 33 12 11m55 20 5-20M6 44q35 3 72-.5"/><path stroke-width="4" d="M17 50h.5m7 0h.4m7 0h.5"/><path stroke-width="3" d="M52 49v1m14-1v1m-10 1q3 5 6 0"/><path d="M25 14q15-15 33-1M30 20q11-10 22-1M37 25q5-5 9 0" stroke-width="4" stroke="#16897c"/><path d="m81 12 3-7 2 7 7 2-7 2-2 7-3-7-6-2zM7 25l-5-4M5 30l-4 1" fill="#ff7570"/>',87,'mascot','0 0 96 65');
  function doodle(d) {
    const name=d.name.toLowerCase();
    const drawing=/iphone|pad|手机|phone|android/.test(name) ? '<path fill="#ffc0b6" d="M13 4l21-1 2 39-23 1z"/><path fill="#fffef5" d="M16 9l15-.5 1 26-16 1z"/><path d="M23 39h2M21 6h5M20 22l6-6m-5 11 5-5"/>':
      /nas|store|server|disk/.test(name)?'<path fill="#bfdbff" d="M7 8h34l1 32H6z"/><path d="M7 19h34M6 29h34M12 14h1m4 0h1m-6 10h1m4 0h1m-6 10h1m4 0h1m10-20h7m-7 10h7m-7 10h7"/>':
      /tv|电视/.test(name)?'<path fill="#ffdc48" d="M3 9l42-1-.5 28-40 .4z"/><path d="m13 37-5 5m26-6 4 5M15 26l5-5m5 1 4-4"/>':
      '<path fill="#9aede1" d="M8 8l32-1 1 25-34 .5z"/><path fill="#fff" d="M12 12l24-1 .6 17-25 .3z"/><path fill="#ffdf67" d="m7 33 34-1 5 6q-17 3-44 1z"/><path d="M19 35.5h9m-9-16v1m10-1v1m-7 2q2 3 5 0"/>';
    return svg(drawing,43,'','0 0 48 48');
  }
  const by=id=>root.querySelector('[data-p="'+id+'"]');
  const button=(id,text,cls='')=>'<button type="button" data-p="'+id+'" class="'+cls+'">'+text+'</button>';
  const input=(id,label,placeholder)=>'<input type="text" spellcheck="false" autocomplete="off" data-p="'+id+'" aria-label="'+label+'" placeholder="'+placeholder+'">';
  const options=(name,values)=>'<div class="choice" role="group" aria-label="'+name+'">'+values.map(([id,text])=>button(id,text)).join('')+'</div>';
  root.innerHTML=`<style>/*PANEL_CSS*/</style>
  <div class="sheet">
    <div class="head">
      <div class="row">${mascot}<span class="title" role="heading" aria-level="1">IPv6 访问管理<svg class="under" viewBox="0 0 240 14" aria-hidden="true"><path d="M3 8Q87 2 233 6L57 11" stroke="#ffdc48" stroke-width="6" stroke-linecap="round" fill="none"/></svg></span>
      ${preview?'<span class="demo">本地演示</span>':''}</div>
      ${button('reload',icon('refresh',18)+'刷新设备','lift')}
    </div>
<div class="banner">
      <div><div class="muted">已管理</div><div class="value num" data-p="tracked"></div></div>
      <div><div class="muted">已同步 IPv6</div><div class="value num" data-p="synced"></div></div>
      <div><div class="muted">入站放行</div><div class="value num" data-p="active"></div></div>
      <div class="syncStamp"><div class="muted">上次同步</div><div class="value" data-p="time"></div></div>
      ${button('sync','立即同步','subtle')}
    </div>
    <div role="status" aria-live="polite" hidden class="msg" data-p="msg"></div>
    <div class="spinner" data-p="body">
    <div class="grid">
      <div class="note left">
        <div class="line"><div class="caption">${icon('target',25)}选择设备 <span class="count" data-p="count"></span></div><span class="muted" data-p="iface"></span></div>
        <label class="find">${icon('search',18)}${input('search','查找设备','搜索设备名、域名、IP 或 MAC')}</label>
        <div class="line tools"><div class="bar">${button('pick','全选当前结果','subtle')}${button('clear','取消当前选择','subtle')}</div>${button('filter','只看已选','subtle')}</div>
        <div class="devices" data-p="devices" role="group" aria-label="局域网设备"></div>
        <div class="line manual"><span class="muted">新增设备默认仅同步</span>${button('manual',icon('plus',15)+'手动添加','subtle')}</div>
        <div data-p="manualBox" class="mform" hidden>${input('mac','设备 MAC','02:00:00:00:00:01')}${button('add','添加')}</div>
      </div>
      <div class="note right">
        <div class="line"><div class="caption">${icon('settings',24)}访问设置</div><span class="badge" data-p="scopeTag"></span></div>
        <div class="fields">
          <div class="field"><label class="subtitle" for="scope">设置对象</label><select id="scope" data-p="scope"></select></div>
          <div class="empty" data-p="empty">请先勾选设备，可同时管理多台设备。</div>
          <div data-p="editor" class="fields">
            <div class="field"><span class="subtitle">公网入站</span>${options('公网入站',[['off','仅同步地址'],['on','允许访问']])}</div>
            <div class="field"><span class="subtitle">传输协议</span>${options('传输协议',[['both','TCP + UDP'],['tcp','TCP'],['udp','UDP']])}</div>
            <div class="field"><span class="subtitle">目标端口</span><div>${options('目标端口',[['all','全部端口'],['limited','指定端口']])}${input('ports','端口列表','3389,5900,8000-8080')}</div></div>
            <div class="field"><span class="subtitle">允许来源</span><div>${options('允许来源',[['any','任意 IPv6'],['specific','指定来源']])}${input('source','允许的 IPv6 或网段','2001:db8::8/128')}</div></div>
            <div class="small hl" data-p="mixed" hidden></div>
            <details class="adv" data-p="advanced"><summary>设备备注、双系统与地址偏好</summary>
              <label>设备备注${input('label','设备备注','例如 书房电脑')}</label>
              <label>备用 MAC（同一台电脑双系统）${input('other','备用 MAC','留空只跟踪主 MAC')}</label>
              <label>优先 IPv6 后缀（最后四组）${input('tail','优先 IPv6 后缀','例如 1234:5678:9abc:def0')}</label>
              <span class="small">每台设备只同步一个可达地址。匹配不到后缀时可能使用临时地址。</span>
            </details>
            <div class="small" data-p="editHelp">选择单台设备，可设置备注、双系统和地址偏好。</div>
            <div class="warn" data-p="warning">${icon('alert',19)}<span data-p="risk"></span></div>
          </div>
          <div class="field"><label for="pc6period" class="subtitle">同步间隔</label><select data-p="period" id="pc6period"><option value="15">15 秒</option><option value="30">30 秒</option><option value="60">1 分钟</option><option value="120">2 分钟</option></select></div>
          <div class="domainJump"><div><b>每台设备一个子域名</b><div class="small" data-p="mapped"></div></div>${button('toDomains','配置域名 ↓','subtle')}</div>
        </div>
      </div>
    </div>
    <div class="note footerCard">
      <div class="line"><div class="caption">${svg('<circle cx="12" cy="12" r="10" fill="#baf2e6"/><path d="M2 12h20M12 2q-9 10 0 20M12 2q9 10 0 20"/>',24)}子域名与 DDNS-GO</div>
       <div class="meta"><label for="zone">主域名</label><input type="text" id="zone" data-p="zone" spellcheck="false" placeholder="example.com" autocomplete="off"></div></div>
      <div class="linkStrip">
        <div class="linkMode"><span class="subtitle">DDNS-GO 联动</span>${options('DDNS-GO 联动',[['auto','随保存同步'],['manualDns','手动配置']])}</div>
        <label data-p="tplBox"><span class="subtitle">复用服务商配置</span><select data-p="tpl" aria-label="复用服务商配置"></select></label>
        <div class="linkStatus"><b data-p="health"></b><div class="small" data-p="countLink"></div></div>
      </div>
      <div class="small hint" data-p="explain"></div>
      <details class="guide"><summary>哪些内容会同步？</summary>
        <ol>
          <li>填写主域名，例如 example.com。电脑填 pc，NAS 填 nas。填写 @ 可使用主域名本身，留空表示这台设备不参与自动配置。</li>
          <li>选择「随保存同步」和已有服务商配置。填写子域名的设备会复用该账号和 TTL，分别生成 IPv6 取址配置。仅同步地址的设备也会更新 DNS，公网入站另行设置。</li>
          <li>若模板中只有一个相同的 IPv6 域名，确认后会接管该组的 IPv6 取址。其他同名冲突会停止保存。不要同时在 DDNS-GO 中编辑联动组。</li>
          <li>清空子域名、移除设备或改回手动配置并保存，将移除相应的自动组，恢复被接管组原来的 IPv6 设置。插件不会删除服务商的旧记录。</li>
          <li>双系统电脑共用一行。两套系统的网卡 MAC 不同时，点「单独设置」填写备用 MAC。切换后，等待地址同步和 DNS 缓存刷新。</li>
        </ol>
      </details>
      <div data-p="map" class="commands"></div>
      <div class="cmd">
        <label for="primary"><b>默认设备</b></label><select data-p="primary" id="primary"></select>
        <span data-p="cmd">/usr/libexec/rpcd/pc6panel read</span>${button('copy',icon('copy',16)+'复制','subtle')}
      </div>
      <div class="small hint" data-p="legacy">不带 MAC 的旧命令只读取默认设备。设备离线后不会改指其他设备。</div>
    </div>
    <div class="foot"><span class="rollup" data-p="dirty"></span><div class="acts">${button('stop','全部停用','stop')}${button('reset','还原修改')}${button('save',icon('save',18)+'保存并应用','primary')}</div></div>
    </div>
    <dialog data-p="dialog" aria-label="确认变更">
      <div class="caption">${icon('alert')}<span data-p="reviewHead"></span></div><div class="review" data-p="review"></div>
      <div class="acts">${button('cancel','取消')}${button('confirm','确认应用','primary')}</div>
    </dialog>
  </div>`;
  const macRE=/^[a-f\d][02468ace](:[a-f\d]{2}){5}$/i;
  const validMAC=m=>macRE.test(m)&&m!=='00:00:00:00:00:00';
  const copy=o=>JSON.parse(JSON.stringify(o));
  const $text=(k,t)=>{by(k).textContent=t};
  const make=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;return el;};
  const pretty=p=>p==='both'?'TCP + UDP':p.toUpperCase();
  const blank=m=>({mac:m,label:'',sub:'',other:'',tail:'',proto:'both',ports:'',source:'',enabled:false});
  const standardize=r=>({...blank(r.mac),...r,limited:!!r.ports,specific:!!r.source});
  const normalize=o=>({...o,zone:o.zone||'',rules:o.rules.map(standardize)});
  let state=copy(initial),cfg,scope='',pickedOnly=false,loading=false,version=0,pending,original,changed=false;
  const saved=mac=>state.config.rules.find(r=>r.mac===mac);
  const rule=mac=>cfg.rules.find(r=>r.mac===mac);
  const device=mac=>state.devices.find(d=>d.mac===mac);
  const name=r=>r?.label?.trim()||device(r?.mac)?.name||device(r?.mac)?.v4||r?.mac||'';
  const fqdn=r=>!r.sub.trim()?'':r.sub.trim()==='@'?cfg.zone:r.sub.trim()+'.'+(cfg.zone.trim()||'…');
  const group=()=>scope?[rule(scope)].filter(Boolean):cfg.rules;
  const common=k=>{const g=group();return g.length&&g.every(r=>r[k]===g[0][k])?g[0][k]:null};
  const sorted=()=>[...cfg.rules].sort((a,b)=>a.mac.localeCompare(b.mac));
  const current=()=>JSON.stringify({...cfg,rules:sorted()});
  function flash(s,bad=false) {
    const el=by('msg');el.hidden=!s;el.classList.toggle('bad',bad);el.textContent=s;
    if(s&&(bad||el.getBoundingClientRect().top<0))el.scrollIntoView({block:'nearest'});
  }
  function dirty(){
    changed=current()!==original;
    const n=cfg.rules.filter(r=>r.enabled).length;
    by('dirty').classList.toggle('hotnote',changed);
    $text('dirty',(changed?'待应用':'当前设置')+' · 管理 '+cfg.rules.length+' 台 · 允许入站 '+n+' 台');
    const total=cfg.rules.length, mapped=cfg.zone?cfg.rules.filter(r=>r.sub).length:0;
    $text('mapped',total?'已填写 '+mapped+' / '+total+' 台 · '+(cfg.link?'随保存同步':'手动配置'):'勾选设备后可绑定各自的子域名');
  }
  function linkStatus(){
    const d=state.ddns||{};
    $text('health',d.failure?'联动不可用':d.running?'DDNS-GO 运行中':d.source==='unknown'?'运行状态未知':'服务未运行');
    by('health').classList.toggle('notReady',!!d.failure||!d.running);
    $text('countLink',d.failure?'请检查系统配置':'当前联动 '+(d.count||0)+' 台');
  }
  function linkMode(){
    const d=state.ddns||{},templates=d.templates||[],tpl=by('tpl');
    tpl.replaceChildren();
    for(const t of templates)tpl.add(new Option(t.label,t.value));
    if(!templates.some(t=>t.value===cfg.tpl))tpl.add(new Option('请选择有效的配置组',cfg.tpl));
    tpl.value=cfg.tpl;by('tplBox').hidden=!cfg.link;
    by('auto').setAttribute('aria-pressed',String(cfg.link));
    by('manualDns').setAttribute('aria-pressed',String(!cfg.link));
    by('cmd').hidden=by('copy').hidden=cfg.link;
    $text('legacy',cfg.link?'默认设备只影响旧版取址命令。自动配置会按每台设备的主 MAC 分别取址。':'不带 MAC 的旧命令只读取默认设备。设备离线后不会改指其他设备。');
    let explain=cfg.link?'为填写了子域名的设备自动生成配置。保存前可核对变更，服务商密钥只留在路由器上。':
      state.config.link?'改回手动并保存将移除自动组，恢复原配置。不会删除公网 DNS 记录。':'如需自动生成配置，请选择「随保存同步」。手动模式下可逐行复制域名和命令。';
    if(d.failure)explain=d.failure+'。'+(cfg.link?'请解决后再保存。':'可继续手动配置。');
    else if(cfg.link&&d.source==='unknown')explain='无法确认运行状态，请在 LuCI 的 DDNS-Go 页面核对。';
    else if(cfg.link&&!d.running)explain='请先在路由器启用 DDNS-GO，确认服务正在运行。';
    else if(cfg.link&&d.autostart===false)explain='DDNS-GO 已运行，请检查系统启动项。';
    $text('explain',explain);linkStatus();
  }
  function stats(){
    linkStatus();
    $text('tracked',state.config.rules.length+' 台');$text('synced',Object.keys(state.addrs).length+' 台');
    $text('active',state.active.length+' 台');$text('iface',state.dev||'LAN 未就绪');
    $text('time',state.at?new Date(state.at*1000).toLocaleTimeString('zh-CN',{hour12:false}):'—');
    by('stop').hidden=!state.config.rules.some(r=>r.enabled);
  }
  function inventory(){
    const all=new Map(state.devices.map(d=>[d.mac,d]));
    for(const r of [...state.config.rules,...cfg.rules])if(!all.has(r.mac))all.set(r.mac,{name:r.label,mac:r.mac,v4:'',ips:[]});
    const q=by('search').value.toLowerCase().trim();
    return [...all.values()].filter(d=>{
      const r=rule(d.mac);
      return (!pickedOnly||r)&&[d.mac,d.name,d.v4,r?.label,r?.sub,r&&fqdn(r),state.addrs[d.mac],...d.ips.map(i=>i.ip)].join(' ').toLowerCase().includes(q);
    });
  }
  function setChecked(d,yes){
    let r=rule(d.mac);
    if(yes&&!r){
      if(cfg.rules.length>=64){flash('最多管理 64 台设备',true);return;}
      const existing=saved(d.mac);
      cfg.rules.push(existing?standardize(existing):standardize(blank(d.mac)));
      if(cfg.rules.length===1&&!state.config.primary)cfg.primary=d.mac;
      if(!cfg.primary&&state.config.primary===d.mac)cfg.primary=d.mac;
    }else if(!yes&&r){
      cfg.rules=cfg.rules.filter(i=>i!==r);
      if(cfg.primary===d.mac)cfg.primary='';
      if(scope===d.mac)scope='';
    }
  }
  function list(){
    const box=by('devices'), group=inventory(),pos=box.scrollTop;
    box.replaceChildren();$text('count','已选 '+cfg.rules.length+' 台');$text('filter',pickedOnly?'显示全部':'只看已选');
    if(!group.length)box.append(make('div','empty','未找到设备，请调整筛选或手动添加。'));
    for(const d of group){
      const r=rule(d.mac),yes=!!r,el=document.createElement('button');
      el.type='button';el.className='device';el.dataset.mac=d.mac;
      const alternate=cfg.rules.find(x=>x.other.trim().toLowerCase()===d.mac);
      el.setAttribute('role','checkbox');el.setAttribute('aria-checked',String(yes));el.disabled=readonly||loading||!!(alternate&&!yes);
      el.innerHTML=svg('<path d="M3 3 21 2.5l.5 18L3 21Z" fill="'+(yes?'#6dddc8':'#fffefa')+'" '+(yes?'':'stroke-dasharray="3 3"')+'/>'+(yes?'<path d="m7 12 3.5 4L18 8" stroke-width="2.5"/>':''),21)+'<span class="art">'+doodle(d)+'</span>';
      const dn=make('span','dn','');
      const reachable=d.ips.some(x=>x.state==='REACHABLE');
      dn.append(make('span','dname',name(r||d)),make('span','small',(d.v4?d.v4+' · ':'')+(state.addrs[d.mac]?'已同步':reachable?'IPv6 可达':d.ips.length?'待确认':'暂无公网 IPv6')),make('span','small',d.mac));
      el.append(dn);
      if(r)el.append(make('span','tag'+(r.enabled?' on':''),r.enabled?'放行':'仅同步'));
      else if(alternate)el.append(make('span','tag','备用 MAC'));
      el.title=d.ips.map(a=>a.ip+' '+a.state).join('\n');
      el.onclick=()=>{setChecked(d,!yes);scope='';draw();by('devices').querySelector('[data-mac="'+d.mac+'"]')?.focus({preventScroll:true})};
      box.append(el);
    }
    box.scrollTop=pos;
  }
  function opts(el,first,v){
    el.replaceChildren();
    if(first)el.add(new Option(first,''));
    for(const r of cfg.rules)el.add(new Option(name(r)+(name(r)!==r.mac?' · '+r.mac.slice(-5):''),r.mac));
    el.value=v;
  }
  function editor(){
    if(scope&&!rule(scope))scope='';
    const g=group(),one=g.length===1,none=!g.length;
    opts(by('scope'),cfg.rules.length?'全部已选设备（'+cfg.rules.length+' 台）':'未选择设备',scope);
    $text('scopeTag',none?'未选择':one?'单台设置':'批量设置');
    by('empty').hidden=!none;by('editor').hidden=none;
    by('period').value=cfg.period;
    if(none)return;
    const toggle=(id,v)=>by(id).setAttribute('aria-pressed',String(v));
    for(const id of ['tcp','udp','both'])toggle(id,common('proto')===id);
    for(const [flag,a,b] of [['enabled','on','off'],['limited','limited','all'],['specific','specific','any']]){
      toggle(a,common(flag)===true);toggle(b,common(flag)===false);
    }
    for(const [k,flag,example] of [['ports','limited','3389,5900,8000-8080'],['source','specific','2001:db8::8/128']]){
      by(k).hidden=common(flag)!==true;by(k).value=common(k)??'';
      by(k).placeholder=common(k)===null?'各设备不同，输入后统一修改':example;
    }
    const mixed=[['enabled','入站'],['proto','协议'],['limited','端口'],['specific','来源']].filter(([key])=>common(key)===null).map(a=>a[1]);
    if(common('limited')&&common('ports')===null)mixed.push('端口列表');
    if(common('specific')&&common('source')===null)mixed.push('来源范围');
    by('mixed').hidden=!mixed.length;
    $text('mixed',mixed.join('、')+'设置不同，未编辑的项目会保留各自的值。');
    by('advanced').hidden=!one;by('editHelp').hidden=one;
    if(one)for(const k of ['label','tail','other'])by(k).value=g[0][k];
    if(!one)by('advanced').open=false;
    const wide=g.filter(r=>r.enabled&&!r.specific&&!r.limited);
    by('warning').hidden=!wide.length;
    $text('risk',wide.length+' 台设备将允许任意公网 IPv6 来源连接全部所选协议端口，请核对主机防火墙。');
  }
  function showRule(el,r){
    el.replaceChildren();
    el.append(make('span','',r.enabled?pretty(r.proto)+' · '+(r.limited?r.ports||'待填端口':'全部端口'):'仅同步地址'));
    if(r.enabled)el.append(make('span','muted info',r.specific?r.source||'待填来源':'任意 IPv6'));
  }
  function mapAddresses(){
    for(const el of by('map').querySelectorAll('[data-addr]')){
      const m=el.dataset.addr;
      el.textContent=state.addrs[m]||(!saved(m)?'保存后同步':'等待 IPv6');
      const live=el.closest('.mapping').querySelector('.live');
      live.textContent=state.active.includes(m)?'当前已放行':!saved(m)?'尚未保存':'当前未放行';
      live.classList.toggle('liveOn',state.active.includes(m));
    }
  }
  async function clipboard(t,btn){
    const done=()=>{if(!btn){flash('已复制 · '+t);return}
      if(!btn.dataset.normal)btn.dataset.normal=btn.textContent;
      btn.textContent='已复制 ✓';clearTimeout(btn.copyTimer);
      btn.copyTimer=setTimeout(()=>{btn.textContent=btn.dataset.normal},1700);
    };
    try{await navigator.clipboard.writeText(t);done();}
    catch(e){const area=document.createElement('textarea');area.value=t;root.append(area);area.select();
      let ok=false;try{ok=document.execCommand('copy')}catch(e){}area.remove();
      if(ok)done();else window.prompt('请复制以下内容',t);
    }
  }
  const cmd='/usr/libexec/rpcd/pc6panel read';
  function mapping(){
    opts(by('primary'),cfg.primary?'':'请选择默认设备',cfg.primary);
    by('zone').value=cfg.zone;
    const box=by('map');box.replaceChildren();
    if(!cfg.rules.length)box.append(make('div','empty','勾选设备后可分配子域名。'));
    for(const r of cfg.rules) {
      const el=make('div','mapping',''),nm=make('div','nm',''),address=make('div','addressBox',''),policy=make('div','portBox','');
      nm.append(make('b','',name(r)));
      if(cfg.primary===r.mac)nm.append(make('b','mark','默认'));
      nm.append(make('span','small info',r.mac));
      nm.append(make('span','live small info',''));
      const line=make('div','hostline',''),input=document.createElement('input'),suffix=make('span','suffix','');
      input.type='text';input.dataset.sub=r.mac;input.autocomplete='off';input.placeholder='子域名';input.value=r.sub;
      input.setAttribute('aria-label',name(r)+' 子域名前缀');
      input.oninput=()=>{r.sub=input.value.trim().toLowerCase();updateSuffix();dirty()};
      const addr=make('span','small info','');addr.dataset.addr=r.mac;
      suffix.dataset.suffix=r.mac;line.append(input,suffix);address.append(line,addr);
      policy.dataset.policy=r.mac;showRule(policy,r);
      const actions=make('div','row rowOps',''),edit=make('button','subtle','单独设置'),copyBtn=make('button','subtle','复制命令');
      const copyHost=make('button','subtle','复制域名');
      edit.type=copyBtn.type=copyHost.type='button';copyBtn.dataset.copy=r.mac;copyHost.dataset.host=r.mac;edit.dataset.edit=r.mac;
      copyHost.onclick=()=>{
        if(!cfg.zone||!r.sub){flash('请先填写主域名和这台设备的子域名',true);return;}
        try{validate()}catch(e){flash(e.message,true);return;}
        clipboard(fqdn(r),copyHost);
      };
      copyBtn.title=cmd+' '+r.mac;copyBtn.onclick=()=>clipboard(cmd+' '+r.mac,copyBtn);
      edit.onclick=()=>{scope=r.mac;editor();by('scope').focus();by('scope').scrollIntoView({block:'center'})};
      actions.append(edit,copyHost);if(!cfg.link)actions.append(copyBtn);
      el.append(nm,address,policy,actions);box.append(el);
    }
    updateSuffix();mapAddresses();
  }
  function updateSuffix(){
    for(const el of by('map').querySelectorAll('[data-suffix]')){
      const r=rule(el.dataset.suffix);
      el.textContent=(r.sub==='@'?'':'.')+(cfg.zone.trim()||'主域名');
    }
  }
  function redrawPolicies(){
    for(const el of by('map').querySelectorAll('[data-policy]'))showRule(el,rule(el.dataset.policy));
  }
  function draw(){
    stats();list();editor();mapping();linkMode();dirty();
    root.querySelectorAll('button,input,select').forEach(el=>{
      const free=['search','reload','filter','copy','scope','toDomains'].includes(el.dataset.p)||!!el.dataset.copy||!!el.dataset.host||!!el.dataset.edit;
      if(el.classList.contains('device'))return;
      el.disabled=loading||(!free&&readonly);
    });
    by('copy').disabled=loading||!cfg.primary;
    by('primary').disabled=readonly||!cfg.rules.length||loading;
    by('scope').disabled=!cfg.rules.length||loading;
  }
  function restore(){
    cfg=normalize(copy(state.config));scope='';pickedOnly=false;original=current();
    by('search').value='';by('manualBox').hidden=true;by('advanced').open=false;draw();
  }
  function setAll(key,v){
    for(const r of group())r[key]=v;
    editor();list();redrawPolicies();dirty();
  }
  function validate(){
    const out=copy(cfg),seen=new Set(),domains=new Map();
    const validDomain=d=>d.length<=253&&d.split('.').every(x=>/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i.test(x));
    out.zone=out.zone.trim().toLowerCase();
    if(out.zone&&(!out.zone.includes('.')||!validDomain(out.zone)))throw Error('主域名示例 example.com，请勿添加协议或路径');
    if(out.rules.length&&!rule(out.primary))throw Error('请先选择新的 DDNS 默认设备，防止旧命令指向错误设备');
    for(const r of out.rules){
      const fail=err=>{throw Error(name(r)+' · '+err)};
      r.label=r.label.trim();r.tail=r.tail.toLowerCase().trim();r.other=r.other.toLowerCase().trim();r.sub=r.sub.trim().toLowerCase();
      if(new TextEncoder().encode(r.label).length>96)fail('设备备注过长');
      for(const m of [r.mac,r.other].filter(Boolean)){
        if(!validMAC(m)||seen.has(m))fail('主 MAC 或备用 MAC 无效或重复');
        seen.add(m);
      }
      if(r.tail&&!/^[a-f\d]{1,4}(:[a-f\d]{1,4}){3}$/i.test(r.tail))fail('优先后缀需要四组十六进制数');
      if(r.sub){
        if(!out.zone)fail('请填写主域名');
        if(r.sub!=='@'){
          if(r.sub===out.zone||r.sub.endsWith('.'+out.zone))fail('这里只填前缀，例如 desk_6。使用主域名本身请填 @');
          if(r.sub.length+1+out.zone.length>253)fail('完整域名不得超过 253 个字符');
          if(r.sub.split('.').some(x=>x.length>63))fail('子域名每段最多 63 个字符');
          if(!r.sub.split('.').every(x=>/^[a-z0-9]([a-z0-9_-]{0,61}[a-z0-9])?$/.test(x)))fail('子域名每段须以字母或数字开头和结尾，中间可用下划线或连字符。例如 desk_6');
        }
        if(domains.has(r.sub))fail('子域名重复，'+fqdn(r)+' 已分配给 '+domains.get(r.sub));
        domains.set(r.sub,name(r));
      }
      r.ports=r.limited?r.ports.trim():'';
      if(r.limited){
        let end=0;const parts=r.ports.split(',');
        for(const s of parts){
          const [a,b=a]=s.split('-').map(Number);
          if(parts.length>16||r.ports.length>128||!/^[1-9]\d{0,4}(-[1-9]\d{0,4})?$/.test(s)||a<=end||b<a||b>65535)fail('按升序填写端口，最多 16 组，例如 3389,5900,8000-8080');
          end=b;
        }
      }
      r.source=r.specific?r.source.toLowerCase().trim():'';
      if(r.specific){
        const [a,p='128']=r.source.split('/');
        try{if(!/^[a-f\d:]+(\/[1-9]\d{0,2})?$/i.test(r.source)||+p>128)throw Error();new URL('http://['+a+']/');}
        catch(e){fail('请填写有效 IPv6 地址或网段');}
      }
      delete r.specific;delete r.limited;
    }
    return out;
  }
  async function call(action,c,ticket){
    if(loading)return;
    loading=true;version++;draw();by('body').setAttribute('aria-busy','true');
    try{
      const result=await api(action,c,ticket);
      if(result.failure||result.config?.version!==3)throw Error(result.failure||'插件版本不一致，请强制刷新该页面');
      state=copy(result);
      if(action==='save'||action==='stop'||!changed)restore();
      flash(state.error||({status:'已刷新设备列表',sync:'已同步已保存的设备',save:'已应用，共管理 '+state.config.rules.length+' 台设备'+(ticket?'，DDNS-GO 联动 '+(state.ddns?.count??0)+' 台。公网解析请核对 AAAA 记录。':''),stop:'已关闭所有入站规则，保留地址同步'})[action]+(preview?'（本地演示）':''),!!state.error);
    }catch(e){flash(e.message||'操作失败，请检查连接',true);}
    finally{loading=false;by('body').setAttribute('aria-busy','false');draw();}
  }
  function ask(action,c,head,text,ticket){
    pending={action,c,ticket};
    $text('reviewHead',head);$text('review',text+(preview?'\n\n本地演示不会修改实际路由器。':''));
    $text('confirm',action==='stop'?'确认停用':'确认应用');
    by('dialog').showModal();by('review').scrollTop=0;by('cancel').focus();
  }
  by('search').oninput=list;
  by('auto').onclick=()=>{cfg.link=true;draw()};
  by('manualDns').onclick=()=>{cfg.link=false;draw()};
  by('tpl').onchange=e=>{cfg.tpl=e.target.value;dirty()};
  by('toDomains').onclick=()=>{
    by('zone').closest('.footerCard').scrollIntoView({block:'start'});
    const field=cfg.zone?by('map').querySelector('[data-sub]'):null;
    (field||by('zone')).focus({preventScroll:true});
  };
  by('filter').onclick=()=>{pickedOnly=!pickedOnly;list()};
  by('pick').onclick=()=>{
    const targets=inventory().filter(d=>!cfg.rules.some(r=>r.other.trim().toLowerCase()===d.mac));
    if(cfg.rules.length+targets.filter(d=>!rule(d.mac)).length>64){flash('最多 64 台，请缩小筛选范围',true);return}
    targets.forEach(d=>setChecked(d,true));scope='';draw();
  };
  by('clear').onclick=()=>{inventory().forEach(d=>setChecked(d,false));scope='';draw()};
  by('manual').onclick=()=>{const box=by('manualBox');box.hidden=!box.hidden;if(!box.hidden)by('mac').focus()};
  by('add').onclick=()=>{
    const mac=by('mac').value.toLowerCase().trim().replace(/-/g,':');
    if(!validMAC(mac)||cfg.rules.some(r=>r.other.trim().toLowerCase()===mac))return flash('MAC 无效或已登记为备用地址',true);
    setChecked({mac},true);scope=mac;by('mac').value='';by('search').value='';by('manualBox').hidden=true;draw();
  };
  by('mac').onkeydown=e=>{if(e.key==='Enter')by('add').click()};
  by('scope').onchange=e=>{scope=e.target.value;editor()};
  by('primary').onchange=e=>{cfg.primary=e.target.value;mapping();by('copy').disabled=!cfg.primary;dirty()};
  by('zone').oninput=e=>{cfg.zone=e.target.value.trim().toLowerCase();updateSuffix();dirty()};
  by('period').onchange=e=>{cfg.period=e.target.value;dirty()};
  for(const k of ['ports','source','other','tail','label']){
    by(k).oninput=e=>{for(const r of group())r[k]=e.target.value;redrawPolicies();dirty()};
    if(k==='other')by(k).oninput=e=>{for(const r of group())r.other=e.target.value;list();dirty()};
    if(k==='label')by(k).oninput=e=>{
      for(const r of group())r.label=e.target.value;
      opts(by('scope'),'全部已选设备（'+cfg.rules.length+' 台）',scope);list();mapping();dirty()
    };
  }
  for(const k of ['tcp','udp','both'])by(k).onclick=()=>setAll('proto',k);
  for(const [key,yes,no,focus] of [['enabled','on','off'],['limited','limited','all','ports'],['specific','specific','any','source']]){
    by(yes).onclick=()=>{setAll(key,true);if(focus)by(focus).focus()};
    by(no).onclick=()=>setAll(key,false);
  }
  by('copy').onclick=()=>clipboard(cmd);
  by('stop').onclick=()=>ask('stop',null,'停用全部入站规则','仅停用本插件已经生效的入站规则，继续同步已保存设备。未保存的修改将被丢弃。');
  by('reset').onclick=()=>{restore();flash('已恢复上次保存的设置')};
  by('sync').onclick=()=>call('sync');by('reload').onclick=()=>call('status');
  by('save').onclick=async()=>{
    try{
      const c=validate(),permitted=c.rules.filter(r=>r.enabled);
      let lines=['管理 '+c.rules.length+' 台 · 允许入站 '+permitted.length+' 台'];
      if(c.primary!==state.config.primary)lines.push('旧取址命令将指向 '+(c.primary?name(rule(c.primary))+' · '+c.primary:'无设备'));
      const removed=state.config.rules.filter(r=>!rule(r.mac));
      if(removed.length)lines.push('停止管理 '+removed.map(r=>name(r)+' ('+r.mac+')').join('、'));
      for(const r of c.rules){
        const target=name(r)+' · '+r.mac+(r.other?' / '+r.other:'');
        lines.push('\n'+target+(r.sub?'\n'+fqdn(r):'')+'\n'+(r.enabled?(r.source||'任意 IPv6')+' → '+pretty(r.proto)+' · '+(r.ports||'全部端口'):'仅同步地址'));
      }
      if(permitted.length)lines.push('\n入站规则会在目标地址可达后生效，包括暂时离线的设备。');
      let ticket='';
      if(c.link||state.config.link){
        loading=true;version++;draw();by('body').setAttribute('aria-busy','true');
        try{
          const plan=await api('plan',c);
          if(plan.failure||!plan.ticket)throw Error(plan.failure||'DDNS-GO 未返回预览，请检查联动服务');
          ticket=plan.ticket;
          lines.unshift('DDNS-GO 变更',...plan.lines,'插件不会删除服务商已有的 DNS 记录。','');
        }finally{loading=false;by('body').setAttribute('aria-busy','false');draw()}
      }else if(c.zone||state.config.zone)lines.push('\n手动配置模式，请在 DDNS-GO 中更新域名。');
      ask('save',c,ticket?'确认联动与访问设置':'确认设备与规则',lines.join('\n'),ticket);
    }catch(e){flash(e.message,true);}
  };
  by('cancel').onclick=()=>by('dialog').close();
  by('confirm').onclick=()=>{by('dialog').close();call(pending.action,pending.c,pending.ticket)};
  restore();
  if(readonly||state.error)flash(state.error||'当前账号只能查看配置',true);
  if(!preview){
    const timer=setInterval(async()=>{
      if(!host.isConnected){clearInterval(timer);return}
      if(document.hidden||loading||by('dialog').open)return;
      const v=version;
      try{
        const next=await api('status');
        if(v!==version||loading||!next.config)return;
        state=next;stats();mapAddresses();
        if(!by('devices').contains(host.shadowRoot.activeElement))list();
        if(next.config.revision!==cfg.revision)flash('配置已在其他页面修改，点击「还原修改」重新载入',true);
        else if(next.error)flash(next.error,true);
      }catch(e){if(v===version)$text('time','刷新失败')}
    },20000);
  }
  return host;
}

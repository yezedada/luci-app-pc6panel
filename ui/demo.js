const devices=[
 ['书房电脑','02:00:00:00:10:01','192.0.2.10','2001:db8:1::10'],
 ['家庭 NAS','02:00:00:00:10:02','192.0.2.20','2001:db8:1::20'],
 ['客厅电视','02:00:00:00:10:03','192.0.2.30','2001:db8:1::30'],
 ['随身手机','02:00:00:00:10:04','192.0.2.40',''],
 ['工作笔记本','02:00:00:00:10:05','192.0.2.50','2001:db8:1::50']
].map(([name,mac,v4,ip])=>({name,mac,v4,ips:ip?[{ip,state:'REACHABLE'}]:[]}));
const state={devices,dev:'br-lan',config:{version:3,link:true,tpl:'1',zone:'example.com',primary:devices[0].mac,period:'60',revision:0,rules:devices.slice(0,2).map((d,i)=>({mac:d.mac,sub:i?'nas':'pc',label:'',tail:'',other:'',enabled:false,proto:'both',ports:'',source:''}))}};
state.ddns={running:true,linked:true,count:2,templates:[{value:'1',label:'第 1 组 · 演示账号 A'},{value:'2',label:'第 2 组 · 演示账号 B'}]};
async function simulate(action,c){
 if(action==='plan'){
  const hosts=o=>Object.fromEntries(o.link?o.rules.filter(r=>r.sub).map(r=>[r.mac,r.sub==='@'?o.zone:r.sub+'.'+o.zone]):[]);
  const before=hosts(state.config),after=hosts(c),lines=[];
  for(const m in before)if(!after[m])lines.push('移除插件生成的组 '+before[m]);
  for(const m in after)if(!before[m])lines.push('新增配置组 '+after[m]);else if(before[m]!==after[m]||state.config.tpl!==c.tpl)lines.push('更新配置组 '+before[m]+' → '+after[m]);
  lines.push(lines.length?'将备份配置并重启 DDNS-GO，可能立即更新公网 AAAA 记录':'配置内容未变，无需重启 DDNS-GO');
  return {lines,ticket:'demo'};
 }
 if(action==='save')state.config={...c,revision:c.revision+1};
 if(action==='save'){state.ddns.count=c.link?c.rules.filter(r=>r.sub).length:0;state.ddns.linked=!!state.ddns.count;}
 if(action==='stop'){state.config.rules.forEach(r=>r.enabled=false);state.config.revision++;}
 if(action!=='status'){
   state.at=Math.floor(Date.now()/1000);state.addrs={};state.active=[];
   for(const r of state.config.rules){
     const ip=devices.find(d=>d.mac===r.mac)?.ips[0]?.ip||devices.find(d=>d.mac===r.other)?.ips[0]?.ip;
     if(ip){state.addrs[r.mac]=ip;if(r.enabled)state.active.push(r.mac);}
   }
 }
 return state;
}
simulate('sync').then(r=>document.body.append(mountPC6(simulate,r,true,false)));

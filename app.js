'use strict';
var DB={orders:[],customers:[],prices:[],invoices:[],expenses:[],stock:[],deliveries:[],suppliers:[],campaigns:[],leads:[],cnotifs:[],anotifs:[]};
var REPS=['Joseph','Tima','Abigail'];
var RC={Joseph:'#0057FF',Tima:'#7C3AED',Abigail:'#1A9E6B'};
var NAV=[{id:'dashboard',l:'Dashboard',i:'⬡'},{id:'commercial',l:'Commercial',i:'◈'},{id:'accounts',l:'Accounts',i:'◎'},{id:'operations',l:'Operations',i:'⬢'},{id:'marketing',l:'Branding',i:'◆'},{id:'stations',l:'LPG Stations',i:'⛽'},{id:'eazigas',l:'EaziGas',i:'🔄'},{id:'esg',l:'ESG Compliance',i:'🌿'},{id:'settings',l:'Settings',i:'⚙️'}];
var CP='dashboard',CD=null,PO=null,RO=null;
var DELIVERED_LOG=[];  // {orderId, customer, product, qty, value, placedBy, deliveredAt, invoiceId}
var DEL_FILTER_DATE='';
var CT='orders',AT='invoices',OT='review',MT='campaigns';

function uid(p){return p+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,5)}
function money(n){return n?'GH₵'+Number(n).toLocaleString():'—'}
function today(){return new Date().toISOString().slice(0,10)}
function ts(){return today()+' '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function greet(){var h=new Date().getHours();return h<12?'Good morning 🌅':h<17?'Good afternoon ☀️':h<21?'Good evening 🌇':'Good night 🌙'}
function bx(t,v){var m={neutral:'bn',success:'bs',danger:'bd',warning:'bw',info:'bi',ops:'bo'};return '<span class="bx '+(m[v]||'bn')+'">'+esc(t)+'</span>'}
function rb(n){if(!n)return '<span style="color:var(--m);font-size:11px">—</span>';var c=RC[n]||'#8A92A3';return '<span class="rep" style="background:'+c+'18;color:'+c+';border:1px solid '+c+'33">'+esc(n)+'</span>'}
function obv(s){return{Delivered:'success',Processing:'info','In Transit':'info','Awaiting Ops Review':'ops',Cancelled:'danger'}[s]||'neutral'}
function owed(name){if(!name)return 0;var n=name.trim().toLowerCase();return DB.invoices.filter(function(i){return i.customer&&i.customer.trim().toLowerCase()===n&&i.status!=='Paid'}).reduce(function(s,i){return s+Math.max(0,Number(i.amount||0)-Number(i.amountPaid||0))},0)}
function cex(name){if(!name)return false;return DB.customers.some(function(c){return c.name.trim().toLowerCase()===name.trim().toLowerCase()})}

function toast(tp,m){var tc=document.getElementById('toasts'),el=document.createElement('div');el.className='toast '+(tp==='success'?'ts':'te');el.textContent=(tp==='success'?'✅ ':'❌ ')+m;tc.appendChild(el);setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el)},3000)}

function dbi(k,r){DB[k].unshift(r);ra();toast('success','Saved!')}
function dbu(k,id,p){DB[k]=DB[k].map(function(r){return r.id===id?Object.assign({},r,p):r});ra()}
function dbd(k,id){DB[k]=DB[k].filter(function(r){return r.id!==id});ra();toast('success','Deleted.')}

function nav(id){CP=id;document.querySelectorAll('.page').forEach(function(p){p.classList.remove('on')});document.getElementById('pg-'+id).classList.add('on');csb();rn();rp(id)}
function rn(){
  var po=DB.orders.filter(function(o){return o.status==='Awaiting Ops Review'}).length;
  var uc=DB.cnotifs.filter(function(n){return !n.read}).length;
  var ua=DB.anotifs.filter(function(n){return !n.read}).length;
  var tot=po+uc+ua;
  var tac=document.getElementById('tac');
  if(tot){tac.textContent=tot+' alerts';tac.style.display=''}else tac.style.display='none';
  document.getElementById('sbnav').innerHTML=NAV.map(function(n){
    var on=CP===n.id,oal=n.id==='operations'&&po>0,cal=n.id==='commercial'&&uc>0,aal=n.id==='accounts'&&ua>0,hal=oal||cal||aal,ac=oal?po:cal?uc:aal?ua:0;
    return '<button class="nb'+(on?' on':hal?' al':'')+'" onclick="nav(\''+n.id+'\')"><span style="font-size:14px;opacity:'+(on||hal?1:.5)+'">'+n.i+'</span><span style="flex:1">'+n.l+'</span>'+(hal&&!on?'<span style="background:'+(aal?'var(--bl)':cal?'var(--a)':'var(--am)')+';color:#fff;font-size:10px;font-weight:700;border-radius:8px;padding:1px 6px">'+ac+'</span>':'')+(on?'<span style="width:5px;height:5px;border-radius:50%;background:var(--a)"></span>':'')+'</button>';
  }).join('');
  // Mobile bottom nav: 5 primary + "More" drawer
  var PRIMARY_NAV=['dashboard','commercial','accounts','operations','stations'];
  var primary=NAV.filter(function(n){return PRIMARY_NAV.indexOf(n.id)>=0});
  var more=NAV.filter(function(n){return PRIMARY_NAV.indexOf(n.id)<0});
  var moreActive=more.some(function(n){return n.id===CP});
  document.getElementById('btmnav').innerHTML=
    primary.map(function(n){
      var on=CP===n.id,oal=n.id==='operations'&&po>0,cal=n.id==='commercial'&&uc>0,aal=n.id==='accounts'&&ua>0,hal=oal||cal||aal,ac=oal?po:cal?uc:aal?ua:0;
      return '<button class="mnb'+(on?' on':hal?' al':'')+'" onclick="nav(\''+n.id+'\')">'+(hal&&!on?'<span class="mnal">'+ac+'</span>':'')+'<span class="mni">'+n.i+'</span><span class="mnl">'+n.l.split(' ')[0]+'</span>'+(on?'<span class="mnbar"></span>':'')+'</button>';
    }).join('')
    +'<button class="mnb'+(moreActive?' on':'')+'" onclick="toggleMobileMore()" style="flex:1">'
    +'<span class="mni">⋯</span><span class="mnl">More</span>'+(moreActive?'<span class="mnbar"></span>':'')
    +'</button>';
}
function tsb(){document.getElementById('sb').classList.toggle('on');document.getElementById('sbov').classList.toggle('on')}
function csb(){document.getElementById('sb').classList.remove('on');document.getElementById('sbov').classList.remove('on')}
function odrw(id){CD=id;document.getElementById('dov').classList.add('on');var d=document.getElementById('drw-'+id);if(d){d.classList.add('on');if(id==='ainv'){var wrap=document.getElementById('if-items');if(wrap){wrap.innerHTML='';INV_ITEM_COUNT=0;addInvItem();}var tot=document.getElementById('if-total');if(tot)tot.textContent='0.00';var dl=document.getElementById('if-cu-list');if(dl){dl.innerHTML=DB.customers.map(function(c){return'<option value="'+esc(c.name)+'">';}).join('');}var rd=document.getElementById('if-rep-display');if(rd)rd.textContent='Auto-filled from customer record';}if(id==='odel'){var dw=document.getElementById('del-items');if(dw){dw.innerHTML='';DEL_ITEM_COUNT=0;addDelItem();}}}}
function cdrw(){if(CD){var d=document.getElementById('drw-'+CD);if(d)d.classList.remove('on');CD=null}document.getElementById('dov').classList.remove('on')}
function omov(h){var ov=document.getElementById('mov');ov.innerHTML='<div class="mdl">'+h+'</div>';ov.classList.add('on')}
function cmov(e){if(!e||e.target===document.getElementById('mov')){document.getElementById('mov').classList.remove('on');document.getElementById('mov').innerHTML=''}}

function tbl(cols,rows,emp){
  if(!rows||!rows.length)return '<div class="emp"><div class="eic">📂</div><div class="eti">'+(emp||'No records yet')+'</div><div class="esb">Use the button above to add your first entry.</div></div>';
  return '<div class="tw"><table><thead><tr>'+cols.map(function(c){return '<th>'+esc(c)+'</th>'}).join('')+'</tr></thead><tbody>'+rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'
}

function bell(key,uid){
  var ns=DB[key]||[],ur=ns.filter(function(n){return !n.read}).length;
  return '<div class="nbell" id="nb-'+uid+'"><button class="nbb'+(ur?' unr':'')+'" onclick="tbell(\''+uid+'\')" style="-webkit-tap-highlight-color:transparent;position:relative;z-index:1">🔔'+(ur?'<span class="nbc2">'+ur+'</span>':'')+'</button><div class="npn" id="np-'+uid+'">'+'<div class="nph2" style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1.5px solid var(--b);flex-shrink:0">'
+'<div style="font-weight:700;font-size:15px">🔔 Notifications'+(ur?'<span style="background:var(--r);color:#fff;font-size:10px;font-weight:700;border-radius:8px;padding:1px 7px;margin-left:8px">'+ur+'</span>':'')+'</div>'
+'<div style="display:flex;gap:8px;align-items:center">'
+(ur?'<button class="nmar" onclick="mall(\''+key+'\')" style="font-size:12px;color:var(--a);font-weight:600">Mark all read</button>':'')
+'<button onclick="tbell(\''+uid+'\')" style="background:none;border:none;font-size:22px;cursor:pointer;color:var(--m);line-height:1;padding:0 4px">×</button>'
+'</div></div>'
+'<div class="nls">'+(ns.length?ns.map(function(n){var cl=n.read?'':n.type==='approved'||n.type==='invoice'?' ua':n.type==='rejected'?' ure':' ud';var ic=n.type==='approved'?'✅':n.type==='rejected'?'❌':n.type==='invoice'?'🧾':'📦';return '<div class="nit'+cl+'" onclick="mone(\''+n.id+'\',\''+key+'\')" style="-webkit-tap-highlight-color:transparent"><span style="font-size:18px;flex-shrink:0;margin-top:2px">'+ic+'</span><div style="flex:1;min-width:0"><div class="nitt">'+esc(n.title)+'</div><div class="nitm">'+esc(n.message)+'</div><div class="ndt" style="margin-top:4px;font-size:11px;color:var(--m)">'+esc(n.time||'')+'</div></div>'+(n.read?'':'<span style="width:8px;height:8px;border-radius:50%;background:var(--g);flex-shrink:0;margin-top:6px"></span>')+'</div>'}).join(''):'<div style="padding:32px 16px;text-align:center;color:var(--m);font-size:13px">No notifications yet.</div>')+'</div></div></div>'
}
function tbell(id){
  var panel=document.getElementById('np-'+id);
  var isOpen=panel.classList.contains('on');
  // Close all panels first
  document.querySelectorAll('.npn.on').forEach(function(p){p.classList.remove('on')});
  if(!isOpen){
    panel.classList.add('on');
    // On mobile: prevent body scroll
    if(window.innerWidth<600) document.body.style.overflow='hidden';
  } else {
    document.body.style.overflow='';
  }
}
function mall(key){DB[key].forEach(function(n){n.read=true});ra()}
function mone(nid,key){var n=DB[key].find(function(x){return x.id===nid});if(n)n.read=true;ra()}

function ra(){rn();rp(CP)}
function rp(id){({dashboard:rdash,commercial:rcomm,accounts:racct,operations:rops,marketing:rmktg,esg:resg,settings:rsettings,stations:rstations,eazigas:reazigas})[id]&&({dashboard:rdash,commercial:rcomm,accounts:racct,operations:rops,marketing:rmktg,esg:resg,settings:rsettings,stations:rstations,eazigas:reazigas})[id]()}

function rdash(){
  var paid=DB.invoices.filter(function(i){return i.status==='Paid'}).reduce(function(s,i){return s+Number(i.amount||0)},0);
  var unp=DB.invoices.filter(function(i){return i.status!=='Paid'}).reduce(function(s,i){return s+Number(i.amount||0)},0);
  var cr=DB.stock.filter(function(s){return s.status==='Critical'}).length;
  var pip=DB.leads.reduce(function(s,l){return s+Number(l.value||0)},0);
  var pend=DB.orders.filter(function(o){return o.status==='Awaiting Ops Review'}).length;
  document.getElementById('pg-dashboard').innerHTML=
    '<div style="margin-bottom:20px"><div style="font-size:24px;font-weight:700">'+greet()+'</div><div style="font-size:12px;color:var(--m);margin-top:4px">Welcome to the Henos Energy business overview.</div></div>'
    +'<div class="krow"><div class="kc"><div class="kl">Revenue</div><div class="kv" style="color:var(--g)">'+(paid?money(paid):'—')+'</div><div class="kn">Paid invoices</div></div>'
    +'<div class="kc"><div class="kl">Outstanding</div><div class="kv" style="color:'+(unp?'var(--r)':'var(--m)')+'">'+( unp?money(unp):'—')+'</div><div class="kn">Awaiting payment</div></div>'
    +'<div class="kc"><div class="kl">Active Orders</div><div class="kv">'+( DB.orders.filter(function(o){return !['Delivered','Cancelled'].includes(o.status)}).length||'—')+'</div><div class="kn">In pipeline</div></div>'
    +'<div class="kc"><div class="kl">Stock Alerts</div><div class="kv" style="color:'+(cr?'var(--r)':'var(--m)')+'">'+( cr||'—')+'</div><div class="kn">Critical SKUs</div></div>'
    +'<div class="kc"><div class="kl">Pipeline</div><div class="kv" style="color:var(--a)">'+( pip?money(pip):'—')+'</div><div class="kn">Open leads</div></div></div>'
    +(pend?'<div class="ibar iw" onclick="nav(\'operations\')"><span>⚠️</span><span><strong>'+pend+'</strong> order'+(pend>1?'s':'')+' from Commercial awaiting review. <strong>Go →</strong></span></div>':'')
    +'<div style="display:grid;grid-template-columns:220px 1fr;gap:16px;align-items:start;margin-bottom:0" class="dgrid">'
    +orderDonut()
    +'<div class="mgrid" style="margin:0">'
    +[{id:'commercial',i:'◈',l:'Commercial',d:'Orders · pricing · customers',c:DB.orders.length+' orders'},
      {id:'accounts',i:'◎',l:'Accounts',d:'Invoices · expenses · P&L',c:DB.invoices.length+' invoices'},
      {id:'operations',i:'⬢',l:'Operations',d:'Stock · deliveries · suppliers',c:DB.stock.length+' SKUs',al:pend},
      {id:'marketing',i:'◆',l:'Branding & Mktg',d:'Campaigns · leads',c:DB.campaigns.length+' campaigns'}].map(function(m){
    return '<div class="mcard'+(m.al?' mal':'')+'" onclick="nav(\''+m.id+'\')"><div class="mico'+(m.al?' al':'')+'">'+m.i+'</div><div style="flex:1;min-width:0"><div style="display:flex;align-items:center;flex-wrap:wrap"><span class="mnm">'+m.l+'</span>'+(m.al?'<span style="background:var(--am);color:#fff;font-size:10px;font-weight:700;border-radius:8px;padding:1px 6px;margin-left:6px">'+m.al+' pending</span>':'')+'</div><div class="mds">'+m.d+'</div><div class="mct">'+m.c+'</div></div></div>';}).join('')
    +'</div></div>'
}

function orderDonut(){
  var total=DB.orders.length;
  var active=DB.orders.filter(function(o){return['Awaiting Ops Review','Processing','In Transit'].includes(o.status)}).length;
  var delivered=DB.orders.filter(function(o){return o.status==='Delivered'}).length;
  var declined=DB.orders.filter(function(o){return o.status==='Cancelled'}).length;
  var pending=DB.orders.filter(function(o){return o.status==='Awaiting Ops Review'}).length;
  var cx=80,cy=80,r=55,sw=20,circ=2*Math.PI*r;
  var segs=[
    {label:'Active',    n:active,    c:'#1a56db'},
    {label:'Delivered', n:delivered, c:'#16a34a'},
    {label:'Declined',  n:declined,  c:'#dc2626'},
    {label:'Pending',   n:pending,   c:'#d97706'}
  ];
  var svg='',off=0,tot=Math.max(total,1);
  segs.forEach(function(s){
    var d=s.n/tot*circ,g=circ-d,gp=s.n>0?2:0;
    svg+='<circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="none" stroke="'+(s.n>0?s.c:'#e5e7eb')+'" stroke-width="'+sw+'" stroke-dasharray="'+Math.max(0,d-gp)+' '+(g+gp)+'" stroke-dashoffset="'+(-off)+'" transform="rotate(-90 '+cx+' '+cy+')" />';
    if(s.n>0) off+=d;
  });
  var leg=segs.map(function(s){
    return '<div style="display:flex;align-items:center;gap:7px;padding:5px 0;border-bottom:1px solid var(--b)">'
      +'<div style="width:11px;height:11px;border-radius:50%;background:'+s.c+';flex-shrink:0"></div>'
      +'<div style="flex:1;font-size:11px;color:var(--m)">'+s.label+'</div>'
      +'<div style="font-size:13px;font-weight:700;color:#0D0F14">'+s.n+'</div>'
      +'</div>';
  }).join('');
  return '<div style="background:#fff;border:1.5px solid var(--b);border-radius:14px;padding:16px 18px;flex-shrink:0">'
    +'<div style="font-weight:700;font-size:13px;margin-bottom:12px">📦 Order Tracker</div>'
    +'<div style="display:flex;flex-direction:column;align-items:center;gap:12px">'
    +'<div style="position:relative;width:160px;height:160px">'
    +'<svg width="160" height="160" viewBox="0 0 160 160">'+svg+'</svg>'
    +'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">'
    +'<div style="font-size:30px;font-weight:800;color:#0D0F14;line-height:1">'+total+'</div>'
    +'<div style="font-size:10px;color:var(--m);font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-top:3px">Orders</div>'
    +'</div></div>'
    +'<div style="width:100%">'+leg+'</div>'
    +'<button class="btn btng btnsm btnfw" onclick="nav(\'commercial\')" style="margin-top:6px;font-size:11px">View All Orders</button>'
    +'</div></div>';
}

function rcomm(){
  var pend=DB.orders.filter(function(o){return o.status==='Awaiting Ops Review'}).length;
  document.getElementById('pg-commercial').innerHTML=
    '<div class="ph"><div class="ptl">Commercial</div><div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">'+bell('cnotifs','cm')+(CT==='orders'?'<button class="btn btnp btnmd" onclick="odrw(\'cord\')">+ New Order</button>':'')+(CT==='customers'?'<button class="btn btnp btnmd" onclick="odrw(\'ccust\')">+ Add Customer</button>':'')+(CT==='pricing'?'<button class="btn btnp btnmd" onclick="odrw(\'cpr\')">+ Set Price</button>':'')+'</div></div>'
    +'<div class="ibar ia"><span>ℹ️</span><span>Orders go to <strong>Operations</strong> for credit check.</span></div>'
    +'<div class="pills"><button class="pill'+(CT==='orders'?' on':'')+'" onclick="sct(\'orders\')" style="position:relative">Orders'+(pend?'<span style="position:absolute;top:-5px;right:-5px;background:var(--am);color:#fff;font-size:9px;font-weight:700;border-radius:8px;padding:0 4px">'+pend+'</span>':'')+'</button><button class="pill'+(CT==='customers'?' on':'')+'" onclick="sct(\'customers\')">Customers</button><button class="pill'+(CT==='pricing'?' on':'')+'" onclick="sct(\'pricing\')">Pricing</button></div>'
    +(CT==='orders'?tbl(['Order ID','Customer','Product','Qty','Total','Placed By','Date','Status',''],DB.orders.map(function(o){return['<span style="font-size:11px;color:var(--a)">'+esc(o.id)+'</span>',esc(o.customer||'—'),esc(o.product||'—'),esc(o.qty||'—'),o.qty&&o.unitPrice?money(o.qty*o.unitPrice):'—',rb(o.placedBy),esc(o.date||'—'),bx(o.status,obv(o.status)),'<button class="btn btng btnsm" onclick="cdel(\'orders\',\''+esc(o.id)+'\')">Del</button>']})):'')
    +(CT==='customers'?tbl(['ID','Name','Type','Region','Contact','GPS','Acct Mgr','Status',''],DB.customers.map(function(c){return['<span style="font-size:11px;color:var(--m)">'+esc(c.id)+'</span>',esc(c.name||'—'),esc(c.type||'—'),esc(c.region||'—'),esc(c.contact||'—'),c.gps?'<span style="font-size:11px;color:var(--bl)">📍'+esc(c.gps)+'</span>':'—',rb(c.rep),bx(c.status||'Active',c.status==='Active'?'success':'neutral'),'<div style="display:flex;gap:4px;flex-wrap:nowrap"><button class="btn btnp btnsm" onclick="editCust(\''+esc(c.id)+'\')" style="font-size:11px">✏️</button><button class="btn btng btnsm" onclick="cdel(\'customers\',\''+esc(c.id)+'\')">Del</button></div>']})):'')
    +(CT==='pricing'?tbl(['ID','Product','Category','Unit','Price (GH₵)','Updated',''],DB.prices.map(function(p){return['<span style="font-size:11px;color:var(--m)">'+esc(p.id)+'</span>',esc(p.product||'—'),esc(p.category||'—'),esc(p.unit||'—'),p.price?Number(p.price).toLocaleString():'—',esc(p.updatedAt||'—'),'<button class="btn btng btnsm" onclick="cdel(\'prices\',\''+esc(p.id)+'\')">Del</button>']})):'');
  icd();
}
function sct(t){CT=t;rcomm()}

function icd(){
  if(!document.getElementById('drw-cord')){
  var d=document.createElement('div');d.className='drw';d.id='drw-cord';
  d.innerHTML='<div class="dh"><span class="dt">Place New Order</span><button class="dc" onclick="cdrw()">×</button></div>'
    +'<div class="db">'
    +'<div class="ibar iw" style="cursor:default"><span>⚠️</span><span>Sent to Operations for credit check.</span></div>'
    +'<div class="fld"><label>Placed By</label><select id="of-by"><option value="">Select rep…</option>'+REPS.map(function(r){return'<option>'+r+'</option>'}).join('')+'</select></div>'
    +'<div class="fld"><label>Customer Name</label><input id="of-cu" placeholder="Enter customer name…" oninput="cht()"/><div class="hint" id="of-ht"></div></div>'
    // Product dropdown
    +'<div class="fld"><label>Product / Cylinder Size</label>'
    +'<select id="of-pr" onchange="toggleBulkField()">'
    +'<option value="">Select product…</option>'
    +'<option>50KG Cylinder</option>'
    +'<option>14.5KG Cylinder</option>'
    +'<option>12.5KG Cylinder</option>'
    +'<option>6KG Cylinder</option>'
    +'<option>3KG Cylinder</option>'
    +'<option value="Bulk LPG">Bulk LPG (enter weight below)</option>'
    +'<option value="Autogas">Autogas</option>'
    +'<option value="custom">Other (type below)</option>'
    +'</select></div>'
    // Custom product name (shown when "Other" selected)
    +'<div class="fld" id="of-pr-custom-wrap" style="display:none"><label>Specify Product</label><input id="of-pr-custom" placeholder="Type product name…"/></div>'
    // Bulk weight field (shown for Bulk LPG)
    +'<div class="fld" id="of-bulk-wrap" style="display:none">'
    +'<label>Bulk Weight (KG)</label>'
    +'<input id="of-bulk" type="number" placeholder="e.g. 5000" min="1"/>'
    +'<div class="hint">Enter total weight in KG for bulk LPG orders</div>'
    +'</div>'
    +'<div class="fld"><label>Quantity</label><input id="of-qt" type="number" placeholder="e.g. 10 cylinders"/></div>'
    +'<div class="fld"><label>Unit Price (GH₵)</label><input id="of-up" type="number" placeholder="0.00"/></div>'
    +'<div class="fld"><label>Delivery Date</label><input id="of-dt" type="date"/></div>'
    +'<div class="fld"><label>Notes / Special Instructions</label><input id="of-nt" placeholder="Any special instructions…"/></div>'
    +'</div>'
    +'<div class="df"><button class="btn btnp btnfw" onclick="sord()">Submit to Operations →</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';
  document.body.appendChild(d);
}
  if(!document.getElementById('drw-ccust')){var d2=document.createElement('div');d2.className='drw';d2.id='drw-ccust';d2.innerHTML='<div class="dh"><span class="dt">Add Customer</span><button class="dc" onclick="cdrw()">×</button></div><div class="db"><div class="fld"><label>Company / Name</label><input id="cf-nm" placeholder="e.g. Metro Fast Food"/></div><div class="frow"><div class="fld"><label>Type</label><select id="cf-tp"><option value="">Select…</option>'+['Commercial','Industrial','Agricultural','Fleet','Retail'].map(function(v){return'<option>'+v+'</option>'}).join('')+'</select></div><div class="fld"><label>Region</label><input id="cf-rg" placeholder="e.g. Accra North"/></div></div><div class="fld"><label>Contact & Phone</label><input id="cf-ct" placeholder="Name · phone"/></div><div class="fld"><label>GPS / Digital Address</label><input id="cf-gp" placeholder="e.g. GS-0382-3921"/><div class="hint">📍 Ghana Post GPS or coordinates</div></div><div class="fld"><label>Account Manager</label><select id="cf-rp"><option value="">Select rep…</option>'+REPS.map(function(r){return'<option>'+r+'</option>'}).join('')+'</select></div><div class="fld"><label>Status</label><select id="cf-st"><option>Active</option><option>Inactive</option></select></div></div><div class="df"><button class="btn btnp btnfw" onclick="scu()">Save Customer</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d2)}
  if(!document.getElementById('drw-cpr')){var d3=document.createElement('div');d3.className='drw';d3.id='drw-cpr';d3.innerHTML='<div class="dh"><span class="dt">Set Price</span><button class="dc" onclick="cdrw()">×</button></div><div class="db"><div class="fld"><label>Product</label><input id="pf-pr" placeholder="e.g. 50kg Industrial Cylinder"/></div><div class="fld"><label>Category</label><select id="pf-ct"><option value="">Select…</option>'+['Cylinder','Bulk LPG','Autogas','Accessories'].map(function(v){return'<option>'+v+'</option>'}).join('')+'</select></div><div class="fld"><label>Unit</label><input id="pf-ut" placeholder="e.g. per cylinder"/></div><div class="fld"><label>Price (GH₵)</label><input id="pf-pc" type="number" placeholder="0.00"/></div></div><div class="df"><button class="btn btnp btnfw" onclick="spr()">Save Price</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d3)}
}

function toggleBulkField(){
  var sel=document.getElementById('of-pr');
  if(!sel) return;
  var val=sel.value;
  var bulkWrap=document.getElementById('of-bulk-wrap');
  var customWrap=document.getElementById('of-pr-custom-wrap');
  if(bulkWrap) bulkWrap.style.display=(val==='Bulk LPG'?'flex':'none');
  if(customWrap) customWrap.style.display=(val==='custom'?'flex':'none');
}

function cht(){var v=document.getElementById('of-cu').value,h=document.getElementById('of-ht');if(h)h.textContent=v?(cex(v)?'✓ Customer found.':'⚠️ New customer — you\'ll be asked to add them.'):''}
function sord(){
  var cu=document.getElementById('of-cu').value.trim().toUpperCase();
  var prSel=document.getElementById('of-pr');
  var prVal=prSel?prSel.value:'';
  var prCustom=document.getElementById('of-pr-custom');
  var pr=(prVal==='custom'?(prCustom?prCustom.value.trim().toUpperCase():''):(prVal||'')).toUpperCase();
  var bulkKg=document.getElementById('of-bulk')&&prVal==='Bulk LPG'?document.getElementById('of-bulk').value:'';
  if(bulkKg) pr=pr+' — '+bulkKg+'KG';
  if(!cu||!pr){toast('error','Customer and Product required.');return}
  var r={id:uid('SO'),status:'Awaiting Ops Review',date:today(),customer:cu,product:pr,qty:document.getElementById('of-qt').value||null,unitPrice:document.getElementById('of-up').value||null,placedBy:document.getElementById('of-by').value||null,notes:document.getElementById('of-nt').value||null};
  cdrw();
  if(!cex(cu)){PO=r;snc(cu)}else{dbi('orders',r);toast('success','Order submitted to Operations.')}
}
function snc(nm){
  omov('<div style="background:linear-gradient(135deg,#1a56db,#1e40af);padding:16px 18px;display:flex;align-items:center;gap:10px"><span style="font-size:20px">👤</span><div><div style="font-weight:700;font-size:14px;color:#fff">New Customer — Required</div><div style="font-size:12px;color:rgba(255,255,255,.8);margin-top:2px">"'+esc(nm)+'" must be registered before placing an order.</div></div></div>'
    +'<div style="background:#eff6ff;border-bottom:1.5px solid #dbeafe;padding:10px 18px;font-size:11px;color:var(--a);display:flex;gap:6px;align-items:center">'
    +'<span>ℹ️</span><span>All fields below are <strong>compulsory</strong>. Complete registration to place the order.</span></div>'
    +'<div style="padding:18px;display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Company / Name <span style="color:var(--r)">*</span></label><input id="nc-nm" value="'+esc(nm)+'" style="font-weight:700"/></div>'
    +'<div class="frow">'
    +'<div class="fld"><label>Customer Type <span style="color:var(--r)">*</span></label><select id="nc-tp"><option value="">Select type…</option>'+['Commercial','Industrial','Agricultural','Fleet','Retail'].map(function(v){return'<option>'+v+'</option>'}).join('')+'</select></div>'
    +'<div class="fld"><label>Region <span style="color:var(--r)">*</span></label><input id="nc-rg" placeholder="e.g. Accra North"/></div>'
    +'</div>'
    +'<div class="fld"><label>Contact Person & Phone <span style="color:var(--r)">*</span></label><input id="nc-ct" placeholder="Full name · phone number"/></div>'
    +'<div class="fld"><label>GPS / Digital Address <span style="color:var(--r)">*</span></label><input id="nc-gp" placeholder="e.g. GS-0382-3921"/><div class="hint">📍 Ghana Post GPS address or coordinates</div></div>'
    +'<div class="fld"><label>Account Manager <span style="color:var(--r)">*</span></label><select id="nc-rp"><option value="">Select account manager…</option>'+REPS.map(function(r){return'<option>'+r+'</option>'}).join('')+'</select></div>'
    +'<div id="nc-err" style="display:none;background:#fee2e2;border:1px solid #dc2626;border-radius:7px;padding:9px 12px;font-size:12px;color:#dc2626;font-weight:600"></div>'
    +'<button class="btn btnp btnfw" style="padding:13px" onclick="anc()">✓ Register Customer & Place Order</button>'
    +'<button class="btn btng btnfw" onclick="cancelNewCust()">✕ Cancel — Go Back to Order Form</button>'
    +'</div>')
}
function anc(){
  var nm=document.getElementById('nc-nm').value.trim().toUpperCase();
  var tp=document.getElementById('nc-tp').value;
  var rg=document.getElementById('nc-rg').value.trim();
  var ct=document.getElementById('nc-ct').value.trim();
  var gp=document.getElementById('nc-gp').value.trim();
  var rp=document.getElementById('nc-rp').value;
  var err=document.getElementById('nc-err');
  var missing=[];
  if(!nm) missing.push('Company/Name');
  if(!tp) missing.push('Customer Type');
  if(!rg) missing.push('Region');
  if(!ct) missing.push('Contact & Phone');
  if(!gp) missing.push('GPS Address');
  if(!rp) missing.push('Account Manager');
  if(missing.length){
    err.textContent='Please fill in: '+missing.join(', ')+'.'
    err.style.display='block';
    return;
  }
  var cust={id:uid('C'),status:'Active',name:nm,type:tp,region:rg,contact:ct,gps:gp,rep:rp};
  cmov();dbi('customers',cust);
  if(PO){dbi('orders',PO);toast('success','Customer registered and order submitted to Operations.')}
  PO=null;
}
function cancelNewCust(){
  PO=null;cmov();
  toast('info','Order cancelled. Update the customer name and try again.');
}
function snco(){cmov();if(PO){dbi('orders',PO);toast('success','Order submitted to Operations.')}PO=null}
function scu(){
  var n=document.getElementById('cf-nm').value.trim().toUpperCase();
  if(!n){toast('error','Name required.');return}
  var exists=DB.customers.some(function(x){return x.name.trim().toUpperCase()===n});
  if(exists){toast('error','"'+n+'" already exists in the customer list.');return}
  dbi('customers',{id:uid('C'),status:document.getElementById('cf-st').value||'Active',name:n,type:document.getElementById('cf-tp').value,region:document.getElementById('cf-rg').value,contact:document.getElementById('cf-ct').value,gps:document.getElementById('cf-gp').value,rep:document.getElementById('cf-rp').value});
  cdrw();
}

function editCust(id){
  var cu=DB.customers.find(function(x){return x.id===id});
  if(!cu) return;
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:15px;margin-bottom:16px">✏️ Edit Customer</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Company / Name</label><input id="ec-nm" value="'+esc(cu.name||'')+'"/></div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">'
    +'<div class="fld"><label>Type</label><select id="ec-tp"><option value="">Select…</option>'+['Commercial','Industrial','Agricultural','Fleet','Retail'].map(function(v){return'<option '+(cu.type===v?'selected':'')+'>'+v+'</option>'}).join('')+'</select></div>'
    +'<div class="fld"><label>Region</label><input id="ec-rg" value="'+esc(cu.region||'')+'"/></div>'
    +'</div>'
    +'<div class="fld"><label>Contact & Phone</label><input id="ec-ct" value="'+esc(cu.contact||'')+'"/></div>'
    +'<div class="fld"><label>GPS / Digital Address</label><input id="ec-gp" value="'+esc(cu.gps||'')+'"/></div>'
    +'<div class="fld"><label>Account Manager</label><select id="ec-rp"><option value="">Select…</option>'+REPS.map(function(r){return'<option '+(cu.rep===r?'selected':'')+'>'+r+'</option>'}).join('')+'</select></div>'
    +'<div class="fld"><label>Status</label><select id="ec-st"><option '+(cu.status==='Active'?'selected':'')+'>Active</option><option '+(cu.status!=='Active'?'selected':'')+'>Inactive</option></select></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnd btnmd" onclick="cmov();cdel(\'customers\',\''+esc(id)+'\')">Delete</button>'
    +'<button class="btn btnp btnmd" onclick="saveEditCust(\''+esc(id)+'\')">Save</button>'
    +'</div></div>');
}
function saveEditCust(id){
  var n=document.getElementById('ec-nm').value.trim().toUpperCase();
  if(!n){toast('error','Name required.');return}
  var dup=DB.customers.some(function(x){return x.id!==id&&x.name.trim().toUpperCase()===n});
  if(dup){toast('error','"'+n+'" already exists.');return}
  dbu('customers',id,{name:n,type:document.getElementById('ec-tp').value,region:document.getElementById('ec-rg').value,contact:document.getElementById('ec-ct').value,gps:document.getElementById('ec-gp').value,rep:document.getElementById('ec-rp').value,status:document.getElementById('ec-st').value});
  cmov();toast('success','Customer updated.');
}

function spr(){var p=document.getElementById('pf-pr').value.trim();if(!p){toast('error','Product required.');return}dbi('prices',{id:uid('PR'),updatedAt:today(),product:p,category:document.getElementById('pf-ct').value,unit:document.getElementById('pf-ut').value,price:document.getElementById('pf-pc').value||null});cdrw()}

var INV_SORT='date-desc'; // default sort
var INV_FILTER=''; // filter by customer name

function racct(){
  var paid=DB.invoices.filter(function(i){return i.status==='Paid'}).reduce(function(s,i){return s+Number(i.amount||0)},0);
  var unp=DB.invoices.filter(function(i){return i.status!=='Paid'}).reduce(function(s,i){return s+Number(i.amount||0)},0);
  var ext=DB.expenses.filter(function(e){return e.approved}).reduce(function(s,e){return s+Number(e.amount||0)},0);
  var ura=DB.anotifs.filter(function(n){return !n.read}).length;
  var ib=function(s){return{Paid:'success',Unpaid:'danger',Partial:'warning',Overdue:'danger'}[s]||'neutral'};

  // Sort + filter invoices
  var invList=DB.invoices.slice();
  if(INV_FILTER) invList=invList.filter(function(i){return i.customer&&i.customer.toLowerCase().includes(INV_FILTER.toLowerCase())});
  if(INV_SORT==='date-asc')  invList.sort(function(a,b){return (a.date||'').localeCompare(b.date||'')});
  if(INV_SORT==='date-desc') invList.sort(function(a,b){return (b.date||'').localeCompare(a.date||'')});
  if(INV_SORT==='amount-desc') invList.sort(function(a,b){return Number(b.amount||0)-Number(a.amount||0)});
  if(INV_SORT==='amount-asc')  invList.sort(function(a,b){return Number(a.amount||0)-Number(b.amount||0)});
  if(INV_SORT==='unpaid') invList=invList.filter(function(i){return i.status!=='Paid'});
  if(INV_SORT==='paid')   invList=invList.filter(function(i){return i.status==='Paid'});

  document.getElementById('pg-accounts').innerHTML=
    '<div class="ph"><div class="ptl">Accounts</div><div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap">'+bell('anotifs','ac')
    +(AT==='invoices'?'<button class="btn btnp btnmd" onclick="odrw(\'ainv\')">+ New Invoice</button>':'')
    +(AT==='expenses'?'<button class="btn btnp btnmd" onclick="odrw(\'aexp\')">+ Log Expense</button>':'')
    +'</div></div>'
    +(ura?'<div class="ibar ib"><span>🧾</span><span><strong>'+ura+'</strong> new auto-invoice'+(ura>1?'s':'')+' from delivered orders. <strong>Record payments below.</strong></span></div>':'')
    +'<div class="krow">'
    +'<div class="kc"><div class="kl">Collected</div><div class="kv" style="color:var(--g)">'+(paid?money(paid):'—')+'</div><div class="kn">Fully paid</div></div>'
    +'<div class="kc"><div class="kl">Outstanding</div><div class="kv" style="color:'+(unp?'var(--r)':'var(--m)')+'">'+( unp?money(unp):'—')+'</div><div class="kn">Unpaid / partial</div></div>'
    +'<div class="kc"><div class="kl">Part Payments</div><div class="kv" style="color:var(--am)">'+money(DB.invoices.filter(function(i){return i.status==='Partial'}).reduce(function(s,i){return s+Number(i.amountPaid||0)},0))+'</div><div class="kn">Collected so far</div></div>'
    +'<div class="kc"><div class="kl">Invoices</div><div class="kv">'+DB.invoices.length+'</div><div class="kn">Total</div></div>'
    +'</div>'
    +'<div class="pills">'
    +'<button class="pill'+(AT==='invoices'?' on':'')+'" onclick="sat(\'invoices\')">📄 Invoices</button>'
    +'<button class="pill'+(AT==='expenses'?' on':'')+'" onclick="sat(\'expenses\')">💸 Expenses</button>'
    +'<button class="pill'+(AT==='balances'?' on':'')+'" onclick="sat(\'balances\')">🏦 Customer Balances</button>'
    +'<button class="pill'+(AT==='pl'?' on':'')+'" onclick="sat(\'pl\')">📊 P&amp;L</button>'
    +'</div>'

    // Invoice filter/sort bar
    +(AT==='invoices'?
      '<div style="display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap;align-items:center">'
      +'<input id="inv-search" placeholder="🔍 Filter by customer name…" value="'+esc(INV_FILTER)+'" oninput="INV_FILTER=this.value;racct()" '
      +'style="flex:1;min-width:160px;border:1.5px solid var(--b);border-radius:8px;padding:8px 12px;font-size:13px;outline:none" onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'" />'
      +'<select onchange="INV_SORT=this.value;racct()" style="border:1.5px solid var(--b);border-radius:8px;padding:8px 12px;font-size:12px;outline:none;background:#fff;cursor:pointer">'
      +'<option value="date-desc" '+(INV_SORT==='date-desc'?'selected':'')+'>📅 Newest First</option>'
      +'<option value="date-asc"  '+(INV_SORT==='date-asc'?'selected':'')+'>📅 Oldest First</option>'
      +'<option value="amount-desc" '+(INV_SORT==='amount-desc'?'selected':'')+'>💰 Amount High→Low</option>'
      +'<option value="amount-asc"  '+(INV_SORT==='amount-asc'?'selected':'')+'>💰 Amount Low→High</option>'
      +'<option value="unpaid" '+(INV_SORT==='unpaid'?'selected':'')+'>🔴 Unpaid Only</option>'
      +'<option value="paid"   '+(INV_SORT==='paid'?'selected':'')+'>🟢 Paid Only</option>'
      +'</select>'
      +'<button class="btn btng btnsm" onclick="INV_FILTER=\'\';INV_SORT=\'date-desc\';racct()">Reset</button>'
      +'</div>'
    :'')

    +(AT==='invoices'?buildInvoiceTable(invList,ib):'')
    +(AT==='expenses'?tbl(['ID','Category','Description','Amount (GH₵)','Date','Approved',''],DB.expenses.map(function(e){return['<span style="font-size:11px;color:var(--m)">'+esc(e.id)+'</span>',esc(e.category||'—'),esc(e.description||'—'),e.amount?Number(e.amount).toLocaleString():'—',esc(e.date||'—'),'<button onclick="tex(\''+esc(e.id)+'\','+e.approved+')" style="background:none;border:none;cursor:pointer">'+bx(e.approved?'Approved':'Pending',e.approved?'success':'warning')+'</button>','<button class="btn btng btnsm" onclick="cdel(\'expenses\',\''+esc(e.id)+'\')">Del</button>']})):'')
    +(AT==='balances'?buildBalanceSummary():'')
    +(AT==='pl'?rpl(paid,unp,ext):'');
  iad();
}
function sat(t){AT=t;racct()}

function buildInvoiceTable(invList,ib){
  if(!invList.length) return '<div class="emp"><div class="eic">🧾</div><div class="eti">No invoices found</div><div class="esb">Try adjusting the filter or sort.</div></div>';
  return '<div class="twrap"><table style="min-width:700px;width:100%;border-collapse:collapse;font-size:12px">'
    +'<thead><tr>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase;white-space:nowrap">Invoice #</th>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Customer</th>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Rep</th>'
    +'<th style="text-align:right;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Invoice (GH₵)</th>'
    +'<th style="text-align:right;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Paid (GH₵)</th>'
    +'<th style="text-align:right;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Balance</th>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Date</th>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Due</th>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Source</th>'
    +'<th style="text-align:left;padding:9px 11px;color:var(--m);font-size:10px;border-bottom:1.5px solid var(--b);text-transform:uppercase">Status</th>'
    +'<th style="padding:9px 11px;border-bottom:1.5px solid var(--b)"></th>'
    +'</tr></thead><tbody>'
    +invList.map(function(i){
      var amt=Number(i.amount||0),pd=Number(i.amountPaid||0),bal=amt-pd;
      var balColor=bal<=0?'var(--g)':i.status==='Partial'?'var(--am)':'var(--r)';
      var rowBg=i.status==='Paid'?'#f0fdf4':i.status==='Partial'?'#fffbeb':i.status==='Overdue'?'#fff5f5':'#fff';
      return '<tr style="background:'+rowBg+';border-bottom:1px solid var(--b)">'
        +'<td style="padding:9px 11px;font-family:monospace;font-size:11px;color:var(--a);font-weight:600">'+esc(i.id)+'</td>'
        +'<td style="padding:9px 11px;font-weight:600">'+esc(i.customer||'—')+'</td>'
        +'<td style="padding:9px 11px">'+rb(i.repName||'')+'</td>'
        +'<td style="padding:9px 11px;text-align:right;font-weight:600">'+Number(amt).toLocaleString()+'</td>'
        +'<td style="padding:9px 11px;text-align:right;color:var(--g);font-weight:600">'+(pd?Number(pd).toLocaleString():'—')+'</td>'
        +'<td style="padding:9px 11px;text-align:right;font-weight:700;color:'+balColor+'">'+(bal<=0?'✓ Nil':Number(bal).toLocaleString())+'</td>'
        +'<td style="padding:9px 11px;font-size:11px">'+esc(i.date||'—')+'</td>'
        +'<td style="padding:9px 11px;font-size:11px">'+esc(i.dueDate||'—')+'</td>'
        +'<td style="padding:9px 11px">'+(i.source==='Auto (Delivery)'?'<span style="background:#eff6ff;color:var(--a);font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px">🤖 Auto</span>':'<span style="color:var(--m);font-size:10px">Manual</span>')+'</td>'
        +'<td style="padding:9px 11px">'+bx(i.status||'Unpaid',ib(i.status))+'</td>'
        +'<td style="padding:9px 11px;white-space:nowrap">'
        +(i.status!=='Paid'?'<button class="btn btnp btnsm" onclick="openPayModal(\''+esc(i.id)+'\')" style="margin-right:4px">💳 Pay</button>':'')
        +'<button class="btn btns btnsm" onclick="editInvoice(\''+esc(i.id)+'\')" style="margin-right:4px">✏️</button>'
        +'<button class="btn btns btnsm" onclick="printInvoice(\''+esc(i.id)+'\')" style="margin-right:4px">🖨️</button>'
        +'<button class="btn btng btnsm" onclick="cdel(\'invoices\',\''+esc(i.id)+'\')">Del</button>'
        +'</td>'
        +'</tr>';
    }).join('')
    +'</tbody></table></div>';
}

function buildBalanceSummary(){
  var searchQ=(document.getElementById('bal-search')||{}).value||'';
  searchQ=searchQ.trim().toUpperCase();
  var custMap={};
  DB.invoices.forEach(function(i){
    var key=(i.customer||'UNKNOWN').toUpperCase();
    if(!custMap[key]) custMap[key]={customer:key,totalInvoiced:0,totalPaid:0,invoiceCount:0,unpaidInvoices:[]};
    custMap[key].totalInvoiced+=Number(i.amount||0);
    custMap[key].totalPaid+=Number(i.amountPaid||0);
    custMap[key].invoiceCount++;
    if(i.status!=='Paid') custMap[key].unpaidInvoices.push(i);
  });
  var custList=Object.values(custMap).filter(function(c){return c.unpaidInvoices.length>0});
  if(searchQ) custList=custList.filter(function(c){return c.customer.indexOf(searchQ)>=0});
  custList.sort(function(a,b){return(b.totalInvoiced-b.totalPaid)-(a.totalInvoiced-a.totalPaid)});
  var totalOwed=custList.reduce(function(s,c){return s+c.totalInvoiced-c.totalPaid},0);
  var searchBar='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px">'
    +'<input id="bal-search" placeholder="Search customer..." value="'+esc(searchQ)+'" oninput="racct()" style="flex:1;min-width:180px;border:1.5px solid var(--b);border-radius:8px;padding:8px 12px;font-size:13px;font-family:inherit;outline:none"/>'
    +(searchQ?'<button class="btn btng btnsm" onclick="document.getElementById(\'bal-search\').value=\'\';racct()">Clear</button>':'')
    +'<button class="btn btns btnsm" onclick="printBalances()">Print</button>'
    +'</div>';
  if(!custList.length) return searchBar+'<div class="emp"><div class="eic">🏦</div><div class="eti">'+(searchQ?'No results':'All paid up!')+'</div><div class="esb">'+(searchQ?'Try a different name.':'No outstanding balances.')+'</div></div>';
  return searchBar
    +'<div style="background:linear-gradient(135deg,#dc2626,#991b1b);border-radius:12px;padding:16px 20px;margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">'
    +'<div><div style="font-size:11px;color:rgba(255,255,255,.75);text-transform:uppercase;letter-spacing:.6px;margin-bottom:4px">Total Outstanding'+(searchQ?' (filtered)':' — All Customers')+'</div>'
    +'<div style="font-size:28px;font-weight:800;color:#fff">'+money(totalOwed)+'</div></div>'
    +'<div style="font-size:12px;color:rgba(255,255,255,.75)">'+custList.length+' customer'+(custList.length>1?'s':'')+' with balances</div>'
    +'</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +custList.map(function(cu){
      var owed2=cu.totalInvoiced-cu.totalPaid;
      return '<div style="background:#fff;border:1.5px solid var(--b);border-radius:12px;overflow:hidden">'
        +'<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#fef2f2;flex-wrap:wrap;gap:8px">'
        +'<div><div style="font-weight:700;font-size:14px">'+esc(cu.customer)+'</div>'
        +'<div style="font-size:11px;color:var(--m);margin-top:2px">'+cu.invoiceCount+' invoice'+(cu.invoiceCount>1?'s':'')+' · '+cu.unpaidInvoices.length+' outstanding</div></div>'
        +'<div style="text-align:right"><div style="font-size:18px;font-weight:800;color:#dc2626">'+money(owed2)+'</div>'
        +'<div style="font-size:10px;color:var(--m)">Invoiced: '+money(cu.totalInvoiced)+' · Paid: '+money(cu.totalPaid)+'</div></div></div>'
        +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;min-width:500px">'
        +'<thead><tr style="background:#f9fafb">'
        +'<th style="text-align:left;padding:7px 12px;font-size:10px;color:var(--m);text-transform:uppercase;border-bottom:1.5px solid var(--b)">Invoice #</th>'
        +'<th style="text-align:left;padding:7px 12px;font-size:10px;color:var(--m);text-transform:uppercase;border-bottom:1.5px solid var(--b)">Date</th>'
        +'<th style="text-align:right;padding:7px 12px;font-size:10px;color:var(--m);text-transform:uppercase;border-bottom:1.5px solid var(--b)">Amount</th>'
        +'<th style="text-align:right;padding:7px 12px;font-size:10px;color:var(--m);text-transform:uppercase;border-bottom:1.5px solid var(--b)">Paid</th>'
        +'<th style="text-align:right;padding:7px 12px;font-size:10px;color:var(--m);text-transform:uppercase;border-bottom:1.5px solid var(--b)">Balance</th>'
        +'<th style="text-align:left;padding:7px 12px;font-size:10px;color:var(--m);text-transform:uppercase;border-bottom:1.5px solid var(--b)">Status</th>'
        +'<th style="border-bottom:1.5px solid var(--b)"></th>'
        +'</tr></thead><tbody>'
        +cu.unpaidInvoices.map(function(i){
          var bal=Number(i.amount||0)-Number(i.amountPaid||0);
          return '<tr style="border-bottom:1px solid #f3f4f6">'
            +'<td style="padding:7px 12px;font-family:monospace;font-size:11px;color:var(--a)">'+esc(i.id)+'</td>'
            +'<td style="padding:7px 12px;font-size:11px">'+esc(i.date||'—')+'</td>'
            +'<td style="padding:7px 12px;text-align:right;font-weight:600">'+Number(i.amount||0).toLocaleString()+'</td>'
            +'<td style="padding:7px 12px;text-align:right;color:var(--g)">'+(i.amountPaid?Number(i.amountPaid).toLocaleString():'—')+'</td>'
            +'<td style="padding:7px 12px;text-align:right;font-weight:700;color:#dc2626">'+Number(bal).toLocaleString()+'</td>'
            +'<td style="padding:7px 12px">'+bx(i.status||'Unpaid',{Paid:'success',Unpaid:'danger',Partial:'warning',Overdue:'danger'}[i.status]||'neutral')+'</td>'
            +'<td style="padding:7px 12px"><button class="btn btnp btnsm" onclick="openPayModal(\''+esc(i.id)+'\')">Pay</button></td>'
            +'</tr>';
        }).join('')+'</tbody></table></div></div>';
    }).join('')+'</div>';
}

function printBalances(){
  var searchQ=(document.getElementById('bal-search')||{}).value||'';
  searchQ=searchQ.trim().toUpperCase();
  var custMap={};
  DB.invoices.forEach(function(i){
    var key=(i.customer||'UNKNOWN').toUpperCase();
    if(!custMap[key]) custMap[key]={customer:key,totalInvoiced:0,totalPaid:0,invoiceCount:0,unpaidInvoices:[]};
    custMap[key].totalInvoiced+=Number(i.amount||0);
    custMap[key].totalPaid+=Number(i.amountPaid||0);
    custMap[key].invoiceCount++;
    if(i.status!=='Paid') custMap[key].unpaidInvoices.push(i);
  });
  var custList=Object.values(custMap).filter(function(c){return c.unpaidInvoices.length>0});
  if(searchQ) custList=custList.filter(function(c){return c.customer.indexOf(searchQ)>=0});
  custList.sort(function(a,b){return(b.totalInvoiced-b.totalPaid)-(a.totalInvoiced-a.totalPaid)});
  var totalOwed=custList.reduce(function(s,c){return s+c.totalInvoiced-c.totalPaid},0);
  var rows=custList.map(function(cu,idx){
    var owed=cu.totalInvoiced-cu.totalPaid;
    return '<tr style="border-bottom:1px solid #e5e7eb;'+(idx%2===0?'':'background:#f9fafb')+'">'
      +'<td style="padding:9px 12px;font-weight:700">'+esc(cu.customer)+'</td>'
      +'<td style="padding:9px 12px;text-align:center">'+cu.invoiceCount+'</td>'
      +'<td style="padding:9px 12px;text-align:right">GH₵'+cu.totalInvoiced.toLocaleString()+'</td>'
      +'<td style="padding:9px 12px;text-align:right;color:#16a34a">GH₵'+cu.totalPaid.toLocaleString()+'</td>'
      +'<td style="padding:9px 12px;text-align:right;font-weight:800;color:#dc2626">GH₵'+owed.toLocaleString()+'</td>'
      +'</tr>';
  }).join('');
  var win=window.open('','_blank','width=700,height=820');
  var logoHtml='<img src="https://i0.wp.com/henosenergy.com/wp/wp-content/uploads/2023/10/Henos-Logo-White1.png?fit=1000%2C416&ssl=1" alt="Henos Energy" style="height:48px;display:block"/>';
  win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Customer Balances</title>'
    +'<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Arial,sans-serif;padding:32px;color:#111;font-size:13px}'
    +'.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px;padding-bottom:14px;border-bottom:3px solid #E8401C}'
    +'table{width:100%;border-collapse:collapse}thead{background:#E8401C;color:#fff}'
    +'th{padding:9px 12px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;text-align:left}'
    +'.tfoot{background:#1e3a5f;color:#fff;font-weight:700}@media print{button{display:none}}'
    +'</style></head><body>'
    +'<div class="header"><div>'
    +'<div style="display:flex;align-items:center;gap:10px">'
    +'<div style="background:#E8401C;border-radius:10px;padding:6px 12px;display:inline-flex;align-items:center">'+logoHtml+'</div>'
    +'</div>'
    +'<div style="font-size:10px;color:#6b7280;text-transform:uppercase;letter-spacing:.5px;margin-top:6px">Energizing Progress</div>'
    +'<div style="font-size:11px;color:#6b7280;margin-top:4px">Tel: +233 XXX XXX XXXX</div>'
    +'</div>'
    +'<div style="text-align:right">'
    +'<div style="font-size:18px;font-weight:900;color:#dc2626">Customer Balances</div>'
    +'<div style="font-size:11px;color:#6b7280;margin-top:4px">Printed: '+new Date().toLocaleDateString('en-GH',{day:'2-digit',month:'short',year:'numeric'})+'</div>'
    +(searchQ?'<div style="font-size:11px;color:#6b7280">Filter: '+esc(searchQ)+'</div>':'')
    +'</div></div>'
    +'<table><thead><tr><th>Customer</th><th style="text-align:center">Invoices</th><th style="text-align:right">Invoiced</th><th style="text-align:right">Paid</th><th style="text-align:right">Balance Due</th></tr></thead>'
    +'<tbody>'+rows+'<tr class="tfoot"><td style="padding:10px 12px">TOTAL</td><td></td><td></td><td></td>'
    +'<td style="padding:10px 12px;text-align:right;font-size:15px">GH₵'+totalOwed.toLocaleString()+'</td></tr>'
    +'</tbody></table>'
    +'<div style="margin-top:24px;text-align:center">'
    +'<button onclick="window.print()" style="background:#E8401C;color:#fff;border:none;border-radius:7px;padding:10px 28px;font-size:14px;font-weight:700;cursor:pointer">Print</button>'
    +'</div></body></html>');
  win.document.close();
}

function openPayModal(invId){
  var inv=DB.invoices.find(function(i){return i.id===invId});
  if(!inv) return;
  var amt=Number(inv.amount||0),pd=Number(inv.amountPaid||0),bal=amt-pd;
  omov('<div style="padding:24px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:4px">💳 Record Payment</div>'
    +'<div style="font-size:12px;color:var(--m);margin-bottom:16px;font-family:monospace">'+esc(inv.id)+'</div>'
    // Summary bar
    +'<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:var(--bg);border-radius:10px;padding:14px;margin-bottom:18px">'
    +'<div><div style="font-size:10px;color:var(--m);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px">Customer</div><div style="font-size:13px;font-weight:700">'+esc(inv.customer||'—')+'</div></div>'
    +'<div><div style="font-size:10px;color:var(--m);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px">Invoice Total</div><div style="font-size:13px;font-weight:700">'+money(amt)+'</div></div>'
    +'<div><div style="font-size:10px;color:var(--m);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px">Balance Due</div><div style="font-size:15px;font-weight:800;color:#dc2626">'+money(bal)+'</div></div>'
    +'</div>'
    // Previous payments
    +(pd>0?'<div style="background:#dcfce7;border:1.5px solid #16a34a33;border-radius:8px;padding:10px 14px;margin-bottom:14px;font-size:12px;color:#16a34a"><strong>GH₵'+Number(pd).toLocaleString()+'</strong> already paid on this invoice.</div>':'')
    // Amount paid input
    +'<div class="fld" style="margin-bottom:12px"><label>Amount Being Paid Now (GH₵)</label>'
    +'<input id="pay-amt" type="number" min="1" max="'+bal+'" placeholder="e.g. '+Number(bal).toLocaleString()+'" style="border:1.5px solid var(--b);border-radius:8px;padding:11px 14px;font-size:18px;font-weight:700;width:100%;outline:none;color:var(--a)" onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/>'
    +'<div style="font-size:10px;color:var(--m);margin-top:4px">Balance remaining: GH₵'+Number(bal).toLocaleString()+' — enter full amount for complete payment.</div>'
    +'</div>'
    // Quick buttons
    +'<div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap">'
    +'<button class="btn btng btnsm" onclick="document.getElementById(\'pay-amt\').value=\''+bal+'\'">Full amount ('+money(bal)+')</button>'
    +'<button class="btn btng btnsm" onclick="document.getElementById(\'pay-amt\').value=\''+Math.round(bal/2)+'\'">Half</button>'
    +'</div>'
    +'<div class="fld" style="margin-bottom:18px"><label>Payment Reference / Notes (optional)</label>'
    +'<input id="pay-ref" placeholder="e.g. Cash, Cheque #123, MoMo transfer…" style="border:1.5px solid var(--b);border-radius:8px;padding:9px 12px;font-size:13px;width:100%;outline:none"/>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btns btnmd" onclick="savePayment(\''+esc(invId)+'\')">✓ Record Payment</button>'
    +'</div></div>');
}

function savePayment(invId){
  var inv=DB.invoices.find(function(i){return i.id===invId});
  if(!inv) return;
  var payAmt=Number(document.getElementById('pay-amt').value||0);
  var ref=document.getElementById('pay-ref').value.trim();
  if(!payAmt||payAmt<=0){toast('error','Enter a valid payment amount.');return;}
  var invAmt=Number(inv.amount||0);
  var prevPaid=Number(inv.amountPaid||0);
  var newPaid=prevPaid+payAmt;
  var newStatus=newPaid>=invAmt?'Paid':'Partial';
  var newBal=Math.max(0,invAmt-newPaid);
  dbu('invoices',invId,{amountPaid:newPaid,status:newStatus,payRef:ref,lastPayDate:today()});
  cmov();
  if(newStatus==='Paid'){
    toast('success','Invoice FULLY PAID. Balance: GH₵0');
    DB.anotifs.unshift({id:uid('N'),type:'invoice',read:false,time:ts(),title:'Invoice Paid — '+invId,message:(inv.customer||'')+' fully settled invoice '+invId+' ('+money(invAmt)+').'});
  } else {
    toast('success','Part payment of '+money(payAmt)+' recorded. Remaining: '+money(newBal));
    DB.anotifs.unshift({id:uid('N'),type:'invoice',read:false,time:ts(),title:'Part Payment — '+invId,message:(inv.customer||'')+' paid '+money(payAmt)+'. Balance: '+money(newBal)+'.'});
  }
  ra();
}
function tex(id,cur){dbu('expenses',id,{approved:!cur})}
function rpl(paid,unp,ext){
  var gr=DB.invoices.reduce(function(s,i){return s+Number(i.amount||0)},0);
  var pe=DB.expenses.filter(function(e){return !e.approved}).reduce(function(s,e){return s+Number(e.amount||0)},0);
  var net=paid-ext;
  if(!DB.invoices.length&&!DB.expenses.length)return '<div class="emp"><div class="eic">📊</div><div class="eti">No financial data yet</div><div class="esb">Add invoices and expenses to see P&L.</div></div>';
  return '<div class="plg">'+[{l:'Gross Revenue',v:money(gr)},{l:'Collected',v:money(paid),c:'var(--g)'},{l:'Outstanding',v:money(unp),c:unp?'var(--r)':'var(--m)'},{l:'Approved Expenses',v:money(ext),c:'var(--am)'},{l:'Pending Expenses',v:money(pe)},{l:'Net Profit',v:money(net),c:net>=0?'var(--g)':'var(--r)'}].map(function(p){return'<div class="plc"><div class="pll">'+p.l+'</div><div class="plv" style="color:'+(p.c||'var(--t)')+'">'+p.v+'</div></div>'}).join('')+'</div>'
}
function iad(){
  if(!document.getElementById('drw-ainv')){var d=document.createElement('div');d.className='drw';d.id='drw-ainv';d.innerHTML='<div class="dh"><span class="dt">New Invoice</span><button class="dc" onclick="cdrw()">\u00d7</button></div><div class="db"><div class="fld"><label>Customer</label><input id="if-cu" placeholder="Customer name" list="if-cu-list" oninput="invLookupRep()" autocomplete="off"/><datalist id="if-cu-list"></datalist></div><div class="fld"><label>Account Rep</label><div id="if-rep-display" style="padding:7px 10px;background:#f3f4f6;border-radius:7px;font-size:13px;color:var(--m);min-height:32px">Auto-filled from customer record</div></div><div class="fld"><label>Due Date</label><input id="if-dd" type="date"/></div><div class="fld"><label>Status</label><select id="if-st"><option>Unpaid</option><option>Partial</option><option>Paid</option><option>Overdue</option></select></div><div class="fld"><label style="font-weight:700;color:var(--a)">Items</label><div id="if-items" style="display:flex;flex-direction:column;gap:8px"></div><button type="button" class="btn btng btnsm" style="margin-top:6px" onclick="addInvItem()">+ Add Item</button></div><div class="fld" style="background:#f8faff;border-radius:8px;padding:10px 12px;border:1.5px solid var(--b)"><label style="font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:var(--m)">Invoice Total (GH\u20b5)</label><div id="if-total" style="font-size:22px;font-weight:800;color:var(--a)">0.00</div></div></div><div class="df"><button class="btn btnp btnfw" onclick="sinv()">Save Invoice</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d);addInvItem();}
  if(!document.getElementById('drw-aexp')){var d2=document.createElement('div');d2.className='drw';d2.id='drw-aexp';d2.innerHTML='<div class="dh"><span class="dt">Log Expense</span><button class="dc" onclick="cdrw()">×</button></div><div class="db"><div class="fld"><label>Category</label><select id="ef-ct"><option value="">Select…</option>'+['Logistics','Marketing','Operations','Admin','Procurement','Utilities'].map(function(v){return'<option>'+v+'</option>'}).join('')+'</select></div><div class="fld"><label>Description</label><input id="ef-ds" placeholder="Brief description"/></div><div class="fld"><label>Amount (GH₵)</label><input id="ef-am" type="number" placeholder="0.00"/></div><div class="fld"><label>Date</label><input id="ef-dt" type="date"/></div></div><div class="df"><button class="btn btnp btnfw" onclick="sexp()">Save Expense</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d2)}
}
var INV_ITEM_COUNT=0;
function addInvItem(){
  INV_ITEM_COUNT++;
  var id=INV_ITEM_COUNT;
  var wrap=document.getElementById('if-items');
  if(!wrap)return;
  var row=document.createElement('div');
  row.id='inv-item-'+id;
  row.style.cssText='display:grid;grid-template-columns:1fr auto auto;gap:6px;align-items:center;background:#f9fafb;border:1px solid var(--b);border-radius:8px;padding:8px 10px';
  row.innerHTML='<div style="display:flex;flex-direction:column;gap:4px">'+
    '<select id="inv-type-'+id+'" onchange="invTypeChange('+id+')" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:13px;font-family:inherit;outline:none;background:#fff">'+
    '<option value="50kg">50kg Cylinder</option>'+
    '<option value="14.5kg">14.5kg Cylinder</option>'+
    '<option value="12.5kg">12.5kg Cylinder</option>'+
    '<option value="6kg">6kg Cylinder</option>'+
    '<option value="BULK">BULK</option>'+
    '</select>'+
    '<input id="inv-bulk-'+id+'" placeholder="Bulk description" style="display:none;border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:12px;font-family:inherit;outline:none" oninput="recalcInvTotal()"/>'+
    '</div>'+
    '<div style="display:flex;flex-direction:column;gap:2px">'+
    '<label style="font-size:10px;color:var(--m)">Qty</label>'+
    '<input id="inv-qty-'+id+'" type="number" min="1" value="1" placeholder="1" style="width:60px;border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:13px;font-family:inherit;outline:none;text-align:center" oninput="recalcInvTotal()"/>'+
    '</div>'+
    '<div style="display:flex;flex-direction:column;gap:2px">'+
    '<label style="font-size:10px;color:var(--m)">Price (GH₵)</label>'+
    '<input id="inv-price-'+id+'" type="number" min="0" placeholder="0.00" style="width:80px;border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:13px;font-family:inherit;outline:none;text-align:right" oninput="recalcInvTotal()"/>'+
    '</div>';
  // remove button
  if(id>1){var rb=document.createElement('button');rb.type='button';rb.className='btn btnd btnsm';rb.textContent='×';rb.style.cssText='grid-column:span 3;justify-self:end;margin-top:2px';rb.onclick=function(){wrap.removeChild(row);recalcInvTotal()};row.appendChild(rb);}
  wrap.appendChild(row);
}
function invTypeChange(id){
  var sel=document.getElementById('inv-type-'+id);
  var bulk=document.getElementById('inv-bulk-'+id);
  if(sel&&bulk) bulk.style.display=sel.value==='BULK'?'block':'none';
}
function recalcInvTotal(){
  var total=0;
  var items=document.getElementById('if-items');
  if(!items)return;
  items.querySelectorAll('[id^="inv-qty-"]').forEach(function(el){
    var id=el.id.replace('inv-qty-','');
    var qty=Number(el.value||0);
    var price=Number((document.getElementById('inv-price-'+id)||{}).value||0);
    total+=qty*price;
  });
  var tot=document.getElementById('if-total');
  if(tot) tot.textContent=total.toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function invLookupRep(){
  var cu=document.getElementById('if-cu');
  var rd=document.getElementById('if-rep-display');
  if(!cu||!rd) return;
  var name=cu.value.trim().toUpperCase();
  var rec=DB.customers.find(function(x){return x.name.trim().toUpperCase()===name});
  if(rec&&rec.rep){
    var col=RC[rec.rep]||'var(--a)';
    rd.innerHTML='<span class="rep" style="background:'+col+'20;color:'+col+'">'+esc(rec.rep)+'</span>';
  } else {
    rd.textContent=name?'No rep found for this customer':'Auto-filled from customer record';
  }
}

function editInvoice(id){
  var inv=DB.invoices.find(function(x){return x.id===id});
  if(!inv) return;
  var itemsHtml=(inv.items&&inv.items.length?inv.items:[{desc:'',qty:1,price:0}]).map(function(it,i){
    var opts=['50kg','14.5kg','12.5kg','6kg','3kg','BULK / Other'].map(function(o){
      return '<option '+(it.desc===o?'selected':'')+'>'+o+'</option>';
    }).join('');
    return '<div style="display:grid;grid-template-columns:1fr 70px 90px;gap:6px;align-items:center;background:#f9fafb;border:1px solid var(--b);border-radius:7px;padding:7px 9px;margin-bottom:6px">'
      +'<select id="ei-type-'+i+'" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:13px;font-family:inherit;outline:none"><option>'+esc(it.desc||'')+'</option>'+opts+'</select>'
      +'<input id="ei-qty-'+i+'" type="number" value="'+Number(it.qty||1)+'" min="1" style="border:1.5px solid var(--b);border-radius:6px;padding:5px;font-size:13px;text-align:center;font-family:inherit;outline:none" placeholder="Qty"/>'
      +'<input id="ei-price-'+i+'" type="number" value="'+Number(it.price||0)+'" min="0" style="border:1.5px solid var(--b);border-radius:6px;padding:5px;font-size:13px;text-align:right;font-family:inherit;outline:none" placeholder="Price"/>'
      +'</div>';
  }).join('');
  var statusOpts=['Unpaid','Partial','Paid','Overdue'].map(function(s){return'<option '+(inv.status===s?'selected':'')+'>'+s+'</option>'}).join('');
  omov('<div style="padding:22px;max-height:80vh;overflow-y:auto"><div style="font-weight:700;font-size:15px;margin-bottom:16px">✏️ Edit Invoice '+esc(inv.id)+'</div>'
    +'<div class="fld"><label>Customer</label><input id="ei-cu" value="'+esc(inv.customer||'')+'" list="ei-cu-list"/><datalist id="ei-cu-list">'+DB.customers.map(function(c){return'<option value="'+esc(c.name)+'">';}).join('')+'</datalist></div>'
    +'<div class="fld"><label>Status</label><select id="ei-st">'+statusOpts+'</select></div>'
    +'<div class="fld"><label>Due Date</label><input id="ei-dd" type="date" value="'+esc(inv.dueDate||'')+'"/></div>'
    +'<div class="fld"><label style="font-weight:700;color:var(--a)">Items</label>'+itemsHtml+'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveEditInvoice(\''+esc(id)+'\')">Save Changes</button>'
    +'</div></div>');
}

function saveEditInvoice(id){
  var inv=DB.invoices.find(function(x){return x.id===id});
  if(!inv) return;
  var c=document.getElementById('ei-cu').value.trim().toUpperCase();
  if(!c){toast('error','Customer required.');return}
  var items=[];
  var i=0;
  while(document.getElementById('ei-type-'+i)){
    var t=document.getElementById('ei-type-'+i).value;
    var q=Number(document.getElementById('ei-qty-'+i).value||0);
    var p=Number(document.getElementById('ei-price-'+i).value||0);
    if(q>0) items.push({desc:t,qty:q,price:p,subtotal:q*p});
    i++;
  }
  var total=items.reduce(function(s,x){return s+x.subtotal},0)||Number(inv.amount);
  var custRec=DB.customers.find(function(x){return x.name.trim().toUpperCase()===c});
  inv.customer=c;
  inv.status=document.getElementById('ei-st').value;
  inv.dueDate=document.getElementById('ei-dd').value;
  inv.items=items;
  inv.amount=total;
  inv.repName=custRec?custRec.rep:(inv.repName||'');
  cmov();
  toast('success','Invoice updated.');
  racct();
}

function printInvoice(id){
  var inv=DB.invoices.find(function(x){return x.id===id});
  if(!inv){toast('error','Invoice not found.');return}
  var itemRows=(inv.items&&inv.items.length)
    ?inv.items.map(function(it,i){
        var sub=Number(it.subtotal||0)||Number(it.qty||0)*Number(it.price||0);
        return '<tr>'
          +'<td style="padding:8px 12px;font-size:13px;border-bottom:1px solid #e5e7eb">'+(i+1)+'</td>'
          +'<td style="padding:8px 12px;font-size:13px;font-weight:600;border-bottom:1px solid #e5e7eb">'+esc(it.desc||it.type||'')+'</td>'
          +'<td style="padding:8px 12px;font-size:13px;text-align:center;border-bottom:1px solid #e5e7eb">'+Number(it.qty||0)+'</td>'
          +'<td style="padding:8px 12px;font-size:13px;text-align:right;border-bottom:1px solid #e5e7eb">GH\u20b5'+Number(it.price||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})+'</td>'
          +'<td style="padding:8px 12px;font-size:13px;text-align:right;font-weight:700;border-bottom:1px solid #e5e7eb">GH\u20b5'+sub.toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})+'</td>'
          +'</tr>';
      }).join('')
    :'<tr><td colspan="5" style="padding:12px;text-align:center;color:#6b7280">No itemised breakdown</td></tr>';
  var total=Number(inv.amount||0);
  var paid=Number(inv.amountPaid||0);
  var bal=Math.max(0,total-paid);
  var win=window.open('','_blank','width=620,height=820');
  win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Invoice '+esc(inv.id)+'</title>'
    +'<style>'
    +'*{box-sizing:border-box;margin:0;padding:0}'
    +'body{font-family:Arial,sans-serif;padding:32px;color:#111;font-size:13px}'
    +'.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px;padding-bottom:16px;border-bottom:3px solid #E8401C}'
    +'.logo-block .logo{font-size:28px;font-weight:900;color:#E8401C;letter-spacing:-1px;line-height:1}'
    +'.logo-block .tagline{font-size:10px;color:#6b7280;margin-top:3px;letter-spacing:.5px;text-transform:uppercase}'
    +'.logo-block .flame{font-size:22px;vertical-align:middle;margin-right:4px}'
    +'.inv-title{text-align:right}'
    +'.inv-title h1{font-size:26px;font-weight:900;color:#E8401C;letter-spacing:-1px}'
    +'.inv-title .inv-id{font-size:12px;color:#6b7280;margin-top:4px;font-family:monospace}'
    +'.meta{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:24px}'
    +'.meta-box{background:#f9fafb;border-radius:8px;padding:14px 16px}'
    +'.meta-box .label{font-size:10px;text-transform:uppercase;letter-spacing:.6px;color:#9ca3af;margin-bottom:8px;font-weight:700}'
    +'.meta-box .val{font-size:13px;font-weight:600;color:#111;margin-bottom:4px}'
    +'.meta-box .sub{font-size:11px;color:#6b7280}'
    +'table{width:100%;border-collapse:collapse;margin-bottom:16px}'
    +'thead{background:#E8401C;color:#fff}'
    +'th{padding:9px 12px;font-size:10px;text-transform:uppercase;letter-spacing:.6px;text-align:left;font-weight:700}'
    +'th:last-child,th:nth-child(4),th:nth-child(3){text-align:right}'
    +'.totals{margin-left:auto;width:260px;border:1.5px solid #e5e7eb;border-radius:8px;overflow:hidden}'
    +'.totals .row{display:flex;justify-content:space-between;padding:8px 14px;border-bottom:1px solid #e5e7eb;font-size:13px}'
    +'.totals .row.total{background:#E8401C;color:#fff;font-weight:700;font-size:15px;border:none}'
    +'.totals .row.paid{background:#f0fdf4;color:#16a34a;font-weight:600}'
    +'.totals .row.bal{background:#fff7ed;color:#c2410c;font-weight:700;font-size:14px}'
    +'.status-chip{display:inline-block;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;'
    +(inv.status==='Paid'?'background:#dcfce7;color:#16a34a':inv.status==='Partial'?'background:#fef9c3;color:#92400e':'background:#fee2e2;color:#dc2626')+'}'
    +'.footer{margin-top:40px;padding-top:16px;border-top:1px solid #e5e7eb;display:grid;grid-template-columns:1fr 1fr;gap:40px;font-size:11px;color:#6b7280}'
    +'.sig-line{border-top:1px solid #374151;padding-top:4px;margin-top:32px}'
    +'@media print{button{display:none}}'
    +'</style></head><body>'
    +'<div class="header">'
    +'<div class="logo-block">'
    +'<div style="display:flex;align-items:center;gap:12px">'
    +'<div style="background:#E8401C;border-radius:12px;padding:6px 14px;display:inline-flex;align-items:center;flex-shrink:0">'
    +'<img src="https://i0.wp.com/henosenergy.com/wp/wp-content/uploads/2023/10/Henos-Logo-White1.png?fit=1000%2C416&ssl=1" alt="Henos Energy" style="height:44px;display:block"/>'
    +'</div>'
    +'</div>'
    +'<div style="font-size:11px;color:#6b7280;margin-top:10px">Tel: +233 XXX XXX XXXX &nbsp;|&nbsp; Email: info@henosenergy.com</div>'
    +'</div>'
    +'<div class="inv-title">'
    +'<h1>INVOICE</h1>'
    +'<div class="inv-id">'+esc(inv.id)+'</div>'
    +'<div style="margin-top:8px"><span class="status-chip">'+esc(inv.status||'Unpaid')+'</span></div>'
    +'</div>'
    +'</div>'
    +'<div class="meta">'
    +'<div class="meta-box"><div class="label">Bill To</div><div class="val">'+esc(inv.customer||'—')+'</div>'+(inv.repName?'<div class="sub">Account Rep: '+esc(inv.repName)+'</div>':'')+'</div>'
    +'<div class="meta-box"><div class="label">Invoice Details</div>'
    +'<div class="val" style="font-size:11px">Date: '+esc(inv.date||'—')+'</div>'
    +'<div class="sub">Due: '+esc(inv.dueDate||'—')+'</div>'
    +'<div class="sub">Source: '+esc(inv.source||'Manual')+'</div>'
    +'</div>'
    +'</div>'
    +'<table><thead><tr><th>#</th><th>Description</th><th style="text-align:right">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Subtotal</th></tr></thead><tbody>'+itemRows+'</tbody></table>'
    +'<div class="totals">'
    +'<div class="row total"><span>Invoice Total</span><span>GH\u20b5'+total.toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})+'</span></div>'
    +(paid>0?'<div class="row paid"><span>Amount Paid</span><span>GH\u20b5'+paid.toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})+'</span></div>':'')
    +(bal>0?'<div class="row bal"><span>Balance Due</span><span>GH\u20b5'+bal.toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2})+'</span></div>':'<div class="row" style="background:#dcfce7;color:#16a34a;font-weight:700"><span>Balance Due</span><span>GH\u20b5 0.00 ✓</span></div>')
    +'</div>'
    +'<div class="footer">'
    +'<div><div class="sig-line">Customer Signature &amp; Date</div></div>'
    +'<div><div class="sig-line">Authorised By &amp; Date</div></div>'
    +'</div>'
    +'<div style="margin-top:24px;text-align:center">'
    +'<button onclick="window.print()" style="background:#E8401C;color:#fff;border:none;border-radius:7px;padding:10px 28px;font-size:14px;font-weight:700;cursor:pointer">\U0001f5a8\ufe0f Print Invoice</button>'
    +'<p style="margin-top:12px;font-size:10px;color:#9ca3af">Thank you for your business. Please retain this invoice for your records.</p>'
    +'</div>'
    +'</body></html>');
  win.document.close();
}

function editDelivery(id){
  var del=DB.deliveries.find(function(x){return x.id===id});
  if(!del) return;
  var statusOpts=['Scheduled','Loaded','En Route','Delivered','Failed'].map(function(s){return'<option '+(del.status===s?'selected':'')+'>'+s+'</option>'}).join('');
  var DTYPES=['50kg','14.5kg','12.5kg','13kg','6kg','3kg','BULK / Other'];
  var itemsHtml=(del.items&&del.items.length?del.items:[{type:'50kg',qty:1}]).map(function(it,i){
    var opts=DTYPES.map(function(o){return'<option '+(it.type===o?'selected':'')+'>'+o+'</option>'}).join('');
    return '<div style="display:grid;grid-template-columns:1fr 80px;gap:6px;align-items:center;background:#f9fafb;border:1px solid var(--b);border-radius:7px;padding:7px 9px;margin-bottom:6px">'
      +'<select id="ed-type-'+i+'" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:13px;font-family:inherit;outline:none"><option>'+esc(it.type||'')+'</option>'+opts+'</select>'
      +'<input id="ed-qty-'+i+'" type="number" value="'+Number(it.qty||1)+'" min="1" style="border:1.5px solid var(--b);border-radius:6px;padding:5px;font-size:13px;text-align:center;font-family:inherit;outline:none" placeholder="Qty"/>'
      +'</div>';
  }).join('');
  omov('<div style="padding:22px;max-height:80vh;overflow-y:auto">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">✏️ Edit Delivery '+esc(del.id)+'</div>'
    +'<div class="fld"><label>Order Reference</label><input id="ed-r" value="'+esc(del.orderRef||'')+'"/></div>'
    +'<div class="fld"><label>Driver Name</label><input id="ed-d" value="'+esc(del.driver||'')+'"/></div>'
    +'<div class="fld"><label>Truck Plate</label><input id="ed-t" value="'+esc(del.truck||'')+'"/></div>'
    +'<div class="fld"><label>Destination</label><input id="ed-ds" value="'+esc(del.destination||'')+'"/></div>'
    +'<div class="fld"><label>ETA</label><input id="ed-e" type="date" value="'+esc(del.eta||'')+'"/></div>'
    +'<div class="fld"><label>Status</label><select id="ed-s">'+statusOpts+'</select></div>'
    +'<div class="fld"><label style="font-weight:700;color:var(--a)">Items / Load</label>'+itemsHtml+'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveEditDelivery(\''+esc(id)+'\')">Save Changes</button>'
    +'</div></div>');
}

function saveEditDelivery(id){
  var del=DB.deliveries.find(function(x){return x.id===id});
  if(!del) return;
  var d=document.getElementById('ed-ds').value.trim();
  if(!d){toast('error','Destination required.');return}
  var items=[];var i=0;
  while(document.getElementById('ed-type-'+i)){
    var t=document.getElementById('ed-type-'+i).value;
    var q=Number(document.getElementById('ed-qty-'+i).value||0);
    if(q>0) items.push({type:t,qty:q});
    i++;
  }
  del.orderRef=document.getElementById('ed-r').value;
  del.driver=document.getElementById('ed-d').value;
  del.truck=document.getElementById('ed-t').value;
  del.destination=d;
  del.eta=document.getElementById('ed-e').value;
  del.status=document.getElementById('ed-s').value;
  del.items=items;
  cmov();toast('success','Delivery updated.');rops();
}

function getInvItems(){
  var items=[];
  var wrap=document.getElementById('if-items');
  if(!wrap)return items;
  wrap.querySelectorAll('[id^="inv-qty-"]').forEach(function(el){
    var id=el.id.replace('inv-qty-','');
    var typeEl=document.getElementById('inv-type-'+id);
    var bulkEl=document.getElementById('inv-bulk-'+id);
    var qty=Number(el.value||0);
    var price=Number((document.getElementById('inv-price-'+id)||{}).value||0);
    var type=typeEl?typeEl.value:'';
    var desc=type==='BULK'&&bulkEl?bulkEl.value.trim()||'BULK':type;
    if(qty>0) items.push({desc:desc,qty:qty,price:price,subtotal:qty*price});
  });
  return items;
}
function sinv(){
  var c=document.getElementById('if-cu').value.trim().toUpperCase();
  if(!c){toast('error','Customer name required.');return}
  var items=getInvItems();
  if(!items.length){toast('error','Add at least one item.');return}
  var total=items.reduce(function(s,i){return s+i.subtotal},0);
  if(!total){toast('error','At least one item must have a price.');return}
  var custRec=DB.customers.find(function(x){return x.name.trim().toUpperCase()===c});var repN=custRec?custRec.rep:'';dbi('invoices',{id:uid('INV'),date:today(),source:'Manual',amountPaid:0,customer:c,amount:total,items:items,repName:repN,dueDate:document.getElementById('if-dd').value,status:document.getElementById('if-st').value});
  INV_ITEM_COUNT=0;
  cdrw();
}
function sexp(){var d=document.getElementById('ef-ds').value.trim(),a=document.getElementById('ef-am').value;if(!d||!a){toast('error','Description and Amount required.');return}dbi('expenses',{id:uid('EXP'),approved:false,date:document.getElementById('ef-dt').value||today(),description:d,amount:a,category:document.getElementById('ef-ct').value});cdrw()}

function rops(){
  var pend=DB.orders.filter(function(o){return o.status==='Awaiting Ops Review'});
  var act=DB.orders.filter(function(o){return['Processing','In Transit'].includes(o.status)});
  var sb2=function(s){return{OK:'success',Low:'warning',Critical:'danger',Out:'danger'}[s]||'neutral'};
  var db2=function(s){return{Scheduled:'neutral',Loaded:'warning','En Route':'info',Delivered:'success',Failed:'danger'}[s]||'neutral'};
  document.getElementById('pg-operations').innerHTML=
    '<div class="ph"><div class="ptl">Operations</div><div style="display:flex;gap:7px;flex-wrap:wrap">'+(OT==='stock'?'<button class="btn btnp btnmd" onclick="odrw(\'ostk\')">+ Stock</button>':'')+(OT==='deliveries'?'<button class="btn btnp btnmd" onclick="odrw(\'odel\')">+ Delivery</button>':'')+(OT==='suppliers'?'<button class="btn btnp btnmd" onclick="odrw(\'osup\')">+ Supplier</button>':'')+'</div></div>'
    +'<div class="krow"><div class="kc"><div class="kl">Pending Review</div><div class="kv" style="color:'+(pend.length?'var(--am)':'var(--m)')+'">'+( pend.length||'—')+'</div><div class="kn">From Commercial</div></div>'
    +'<div class="kc"><div class="kl">Active Orders</div><div class="kv" style="color:var(--bl)">'+(act.length||'—')+'</div><div class="kn">Processing / In Transit</div></div>'
    +'<div class="kc"><div class="kl">Stock Alerts</div><div class="kv" style="color:var(--r)">'+( DB.stock.filter(function(s){return['Critical','Low'].includes(s.status)}).length||'—')+'</div><div class="kn">Critical or Low</div></div>'
    +'<div class="kc"><div class="kl">Deliveries</div><div class="kv">'+(DB.deliveries.filter(function(d){return d.status!=='Delivered'}).length||'—')+'</div><div class="kn">Active</div></div></div>'
    +'<div class="pills"><button class="pill'+(OT==='review'?' on':'')+'" onclick="sot(\'review\')">'+(pend.length?'Review ('+pend.length+')':'Order Review')+'</button><button class="pill'+(OT==='deliver'?' on':'')+'" onclick="sot(\'deliver\')">'+(act.length?'Deliver ('+act.length+')':'Mark Delivered')+'</button><button class="pill'+(OT==='delivered-log'?' on':'')+'" onclick="sot(\'delivered-log\')">📋 Delivered Log</button><button class="pill'+(OT==='stock'?' on':'')+'" onclick="sot(\'stock\')">Stock</button><button class="pill'+(OT==='deliveries'?' on':'')+'" onclick="sot(\'deliveries\')">Deliveries</button><button class="pill'+(OT==='suppliers'?' on':'')+'" onclick="sot(\'suppliers\')">Suppliers</button><button class="pill'+(OT==='elh'?' on':'')+'" onclick="sot(\'elh\')">🏭 ELH Holding</button><button class="pill'+(OT==='kum'?' on':'')+'" onclick="sot(\'kum\')">🏭 Kumasi Holding</button><button class="pill'+(OT==='wcd'?' on':'')+'" onclick="sot(\'wcd\')">🏭 Winneba CDO</button></div>'
    +(OT==='review'?ropsr(pend):'')
    +(OT==='deliver'?ropsd(act):'')
    +(OT==='delivered-log'?ropsDeliveredLog():'')
    +(OT==='stock'?tbl(['SKU','Product','Qty','Reorder','Warehouse','Status',''],DB.stock.map(function(s){return['<span style="font-size:11px;color:var(--m)">'+esc(s.id)+'</span>',esc(s.product||'—'),'<span style="font-weight:600;color:'+(s.status==='Critical'?'var(--r)':s.status==='Low'?'var(--am)':'var(--t)')+'">'+( s.qty!=null?s.qty:'—')+'</span>',s.reorder!=null?s.reorder:'—',esc(s.warehouse||'—'),bx(s.status||'OK',sb2(s.status)),'<button class="btn btng btnsm" onclick="cdel(\'stock\',\''+esc(s.id)+'\')">Del</button>']})):'')
    +(OT==='deliveries'?tbl(['ID','Order Ref','Driver','Truck','Destination','ETA','Status',''],DB.deliveries.map(function(d){return['<span style="font-size:11px;color:var(--a)">'+esc(d.id)+'</span>',esc(d.orderRef||'—'),esc(d.driver||'—'),esc(d.truck||'—'),esc(d.destination||'—'),esc(d.eta||'—'),bx(d.status||'Scheduled',db2(d.status)),'<button class="btn btns btnsm" onclick="editDelivery(\''+esc(d.id)+'\')" style="margin-right:4px">✏️</button><button class="btn btns btnsm" onclick="printDelReceipt(DB.deliveries.find(function(x){return x.id===\''+esc(d.id)+'\'}))" style="margin-right:4px">🖨️</button><button class="btn btng btnsm" onclick="cdel(\'deliveries\',\''+esc(d.id)+'\')">Del</button>']})):'')
    +(OT==='suppliers'?tbl(['ID','Name','Product','Contact','Location','Status',''],DB.suppliers.map(function(s){return['<span style="font-size:11px;color:var(--m)">'+esc(s.id)+'</span>',esc(s.name||'—'),esc(s.product||'—'),esc(s.contact||'—'),esc(s.location||'—'),bx(s.status||'Active',s.status==='Active'?'success':'neutral'),'<button class="btn btng btnsm" onclick="cdel(\'suppliers\',\''+esc(s.id)+'\')">Del</button>']})):'')
    +(OT==='elh'?rHolding('elh'):'')
    +(OT==='kum'?rHolding('kum'):'')
    +(OT==='wcd'?rWinneba():'');
  iod();
  if(OT==='review'&&RO)srev(RO);
}
function sot(t){OT=t;rops()}

/* ══ HOLDING AREA INVENTORY ══ */
var CYLS=['50kg','14.5kg','6kg','13kg','20kg','20kg fibre','25kg fibre','3kg'];
var HOLDING={
  elh:[],  // array of daily records
  kum:[],
  wcd:[]   // Winneba CDO
};
var HOLDING_VIEW={elh:null,kum:null,wcd:null};

/* ══ EAZIGAS EXCHANGE POINT ══ */
var EAZIGAS_CYLS=['14.5kg','13kg','6kg'];
/* ── EXCHANGE POINTS ── */
var EXCHANGE_POINTS=[
  {id:'ep1',name:'North-Legon',     location:'North Legon, Greater Accra', records:[], viewDate:null},
  {id:'ep2',name:'Agbogba',         location:'Agbogba, Greater Accra',     records:[], viewDate:null},
  {id:'ep3',name:'Lakeside Com 8',  location:'Lakeside Community 8, Accra',records:[], viewDate:null},
  {id:'ep4',name:'Lakeside Shell',  location:'Lakeside Shell, Accra',      records:[], viewDate:null},
  {id:'ep5',name:'Night Market-UG', location:'Night Market, University of Ghana, Legon', records:[], viewDate:null},
  {id:'ep6',name:'Bush Canteen-UG', location:'Bush Canteen, University of Ghana, Legon', records:[], viewDate:null}
];
var curEP=null; // currently selected exchange point id
/* legacy single-point vars kept for compatibility */
var EAZIGAS_RECORDS=[];
var EAZIGAS_VIEW_DATE=null;

function rHolding(area){
  var label=area==='elh'?'ELH Holding Area':'Kumasi Holding Area';
  var records=HOLDING[area];
  var viewDate=HOLDING_VIEW[area]||null;
  // If no viewDate set, default to most recent saved date or null (show new entry)
  if(!viewDate && records.length) viewDate=records[0].date;
  HOLDING_VIEW[area]=viewDate;

  var thStyle='padding:7px 8px;border:1px solid #d0d0d0;font-size:10px;font-weight:700;text-align:center;white-space:nowrap;background:#f0f0f0;color:#444;text-transform:uppercase;letter-spacing:.4px';
  var tdStyle='padding:6px 7px;border:1px solid #ddd;font-size:12px;text-align:center;vertical-align:middle';
  var tdIn='padding:2px;border:1px solid #ddd;background:#fff';
  var inputStyle='width:52px;border:none;outline:none;font-size:12px;text-align:center;padding:4px 2px;font-family:inherit;background:transparent';

  var headerRow='<tr>'
    +'<th style="'+thStyle+';background:#E8401C;color:#fff;min-width:80px">Date</th>'
    +'<th style="'+thStyle+';background:#E8401C;color:#fff;min-width:90px">Cylinder Size</th>'
    +'<th colspan="2" style="'+thStyle+';background:#2563eb;color:#fff">Opening Stock</th>'
    +'<th colspan="2" style="'+thStyle+';background:#dc2626;color:#fff">Dispatched</th>'
    +'<th colspan="2" style="'+thStyle+';background:#16a34a;color:#fff">Received</th>'
    +'<th colspan="2" style="'+thStyle+';background:#7c3aed;color:#fff">Closing Stock</th>'
    +'</tr>'
    +'<tr>'
    +'<th style="'+thStyle+'"></th>'
    +'<th style="'+thStyle+'"></th>'
    +'<th style="'+thStyle+';background:#dbeafe;color:#1d4ed8">Filled</th>'
    +'<th style="'+thStyle+';background:#dbeafe;color:#1d4ed8">Empty</th>'
    +'<th style="'+thStyle+';background:#fee2e2;color:#991b1b">Filled</th>'
    +'<th style="'+thStyle+';background:#fee2e2;color:#991b1b">Empty</th>'
    +'<th style="'+thStyle+';background:#dcfce7;color:#166534">Filled</th>'
    +'<th style="'+thStyle+';background:#dcfce7;color:#166534">Empty</th>'
    +'<th style="'+thStyle+';background:#ede9fe;color:#5b21b6">Filled</th>'
    +'<th style="'+thStyle+';background:#ede9fe;color:#5b21b6">Empty</th>'
    +'</tr>';

  // Build date dropdown options from saved records
  var dateOpts=records.map(function(r){
    return '<option value="'+esc(r.date)+'"'+(r.date===viewDate?' selected':'')+'>'+esc(r.date)+'</option>';
  }).join('');

  // Show selected record rows
  var savedRows='';
  if(viewDate){
    var rec=records.find(function(r){return r.date===viewDate});
    if(rec){
      CYLS.forEach(function(cyl,ci){
        var r=rec.rows[ci]||{of:0,oe:0,df:0,de:0,rf:0,re:0};
        var cf=Math.max(0,Number(r.of||0)+Number(r.rf||0)-Number(r.df||0));
        var ce=Math.max(0,Number(r.oe||0)+Number(r.re||0)-Number(r.de||0));
        var rowStyle=ci%2===0?'background:#fafafa':'background:#fff';
        savedRows+='<tr style="'+rowStyle+'">'
          +(ci===0?'<td style="'+tdStyle+';font-weight:700;background:#fff7ed;color:#c2410c" rowspan="'+CYLS.length+'">'+esc(rec.date)+'</td>':'')
          +'<td style="'+tdStyle+';font-weight:600;text-align:left;padding-left:10px">'+esc(cyl)+'</td>'
          +'<td style="'+tdStyle+';color:#1d4ed8;font-weight:600">'+r.of+'</td>'
          +'<td style="'+tdStyle+';color:#1d4ed8;font-weight:600">'+r.oe+'</td>'
          +'<td style="'+tdStyle+';color:#991b1b;font-weight:600">'+r.df+'</td>'
          +'<td style="'+tdStyle+';color:#991b1b;font-weight:600">'+r.de+'</td>'
          +'<td style="'+tdStyle+';color:#166534;font-weight:600">'+r.rf+'</td>'
          +'<td style="'+tdStyle+';color:#166534;font-weight:600">'+r.re+'</td>'
          +'<td style="'+tdStyle+';color:#5b21b6;font-weight:700;background:#f5f3ff">'+cf+'</td>'
          +'<td style="'+tdStyle+';color:#5b21b6;font-weight:700;background:#f5f3ff">'+ce+'</td>'
          +'</tr>';
      });
    }
  }

  // New entry input rows
  var newRows='';
  CYLS.forEach(function(cyl,ci){
    var rowStyle=ci%2===0?'background:#fffbeb':'background:#fff';
    newRows+='<tr style="'+rowStyle+'">'
      +(ci===0?'<td style="'+tdStyle+';background:#fef9c3;font-weight:700;vertical-align:middle" rowspan="'+CYLS.length+'"><input id="ha-date-'+area+'" type="date" value="'+today()+'" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:12px;font-family:inherit;outline:none;width:110px"/></td>':'')
      +'<td style="'+tdStyle+';font-weight:700;text-align:left;padding-left:10px;background:#fef9c3">'+esc(cyl)+'</td>'
      +'<td style="'+tdIn+'"><input class="ha-in" id="ha-'+area+'-'+ci+'-of" type="number" min="0" placeholder="0" style="'+inputStyle+'"/></td>'
      +'<td style="'+tdIn+'"><input class="ha-in" id="ha-'+area+'-'+ci+'-oe" type="number" min="0" placeholder="0" style="'+inputStyle+'"/></td>'
      +'<td style="'+tdIn+'"><input class="ha-in" id="ha-'+area+'-'+ci+'-df" type="number" min="0" placeholder="0" style="'+inputStyle+'"/></td>'
      +'<td style="'+tdIn+'"><input class="ha-in" id="ha-'+area+'-'+ci+'-de" type="number" min="0" placeholder="0" style="'+inputStyle+'"/></td>'
      +'<td style="'+tdIn+'"><input class="ha-in" id="ha-'+area+'-'+ci+'-rf" type="number" min="0" placeholder="0" style="'+inputStyle+'"/></td>'
      +'<td style="'+tdIn+'"><input class="ha-in" id="ha-'+area+'-'+ci+'-re" type="number" min="0" placeholder="0" style="'+inputStyle+'"/></td>'
      +'<td style="'+tdStyle+';background:#ede9fe;font-size:11px;color:#7c3aed;font-weight:700" id="ha-'+area+'-'+ci+'-cf">—</td>'
      +'<td style="'+tdStyle+';background:#ede9fe;font-size:11px;color:#7c3aed;font-weight:700" id="ha-'+area+'-'+ci+'-ce">—</td>'
      +'</tr>';
  });

  // Saved records viewer panel
  var viewerPanel='';
  if(records.length){
    viewerPanel='<div class="panel" style="margin-bottom:12px">'
      +'<div class="phd"><span class="ptl2">📅 View Saved Entry</span>'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
      +'<select onchange="setHoldingView(\''+area+'\',this.value)" style="border:1.5px solid var(--b);border-radius:7px;padding:5px 10px;font-size:13px;font-family:inherit;outline:none;background:#fff">'
      +'<option value="">— Select a date —</option>'
      +dateOpts
      +'</select>'
      +(viewDate?'<button class="btn btnd btnsm" onclick="delHoldingEntry(\''+area+'\',\''+viewDate+'\')">🗑 Delete Entry</button>':'')
      +'<button class="btn btng btnsm" onclick="clearHolding(\''+area+'\')">Clear All</button>'
      +'</div></div>'
      +(viewDate && savedRows
        ?'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding:0">'
          +'<table style="border-collapse:collapse;min-width:700px;width:100%">'
          +'<thead>'+headerRow+'</thead>'
          +'<tbody>'+savedRows+'</tbody>'
          +'</table></div>'
        :'<div style="padding:20px;text-align:center;color:var(--m);font-size:13px">Select a date above to view that entry.</div>')
      +'</div>';
  }

  return viewerPanel
    +'<div class="panel">'
    +'<div class="phd">'
    +'<span class="ptl2">🏭 '+label+' — New Entry</span>'
    +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    +'<span style="font-size:11px;color:var(--m)">Closing = Opening + Received − Dispatched</span>'
    +'<button class="btn btnp btnsm" onclick="saveHolding(\''+area+'\')">💾 Save Entry</button>'
    +'</div>'
    +'</div>'
    +'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding:0">'
    +'<table style="border-collapse:collapse;min-width:700px;width:100%">'
    +'<thead>'+headerRow+'</thead>'
    +'<tbody id="ha-body-'+area+'">'
    +'<tr><td colspan="10" style="padding:6px 10px;background:#fef9c3;font-size:11px;font-weight:700;color:#92400e;border:1px solid #fde68a">📝 Fill in values below and click Save Entry</td></tr>'
    +newRows
    +'</tbody>'
    +'</table>'
    +'</div>'
    +'</div>'
    +'<div style="margin-top:8px;padding:10px 14px;background:#EEF3FF;border-radius:8px;font-size:11px;color:var(--bl)">'
    +'💡 <strong>Tip:</strong> Closing stock auto-calculates. Tab between cells for fast entry. Save to log the entry — then view old entries from the date selector above.'
    +'</div>';
}

function setHoldingView(area,date){HOLDING_VIEW[area]=date;rops();}
function delHoldingEntry(area,date){
  HOLDING[area]=HOLDING[area].filter(function(r){return r.date!==date});
  HOLDING_VIEW[area]=HOLDING[area].length?HOLDING[area][0].date:null;
  toast('success','Entry for '+date+' deleted.');rops();
}


// Auto-calc closing stock as user types
document.addEventListener('input',function(e){
  if(!e.target.classList.contains('ha-in')) return;
  var id=e.target.id; // ha-{area}-{ci}-{field}
  var parts=id.split('-');
  if(parts.length<4) return;
  var area=parts[1],ci=parts[2];
  var get=function(f){var el=document.getElementById('ha-'+area+'-'+ci+'-'+f);return el?Number(el.value||0):0};
  var cf=get('of')+get('rf')-get('df');
  var ce=get('oe')+get('re')-get('de');
  var elcf=document.getElementById('ha-'+area+'-'+ci+'-cf');
  var elce=document.getElementById('ha-'+area+'-'+ci+'-ce');
  if(elcf) elcf.textContent=Math.max(0,cf);
  if(elce) elce.textContent=Math.max(0,ce);
});

function saveHolding(area){
  var dateEl=document.getElementById('ha-date-'+area);
  var date=dateEl?dateEl.value:today();
  if(!date){toast('error','Please select a date.');return}
  var rows=CYLS.map(function(cyl,ci){
    var get=function(f){var el=document.getElementById('ha-'+area+'-'+ci+'-'+f);return el?Number(el.value||0):0};
    return{cyl:cyl,of:get('of'),oe:get('oe'),df:get('df'),de:get('de'),rf:get('rf'),re:get('re')};
  });
  // Check if this date already exists — update it
  var existing=HOLDING[area].find(function(r){return r.date===date});
  if(existing){existing.rows=rows}else{HOLDING[area].unshift({date:date,rows:rows})}
  toast('success','Inventory entry saved for '+date+'.');
  rops();
}

function clearHolding(area){
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px">Clear Holding Area Log?</div><div style="font-size:12px;color:var(--m);margin-bottom:18px">This will delete all saved inventory entries for this holding area.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button><button class="btn btnd btnmd" onclick="doClearHolding(\''+area+'\')">Clear All</button></div></div>');
}
function doClearHolding(area){HOLDING[area]=[];cmov();toast('success','Holding area log cleared.');rops()}
function rWinneba(){
  var records=HOLDING.wcd;
  var viewDate=HOLDING_VIEW.wcd||null;
  if(!viewDate && records.length) viewDate=records[0].date;
  HOLDING_VIEW.wcd=viewDate;

  var thS='padding:7px 8px;border:1px solid #d0d0d0;font-size:10px;font-weight:700;text-align:center;white-space:nowrap;background:#f0f0f0;color:#444;text-transform:uppercase;letter-spacing:.4px';
  var tdS='padding:6px 7px;border:1px solid #ddd;font-size:12px;text-align:center;vertical-align:middle';
  var tdIn='padding:2px;border:1px solid #ddd;background:#fff';
  var inS='width:52px;border:none;outline:none;font-size:12px;text-align:center;padding:4px 2px;font-family:inherit;background:transparent';
  var WCYLS=['14.5KG','13KG','6KG'];

  var headerRow='<tr>'
    +'<th rowspan="2" style="'+thS+';background:#1e3a5f;color:#fff;min-width:80px">Date</th>'
    +'<th rowspan="2" style="'+thS+';background:#1e3a5f;color:#fff;min-width:90px">Cylinder Size</th>'
    +'<th colspan="2" style="'+thS+';background:#2563eb;color:#fff">Opening Stock</th>'
    +'<th colspan="1" style="'+thS+';background:#dc2626;color:#fff">Total Sales</th>'
    +'<th colspan="2" style="'+thS+';background:#16a34a;color:#fff">Received</th>'
    +'<th colspan="1" style="'+thS+';background:#7c3aed;color:#fff">Dispatched</th>'
    +'<th colspan="2" style="'+thS+';background:#0369a1;color:#fff">Closing Stock</th>'
    +'</tr>'
    +'<tr>'
    +'<th style="'+thS+';background:#dbeafe;color:#1d4ed8">Filled Bottles</th>'
    +'<th style="'+thS+';background:#dbeafe;color:#1d4ed8">Empty Bottles</th>'
    +'<th style="'+thS+';background:#fee2e2;color:#991b1b">Filled</th>'
    +'<th style="'+thS+';background:#dcfce7;color:#166534">Filled</th>'
    +'<th style="'+thS+';background:#dcfce7;color:#166534">Empties</th>'
    +'<th style="'+thS+';background:#ede9fe;color:#5b21b6">Empty</th>'
    +'<th style="'+thS+';background:#e0f2fe;color:#0369a1">Filled</th>'
    +'<th style="'+thS+';background:#e0f2fe;color:#0369a1">Empty</th>'
    +'</tr>';

  var dateOpts=records.map(function(r){
    return '<option value="'+esc(r.date)+'"'+(r.date===viewDate?' selected':'')+'>'+esc(r.date)+'</option>';
  }).join('');

  var savedRows='';
  if(viewDate){
    var rec=records.find(function(r){return r.date===viewDate});
    if(rec){
      WCYLS.forEach(function(cyl,ci){
        var r=rec.rows[ci]||{of:0,oe:0,sf:0,rf:0,re:0,de:0};
        var cf=Math.max(0,Number(r.of||0)+Number(r.rf||0)-Number(r.sf||0));
        var ce=Math.max(0,Number(r.oe||0)+Number(r.re||0)-Number(r.de||0));
        var rowStyle=ci%2===0?'background:#fafafa':'background:#fff';
        savedRows+='<tr style="'+rowStyle+'">'
          +(ci===0?'<td style="'+tdS+';font-weight:700;background:#fff7ed;color:#1e3a5f" rowspan="'+WCYLS.length+'">'+esc(rec.date)+'</td>':'')
          +'<td style="'+tdS+';font-weight:600;text-align:left;padding-left:10px">'+esc(cyl)+'</td>'
          +'<td style="'+tdS+';color:#1d4ed8;font-weight:600">'+r.of+'</td>'
          +'<td style="'+tdS+';color:#1d4ed8;font-weight:600">'+r.oe+'</td>'
          +'<td style="'+tdS+';color:#991b1b;font-weight:600">'+r.sf+'</td>'
          +'<td style="'+tdS+';color:#166534;font-weight:600">'+r.rf+'</td>'
          +'<td style="'+tdS+';color:#166534;font-weight:600">'+r.re+'</td>'
          +'<td style="'+tdS+';color:#5b21b6;font-weight:600">'+r.de+'</td>'
          +'<td style="'+tdS+';color:#0369a1;font-weight:700;background:#e0f2fe">'+cf+'</td>'
          +'<td style="'+tdS+';color:#0369a1;font-weight:700;background:#e0f2fe">'+ce+'</td>'
          +'</tr>';
      });
    }
  }

  var newRows='';
  WCYLS.forEach(function(cyl,ci){
    var rowStyle=ci%2===0?'background:#fffbeb':'background:#fff';
    newRows+='<tr style="'+rowStyle+'">'
      +(ci===0?'<td style="'+tdS+';background:#fef9c3;font-weight:700;vertical-align:middle" rowspan="'+WCYLS.length+'"><input id="wcd-date" type="date" value="'+today()+'" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:12px;font-family:inherit;outline:none;width:110px"/></td>':'')
      +'<td style="'+tdS+';font-weight:700;text-align:left;padding-left:10px;background:#fef9c3">'+esc(cyl)+'</td>'
      +'<td style="'+tdIn+'"><input class="wcd-in" id="wcd-'+ci+'-of" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcWcd('+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="wcd-in" id="wcd-'+ci+'-oe" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcWcd('+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="wcd-in" id="wcd-'+ci+'-sf" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcWcd('+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="wcd-in" id="wcd-'+ci+'-rf" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcWcd('+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="wcd-in" id="wcd-'+ci+'-re" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcWcd('+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="wcd-in" id="wcd-'+ci+'-de" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcWcd('+ci+')"/></td>'
      +'<td style="'+tdS+';background:#e0f2fe;font-size:11px;color:#0369a1;font-weight:700" id="wcd-'+ci+'-cf">—</td>'
      +'<td style="'+tdS+';background:#e0f2fe;font-size:11px;color:#0369a1;font-weight:700" id="wcd-'+ci+'-ce">—</td>'
      +'</tr>';
  });

  var viewerPanel='';
  if(records.length){
    viewerPanel='<div class="panel" style="margin-bottom:12px">'
      +'<div class="phd"><span class="ptl2">📅 View Saved Entry</span>'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
      +'<select onchange="setWcdView(this.value)" style="border:1.5px solid var(--b);border-radius:7px;padding:5px 10px;font-size:13px;font-family:inherit;outline:none;background:#fff">'
      +'<option value="">— Select a date —</option>'
      +dateOpts
      +'</select>'
      +(viewDate?'<button class="btn btnd btnsm" onclick="delWcdEntry(\''+viewDate+'\')">🗑 Delete Entry</button>':'')
      +'<button class="btn btng btnsm" onclick="clearWinneba()">Clear All</button>'
      +'</div></div>'
      +(viewDate && savedRows
        ?'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding:0">'
          +'<table style="border-collapse:collapse;min-width:750px;width:100%">'
          +'<thead>'+headerRow+'</thead>'
          +'<tbody>'+savedRows+'</tbody>'
          +'</table></div>'
        :'<div style="padding:20px;text-align:center;color:var(--m);font-size:13px">Select a date above to view that entry.</div>')
      +'</div>';
  }

  return viewerPanel
    +'<div class="panel">'
    +'<div class="phd">'
    +'<span class="ptl2">\U0001f3ed Winneba CDO — New Entry</span>'
    +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    +'<span style="font-size:11px;color:var(--m)">Closing = Opening + Received \u2212 Sales</span>'
    +'<button class="btn btnp btnsm" onclick="saveWinneba()">💾 Save Entry</button>'
    +'</div>'
    +'</div>'
    +'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding:0">'
    +'<table style="border-collapse:collapse;min-width:750px;width:100%">'
    +'<thead>'+headerRow+'</thead>'
    +'<tbody>'
    +'<tr><td colspan="10" style="padding:6px 10px;background:#fef9c3;font-size:11px;font-weight:700;color:#92400e;border:1px solid #fde68a">\U0001f4dd Fill in values and click Save Entry</td></tr>'
    +newRows
    +'</tbody>'
    +'</table>'
    +'</div>'
    +'</div>'
    +'<div style="margin-top:8px;padding:10px 14px;background:#EEF3FF;border-radius:8px;font-size:11px;color:var(--bl)">'
    +'\U0001f4a1 <strong>Tip:</strong> Closing auto-calculates. Use the date selector above to view past entries.'
    +'</div>';
}
function setWcdView(date){HOLDING_VIEW.wcd=date;rops();}
function delWcdEntry(date){
  HOLDING.wcd=HOLDING.wcd.filter(function(r){return r.date!==date});
  HOLDING_VIEW.wcd=HOLDING.wcd.length?HOLDING.wcd[0].date:null;
  toast('success','Entry for '+date+' deleted.');rops();
}


function calcWcd(ci){
  var of=Number((document.getElementById('wcd-'+ci+'-of')||{}).value||0);
  var oe=Number((document.getElementById('wcd-'+ci+'-oe')||{}).value||0);
  var sf=Number((document.getElementById('wcd-'+ci+'-sf')||{}).value||0);
  var rf=Number((document.getElementById('wcd-'+ci+'-rf')||{}).value||0);
  var re=Number((document.getElementById('wcd-'+ci+'-re')||{}).value||0);
  var de=Number((document.getElementById('wcd-'+ci+'-de')||{}).value||0);
  var cf=Math.max(0,of+rf-sf);
  var ce=Math.max(0,oe+re-de);
  var elcf=document.getElementById('wcd-'+ci+'-cf');
  var elce=document.getElementById('wcd-'+ci+'-ce');
  if(elcf) elcf.textContent=cf;
  if(elce) elce.textContent=ce;
}
function saveWinneba(){
  var dateEl=document.getElementById('wcd-date');
  var date=dateEl?dateEl.value:today();
  if(!date){toast('error','Please select a date.');return}
  var WCYLS=['14.5KG','13KG','6KG'];
  var rows=WCYLS.map(function(cyl,ci){
    var g=function(f){var el=document.getElementById('wcd-'+ci+'-'+f);return el?Number(el.value||0):0};
    return{cyl:cyl,of:g('of'),oe:g('oe'),sf:g('sf'),rf:g('rf'),re:g('re'),de:g('de')};
  });
  var existing=HOLDING.wcd.find(function(r){return r.date===date});
  if(existing){existing.rows=rows}else{HOLDING.wcd.unshift({date:date,rows:rows})}
  toast('success','Winneba CDO entry saved for '+date+'.');
  rops();
}
function clearWinneba(){
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px">Clear Winneba CDO Log?</div><div style="font-size:12px;color:var(--m);margin-bottom:18px">This will delete all saved entries for Winneba CDO.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button><button class="btn btnd btnmd" onclick="doClrWcd()">Clear All</button></div></div>');
}
function doClrWcd(){HOLDING.wcd=[];cmov();toast('success','Winneba CDO log cleared.');rops()}
function ropsr(pend){
  var ph=pend.length?'<div class="panel"><div class="phd"><span class="ptl2">Order Review Queue — '+pend.length+' pending</span></div><div class="pb np">'+tbl(['Order ID','Customer','Product','Qty','Value','Placed By','Action'],pend.map(function(o){var ot=o.qty&&o.unitPrice?o.qty*o.unitPrice:0,out=owed(o.customer);return['<span style="font-size:11px;color:var(--a)">'+esc(o.id)+'</span>',esc(o.customer||'—')+(out?'<span style="background:var(--rs,#FEF2F2);color:var(--r);font-size:10px;font-weight:700;border-radius:4px;padding:0 5px;margin-left:3px">OWES '+money(out)+'</span>':''),esc(o.product||'—'),esc(o.qty||'—'),ot?money(ot):'—',rb(o.placedBy),'<button class="btn btnp btnsm" onclick="orv(\''+esc(o.id)+'\')">Review →</button>']}))+'</div></div>'
    :'<div class="panel"><div class="pb"><div class="emp"><div class="eic">✅</div><div class="eti">No orders pending review</div><div class="esb">Orders from Commercial appear here.</div></div></div></div>';
  var dh='<div class="panel"><div class="phd"><span class="ptl2">Processed Orders</span></div><div class="pb np">'+tbl(['Order ID','Customer','Product','Total','Placed By','Status','Date'],DB.orders.filter(function(o){return o.status!=='Awaiting Ops Review'}).map(function(o){return['<span style="font-size:11px;color:var(--a)">'+esc(o.id)+'</span>',esc(o.customer||'—'),esc(o.product||'—'),o.qty&&o.unitPrice?money(o.qty*o.unitPrice):'—',rb(o.placedBy),bx(o.status,obv(o.status)),esc(o.deliveredAt||o.approvedAt||o.cancelledAt||o.date||'—')]}))+'</div></div>';
  return ph+dh;
}
function ropsd(act){
  if(!act.length)return '<div class="panel"><div class="pb"><div class="emp"><div class="eic">📦</div><div class="eti">No active orders to deliver</div><div class="esb">Approved/Processing orders appear here.</div></div></div></div>';
  return '<div class="panel"><div class="phd"><span class="ptl2">Mark Orders as Delivered</span><span style="font-size:11px;color:var(--m)">Auto-creates invoice in Accounts</span></div><div class="pb np">'+tbl(['Order ID','Customer','Product','Qty','Value','Placed By','Status','Action'],act.map(function(o){var ot=o.qty&&o.unitPrice?o.qty*o.unitPrice:0;return['<span style="font-size:11px;color:var(--a)">'+esc(o.id)+'</span>',esc(o.customer||'—'),esc(o.product||'—'),esc(o.qty||'—'),ot?money(ot):'—',rb(o.placedBy),bx(o.status,obv(o.status)),'<button class="btn btns btnsm" onclick="mdd(\''+esc(o.id)+'\')">✓ Delivered</button>']}))+'</div></div>'
}
function ropsDeliveredLog(){
  // Get all unique dates from delivered log
  var allDates=[];
  DELIVERED_LOG.forEach(function(e){if(allDates.indexOf(e.deliveredAt)<0)allDates.push(e.deliveredAt)});
  allDates.sort(function(a,b){return b.localeCompare(a)});
  // Filter
  var filtered=DEL_FILTER_DATE?DELIVERED_LOG.filter(function(e){return e.deliveredAt===DEL_FILTER_DATE}):DELIVERED_LOG;
  // Totals
  var totalVal=filtered.reduce(function(s,e){return s+Number(e.value||0)},0);
  var dateOptions=allDates.map(function(d){return'<option value="'+d+'"'+(DEL_FILTER_DATE===d?' selected':'')+'>'+d+'</option>'}).join('');

  var html='<div class="panel">'
    +'<div class="phd" style="flex-wrap:wrap;gap:10px">'
    +'<span class="ptl2">📋 Delivered Orders Log</span>'
    +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    +'<div style="display:flex;align-items:center;gap:6px">'
    +'<label style="font-size:11px;color:var(--m);font-weight:600">Filter by date:</label>'
    +'<select onchange="DEL_FILTER_DATE=this.value;rops()" style="border:1.5px solid var(--b);border-radius:7px;padding:5px 10px;font-size:13px;font-family:inherit;outline:none;background:#fff">'
    +'<option value="">— All dates —</option>'+dateOptions
    +'</select>'
    +(DEL_FILTER_DATE?'<button class="btn btng btnsm" onclick="DEL_FILTER_DATE=\'\';rops()">✕ Clear</button>':'')
    +'</div>'
    +(DEL_FILTER_DATE?'<div style="background:#dbeafe;border-radius:7px;padding:5px 12px;font-size:12px;font-weight:700;color:#1d4ed8">📅 '+DEL_FILTER_DATE+' — '+filtered.length+' order'+(filtered.length!==1?'s':'')+(totalVal?' · '+money(totalVal):'')+'</div>':'')
    +'</div></div>';

  if(!DELIVERED_LOG.length){
    html+='<div class="pb"><div class="emp"><div class="eic">📦</div><div class="eti">No delivered orders yet</div><div class="esb">Orders marked as Delivered will appear here for reference.</div></div></div>';
  } else if(!filtered.length){
    html+='<div class="pb"><div class="emp"><div class="eic">🔍</div><div class="eti">No orders on this date</div><div class="esb">Try a different date or clear the filter.</div></div></div>';
  } else {
    html+='<div class="pb np"><div class="tw"><table><thead><tr>'
      +'<th>Order ID</th><th>Customer</th><th>Product</th><th>Qty</th><th>Value</th><th>Placed By</th><th>Invoice</th><th>Date Delivered</th>'
      +'</tr></thead><tbody>'
      +filtered.map(function(e){
        return '<tr>'
          +'<td><span style="font-size:11px;color:var(--a);font-weight:600">'+esc(e.orderId)+'</span></td>'
          +'<td style="font-weight:600">'+esc(e.customer)+'</td>'
          +'<td>'+esc(e.product||'—')+'</td>'
          +'<td style="text-align:center">'+esc(e.qty||'—')+'</td>'
          +'<td style="font-weight:700;color:var(--g)">'+(e.value?money(e.value):'—')+'</td>'
          +'<td>'+rb(e.placedBy)+'</td>'
          +'<td><span style="font-size:11px;color:var(--bl);font-family:monospace">'+esc(e.invoiceId||'—')+'</span></td>'
          +'<td><span style="background:#dcfce7;color:#16a34a;font-size:11px;font-weight:700;border-radius:5px;padding:2px 8px">✅ '+esc(e.deliveredAt)+'</span></td>'
          +'</tr>';
      }).join('')
      +'</tbody></table></div>'
      // Summary footer
      +(filtered.length?'<div style="padding:10px 14px;border-top:1.5px solid var(--b);display:flex;gap:20px;flex-wrap:wrap">'
        +'<span style="font-size:12px;color:var(--m)">Total Orders: <strong style="color:#0D0F14">'+filtered.length+'</strong></span>'
        +(totalVal?'<span style="font-size:12px;color:var(--m)">Total Value: <strong style="color:var(--g)">'+money(totalVal)+'</strong></span>':'')
        +'</div>':'')
      +'</div>';
  }
  html+='</div>';
  return html;
}
function orv(id){RO=DB.orders.find(function(o){return o.id===id});srev(RO)}
function srev(o){
  if(!document.getElementById('drw-orev')){var d=document.createElement('div');d.className='drw';d.id='drw-orev';document.body.appendChild(d)}
  var out=owed(o.customer),ot=o.qty&&o.unitPrice?o.qty*o.unitPrice:0;
  var ibl=out>0&&out>=ot*2,irs=out>0&&!ibl;
  var cc=ibl?'var(--r)':irs?'var(--am)':'var(--g)';var cb2=ibl?'#FEF2F2':irs?'#FFFBEB':'#EDFAF4';
  var owrows='';
  if(out>0){var nm=o.customer.trim().toLowerCase(),ow=DB.invoices.filter(function(i){return i.customer&&i.customer.trim().toLowerCase()===nm&&i.status!=='Paid'});if(ow.length)owrows='<div style="margin-top:12px"><div style="font-size:10px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:.7px;margin-bottom:7px">Unpaid Invoices (Accounts)</div>'+ow.map(function(i){return'<div style="background:#FEF2F2;border:1px solid rgba(229,62,62,.13);border-radius:7px;padding:9px 11px;display:flex;justify-content:space-between;align-items:center;margin-bottom:5px"><div><div style="font-size:11px;color:var(--r)">'+esc(i.id)+'</div><div style="font-size:11px;color:var(--t);margin-top:2px">Due: '+esc(i.dueDate||'—')+'</div></div><div style="text-align:right"><div style="font-size:14px;font-weight:700;color:var(--r)">'+money(i.amount)+'</div>'+bx(i.status,'danger')+'</div></div>'}).join('')+'</div>'}
  document.getElementById('drw-orev').innerHTML=
    '<div class="dh"><span class="dt">Review — '+esc(o.id)+'</span><button class="dc" onclick="cdrw();RO=null;">×</button></div>'
    +'<div class="db">'
    +'<div class="cbar" style="background:'+cb2+';border-color:'+cc+'"><div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:'+cc+'">'+( out===0?'🟢 Clear — No Outstanding Balance':ibl?'🔴 High Credit Risk':'🟡 Caution — Balance Exists')+'</div><div class="cgd"><div><div class="csl">Outstanding</div><div class="cam2" style="color:'+(out?'var(--r)':'var(--g)')+'">'+money(out)+'</div></div><div><div class="csl">Order Value</div><div class="cam2" style="color:var(--t)">'+( ot?money(ot):'—')+'</div></div></div>'+(out?'<div style="margin-top:8px;font-size:12px;color:'+cc+'">'+( ibl?'⚠️ Customer owes '+money(out)+'. Significant risk.':'ℹ️ Outstanding balance of '+money(out)+'.')+'</div>':'')+'</div>'
    +'<div style="background:var(--bg);border-radius:8px;padding:12px 14px"><div style="font-size:10px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:.7px;margin-bottom:8px">Order Details</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">'+[['Order',o.id],['Customer',o.customer],['Product',o.product],['Qty',o.qty],['Unit Price',o.unitPrice?money(o.unitPrice):'—'],['Total',ot?money(ot):'—'],['Placed By',o.placedBy||'—'],['Del. Date',o.date||'—']].map(function(x){return'<div><div style="font-size:10px;color:var(--m);text-transform:uppercase;letter-spacing:.5px">'+x[0]+'</div><div style="font-size:12px;font-weight:600;color:var(--t);margin-top:2px">'+esc(String(x[1]||'—'))+'</div></div>'}).join('')+'</div></div>'
    +(o.notes?'<div style="background:#EEF3FF;border:1.5px solid rgba(0,87,255,.13);border-radius:7px;padding:10px 12px"><div style="font-size:10px;color:var(--bl);font-weight:700;text-transform:uppercase;letter-spacing:.7px;margin-bottom:3px">Notes from Commercial</div><div style="font-size:12px;color:var(--t)">'+esc(o.notes)+'</div></div>':'')
    +owrows
    +'</div>'
    +'<div class="df"><button class="btn btns btnfw" onclick="appr(\''+esc(o.id)+'\')">✓ Approve — Notify Commercial</button><div style="border-top:1px solid var(--b);padding-top:10px"><div style="font-size:10px;color:var(--m);margin-bottom:5px;text-transform:uppercase;letter-spacing:.5px">Rejection reason</div><input id="rr" style="width:100%;border:1.5px solid var(--b);border-radius:7px;padding:8px 11px;font-size:13px;font-family:inherit;color:var(--t);background:var(--w);outline:none;margin-bottom:7px" placeholder="e.g. Customer has unpaid balance…"/><button class="btn btnd btnfw" onclick="rejr(\''+esc(o.id)+'\')">✕ Reject & Notify Commercial</button></div></div>';
  odrw('orev');
}
function appr(id){
  dbu('orders',id,{status:'Processing',approvedAt:today()});
  var o=DB.orders.find(function(x){return x.id===id});
  DB.cnotifs.unshift({id:uid('N'),type:'approved',read:false,time:ts(),title:'Order '+id+' Approved ✅',message:'Your order for "'+(o?o.product:'')+(o?'" for '+o.customer:'')+ ' is now Processing.'});
  cdrw();RO=null;toast('success','Order approved. Commercial notified.');ra();
}
function rejr(id){
  var reason=document.getElementById('rr').value||'Cancelled by Operations';
  dbu('orders',id,{status:'Cancelled',cancelReason:reason,cancelledAt:today()});
  var o=DB.orders.find(function(x){return x.id===id});
  DB.cnotifs.unshift({id:uid('N'),type:'rejected',read:false,time:ts(),title:'Order '+id+' Rejected ❌',message:'Your order'+(o?' for "'+o.product+'" for '+o.customer:'')+ ' was rejected. Reason: '+reason});
  cdrw();RO=null;toast('success','Order rejected. Commercial notified.');ra();
}
function mdd(id){
  var o=DB.orders.find(function(x){return x.id===id});if(!o)return;
  var ot=o.qty&&o.unitPrice?o.qty*o.unitPrice:0;
  var due=new Date(Date.now()+14*86400000).toISOString().slice(0,10);
  var repShort=(o.placedBy||'OPS').toUpperCase().replace(/\s+/g,'').slice(0,8);
  var inv='INV-'+repShort+'-'+Date.now().toString().slice(-6);
  var prevOwed=owed(o.customer);
  var delivDate=today();
  dbu('orders',id,{status:'Delivered',deliveredAt:delivDate});
  DB.invoices.unshift({id:inv,customer:o.customer,amount:ot,amountPaid:0,dueDate:due,status:'Unpaid',date:delivDate,source:'Auto (Delivery)',orderId:id,repName:o.placedBy||''});
  DELIVERED_LOG.unshift({orderId:o.id,customer:o.customer,product:o.product,qty:o.qty,value:ot,placedBy:o.placedBy||'—',deliveredAt:delivDate,invoiceId:inv});
  var owedMsg=prevOwed>0?' Previous balance: '+money(prevOwed)+'.':'';
  DB.anotifs.unshift({id:uid('N'),type:'invoice',read:false,time:ts(),title:'Auto Invoice — '+inv,message:'Order '+id+' for '+o.customer+' delivered. Invoice '+money(ot)+' created. Due: '+due+'.'+owedMsg});
  DB.cnotifs.unshift({id:uid('N'),type:'delivered',read:false,time:ts(),title:'Order '+id+' Delivered 📦',message:'"'+o.product+'" ('+o.qty+' units) to '+o.customer+' delivered. Invoice '+inv+' in Accounts.'});
  toast('success','Delivered! Invoice auto-created in Accounts.');ra();
}
function iod(){
  [{id:'ostk',t:'Add Stock Item',f:'<div class="fld"><label>Product Name</label><input id="sd-p" placeholder="e.g. 13kg LPG Cylinder"/></div><div class="fld"><label>Quantity on Hand</label><input id="sd-q" type="number" placeholder="0"/></div><div class="fld"><label>Reorder Level</label><input id="sd-r" type="number" placeholder="0"/></div><div class="fld"><label>Warehouse / Depot</label><input id="sd-w" placeholder="e.g. Accra Depot"/></div>',s:'sstk()'},
   {id:'odel',t:'New Delivery',f:'<div class="fld"><label>Order Reference</label><input id="dd-r" placeholder="e.g. SO-1001"/></div><div class="fld"><label>Driver Name</label><input id="dd-d" placeholder="Full name"/></div><div class="fld"><label>Truck Plate</label><input id="dd-t" placeholder="e.g. GW-421-24"/></div><div class="fld"><label>Destination</label><input id="dd-ds" placeholder="Delivery address"/></div><div class="fld"><label>ETA</label><input id="dd-e" type="date"/></div><div class="fld"><label>Status</label><select id="dd-s"><option>Scheduled</option><option>Loaded</option><option>En Route</option><option>Delivered</option><option>Failed</option></select></div><div class="fld"><label style="font-weight:700;color:var(--a)">Items / Load</label><div id="del-items" style="display:flex;flex-direction:column;gap:7px"></div><button type="button" class="btn btng btnsm" style="margin-top:5px" onclick="addDelItem()">+ Add Item</button></div>',s:'sdel2()'},
   {id:'osup',t:'Add Supplier',f:'<div class="fld"><label>Supplier Name</label><input id="sp-n" placeholder="Company name"/></div><div class="fld"><label>Product/Service</label><input id="sp-p" placeholder="e.g. Bulk LPG"/></div><div class="fld"><label>Contact & Phone</label><input id="sp-c" placeholder="Name · number"/></div><div class="fld"><label>Location</label><input id="sp-l" placeholder="City / Region"/></div><div class="fld"><label>Status</label><select id="sp-s"><option>Active</option><option>Inactive</option><option>Blacklisted</option></select></div>',s:'ssup()'}
  ].forEach(function(c){if(!document.getElementById('drw-'+c.id)){var d=document.createElement('div');d.className='drw';d.id='drw-'+c.id;d.innerHTML='<div class="dh"><span class="dt">'+c.t+'</span><button class="dc" onclick="cdrw()">×</button></div><div class="db">'+c.f+'</div><div class="df"><button class="btn btnp btnfw" onclick="'+c.s+'">Save</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d)}})
}
function sstk(){var p=document.getElementById('sd-p').value.trim();if(!p){toast('error','Product required.');return}var q=Number(document.getElementById('sd-q').value||0),r=Number(document.getElementById('sd-r').value||0);dbi('stock',{id:uid('STK'),status:q===0?'Out':q<=r*.5?'Critical':q<=r?'Low':'OK',product:p,qty:q,reorder:r,warehouse:document.getElementById('sd-w').value});cdrw()}
var DEL_ITEM_COUNT=0;
function addDelItem(){
  DEL_ITEM_COUNT++;
  var id=DEL_ITEM_COUNT;
  var wrap=document.getElementById('del-items');
  if(!wrap)return;
  var row=document.createElement('div');
  row.id='del-item-'+id;
  row.style.cssText='display:grid;grid-template-columns:1fr 80px;gap:6px;align-items:center;background:#f9fafb;border:1px solid var(--b);border-radius:7px;padding:7px 9px';
  row.innerHTML='<select id="del-type-'+id+'" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:13px;font-family:inherit;outline:none;background:#fff">'
    +'<option value="50kg">50kg Cylinder</option>'
    +'<option value="14.5kg">14.5kg Cylinder</option>'
    +'<option value="12.5kg">12.5kg Cylinder</option>'
    +'<option value="13kg">13kg Cylinder</option>'
    +'<option value="6kg">6kg Cylinder</option>'
    +'<option value="3kg">3kg Cylinder</option>'
    +'<option value="BULK">BULK / Other</option>'
    +'</select>'
    +'<div style="display:flex;flex-direction:column;gap:2px">'
    +'<label style="font-size:10px;color:var(--m)">Qty</label>'
    +'<input id="del-qty-'+id+'" type="number" min="1" value="1" style="border:1.5px solid var(--b);border-radius:6px;padding:4px 6px;font-size:13px;font-family:inherit;outline:none;text-align:center"/>'
    +'</div>';
  if(id>1){
    var rb=document.createElement('button');
    rb.type='button';rb.className='btn btnd btnsm';rb.textContent='×';
    rb.style.cssText='grid-column:span 2;justify-self:end;margin-top:2px';
    rb.onclick=function(){wrap.removeChild(row)};
    row.appendChild(rb);
  }
  wrap.appendChild(row);
}
function getDelItems(){
  var items=[];
  var wrap=document.getElementById('del-items');
  if(!wrap)return items;
  wrap.querySelectorAll('[id^="del-qty-"]').forEach(function(el){
    var id=el.id.replace('del-qty-','');
    var typeEl=document.getElementById('del-type-'+id);
    var qty=Number(el.value||0);
    var type=typeEl?typeEl.value:'';
    if(qty>0) items.push({type:type,qty:qty});
  });
  return items;
}
function sdel2(){
  var d=document.getElementById('dd-ds').value.trim();
  if(!d){toast('error','Destination required.');return}
  var items=getDelItems();
  var delId=uid('DEL');
  dbi('deliveries',{id:delId,date:today(),orderRef:document.getElementById('dd-r').value,driver:document.getElementById('dd-d').value,truck:document.getElementById('dd-t').value,destination:d,eta:document.getElementById('dd-e').value,status:document.getElementById('dd-s').value,items:items});
  DEL_ITEM_COUNT=0;
  cdrw();
  // Ask to print receipt
  setTimeout(function(){
    var rec=DB.deliveries.find(function(x){return x.id===delId});
    if(rec) printDelReceipt(rec);
  },200);
}
function printDelReceipt(del){
  var itemRows=(del.items&&del.items.length)
    ?del.items.map(function(it,i){
        return '<tr style="border-bottom:1px solid #e5e7eb">'
          +'<td style="padding:8px 12px;font-size:13px">'+(i+1)+'</td>'
          +'<td style="padding:8px 12px;font-size:13px;font-weight:600">'+esc(it.type)+'</td>'
          +'<td style="padding:8px 12px;font-size:13px;text-align:center;font-weight:700">'+it.qty+'</td>'
          +'</tr>';
      }).join('')
    :'<tr><td colspan="3" style="padding:12px;text-align:center;color:#6b7280;font-size:13px">No items recorded</td></tr>';
  var win=window.open('','_blank','width=480,height=680');
  win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>Delivery Receipt</title>'
    +'<style>body{font-family:Arial,sans-serif;margin:0;padding:20px;color:#111}'
    +'.logo{font-size:22px;font-weight:900;color:#E8401C;letter-spacing:-1px}'
    +'.sub{font-size:11px;color:#6b7280;margin-top:2px}'
    +'h2{font-size:15px;font-weight:700;margin:18px 0 4px;border-bottom:2px solid #E8401C;padding-bottom:4px}'
    +'.grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;font-size:12px;margin-bottom:16px}'
    +'.lbl{color:#6b7280;font-size:11px}'
    +'.val{font-weight:600}'
    +'table{width:100%;border-collapse:collapse;margin-top:8px}'
    +'thead{background:#E8401C;color:#fff}'
    +'th{padding:8px 12px;font-size:11px;text-transform:uppercase;letter-spacing:.5px;text-align:left}'
    +'.sig{margin-top:40px;border-top:1px solid #d1d5db;padding-top:12px;font-size:11px;color:#6b7280}'
    +'@media print{button{display:none}}'
    +'</style></head><body>'
    +'<div style="background:#E8401C;border-radius:10px;padding:5px 14px;display:inline-flex;align-items:center">'
    +'<img src="https://i0.wp.com/henosenergy.com/wp/wp-content/uploads/2023/10/Henos-Logo-White1.png?fit=1000%2C416&ssl=1" alt="Henos Energy" style="height:40px;display:block"/>'
    +'</div>'
    +'<div class="sub">Delivery Receipt / Waybill</div>'
    +'<div style="font-size:11px;color:#6b7280;margin-top:4px">Energizing Progress · Tel: +233 XXX XXX XXXX</div>'
    +'<hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0"/>'
    +'<h2>Delivery Details</h2>'
    +'<div class="grid">'
    +'<div><div class="lbl">Receipt No.</div><div class="val">'+esc(del.id)+'</div></div>'
    +'<div><div class="lbl">Date</div><div class="val">'+esc(del.date)+'</div></div>'
    +'<div><div class="lbl">Order Ref</div><div class="val">'+(del.orderRef||'—')+'</div></div>'
    +'<div><div class="lbl">ETA</div><div class="val">'+(del.eta||'—')+'</div></div>'
    +'<div><div class="lbl">Driver</div><div class="val">'+(del.driver||'—')+'</div></div>'
    +'<div><div class="lbl">Truck Plate</div><div class="val">'+(del.truck||'—')+'</div></div>'
    +'<div style="grid-column:span 2"><div class="lbl">Destination</div><div class="val">'+esc(del.destination||'—')+'</div></div>'
    +'<div><div class="lbl">Status</div><div class="val">'+esc(del.status||'—')+'</div></div>'
    +'</div>'
    +'<h2>Items Loaded</h2>'
    +'<table><thead><tr><th>#</th><th>Item</th><th>Qty</th></tr></thead><tbody>'+itemRows+'</tbody></table>'
    +'<div class="sig">'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:32px">'
    +'<div style="border-top:1px solid #374151;padding-top:4px">Driver Signature &amp; Date</div>'
    +'<div style="border-top:1px solid #374151;padding-top:4px">Authorised By &amp; Date</div>'
    +'</div>'
    +'</div>'
    +'<div style="margin-top:24px;text-align:center">'
    +'<button onclick="window.print()" style="background:#E8401C;color:#fff;border:none;border-radius:7px;padding:10px 28px;font-size:14px;font-weight:700;cursor:pointer">🖨️ Print Receipt</button>'
    +'</div>'
    +'</body></html>');
  win.document.close();
}
function ssup(){var n=document.getElementById('sp-n').value.trim();if(!n){toast('error','Name required.');return}dbi('suppliers',{id:uid('SUP'),status:document.getElementById('sp-s').value||'Active',name:n,product:document.getElementById('sp-p').value,contact:document.getElementById('sp-c').value,location:document.getElementById('sp-l').value});cdrw()}

function rmktg(){
  var tb=DB.campaigns.reduce(function(s,c){return s+Number(c.budget||0)},0);
  var ts3=DB.campaigns.reduce(function(s,c){return s+Number(c.spent||0)},0);
  var pv=DB.leads.reduce(function(s,l){return s+Number(l.value||0)},0);
  var cb=function(s){return{Active:'success',Draft:'neutral',Completed:'info',Paused:'warning',Cancelled:'danger'}[s]||'neutral'};
  var lb=function(s){return{New:'neutral',Contacted:'info',Qualified:'info',Proposal:'warning',Negotiation:'warning','Closed Won':'success','Closed Lost':'danger'}[s]||'neutral'};
  document.getElementById('pg-marketing').innerHTML=
    '<div class="ph"><div class="ptl">Branding &amp; Marketing</div><div style="display:flex;gap:7px;flex-wrap:wrap">'+(MT==='campaigns'?'<button class="btn btnp btnmd" onclick="odrw(\'mcamp\')">+ New Campaign</button>':'')+(MT==='leads'?'<button class="btn btnp btnmd" onclick="odrw(\'mlead\')">+ Add Lead</button>':'')+'</div></div>'
    +'<div class="krow"><div class="kc"><div class="kl">Total Budget</div><div class="kv" style="color:var(--a)">'+(tb?money(tb):'—')+'</div><div class="kn">All campaigns</div></div>'
    +'<div class="kc"><div class="kl">Amount Spent</div><div class="kv" style="color:var(--am)">'+(ts3?money(ts3):'—')+'</div><div class="kn">'+(tb?Math.round(ts3/tb*100)+'% utilised':'—')+'</div></div>'
    +'<div class="kc"><div class="kl">Leads</div><div class="kv" style="color:var(--g)">'+(DB.leads.length||'—')+'</div><div class="kn">In pipeline</div></div>'
    +'<div class="kc"><div class="kl">Pipeline Value</div><div class="kv" style="color:var(--a)">'+(pv?money(pv):'—')+'</div><div class="kn">Est. deal value</div></div></div>'
    +'<div class="pills"><button class="pill'+(MT==='campaigns'?' on':'')+'" onclick="smt(\'campaigns\')">Campaigns</button><button class="pill'+(MT==='leads'?' on':'')+'" onclick="smt(\'leads\')">Leads</button></div>'
    +(MT==='campaigns'?tbl(['ID','Campaign','Channel','Budget (GH₵)','Spent (GH₵)','Leads','Status',''],DB.campaigns.map(function(c){return['<span style="font-size:11px;color:var(--m)">'+esc(c.id)+'</span>',esc(c.name||'—'),esc(c.channel||'—'),c.budget?Number(c.budget).toLocaleString():'—',c.spent?Number(c.spent).toLocaleString():'—',c.leads!=null?c.leads:'—',bx(c.status||'Draft',cb(c.status)),'<button class="btn btng btnsm" onclick="cdel(\'campaigns\',\''+esc(c.id)+'\')">Del</button>']})):'')
    +(MT==='leads'?tbl(['ID','Company','Contact','Source','Est. Value (GH₵)','Stage','Date',''],DB.leads.map(function(l){return['<span style="font-size:11px;color:var(--m)">'+esc(l.id)+'</span>',esc(l.name||'—'),esc(l.contact||'—'),esc(l.source||'—'),l.value?Number(l.value).toLocaleString():'—',bx(l.stage||'New',lb(l.stage)),esc(l.date||'—'),'<button class="btn btng btnsm" onclick="cdel(\'leads\',\''+esc(l.id)+'\')">Del</button>']})):'');
  imd();
}
function smt(t){MT=t;rmktg()}
function imd(){
  if(!document.getElementById('drw-mcamp')){var d=document.createElement('div');d.className='drw';d.id='drw-mcamp';d.innerHTML='<div class="dh"><span class="dt">New Campaign</span><button class="dc" onclick="cdrw()">×</button></div><div class="db"><div class="fld"><label>Campaign Name</label><input id="mc-n" placeholder="e.g. Q2 Cylinder Drive"/></div><div class="fld"><label>Channel</label><select id="mc-c"><option value="">Select…</option>'+['Digital','Outdoor','Radio','TV','Direct Sales','Social Media','Event'].map(function(v){return'<option>'+v+'</option>'}).join('')+'</select></div><div class="fld"><label>Budget (GH₵)</label><input id="mc-b" type="number" placeholder="0.00"/></div><div class="fld"><label>Amount Spent (GH₵)</label><input id="mc-s" type="number" placeholder="0.00"/></div><div class="fld"><label>Leads Generated</label><input id="mc-l" type="number" placeholder="0"/></div><div class="fld"><label>Status</label><select id="mc-st"><option>Draft</option><option>Active</option><option>Paused</option><option>Completed</option><option>Cancelled</option></select></div><div class="fld"><label>Start Date</label><input id="mc-d" type="date"/></div></div><div class="df"><button class="btn btnp btnfw" onclick="scamp()">Save Campaign</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d)}
  if(!document.getElementById('drw-mlead')){var d2=document.createElement('div');d2.className='drw';d2.id='drw-mlead';d2.innerHTML='<div class="dh"><span class="dt">Add Lead</span><button class="dc" onclick="cdrw()">×</button></div><div class="db"><div class="fld"><label>Company / Name</label><input id="lf-n" placeholder="e.g. Eko Hotels Group"/></div><div class="fld"><label>Contact Person</label><input id="lf-c" placeholder="Name & phone"/></div><div class="fld"><label>Lead Source</label><select id="lf-s"><option value="">Select…</option>'+['Campaign','Referral','Direct','Cold Call','Website','Event'].map(function(v){return'<option>'+v+'</option>'}).join('')+'</select></div><div class="fld"><label>Estimated Value (GH₵)</label><input id="lf-v" type="number" placeholder="0.00"/></div><div class="fld"><label>Stage</label><select id="lf-st"><option>New</option><option>Contacted</option><option>Qualified</option><option>Proposal</option><option>Negotiation</option><option>Closed Won</option><option>Closed Lost</option></select></div></div><div class="df"><button class="btn btnp btnfw" onclick="slead()">Save Lead</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';document.body.appendChild(d2)}
}
function scamp(){var n=document.getElementById('mc-n').value.trim();if(!n){toast('error','Campaign name required.');return}dbi('campaigns',{id:uid('MKT'),startDate:today(),name:n,channel:document.getElementById('mc-c').value,budget:document.getElementById('mc-b').value||null,spent:document.getElementById('mc-s').value||null,leads:document.getElementById('mc-l').value||null,status:document.getElementById('mc-st').value});cdrw()}
function slead(){var n=document.getElementById('lf-n').value.trim();if(!n){toast('error','Name required.');return}dbi('leads',{id:uid('L'),date:today(),name:n,contact:document.getElementById('lf-c').value,source:document.getElementById('lf-s').value,value:document.getElementById('lf-v').value||null,stage:document.getElementById('lf-st').value||'New'});cdrw()}

function cdel(t,id){omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px">Confirm Delete</div><div style="font-size:12px;color:var(--m);margin-bottom:18px">This record will be permanently deleted.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button><button class="btn btnd btnmd" onclick="dodel(\''+esc(t)+'\',\''+esc(id)+'\')">Delete</button></div></div>')}
function dodel(t,id){cmov();dbd(t,id)}

/* ══════════════ ESG COMPLIANCE ══════════════ */
var ESG={
  cylRefill:0,bulkDeliveries:0,leakReports:0,safetyTraining:0,
  treesPlanted:0,wasteKg:0,communityEvents:0,
  ltiDays:0,femaleStaff:0,totalStaff:0,
  logs:[]
};

function resg(){
  var totalStaff=ESG.totalStaff||1;
  var femPct=ESG.totalStaff?Math.round(ESG.femaleStaff/ESG.totalStaff*100):0;
  var safeScore=Math.min(100,Math.round((ESG.safetyTraining/Math.max(totalStaff,1))*100));
  var envScore=Math.min(100,ESG.treesPlanted*5+Math.max(0,50-ESG.wasteKg));
  var socScore=Math.min(100,ESG.communityEvents*10+femPct);
  var overall=Math.round((safeScore+envScore+socScore)/3);
  var scoreColor=overall>=70?'var(--g)':overall>=40?'var(--am)':'var(--r)';

  document.getElementById('pg-esg').innerHTML=
    '<div class="ph"><div class="ptl">ESG Compliance</div><button class="btn btnp btnmd" onclick="odrw(\'esglog\')">+ Log Activity</button></div>'
    +'<div style="background:linear-gradient(135deg,#1A7A4A,#0f5c35);border-radius:12px;padding:20px 22px;margin-bottom:20px;color:#fff;display:flex;align-items:center;gap:18px;flex-wrap:wrap">'
    +'<div style="flex:1;min-width:120px"><div style="font-size:11px;opacity:.8;letter-spacing:.8px;text-transform:uppercase;margin-bottom:6px">Overall ESG Score</div><div style="font-size:42px;font-weight:700;line-height:1">'+overall+'<span style="font-size:18px;opacity:.7">%</span></div><div style="font-size:12px;opacity:.7;margin-top:4px">'+(overall>=70?'🟢 Good Standing':overall>=40?'🟡 Needs Improvement':'🔴 Action Required')+'</div></div>'
    +'<div style="display:flex;flex-direction:column;gap:10px;min-width:180px">'
    +[{l:'Environmental',v:envScore,c:'#4ade80'},{l:'Social',v:socScore,c:'#60a5fa'},{l:'Governance',v:safeScore,c:'#f59e0b'}].map(function(s){
      return '<div><div style="display:flex;justify-content:space-between;font-size:11px;opacity:.9;margin-bottom:4px"><span>'+s.l+'</span><span>'+s.v+'%</span></div><div style="background:rgba(255,255,255,.2);border-radius:4px;height:6px"><div style="background:'+s.c+';height:6px;border-radius:4px;width:'+s.v+'%"></div></div></div>';
    }).join('')
    +'</div></div>'
    +'<div class="krow">'
    +'<div class="kc"><div class="kl">🔥 Cylinders Refilled</div><div class="kv" style="color:var(--a)">'+ESG.cylRefill+'</div><div class="kn">Clean cooking units</div></div>'
    +'<div class="kc"><div class="kl">🌿 Trees Planted</div><div class="kv" style="color:var(--g)">'+ESG.treesPlanted+'</div><div class="kn">Carbon offset</div></div>'
    +'<div class="kc"><div class="kl">♻️ Waste Managed</div><div class="kv" style="color:var(--am)">'+ESG.wasteKg+' kg</div><div class="kn">Waste disposed safely</div></div>'
    +'<div class="kc"><div class="kl">🎓 Safety Trained</div><div class="kv" style="color:var(--bl)">'+ESG.safetyTraining+'</div><div class="kn">Staff trained</div></div>'
    +'<div class="kc"><div class="kl">👥 Community Events</div><div class="kv" style="color:var(--pu)">'+ESG.communityEvents+'</div><div class="kn">Outreach events</div></div>'
    +'<div class="kc"><div class="kl">👩 Female Staff</div><div class="kv" style="color:var(--g)">'+femPct+'%</div><div class="kn">'+ESG.femaleStaff+' of '+ESG.totalStaff+' staff</div></div>'
    +'</div>'
    +'<div class="panel"><div class="phd"><span class="ptl2">📋 ESG Activity Log</span></div><div class="pb np">'
    +(ESG.logs.length?tbl(['Date','Category','Activity','Value','Logged By'],ESG.logs.map(function(l){return[esc(l.date),bx(l.category,{Environmental:'success',Social:'info',Governance:'warning',Safety:'ops'}[l.category]||'neutral'),esc(l.activity),esc(l.value||'—'),esc(l.loggedBy||'—')]}))
    :'<div class="emp"><div class="eic">🌿</div><div class="eti">No ESG activities logged yet</div><div class="esb">Tap "+ Log Activity" to record your first ESG entry.</div></div>')
    +'</div></div>'
    +'<div style="background:#EDFAF4;border:1.5px solid rgba(26,158,107,.2);border-radius:10px;padding:14px 16px;font-size:12px;color:#1A7A4A">'
    +'<div style="font-weight:700;margin-bottom:6px">📌 Ghana EPA & Henos ESG Framework</div>'
    +'<div style="color:#2d6a4f;line-height:1.6">Henos Energy reports under Ghana\'s Environmental Protection Agency (EPA) guidelines and the LPG Cylinder Recirculation Model (CRM). Track your clean cooking impact, gender inclusion, safety training, and community engagement here.</div>'
    +'</div>';
  iesgdrw();
}

function iesgdrw(){
  if(!document.getElementById('drw-esglog')){
    var d=document.createElement('div');d.className='drw';d.id='drw-esglog';
    d.innerHTML='<div class="dh"><span class="dt">Log ESG Activity</span><button class="dc" onclick="cdrw()">×</button></div>'
      +'<div class="db">'
      +'<div class="fld"><label>Category</label><select id="eg-cat"><option value="">Select category…</option><option>Environmental</option><option>Social</option><option>Governance</option><option>Safety</option></select></div>'
      +'<div class="fld"><label>Activity</label><select id="eg-act"><option value="">Select activity…</option><option>Cylinders Refilled</option><option>Trees Planted</option><option>Waste Managed (kg)</option><option>Safety Training Conducted</option><option>Community Event Held</option><option>LTI-Free Days</option><option>Leak Reported & Fixed</option><option>Female Staff Count Updated</option><option>Total Staff Count Updated</option><option>Bulk Delivery (clean fuel)</option></select></div>'
      +'<div class="fld"><label>Value / Quantity</label><input id="eg-val" type="number" placeholder="e.g. 50"/></div>'
      +'<div class="fld"><label>Notes</label><input id="eg-nt" placeholder="Any additional notes…"/></div>'
      +'<div class="fld"><label>Logged By</label><select id="eg-by"><option value="">Select rep…</option>'+REPS.map(function(r){return'<option>'+r+'</option>'}).join('')+'</select></div>'
      +'<div class="fld"><label>Date</label><input id="eg-dt" type="date" value="'+today()+'"/></div>'
      +'</div>'
      +'<div class="df"><button class="btn btnp btnfw" onclick="sesg()">Save ESG Entry</button><button class="btn btng btnfw" onclick="cdrw()">Cancel</button></div>';
    document.body.appendChild(d);
  }
}

function sesg(){
  var cat=document.getElementById('eg-cat').value;
  var act=document.getElementById('eg-act').value;
  var val=Number(document.getElementById('eg-val').value||0);
  if(!cat||!act){toast('error','Category and Activity required.');return}
  // Update ESG counters
  if(act==='Cylinders Refilled') ESG.cylRefill+=val;
  else if(act==='Trees Planted') ESG.treesPlanted+=val;
  else if(act==='Waste Managed (kg)') ESG.wasteKg+=val;
  else if(act==='Safety Training Conducted') ESG.safetyTraining+=val;
  else if(act==='Community Event Held') ESG.communityEvents+=val;
  else if(act==='LTI-Free Days') ESG.ltiDays+=val;
  else if(act==='Leak Reported & Fixed') ESG.leakReports+=val;
  else if(act==='Female Staff Count Updated') ESG.femaleStaff=val;
  else if(act==='Total Staff Count Updated') ESG.totalStaff=val;
  else if(act==='Bulk Delivery (clean fuel)') ESG.bulkDeliveries+=val;
  ESG.logs.unshift({date:document.getElementById('eg-dt').value||today(),category:cat,activity:act,value:document.getElementById('eg-val').value,loggedBy:document.getElementById('eg-by').value,notes:document.getElementById('eg-nt').value});
  cdrw();toast('success','ESG entry saved.');resg();
}

/* ══════════════ SETTINGS ══════════════ */
var CFG={
  companyName:'Henos Energy Company Ltd.',
  currency:'GH₵',region:'Ghana',
  fiscalYear:'January – December',
  creditLimit:50000,
  lowStockAlert:true,autoInvoice:true,
  theme:'light'
};

function rsettings(){
  document.getElementById('pg-settings').innerHTML=
    '<div class="ph"><div class="ptl">Settings</div></div>'
    +'<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px">'

    // Company Settings
    +'<div class="panel"><div class="phd"><span class="ptl2">🏢 Company Settings</span></div><div class="pb" style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Company Name</label><input id="st-cn" value="'+esc(CFG.companyName)+'" onchange="CFG.companyName=this.value"/></div>'
    +'<div class="fld"><label>Currency</label><select id="st-cu" onchange="CFG.currency=this.value;toast(\'success\',\'Currency updated.\')"><option value="GH₵" '+(CFG.currency==='GH₵'?'selected':'')+'>GH₵ — Ghanaian Cedi</option><option value="₦" '+(CFG.currency==='₦'?'selected':'')+'>₦ — Nigerian Naira</option><option value="$" '+(CFG.currency==='$'?'selected':'')+'>$ — US Dollar</option><option value="€" '+(CFG.currency==='€'?'selected':'')+'>€ — Euro</option></select></div>'
    +'<div class="fld"><label>Region / Country</label><input id="st-rg" value="'+esc(CFG.region)+'" onchange="CFG.region=this.value"/></div>'
    +'<div class="fld"><label>Fiscal Year</label><select id="st-fy" onchange="CFG.fiscalYear=this.value"><option '+(CFG.fiscalYear==='January – December'?'selected':'')+'>January – December</option><option '+(CFG.fiscalYear==='April – March'?'selected':'')+'>April – March</option><option '+(CFG.fiscalYear==='July – June'?'selected':'')+'>July – June</option></select></div>'
    +'<button class="btn btnp btnmd" onclick="CFG.companyName=document.getElementById(\'st-cn\').value;CFG.region=document.getElementById(\'st-rg\').value;toast(\'success\',\'Company settings saved.\')">Save Changes</button>'
    +'</div></div>'

    // Commercial Settings
    +'<div class="panel"><div class="phd"><span class="ptl2">💼 Commercial Settings</span></div><div class="pb" style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Credit Limit (GH₵)</label><input id="st-cl" type="number" value="'+CFG.creditLimit+'" onchange="CFG.creditLimit=Number(this.value)"/></div>'
    +'<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--b)">'
    +'<div><div style="font-size:13px;font-weight:600">Auto-Invoice on Delivery</div><div style="font-size:11px;color:var(--m);margin-top:2px">Automatically create invoice when order is marked delivered</div></div>'
    +'<button id="ai-toggle" onclick="CFG.autoInvoice=!CFG.autoInvoice;rsettings();toast(\'success\',\'Setting updated.\')" style="width:44px;height:24px;border-radius:12px;border:none;cursor:pointer;background:'+(CFG.autoInvoice?'var(--g)':'#ccc')+';position:relative;transition:background .2s"><span style="position:absolute;top:2px;'+(CFG.autoInvoice?'right:2px':'left:2px')+';width:20px;height:20px;border-radius:50%;background:#fff;transition:all .2s"></span></button>'
    +'</div>'
    +'<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0">'
    +'<div><div style="font-size:13px;font-weight:600">Low Stock Alerts</div><div style="font-size:11px;color:var(--m);margin-top:2px">Notify when stock falls below reorder level</div></div>'
    +'<button onclick="CFG.lowStockAlert=!CFG.lowStockAlert;rsettings();toast(\'success\',\'Setting updated.\')" style="width:44px;height:24px;border-radius:12px;border:none;cursor:pointer;background:'+(CFG.lowStockAlert?'var(--g)':'#ccc')+';position:relative;transition:background .2s"><span style="position:absolute;top:2px;'+(CFG.lowStockAlert?'right:2px':'left:2px')+';width:20px;height:20px;border-radius:50%;background:#fff;transition:all .2s"></span></button>'
    +'</div>'
    +'</div></div>'

    // Sales Reps
    +'<div class="panel"><div class="phd"><span class="ptl2">👥 Sales Representatives</span><button class="btn btnp btnsm" onclick="openAddRep()">+ Add Rep</button></div><div class="pb" style="display:flex;flex-direction:column;gap:8px">'
    +REPS.map(function(r,ri){var clr=RC[r]||'#1a56db';return '<div style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--bg);border-radius:8px;animation:fadein .3s ease"><div style="width:32px;height:32px;border-radius:50%;background:'+clr+'22;color:'+clr+';display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;flex-shrink:0">'+esc(r[0].toUpperCase())+'</div><div style="flex:1"><div style="font-size:13px;font-weight:600">'+esc(r)+'</div><div style="font-size:11px;color:var(--m)">Commercial Team</div></div><span style="background:'+clr+'18;color:'+clr+';font-size:11px;font-weight:700;padding:2px 8px;border-radius:10px;border:1px solid '+clr+'33;margin-right:6px">Active</span><button onclick="removeRep('+ri+')" style="background:none;border:none;color:#d1d5db;cursor:pointer;font-size:16px;line-height:1;transition:color .15s" onmouseover="this.style.color=\'#dc2626\'" onmouseout="this.style.color=\'#d1d5db\'">×</button></div>';}).join('')
    +'<div id="add-rep-form" style="display:none;background:var(--bg);border-radius:8px;padding:12px;border:1.5px dashed var(--b)">'
    +'<div style="font-size:11px;font-weight:600;color:var(--m);text-transform:uppercase;letter-spacing:.5px;margin-bottom:8px">New Sales Representative</div>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
    +'<input id="new-rep-name" placeholder="Full name…" style="flex:1;min-width:140px;border:1.5px solid var(--b);border-radius:7px;padding:8px 11px;font-size:13px;outline:none" onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/>'
    +'<button class="btn btnp btnsm" onclick="saveNewRep()">Add</button>'
    +'<button class="btn btng btnsm" onclick="document.getElementById(\'add-rep-form\').style.display=\'none\'">Cancel</button>'
    +'</div></div>'
    +'</div></div>'

    // About
    +'<div class="panel"><div class="phd"><span class="ptl2">ℹ️ About</span></div><div class="pb" style="display:flex;flex-direction:column;gap:10px">'
    +[['System','Henos Energy ERP'],['Version','v7.0 · 2025'],['Database','In-Memory (local)'],['Currency','GH₵ Ghanaian Cedi'],['Built for','Henos Energy Company Ltd.'],['Framework','Pure HTML/CSS/JS']].map(function(r){return '<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--b);font-size:13px"><span style="color:var(--m)">'+r[0]+'</span><span style="font-weight:600">'+r[1]+'</span></div>';}).join('')
    +'</div></div>'

    // Danger Zone
    +'<div class="panel" style="border-color:rgba(229,62,62,.3)"><div class="phd" style="border-bottom-color:rgba(229,62,62,.3)"><span class="ptl2" style="color:var(--r)">⚠️ Danger Zone</span></div><div class="pb" style="display:flex;flex-direction:column;gap:10px">'
    +'<div><div style="font-size:13px;font-weight:600;margin-bottom:4px">Clear All Data</div><div style="font-size:12px;color:var(--m);margin-bottom:10px">Permanently delete all records from all modules. This cannot be undone.</div><button class="btn btnd btnmd" onclick="clearAllData()">Clear All Data</button></div>'
    +'<div style="border-top:1px solid rgba(229,62,62,.2);padding-top:10px"><div style="font-size:13px;font-weight:600;margin-bottom:4px">Log Out</div><div style="font-size:12px;color:var(--m);margin-bottom:10px">Sign out of the Henos Energy ERP.</div><button class="btn btnd btnmd" onclick="document.getElementById(\'logout-mov\').classList.add(\'on\')">Log Out</button></div>'
    +'</div></div>'

    +'</div>';
}

function clearAllData(){
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px;color:var(--r)">⚠️ Clear All Data</div><div style="font-size:12px;color:var(--m);margin-bottom:18px">This will permanently delete ALL orders, customers, invoices, expenses, stock, and other records. This cannot be undone.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button><button class="btn btnd btnmd" onclick="doClear()">Yes, Clear Everything</button></div></div>');
}
function doClear(){
  Object.keys(DB).forEach(function(k){DB[k]=[]});
  ESG={cylRefill:0,bulkDeliveries:0,leakReports:0,safetyTraining:0,treesPlanted:0,wasteKg:0,communityEvents:0,ltiDays:0,femaleStaff:0,totalStaff:0,logs:[]};
  cmov();ra();toast('success','All data cleared.');
}

/* ══════════════ LOGOUT ══════════════ */
/* doLogout is defined in login JS below */

/* ══════════════ LPG STATIONS ══════════════ */
var DEFAULT_DOCS=['Business Operating Permit','Fire Certificate','EPA Permit','NPA Permit','Factory Inspectorate Department Permit','NDT Certificate'];

var STATIONS=[
  {id:'st1',name:'Swedru Outlet',   location:'Swedru, Central Region',  capacity:0,tanks:[{name:'Tank 1',cap:0},{name:'Tank 2',cap:0}],stock:[],docs:[]},
  {id:'st2',name:'Obuasi Outlet',   location:'Obuasi, Ashanti Region',  capacity:0,tanks:[{name:'Tank 1',cap:0}],stock:[],docs:[]},
  {id:'st3',name:'Nyakrom Outlet',  location:'Nyakrom, Central Region', capacity:0,tanks:[{name:'Tank 1',cap:0}],stock:[],docs:[]},
  {id:'st4',name:'Sege Outlet',     location:'Sege, Greater Accra',     capacity:0,tanks:[{name:'Tank 1',cap:0}],stock:[],docs:[]},
  {id:'st5',name:'Adawukwa Outlet', location:'Adawukwa, Ghana',         capacity:0,tanks:[{name:'Tank 1',cap:0}],stock:[],docs:[]},
  {id:'st6',name:'Zebila Outlet',   location:'Zebila, Upper East Region',capacity:0,tanks:[{name:'Tank 1',cap:0}],stock:[],docs:[]},
  {id:'st7',name:'Tamale Outlet',   location:'Tamale, Northern Region', capacity:0,tanks:[{name:'Tank 1',cap:0},{name:'Tank 2',cap:0}],stock:[],docs:[]}
];

// Initialise default docs for each station
STATIONS.forEach(function(st){
  if(!st.docs.length){
    st.docs=DEFAULT_DOCS.map(function(d){return{id:uid('DOC'),name:d,expiry:'',notes:''}});
  }
});

var curStation=null; // id of selected station

function rstations(){
  var el=document.getElementById('pg-stations');

  // Count expiry alerts across all stations
  var totalAlerts=0;
  STATIONS.forEach(function(st){
    st.docs.forEach(function(d){
      if(d.expiry&&docStatus(d.expiry)==='critical') totalAlerts++;
    });
  });

  var stationList='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-bottom:24px">'
    +STATIONS.map(function(st){
      // Alert count for this station
      var alerts=st.docs.filter(function(d){return d.expiry&&docStatus(d.expiry)==='critical'}).length;
      var warns=st.docs.filter(function(d){return d.expiry&&docStatus(d.expiry)==='warning'}).length;
      // Latest stock reading
      var latestStock=st.stock.length?st.stock[0]:null;
      var isSelected=curStation===st.id;
      return '<div onclick="selStation(\''+st.id+'\')" style="background:'+(isSelected?'#FEF0EC':'#fff')+';border:2px solid '+(isSelected?'var(--a)':alerts?'#dc2626':warns?'#d97706':'var(--b)')+';border-radius:12px;padding:16px;cursor:pointer;transition:all .15s;-webkit-tap-highlight-color:transparent">'
        +'<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">'
        +'<div style="flex:1;min-width:0">'
        +'<div style="font-size:15px;margin-bottom:3px">⛽</div>'
        +'<div style="font-weight:700;font-size:13px;color:'+(isSelected?'var(--a)':'#0D0F14')+'">'+esc(st.name)+'</div>'
        +'<div style="font-size:11px;color:var(--m);margin-top:2px">'+esc(st.location)+'</div>'
        +'</div>'
        +'<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">'
        +(alerts?'<span style="background:#fee2e2;color:#dc2626;font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px">⚠️ '+alerts+' doc'+(alerts>1?'s':'')+' expiring</span>':'')
        +(warns&&!alerts?'<span style="background:#fffbeb;color:#d97706;font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px">📅 '+warns+' expiring soon</span>':'')
        +'</div></div>'
        +'<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">'
        +(latestStock
          ? st.tanks.map(function(t,ti){var pct=latestStock.tanks&&latestStock.tanks[ti]?latestStock.tanks[ti].pct:0;return tankGauge(t.name,pct,'small',t.cap)}).join('')
          : '<div style="font-size:11px;color:var(--m);background:#f3f4f6;border-radius:6px;padding:6px 10px;width:100%;text-align:center">No stock recorded yet</div>')
        +'</div>'
        +'</div>';
    }).join('')
    +'<div onclick="openAddStation()" style="background:#f9fafb;border:2px dashed var(--b);border-radius:12px;padding:16px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:120px;-webkit-tap-highlight-color:transparent" onmouseover="this.style.background=\'#f0fdf4\'" onmouseout="this.style.background=\'#f9fafb\'">'
    +'<div style="font-size:24px">+</div>'
    +'<div style="font-size:12px;font-weight:600;color:var(--m)">Add New Outlet</div>'
    +'</div>'
    +'</div>';

  var stationDetail='';
  if(curStation){
    var st=STATIONS.find(function(s){return s.id===curStation});
    if(st) stationDetail=renderStationDetail(st);
  }

  el.innerHTML=
    '<div class="ph"><div class="ptl">LPG Stations</div>'
    +(totalAlerts?'<div style="background:#fee2e2;border:1.5px solid #dc2626;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;color:#dc2626">⚠️ '+totalAlerts+' document'+(totalAlerts>1?'s':'')+' expiring soon across all stations</div>':'')
    +'</div>'
    +stationList
    +stationDetail;
}

function tankGauge(name,pct,size,capL){
  var p=Math.min(100,Math.max(0,Number(pct||0)));
  var color=p>=70?'#16a34a':p>=30?'#d97706':'#dc2626';
  var h=size==='small'?40:100;
  var w=size==='small'?60:130;
  // LPG density ~0.54 kg/L
  var kgVal=capL?Math.round(p/100*capL):null;
  var kgStr=kgVal!=null?(kgVal.toLocaleString()+' kg'):'';
  return '<div style="display:flex;flex-direction:column;align-items:center;gap:4px">'
    +'<div style="font-size:9px;color:var(--m);font-weight:600;text-align:center;max-width:'+(w+20)+'px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(name)+'</div>'
    +'<div style="width:'+w+'px;height:'+h+'px;border:2.5px solid #d1d5db;border-radius:8px;overflow:hidden;background:linear-gradient(to bottom,#f3f4f6,#e9e9e9);position:relative;box-shadow:inset 0 2px 6px rgba(0,0,0,.1)">'
    // Fill with animated gradient
    +'<div style="position:absolute;bottom:0;left:0;right:0;height:'+p+'%;background:linear-gradient(to top,'+color+','+color+'cc);transition:height .6s cubic-bezier(.4,0,.2,1);border-radius:0 0 5px 5px"></div>'
    // Ripple effect at top of liquid
    +(p>3?'<div style="position:absolute;bottom:'+(p-.8)+'%;left:0;right:0;height:4px;background:rgba(255,255,255,.3);border-radius:50%"></div>':'')
    // Percentage text
    +'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px">'
    +'<span style="font-size:'+(size==='small'?11:17)+'px;font-weight:800;color:'+(p>45?'#fff':'#374151')+';text-shadow:'+(p>45?'0 1px 3px rgba(0,0,0,.3)':'none')+'">'+p+'%</span>'
    +(kgStr&&size!=='small'?'<span style="font-size:10px;font-weight:600;color:'+(p>45?'rgba(255,255,255,.85)':'#6b7280')+'">'+kgStr+'</span>':'')
    +'</div></div>'
    // KG below for small gauge
    +(kgStr&&size==='small'?'<div style="font-size:9px;color:var(--m);font-weight:600">'+kgStr+'</div>':'')
    +'</div>';
}

function docStatus(expiry){
  if(!expiry) return 'none';
  var exp=new Date(expiry),now=new Date(),diff=(exp-now)/(1000*60*60*24);
  if(diff<0) return 'expired';
  if(diff<=30) return 'critical';
  if(diff<=90) return 'warning';
  return 'ok';
}
function docBadge(expiry){
  if(!expiry) return '<span style="background:#f3f4f6;color:#9ca3af;font-size:10px;font-weight:600;border-radius:4px;padding:2px 7px">Not set</span>';
  var s=docStatus(expiry);
  var exp=new Date(expiry),now=new Date(),diff=Math.ceil((exp-now)/(1000*60*60*24));
  var label=s==='expired'?'Expired':s==='critical'?'Exp. in '+diff+'d':s==='warning'?'Exp. in '+Math.ceil(diff/30)+'mo':'Valid';
  var colors={expired:'background:#fee2e2;color:#dc2626',critical:'background:#fee2e2;color:#dc2626',warning:'background:#fffbeb;color:#d97706',ok:'background:#dcfce7;color:#16a34a'};
  return '<span style="'+colors[s]+';font-size:10px;font-weight:700;border-radius:4px;padding:2px 7px">'+label+'</span>';
}

function renderStationDetail(st){
  var latestStock=st.stock.length?st.stock[0]:null;

  // ── STOCK POSITION ──
  var gaugeRow=st.tanks.map(function(t,ti){
    var pct=latestStock&&latestStock.tanks&&latestStock.tanks[ti]?latestStock.tanks[ti].pct:0;
    return tankGauge(t.name,pct,'large',t.cap);
  }).join('');

  var stockHistory='';
  if(st.stock.length){
    stockHistory='<div style="margin-top:14px"><div style="font-size:10px;font-weight:700;color:var(--m);text-transform:uppercase;letter-spacing:.6px;margin-bottom:8px">Recent Readings</div>'
      +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;min-width:300px">'
      +'<thead><tr><th style="text-align:left;padding:7px 10px;background:#f9fafb;border-bottom:1.5px solid #e5e7eb;font-size:10px;color:var(--m);text-transform:uppercase">Date</th>'
      +st.tanks.map(function(t){return '<th style="text-align:center;padding:7px 10px;background:#f9fafb;border-bottom:1.5px solid #e5e7eb;font-size:10px;color:var(--m);text-transform:uppercase">'+esc(t.name)+'</th>'}).join('')
      +'<th style="text-align:center;padding:7px 10px;background:#f9fafb;border-bottom:1.5px solid #e5e7eb;font-size:10px;color:var(--m);text-transform:uppercase">Recorded By</th><th></th></tr></thead>'
      +'<tbody>'+st.stock.slice(0,10).map(function(rec,ri){
        return '<tr style="border-bottom:1px solid #f3f4f6">'
          +'<td style="padding:8px 10px;font-weight:600">'+esc(rec.date)+'</td>'
          +st.tanks.map(function(t,ti){
            var p=rec.tanks&&rec.tanks[ti]?rec.tanks[ti].pct:0;
            var r1=rec.tanks&&rec.tanks[ti]?rec.tanks[ti].r1:p;
            var r2=rec.tanks&&rec.tanks[ti]?rec.tanks[ti].r2:p;
            var kg=Math.round(p/100*t.cap);
            var c=p>=70?'#16a34a':p>=30?'#d97706':'#dc2626';
            return '<td style="padding:8px 10px;text-align:center">'
              +'<div style="font-weight:700;color:'+c+';font-size:13px">'+p+'%</div>'
              +'<div style="font-size:10px;color:var(--m);margin-top:1px">'+kg.toLocaleString()+' kg</div>'
              +'<div style="font-size:9px;color:#bbb;margin-top:1px">R1:'+r1+'% R2:'+r2+'%</div>'
              +'</td>';
          }).join('')
          +'<td style="padding:8px 10px;text-align:center;font-size:12px">'+esc(rec.by||'—')+'</td>'
          +'<td style="padding:8px 10px"><button onclick="delStockRec(\''+st.id+'\','+ri+')" style="background:none;border:none;color:#9ca3af;cursor:pointer;font-size:14px;transition:color .15s" onmouseover="this.style.color=\'#dc2626\'" onmouseout="this.style.color=\'#9ca3af\'">🗑</button></td>'
          +'</tr>';
      }).join('')+'</tbody></table></div></div>';
  }

  // ── REGULATORY DOCS ──
  var expiredCount=st.docs.filter(function(d){return docStatus(d.expiry)==='expired'}).length;
  var critCount=st.docs.filter(function(d){return docStatus(d.expiry)==='critical'}).length;
  var warnCount=st.docs.filter(function(d){return docStatus(d.expiry)==='warning'}).length;

  var docRows=st.docs.map(function(doc,di){
    var s=docStatus(doc.expiry);
    var rowBg=s==='expired'?'#fff5f5':s==='critical'?'#fff8f8':s==='warning'?'#fffdf0':'#fff';
    return '<tr style="background:'+rowBg+';border-bottom:1px solid #f3f4f6">'
      +'<td style="padding:10px 12px;font-weight:600;font-size:13px">'+esc(doc.name)+'</td>'
      +'<td style="padding:10px 12px;text-align:center">'
      +'<input type="date" value="'+esc(doc.expiry||'')+'" onchange="updateDocExpiry(\''+st.id+'\',\''+doc.id+'\',this.value)" style="border:1.5px solid #e5e7eb;border-radius:6px;padding:5px 8px;font-size:12px;font-family:inherit;outline:none;color:#0D0F14"/>'
      +'</td>'
      +'<td style="padding:10px 12px;text-align:center">'+docBadge(doc.expiry)+'</td>'
      +'<td style="padding:10px 12px">'
      +'<input type="text" value="'+esc(doc.notes||'')+'" placeholder="Notes…" onchange="updateDocNotes(\''+st.id+'\',\''+doc.id+'\',this.value)" style="border:1.5px solid #e5e7eb;border-radius:6px;padding:5px 8px;font-size:12px;font-family:inherit;outline:none;width:100%;min-width:120px"/>'
      +'</td>'
      +'<td style="padding:10px 12px;text-align:center"><button onclick="removeDoc(\''+st.id+'\',\''+doc.id+'\')" style="background:none;border:none;color:#d1d5db;cursor:pointer;font-size:15px" title="Remove document">🗑</button></td>'
      +'</tr>';
  }).join('');

  return '<div id="station-detail" style="animation:fadein .2s">'
    // Header
    +'<div style="background:linear-gradient(135deg,#0f172a,#1e3a8a);border-radius:12px;padding:18px 20px;margin-bottom:16px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">'
    +'<div style="font-size:28px">⛽</div>'
    +'<div style="flex:1;min-width:0">'
    +'<div style="font-size:18px;font-weight:700;color:#fff">'+esc(st.name)+'</div>'
    +'<div style="font-size:12px;color:#9ca3af;margin-top:2px">📍 '+esc(st.location)+' &nbsp;·&nbsp; Total Capacity: '+Number(st.capacity).toLocaleString()+' Litres</div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
    +'<button class="btn btnp btnsm" onclick="openLogStock(\''+st.id+'\')">📊 Log Stock Reading</button>'
    +'<button class="btn btng btnsm" onclick="openAddTank(\''+st.id+'\')">+ Add Tank</button>'
    +'<button class="btn btng btnsm" onclick="openAddDoc(\''+st.id+'\')">+ Add Document</button>'
    +'<button class="btn btng btnsm" onclick="openEditStation(\''+st.id+'\')">✏️ Edit Station</button>'
    +'</div></div>'

    // Alert banner
    +((expiredCount+critCount)>0?'<div style="background:#fee2e2;border:1.5px solid #dc2626;border-radius:10px;padding:12px 16px;margin-bottom:14px;display:flex;align-items:center;gap:10px">'
      +'<span style="font-size:20px">🚨</span>'
      +'<div><div style="font-weight:700;font-size:13px;color:#dc2626">Regulatory Alert — Action Required</div>'
      +'<div style="font-size:12px;color:#991b1b;margin-top:2px">'
      +(expiredCount?expiredCount+' document'+(expiredCount>1?'s have':' has')+' already expired. ':'')
      +(critCount?critCount+' document'+(critCount>1?'s expire':' expires')+' within 30 days.':'')
      +'</div></div></div>':'')
    +(warnCount>0&&(expiredCount+critCount)===0?'<div style="background:#fffbeb;border:1.5px solid #d97706;border-radius:10px;padding:12px 16px;margin-bottom:14px;display:flex;align-items:center;gap:10px">'
      +'<span style="font-size:20px">📅</span>'
      +'<div><div style="font-weight:700;font-size:13px;color:#d97706">Upcoming Renewals</div>'
      +'<div style="font-size:12px;color:#92400e;margin-top:2px">'+warnCount+' document'+(warnCount>1?'s expire':'s expires')+' within 90 days. Plan renewals early.</div></div></div>':'')

    // Stock position
    +'<div class="panel"><div class="phd"><span class="ptl2">📊 Tank Stock Position</span><span style="font-size:11px;color:var(--m)">Values recorded as % of capacity</span></div><div class="pb">'
    +(st.tanks.length?'<div style="display:flex;gap:20px;align-items:flex-end;flex-wrap:wrap;justify-content:center;padding:10px 0">'+gaugeRow+'</div>'+stockHistory
      :'<div class="emp"><div class="eic">🛢️</div><div class="eti">No tanks configured</div><div class="esb">Tap "+ Add Tank" to add tanks to this station.</div></div>')
    +'</div></div>'

    // Regulatory document tracker
    +'<div class="panel"><div class="phd"><span class="ptl2">📋 Regulatory Document Tracker</span><button class="btn btnp btnsm" onclick="openAddDoc(\''+st.id+'\')">+ Add Document</button></div>'
    +'<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px;min-width:500px">'
    +'<thead><tr style="background:#f9fafb">'
    +'<th style="text-align:left;padding:10px 12px;font-size:10px;color:var(--m);font-weight:700;text-transform:uppercase;border-bottom:1.5px solid #e5e7eb">Document</th>'
    +'<th style="text-align:center;padding:10px 12px;font-size:10px;color:var(--m);font-weight:700;text-transform:uppercase;border-bottom:1.5px solid #e5e7eb">Expiry Date</th>'
    +'<th style="text-align:center;padding:10px 12px;font-size:10px;color:var(--m);font-weight:700;text-transform:uppercase;border-bottom:1.5px solid #e5e7eb">Status</th>'
    +'<th style="text-align:left;padding:10px 12px;font-size:10px;color:var(--m);font-weight:700;text-transform:uppercase;border-bottom:1.5px solid #e5e7eb">Notes</th>'
    +'<th style="border-bottom:1.5px solid #e5e7eb"></th>'
    +'</tr></thead>'
    +'<tbody>'+docRows+'</tbody>'
    +'</table>'
    +(st.docs.length===0?'<div class="emp"><div class="eic">📄</div><div class="eti">No documents yet</div><div class="esb">Tap "+ Add Document" to begin tracking.</div></div>':'')
    +'</div></div>'
    +'</div>';
}

function selStation(id){
  curStation=curStation===id?null:id;
  rstations();
  if(curStation){
    setTimeout(function(){
      var el=document.getElementById('station-detail');
      if(el) el.scrollIntoView({behavior:'smooth',block:'start'});
    },50);
  }
}

// ── Stock logging ──
function openLogStock(stId){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  window._stockCaps=st.tanks.map(function(t){return t.cap});
  var tankInputs=st.tanks.map(function(t,ti){
    return '<div style="background:#f9fafb;border:1.5px solid var(--b);border-radius:10px;padding:14px 16px;margin-bottom:2px">'
      +'<div style="font-weight:700;font-size:13px;color:#0D0F14;margin-bottom:10px">🛢️ '+esc(t.name)+'</div>'
      +'<div style="background:#eff6ff;border:1.5px solid var(--a);border-radius:8px;padding:10px 12px;margin-bottom:12px">'
      +'<div style="font-size:10px;font-weight:700;color:var(--a);text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px">📦 Tank Capacity (KG) — required</div>'
      +'<input id="cap-'+ti+'" type="number" min="1" placeholder="e.g. 8000" value="'+(t.cap||'')+'" '
      +'oninput="window._stockCaps['+ti+']=Number(this.value||0);updateTankCap(\''+stId+'\','+ti+',this.value);calcRoto('+ti+')" '
      +'style="width:100%;border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:15px;font-weight:700;outline:none;color:var(--a);transition:border-color .2s" '
      +'onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/>'
      +'<div style="font-size:10px;color:var(--m);margin-top:4px">Saved to this station for future readings.</div>'
      +'</div>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:10px">'
      +'<div class="fld"><label>Roto Reading 1 (%)</label>'
      +'<input id="r1-'+ti+'" type="number" min="0" max="100" placeholder="e.g. 62" oninput="calcRoto('+ti+')" '
      +'style="border:1.5px solid var(--b);border-radius:7px;padding:10px 11px;font-size:22px;font-weight:700;width:100%;outline:none;transition:border-color .2s;text-align:center" '
      +'onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/>'
      +'<div style="font-size:10px;color:var(--m);margin-top:3px;text-align:center" id="r1kg-'+ti+'">— kg</div>'
      +'</div>'
      +'<div class="fld"><label>Roto Reading 2 (%)</label>'
      +'<input id="r2-'+ti+'" type="number" min="0" max="100" placeholder="e.g. 58" oninput="calcRoto('+ti+')" '
      +'style="border:1.5px solid var(--b);border-radius:7px;padding:10px 11px;font-size:22px;font-weight:700;width:100%;outline:none;transition:border-color .2s;text-align:center" '
      +'onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/>'
      +'<div style="font-size:10px;color:var(--m);margin-top:3px;text-align:center" id="r2kg-'+ti+'">— kg</div>'
      +'</div></div>'
      +'<div style="background:linear-gradient(135deg,#0f172a,#1e3a8a);border-radius:8px;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">'
      +'<div><div style="font-size:9px;color:#9ca3af;text-transform:uppercase;letter-spacing:.6px;margin-bottom:3px">Average (R1+R2)÷2</div>'
      +'<div style="font-size:28px;font-weight:800;color:#fff;line-height:1" id="avgpct-'+ti+'">—%</div></div>'
      +'<div style="text-align:right"><div style="font-size:9px;color:#9ca3af;text-transform:uppercase;letter-spacing:.6px;margin-bottom:3px">Est. Stock</div>'
      +'<div style="font-size:20px;font-weight:700;color:#4ade80" id="avgkg-'+ti+'">— kg</div></div>'
      +'</div>'
      +'<div style="background:#eff6ff;border-radius:6px;padding:7px 10px;margin-top:8px;font-size:10px;color:var(--a)">'
      +'💡 <strong>Roto Gauge:</strong> Two readings, opposite sides → average = true level.'
      +'</div>'
      +'</div>';
  }).join('');
  omov('<div style="padding:22px;max-height:88vh;overflow-y:auto">'
    +'<div style="font-weight:700;font-size:16px;margin-bottom:3px">📊 Log Stock Reading</div>'
    +'<div style="font-size:12px;color:var(--m);margin-bottom:16px">'+esc(st.name)+' &nbsp;·&nbsp; Roto Gauge</div>'
    +'<div style="display:flex;flex-direction:column;gap:14px">'
    +'<div class="fld"><label>Date</label><input id="sp-date" type="date" value="'+today()+'" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%;outline:none" onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/></div>'
    +tankInputs
    +'<div class="fld"><label>Recorded By</label>'
    +'<input id="sp-by" type="text" placeholder="Type your full name…" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%;outline:none;transition:border-color .2s" onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/></div>'
    +'<div class="fld"><label>Notes (optional)</label><input id="sp-notes" placeholder="Any observations…" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%;outline:none" onfocus="this.style.borderColor=\'var(--a)\'" onblur="this.style.borderColor=\'var(--b)\'"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:20px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveStockReading2(\''+stId+'\','+st.tanks.length+')">💾 Save Reading</button>'
    +'</div></div>');
}

// Live roto gauge calculator
function calcRoto(ti){
  var r1el=document.getElementById('r1-'+ti);
  var r2el=document.getElementById('r2-'+ti);
  if(!r1el||!r2el) return;
  var r1=Number(r1el.value||0),r2=Number(r2el.value||0);
  var caps=window._stockCaps||[];
  var cap=caps[ti]||0;
  var kg1=cap?Math.round(r1/100*cap):0;
  var kg2=cap?Math.round(r2/100*cap):0;
  var r1kg=document.getElementById('r1kg-'+ti);
  var r2kg=document.getElementById('r2kg-'+ti);
  if(r1kg) r1kg.textContent=r1el.value?kg1.toLocaleString()+' kg':'— kg';
  if(r2kg) r2kg.textContent=r2el.value?kg2.toLocaleString()+' kg':'— kg';
  var hasR1=r1el.value!=='',hasR2=r2el.value!=='';
  var avgpct=document.getElementById('avgpct-'+ti);
  var avgkg=document.getElementById('avgkg-'+ti);
  if(hasR1||hasR2){
    var avg=hasR1&&hasR2?Math.round((r1+r2)/2):hasR1?r1:r2;
    var avgKgVal=cap?Math.round(avg/100*cap):0;
    var col=avg>=70?'#4ade80':avg>=30?'#fbbf24':'#f87171';
    if(avgpct){avgpct.textContent=avg+'%';avgpct.style.color=col;}
    if(avgkg){avgkg.textContent=avgKgVal.toLocaleString()+' kg';avgkg.style.color=col;}
  } else {
    if(avgpct){avgpct.textContent='—%';avgpct.style.color='#fff';}
    if(avgkg){avgkg.textContent='— kg';avgkg.style.color='#4ade80';}
  }
}

function saveStockReading2(stId,tankCount){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  var date=document.getElementById('sp-date').value||today();
  var tanks=[];
  for(var i=0;i<tankCount;i++){
    var r1el=document.getElementById('r1-'+i);
    var r2el=document.getElementById('r2-'+i);
    var r1=Number(r1el?r1el.value:0);
    var r2=Number(r2el?r2el.value:0);
    var hasR1=r1el&&r1el.value!=='',hasR2=r2el&&r2el.value!=='';
    var avg=hasR1&&hasR2?Math.round((r1+r2)/2):hasR1?r1:hasR2?r2:0;
    tanks.push({pct:avg,r1:r1,r2:r2});
  }
  var by=document.getElementById('sp-by').value.trim();
  var notes=document.getElementById('sp-notes').value;
  if(!by){toast('error','Please enter who recorded this reading.');return;}
  var idx=st.stock.findIndex(function(r){return r.date===date});
  if(idx>=0) st.stock.splice(idx,1);
  st.stock.unshift({date:date,tanks:tanks,by:by,notes:notes});
  st.stock.sort(function(a,b){return b.date.localeCompare(a.date)});
  cmov();toast('success','Stock reading saved for '+date+'.');rstations();
}

function delStockRec(stId,ri){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(st){st.stock.splice(ri,1);rstations();}
}

// ── Document management ──
function updateDocExpiry(stId,docId,val){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  var doc=st.docs.find(function(d){return d.id===docId});
  if(doc){doc.expiry=val;rstations();}
}
function updateDocNotes(stId,docId,val){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(st){var doc=st.docs.find(function(d){return d.id===docId});if(doc)doc.notes=val;}
}
function removeDoc(stId,docId){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(st){st.docs=st.docs.filter(function(d){return d.id!==docId});rstations();}
}
function openAddDoc(stId){
  omov('<div style="padding:22px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">+ Add Document</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Document Name</label><input id="ad-name" placeholder="e.g. GNPC License" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Expiry Date</label><input id="ad-expiry" type="date" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Notes (optional)</label><input id="ad-notes" placeholder="Any notes…" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveNewDoc(\''+stId+'\')">Add Document</button>'
    +'</div></div>');
}
function saveNewDoc(stId){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  var name=document.getElementById('ad-name').value.trim();
  if(!name){toast('error','Document name required.');return;}
  st.docs.push({id:uid('DOC'),name:name,expiry:document.getElementById('ad-expiry').value,notes:document.getElementById('ad-notes').value});
  cmov();toast('success','Document added.');rstations();
}

// ── Add tank ──
function openAddTank(stId){
  omov('<div style="padding:22px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">+ Add Tank</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Tank Name</label><input id="at-name" placeholder="e.g. Tank 3" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Tank Capacity (KG)</label><input id="at-cap" type="number" placeholder="e.g. 16000" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveNewTank(\''+stId+'\')">Add Tank</button>'
    +'</div></div>');
}
function saveNewTank(stId){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  var name=document.getElementById('at-name').value.trim();
  var cap=Number(document.getElementById('at-cap').value||0);
  if(!name||!cap){toast('error','Tank name and capacity required.');return;}
  st.tanks.push({name:name,cap:cap});
  st.capacity=st.tanks.reduce(function(s,t){return s+t.cap},0);
  cmov();toast('success','Tank added.');rstations();
}

// ── Add / edit station ──
function openAddStation(){
  omov('<div style="padding:22px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">+ Add New Outlet</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Outlet Name</label><input id="ns-name" placeholder="e.g. Accra Outlet" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Location</label><input id="ns-loc" placeholder="e.g. Accra, Greater Accra Region" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Tank 1 Name</label><input id="ns-t1n" value="Tank 1" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Tank 1 Capacity (KG)</label><input id="ns-t1c" type="number" placeholder="e.g. 10800" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveNewStation()">Add Outlet</button>'
    +'</div></div>');
}
function saveNewStation(){
  var name=document.getElementById('ns-name').value.trim();
  var loc=document.getElementById('ns-loc').value.trim();
  var t1n=document.getElementById('ns-t1n').value.trim()||'Tank 1';
  var t1c=Number(document.getElementById('ns-t1c').value||0);
  if(!name){toast('error','Outlet name required.');return;}
  var st={id:uid('ST'),name:name,location:loc,capacity:t1c,tanks:t1c?[{name:t1n,cap:t1c}]:[],stock:[],docs:[]};
  st.docs=DEFAULT_DOCS.map(function(d){return{id:uid('DOC'),name:d,expiry:'',notes:''}});
  STATIONS.push(st);
  cmov();curStation=st.id;toast('success','Outlet added!');rstations();
}

function openEditStation(stId){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  omov('<div style="padding:22px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">✏️ Edit Station</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Outlet Name</label><input id="es-name" value="'+esc(st.name)+'" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Location</label><input id="es-loc" value="'+esc(st.location)+'" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnd btnmd" onclick="deleteStation(\''+stId+'\')">Delete Outlet</button>'
    +'<button class="btn btnp btnmd" onclick="saveEditStation(\''+stId+'\')">Save</button>'
    +'</div></div>');
}
function saveEditStation(stId){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  st.name=document.getElementById('es-name').value.trim()||st.name;
  st.location=document.getElementById('es-loc').value.trim()||st.location;
  cmov();toast('success','Station updated.');rstations();
}
function deleteStation(stId){
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px;color:var(--r)">Delete Outlet?</div><div style="font-size:12px;color:var(--m);margin-bottom:18px">This will permanently remove the outlet and all its data.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="rstations();cmov()">Cancel</button><button class="btn btnd btnmd" onclick="doDeleteStation(\''+stId+'\')">Delete</button></div></div>');
}
function doDeleteStation(stId){
  STATIONS=STATIONS.filter(function(s){return s.id!==stId});
  if(curStation===stId) curStation=null;
  cmov();toast('success','Outlet deleted.');rstations();
}

/* ══ SALES REP MANAGEMENT ══ */
function openAddRep(){
  var f=document.getElementById('add-rep-form');
  if(f){f.style.display='block';var inp=document.getElementById('new-rep-name');if(inp)inp.focus();}
}
function saveNewRep(){
  var inp=document.getElementById('new-rep-name');
  var name=inp?inp.value.trim():'';
  if(!name){toast('error','Enter a name.');return;}
  if(REPS.indexOf(name)>=0){toast('error','Rep already exists.');return;}
  REPS.push(name);
  // Assign a color from palette
  var colors=['#1a56db','#7c3aed','#16a34a','#d97706','#dc2626','#0891b2','#be185d'];
  RC[name]=colors[REPS.length % colors.length];
  toast('success',name+' added as Sales Rep.');
  rsettings();
}
function removeRep(idx){
  if(REPS.length<=1){toast('error','At least one rep is required.');return;}
  var name=REPS[idx];
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px">Remove '+esc(name)+'?</div><div style="font-size:12px;color:var(--m);margin-bottom:18px">This will remove '+esc(name)+' from the sales rep list. Existing orders will keep their rep name.</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button><button class="btn btnd btnmd" onclick="doRemoveRep('+idx+')">Remove</button></div></div>');
}
function doRemoveRep(idx){
  var name=REPS[idx];
  REPS.splice(idx,1);
  delete RC[name];
  cmov();toast('success','Rep removed.');rsettings();
}

/* ══ UPDATE TANK CAPACITY FROM LOG FORM ══ */
function updateTankCap(stId,ti,val){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st||!st.tanks[ti]) return;
  var kg=Number(val||0);
  if(kg>0){
    st.tanks[ti].cap=kg;
    st.capacity=st.tanks.reduce(function(s,t){return s+t.cap},0);
  }
  // Update the caps array for calcRoto
  window._stockCaps=st.tanks.map(function(t){return t.cap});
}



function toggleMobileMore(){
  var drawer=document.getElementById('mob-more');
  var ov=document.getElementById('mob-more-ov');
  var isOpen=drawer.classList.contains('open');
  if(isOpen){drawer.classList.remove('open');ov.classList.remove('open');return;}
  // Build drawer content
  var po=DB.orders.filter(function(o){return o.status==='Awaiting Ops Review'}).length;
  var uc=DB.cnotifs.filter(function(n){return !n.read}).length;
  var ua=DB.anotifs.filter(function(n){return !n.read}).length;
  var PRIMARY_NAV=['dashboard','commercial','accounts','operations','stations'];
  var moreItems=NAV.filter(function(n){return PRIMARY_NAV.indexOf(n.id)<0});
  drawer.innerHTML='<div style="padding:10px 20px 6px;font-size:10px;font-weight:700;color:#4b5563;text-transform:uppercase;letter-spacing:.8px">More Modules</div>'
    +moreItems.map(function(n){
      var on=CP===n.id;
      var hal=n.id==='accounts'&&ua>0;
      var ac=ua;
      return '<button class="mob-more-item'+(on?' on':'')+'" onclick="nav(\''+n.id+'\');toggleMobileMore()">'
        +'<span class="mob-more-icon">'+n.i+'</span>'
        +'<span class="mob-more-label">'+n.l+'</span>'
        +(hal?'<span class="mob-more-badge">'+ac+'</span>':'')
        +'</button>';
    }).join('');
  drawer.classList.add('open');
  ov.classList.add('open');
}


/* ══ DARK MODE ══ */
var DARK=(localStorage&&localStorage.getItem('henos-dark')==='1')||false;
function applyDarkMode(){
  if(DARK){document.body.classList.add('dark');document.getElementById('dm-toggle').textContent='☀️';}
  else{document.body.classList.remove('dark');document.getElementById('dm-toggle').textContent='🌙';}
}
function toggleDarkMode(){DARK=!DARK;if(localStorage)localStorage.setItem('henos-dark',DARK?'1':'0');applyDarkMode();}
// Apply on load
(function(){applyDarkMode();})();

/* ══════════════ LOGIN ══════════════ */
// Demo credentials — in production connect to your auth system
var USERS=[
  {id:'Hn-00001',pass:'admin',name:'Admin'},
  {id:'Hn-00002',pass:'henos2025',name:'Manager'}
];
// Dynamically add reps as users too
function getUsers(){
  var u=USERS.slice();
  REPS.forEach(function(r,i){
    u.push({id:'Hn-'+String(10000+i).padStart(5,'0'),pass:r.toLowerCase().replace(/\s/g,''),name:r});
  });
  return u;
}
var currentUser=null;

function doLogin(){
  var id=document.getElementById('login-id').value.trim();
  var pass=document.getElementById('login-pass').value;
  var err=document.getElementById('login-error');
  if(!id||!pass){err.textContent='Please enter your ID and password.';err.classList.add('show');return;}
  var users=getUsers();
  var match=users.find(function(u){return u.id.toLowerCase()===id.toLowerCase()&&u.pass===pass});
  if(!match){
    err.textContent='Invalid ID or Password. Please try again.';
    err.classList.remove('show');
    void document.getElementById('login-error').offsetWidth; // reflow for animation
    err.classList.add('show');
    document.getElementById('login-pass').value='';
    document.getElementById('login-pass').focus();
    // Shake the card
    var card=document.querySelector('.login-card');
    card.style.animation='none';
    card.style.transform='translateX(-8px)';
    setTimeout(function(){card.style.transform='translateX(8px)';setTimeout(function(){card.style.transform='translateX(-5px)';setTimeout(function(){card.style.transform='translateX(0)';card.style.transition='transform .15s';},80);},80);},80);
    return;
  }
  currentUser=match;
  // Animate out login screen
  var ls=document.getElementById('login-screen');
  ls.style.transition='opacity .5s ease';
  ls.style.opacity='0';
  setTimeout(function(){
    ls.style.display='none';
    var shell=document.getElementById('shell');
    shell.style.display='flex';
    shell.style.opacity='0';
    shell.style.transition='opacity .4s ease';
    setTimeout(function(){shell.style.opacity='1';},30);
    rn();rdash();
  },480);
}

function doLogout(){
  Object.keys(DB).forEach(function(k){DB[k]=[]});
  document.getElementById('logout-mov').classList.remove('on');
  currentUser=null;
  // Hide shell, show login
  var shell=document.getElementById('shell');
  shell.style.transition='opacity .3s';
  shell.style.opacity='0';
  setTimeout(function(){
    shell.style.display='none';
    // Reset login form
    document.getElementById('login-id').value='';
    document.getElementById('login-pass').value='';
    document.getElementById('login-error').classList.remove('show');
    // Re-show login screen with fresh animation
    var ls=document.getElementById('login-screen');
    ls.style.display='block';
    ls.style.opacity='1';
    // Show splash again briefly
    var splash=document.getElementById('login-splash');
    splash.style.display='flex';
    splash.style.opacity='1';
    var formWrap=document.getElementById('login-form-wrap');
    formWrap.style.opacity='0';
    formWrap.style.animation='none';
    setTimeout(function(){
      splash.style.transition='opacity .5s';
      splash.style.opacity='0';
      setTimeout(function(){
        splash.style.display='none';
        formWrap.style.animation='formSlideUp .6s ease forwards';
      },500);
    },800);
  },300);
}

/* ── Particle generator ── */
(function spawnParticles(){
  var container=document.getElementById('login-particles');
  if(!container) return;
  var colors=['rgba(26,86,219,.4)','rgba(59,130,246,.3)','rgba(147,197,253,.25)','rgba(255,255,255,.15)'];
  for(var i=0;i<18;i++){
    (function(i){
      setTimeout(function(){
        var el=document.createElement('div');
        el.className='lp';
        var size=Math.random()*5+2;
        el.style.cssText='left:'+Math.random()*100+'%;width:'+size+'px;height:'+size+'px;background:'+colors[Math.floor(Math.random()*colors.length)]+';animation-duration:'+(Math.random()*14+10)+'s;animation-delay:'+Math.random()*6+'s;border-radius:'+Math.random()*50+'%';
        container.appendChild(el);
      },i*200);
    })(i);
  }
})();

/* ── Transition splash → login form ── */
(function initLoginTransition(){
  // After splash animation, hide splash smoothly
  setTimeout(function(){
    var splash=document.getElementById('login-splash');
    if(splash){
      splash.style.transition='opacity .5s ease';
      splash.style.opacity='0';
      setTimeout(function(){splash.style.display='none';},500);
    }
  },1500);
})();


/* App init called by doLogin() */

function saveStockReading(stId,tankCount,caps){
  saveStockReading2(stId,tankCount);
}

function saveStockReading2(stId,tankCount){
  var st=STATIONS.find(function(s){return s.id===stId});
  if(!st) return;
  var date=document.getElementById('sp-date').value||today();
  var by=(document.getElementById('sp-by')||{}).value;
  if(by) by=by.trim(); else by='';
  if(!by){toast('error','Please enter who recorded this reading.');return;}
  var tanks=[];
  for(var i=0;i<tankCount;i++){
    var capEl=document.getElementById('cap-'+i);
    var r1el=document.getElementById('r1-'+i);
    var r2el=document.getElementById('r2-'+i);
    var cap=capEl?Number(capEl.value||0):0;
    if(!cap){toast('error','Please enter tank capacity (KG) for '+( st.tanks[i]?st.tanks[i].name:'Tank '+(i+1))+'.');return;}
    var r1=r1el&&r1el.value!==''?Number(r1el.value):null;
    var r2=r2el&&r2el.value!==''?Number(r2el.value):null;
    var avg=r1!==null&&r2!==null?Math.round((r1+r2)/2):r1!==null?r1:r2!==null?r2:0;
    tanks.push({pct:avg,r1:r1!==null?r1:avg,r2:r2!==null?r2:avg,cap:cap});
    if(st.tanks[i]) st.tanks[i].cap=cap;
  }
  st.capacity=st.tanks.reduce(function(s,t){return s+t.cap},0);
  var notes=(document.getElementById('sp-notes')||{}).value||'';
  var idx=st.stock.findIndex(function(r){return r.date===date});
  if(idx>=0) st.stock.splice(idx,1);
  st.stock.unshift({date:date,tanks:tanks,by:by,notes:notes});
  st.stock.sort(function(a,b){return b.date.localeCompare(a.date)});
  cmov();toast('success','Reading saved for '+date+'. Capacity updated.');rstations();
}



/* ══════════════════════════════════════════════
   EAZIGAS EXCHANGE POINT MODULE (MULTI-POINT)
══════════════════════════════════════════════ */

function epGetAlerts(ep){
  var alerts=[];
  if(!ep.records.length) return alerts;
  var latest=ep.records[0];
  EAZIGAS_CYLS.forEach(function(cyl,ci){
    var r=latest.rows[ci]||{ob:0,oe:0,ts:0,fr:0,er:0,ed:0};
    var cf=Math.max(0,Number(r.ob||0)-Number(r.ts||0)+Number(r.fr||0));
    var ce=Math.max(0,Number(r.oe||0)+Number(r.er||0)-Number(r.ed||0));
    if(cf<10) alerts.push({type:'low',cyl:cyl,val:cf});
    if(ce>10) alerts.push({type:'retrieve',cyl:cyl,val:ce});
  });
  return alerts;
}

function epHeaderRow(){
  var thS='padding:8px 10px;border:1px solid #d0d0d0;font-size:10px;font-weight:700;text-align:center;white-space:nowrap;text-transform:uppercase;letter-spacing:.4px';
  return '<tr>'
    +'<th rowspan="2" style="'+thS+';background:#1e3a5f;color:#fff;min-width:80px">Date</th>'
    +'<th rowspan="2" style="'+thS+';background:#1e3a5f;color:#fff;min-width:90px">Cylinder</th>'
    +'<th colspan="2" style="'+thS+';background:#2563eb;color:#fff">Opening Balance</th>'
    +'<th colspan="1" style="'+thS+';background:#dc2626;color:#fff">Total Sales</th>'
    +'<th colspan="2" style="'+thS+';background:#16a34a;color:#fff">Received</th>'
    +'<th colspan="1" style="'+thS+';background:#7c3aed;color:#fff">Dispatched</th>'
    +'<th colspan="2" style="'+thS+';background:#0369a1;color:#fff">Closing Balance</th>'
    +'</tr>'
    +'<tr>'
    +'<th style="'+thS+';background:#dbeafe;color:#1d4ed8">Filled</th>'
    +'<th style="'+thS+';background:#dbeafe;color:#1d4ed8">Empty</th>'
    +'<th style="'+thS+';background:#fee2e2;color:#991b1b">Filled Swapped</th>'
    +'<th style="'+thS+';background:#dcfce7;color:#166534">Filled</th>'
    +'<th style="'+thS+';background:#dcfce7;color:#166534">Empties</th>'
    +'<th style="'+thS+';background:#ede9fe;color:#5b21b6">Empties</th>'
    +'<th style="'+thS+';background:#e0f2fe;color:#0369a1">Filled</th>'
    +'<th style="'+thS+';background:#e0f2fe;color:#0369a1">Empty</th>'
    +'</tr>';
}

function renderEPDetail(ep){
  var tdS='padding:7px 8px;border:1px solid #ddd;font-size:12px;text-align:center;vertical-align:middle';
  var tdIn='padding:2px;border:1px solid #ddd;background:#fff';
  var inS='width:58px;border:none;outline:none;font-size:12px;text-align:center;padding:4px 2px;font-family:inherit;background:transparent';
  var headerRow=epHeaderRow();

  // Alert bars
  var alerts=epGetAlerts(ep);
  var alertBars='';
  alerts.forEach(function(a){
    if(a.type==='low'){
      alertBars+='<div class="ibar" style="background:#fff1f2;border:1.5px solid #dc2626;margin-bottom:6px"><span>🚨</span><span><strong>LOW STOCK: '+esc(a.cyl)+'</strong> — Only <strong>'+a.val+'</strong> filled cylinders remaining. Restock urgently.</span></div>';
    } else {
      alertBars+='<div class="ibar iw" style="margin-bottom:6px"><span>⚠️</span><span><strong>RETRIEVE EMPTIES: '+esc(a.cyl)+'</strong> — <strong>'+a.val+'</strong> empty cylinders here. Send for refill.</span></div>';
    }
  });

  // Saved entries viewer
  var viewDate=ep.viewDate;
  if(!viewDate && ep.records.length) viewDate=ep.records[0].date;
  ep.viewDate=viewDate;

  var dateOpts=ep.records.map(function(r){
    return '<option value="'+esc(r.date)+'"'+(r.date===viewDate?' selected':'')+'>'+esc(r.date)+'</option>';
  }).join('');

  var savedRows='';
  if(viewDate){
    var rec=ep.records.find(function(r){return r.date===viewDate});
    if(rec){
      EAZIGAS_CYLS.forEach(function(cyl,ci){
        var r=rec.rows[ci]||{ob:0,oe:0,ts:0,fr:0,er:0,ed:0};
        var cf=Math.max(0,Number(r.ob||0)-Number(r.ts||0)+Number(r.fr||0));
        var ce=Math.max(0,Number(r.oe||0)+Number(r.er||0)-Number(r.ed||0));
        var rowStyle=ci%2===0?'background:#fafafa':'background:#fff';
        savedRows+='<tr style="'+rowStyle+'">'
          +(ci===0?'<td style="'+tdS+';font-weight:700;background:#dbeafe;color:#1e3a5f" rowspan="'+EAZIGAS_CYLS.length+'">'+esc(rec.date)+'</td>':'')
          +'<td style="'+tdS+';font-weight:600;text-align:left;padding-left:10px">'+esc(cyl)+'</td>'
          +'<td style="'+tdS+';color:#1d4ed8;font-weight:600">'+r.ob+'</td>'
          +'<td style="'+tdS+';color:#1d4ed8;font-weight:600">'+r.oe+'</td>'
          +'<td style="'+tdS+';color:#991b1b;font-weight:600">'+r.ts+'</td>'
          +'<td style="'+tdS+';color:#166534;font-weight:600">'+(r.fr||0)+'</td>'
          +'<td style="'+tdS+';color:#166534;font-weight:600">'+(r.er||0)+'</td>'
          +'<td style="'+tdS+';color:#5b21b6;font-weight:600">'+(r.ed||0)+'</td>'
          +'<td style="'+tdS+';color:#0369a1;font-weight:700;background:#e0f2fe'+(cf<10?';outline:2px solid #dc2626':'')+'">'
            +(cf<10?'<span title="Low stock!" style="color:#dc2626;font-weight:800">⚠️ '+cf+'</span>':cf)+'</td>'
          +'<td style="'+tdS+';color:#0369a1;font-weight:700;background:#e0f2fe'+(ce>10?';outline:2px solid #d97706':'')+'">'
            +(ce>10?'<span title="Retrieve for refill" style="color:#d97706;font-weight:800">⚠️ '+ce+'</span>':ce)+'</td>'
          +'</tr>';
      });
    }
  }

  var viewerPanel='';
  if(ep.records.length){
    viewerPanel='<div class="panel" style="margin-bottom:12px">'
      +'<div class="phd"><span class="ptl2">📅 View Saved Entry</span>'
      +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
      +'<select onchange="epSetView(\''+ep.id+'\',this.value)" style="border:1.5px solid var(--b);border-radius:7px;padding:5px 10px;font-size:13px;font-family:inherit;outline:none;background:#fff">'
      +'<option value="">— Select a date —</option>'+dateOpts+'</select>'
      +(viewDate?'<button class="btn btnd btnsm" onclick="epDelEntry(\''+ep.id+'\',\''+esc(viewDate)+'\')">Delete Entry</button>':'')
      +'<button class="btn btns btnsm" onclick="epPrint(\''+ep.id+'\')">🖨 Print</button>'
      +'<button class="btn btng btnsm" onclick="epClearAll(\''+ep.id+'\')">Clear All</button>'
      +'</div></div>'
      +(viewDate && savedRows
        ?'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table style="border-collapse:collapse;min-width:820px;width:100%"><thead>'+headerRow+'</thead><tbody>'+savedRows+'</tbody></table></div>'
        :'<div style="padding:20px;text-align:center;color:var(--m);font-size:13px">Select a date to view.</div>')
      +'</div>';
  }

  // New entry rows
  var newRows='';
  EAZIGAS_CYLS.forEach(function(cyl,ci){
    var rowStyle=ci%2===0?'background:#fffbeb':'background:#fff';
    newRows+='<tr style="'+rowStyle+'">'
      +(ci===0?'<td style="'+tdS+';background:#dbeafe;font-weight:700;vertical-align:middle" rowspan="'+EAZIGAS_CYLS.length+'">'
        +'<input id="ep-date-'+ep.id+'" type="date" value="'+today()+'" style="border:1.5px solid var(--b);border-radius:6px;padding:5px 7px;font-size:12px;font-family:inherit;outline:none;width:115px"/>'
        +'</td>':'')
      +'<td style="'+tdS+';font-weight:700;text-align:left;padding-left:10px;background:#dbeafe">'+esc(cyl)+'</td>'
      +'<td style="'+tdIn+'"><input class="eg-in" id="ep-'+ep.id+'-'+ci+'-ob" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcEpRow(\''+ep.id+'\','+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="eg-in" id="ep-'+ep.id+'-'+ci+'-oe" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcEpRow(\''+ep.id+'\','+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="eg-in" id="ep-'+ep.id+'-'+ci+'-ts" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcEpRow(\''+ep.id+'\','+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="eg-in" id="ep-'+ep.id+'-'+ci+'-fr" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcEpRow(\''+ep.id+'\','+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="eg-in" id="ep-'+ep.id+'-'+ci+'-er" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcEpRow(\''+ep.id+'\','+ci+')"/></td>'
      +'<td style="'+tdIn+'"><input class="eg-in" id="ep-'+ep.id+'-'+ci+'-ed" type="number" min="0" placeholder="0" style="'+inS+'" oninput="calcEpRow(\''+ep.id+'\','+ci+')"/></td>'
      +'<td style="'+tdS+';background:#e0f2fe;font-size:11px;color:#0369a1;font-weight:700" id="ep-'+ep.id+'-'+ci+'-cf">—</td>'
      +'<td style="'+tdS+';background:#e0f2fe;font-size:11px;color:#0369a1;font-weight:700" id="ep-'+ep.id+'-'+ci+'-ce">—</td>'
      +'</tr>';
  });

  return '<div id="ep-detail-'+ep.id+'" style="animation:fadein .2s">'
    // Header banner
    +'<div style="background:linear-gradient(135deg,#0f172a,#134e4a);border-radius:12px;padding:18px 20px;margin-bottom:16px;display:flex;align-items:center;gap:14px;flex-wrap:wrap">'
    +'<div style="font-size:28px">🔄</div>'
    +'<div style="flex:1;min-width:0">'
    +'<div style="font-size:18px;font-weight:700;color:#fff">'+esc(ep.name)+'</div>'
    +'<div style="font-size:12px;color:#9ca3af;margin-top:2px">📍 '+esc(ep.location)+'</div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap">'
    +'<button class="btn btng btnsm" style="color:#fff;border-color:rgba(255,255,255,.3)" onclick="openEditEP(\''+ep.id+'\')">✏️ Edit</button>'
    +'<button class="btn btnd btnsm" onclick="confirmDeleteEP(\''+ep.id+'\')">🗑 Remove</button>'
    +'</div></div>'
    +alertBars
    +viewerPanel
    +'<div class="panel">'
    +'<div class="phd"><span class="ptl2">🔄 New Daily Entry</span>'
    +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    +'<span style="font-size:11px;color:var(--m)">Closing Filled = Opening Filled − Sales + Filled Received &nbsp;|&nbsp; Closing Empty = Opening Empty + Empties Received − Dispatched</span>'
    +'<button class="btn btnp btnsm" onclick="epSave(\''+ep.id+'\')">💾 Save Entry</button>'
    +'</div></div>'
    +'<div style="overflow-x:auto;-webkit-overflow-scrolling:touch">'
    +'<table style="border-collapse:collapse;min-width:820px;width:100%"><thead>'+headerRow+'</thead><tbody>'
    +'<tr><td colspan="10" style="padding:6px 10px;background:#dbeafe;font-size:11px;font-weight:700;color:#1e3a5f;border:1px solid #bfdbfe">📝 Fill in today\'s figures and click Save Entry</td></tr>'
    +newRows
    +'</tbody></table></div></div>'
    +'<div style="margin-top:8px;padding:10px 14px;background:#EEF3FF;border-radius:8px;font-size:11px;color:var(--bl)">'
    +'💡 <strong>Alerts:</strong> 🚨 Red = filled below 10 (restock). ⚠️ Orange = empties above 10 (send for refill).'
    +'</div></div>';
}

function reazigas(){
  var el=document.getElementById('pg-eazigas');
  if(!el) return;

  // Global alert count across all exchange points
  var totalAlerts=0;
  EXCHANGE_POINTS.forEach(function(ep){totalAlerts+=epGetAlerts(ep).length;});

  // Exchange point grid (like LPG stations)
  var epGrid='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin-bottom:24px">'
    +EXCHANGE_POINTS.map(function(ep){
      var epAlerts=epGetAlerts(ep);
      var lowCount=epAlerts.filter(function(a){return a.type==='low'}).length;
      var retCount=epAlerts.filter(function(a){return a.type==='retrieve'}).length;
      var latestDate=ep.records.length?ep.records[0].date:'';
      var isSelected=curEP===ep.id;
      return '<div onclick="selEP(\''+ep.id+'\')" style="background:'+(isSelected?'#f0fdfa':'#fff')+';border:2px solid '+(isSelected?'#0d9488':lowCount?'#dc2626':retCount?'#d97706':'var(--b)')+';border-radius:12px;padding:16px;cursor:pointer;transition:all .15s;-webkit-tap-highlight-color:transparent">'
        +'<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px">'
        +'<div style="flex:1;min-width:0">'
        +'<div style="font-size:15px;margin-bottom:3px">🔄</div>'
        +'<div style="font-weight:700;font-size:13px;color:'+(isSelected?'#0d9488':'#0D0F14')+'">'+esc(ep.name)+'</div>'
        +'<div style="font-size:11px;color:var(--m);margin-top:2px">'+esc(ep.location)+'</div>'
        +'</div>'
        +'<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">'
        +(lowCount?'<span style="background:#fee2e2;color:#dc2626;font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px">🚨 Low stock</span>':'')
        +(retCount&&!lowCount?'<span style="background:#fffbeb;color:#d97706;font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px">⚠️ Empties</span>':'')
        +'</div></div>'
        +'<div style="margin-top:10px;font-size:11px;color:var(--m)">'
        +(latestDate?'Last entry: <strong style="color:#0d9488">'+latestDate+'</strong> · '+ep.records.length+' record'+(ep.records.length!==1?'s':'')
          :'<span style="background:#f3f4f6;border-radius:6px;padding:5px 10px;display:inline-block;width:100%;text-align:center">No entries yet</span>')
        +'</div></div>';
    }).join('')
    // Add new exchange point card
    +'<div onclick="openAddEP()" style="background:#f9fafb;border:2px dashed var(--b);border-radius:12px;padding:16px;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:110px;-webkit-tap-highlight-color:transparent" onmouseover="this.style.background=\'#f0fdfa\'" onmouseout="this.style.background=\'#f9fafb\'">'
    +'<div style="font-size:24px">+</div>'
    +'<div style="font-size:12px;font-weight:600;color:var(--m)">Add Exchange Point</div>'
    +'</div>'
    +'</div>';

  var detail='';
  if(curEP){
    var ep=EXCHANGE_POINTS.find(function(e){return e.id===curEP});
    if(ep) detail=renderEPDetail(ep);
  }

  el.innerHTML=
    '<div class="ph"><div class="ptl">EaziGas Exchange Points</div>'
    +(totalAlerts?'<div style="background:#fee2e2;border:1.5px solid #dc2626;border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;color:#dc2626">⚠️ '+totalAlerts+' alert'+(totalAlerts>1?'s':'')+' across exchange points</div>':'')
    +'</div>'
    +'<div style="margin-bottom:14px;font-size:12px;color:var(--m);background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:10px 14px">🔄 <strong>EaziGas</strong> is the Ghana Government\'s Cylinder Recirculation Module. Click an exchange point below to view and record its daily stock.</div>'
    +epGrid
    +detail;
}

function selEP(id){
  curEP=(curEP===id)?null:id;
  reazigas();
  if(curEP){
    setTimeout(function(){
      var el=document.getElementById('ep-detail-'+id);
      if(el) el.scrollIntoView({behavior:'smooth',block:'start'});
    },50);
  }
}

function calcEpRow(epId,ci){
  var ob=Number((document.getElementById('ep-'+epId+'-'+ci+'-ob')||{}).value||0);
  var oe=Number((document.getElementById('ep-'+epId+'-'+ci+'-oe')||{}).value||0);
  var ts=Number((document.getElementById('ep-'+epId+'-'+ci+'-ts')||{}).value||0);
  var fr=Number((document.getElementById('ep-'+epId+'-'+ci+'-fr')||{}).value||0);
  var er=Number((document.getElementById('ep-'+epId+'-'+ci+'-er')||{}).value||0);
  var ed=Number((document.getElementById('ep-'+epId+'-'+ci+'-ed')||{}).value||0);
  var cf=Math.max(0,ob-ts+fr);
  var ce=Math.max(0,oe+er-ed);
  var elcf=document.getElementById('ep-'+epId+'-'+ci+'-cf');
  var elce=document.getElementById('ep-'+epId+'-'+ci+'-ce');
  if(elcf) elcf.textContent=cf+(cf<10?' ⚠️':'');
  if(elce) elce.textContent=ce+(ce>10?' ⚠️':'');
}

/* legacy calcEg kept for any external reference */
function calcEg(ci){calcEpRow(curEP||'',ci);}

function epSave(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep) return;
  var dateEl=document.getElementById('ep-date-'+epId);
  var date=dateEl?dateEl.value:today();
  if(!date){toast('error','Please select a date.');return;}
  var rows=EAZIGAS_CYLS.map(function(cyl,ci){
    var g=function(f){var el=document.getElementById('ep-'+epId+'-'+ci+'-'+f);return el?Number(el.value||0):0};
    return{cyl:cyl,ob:g('ob'),oe:g('oe'),ts:g('ts'),fr:g('fr'),er:g('er'),ed:g('ed')};
  });
  var existing=ep.records.find(function(r){return r.date===date});
  if(existing){existing.rows=rows}else{ep.records.unshift({date:date,rows:rows})}
  ep.viewDate=date;
  toast('success','Entry saved for '+esc(ep.name)+' — '+date+'.');
  reazigas();
}

function epSetView(epId,date){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(ep){ep.viewDate=date;reazigas();}
}

function epDelEntry(epId,date){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep) return;
  ep.records=ep.records.filter(function(r){return r.date!==date});
  ep.viewDate=ep.records.length?ep.records[0].date:null;
  toast('success','Entry deleted.');reazigas();
}

function epClearAll(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep) return;
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px">Clear all entries for '+esc(ep.name)+'?</div>'
    +'<div style="font-size:12px;color:var(--m);margin-bottom:18px">This will delete all saved records for this exchange point.</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnd btnmd" onclick="doEpClear(\''+epId+'\')">Clear All</button></div></div>');
}
function doEpClear(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(ep){ep.records=[];ep.viewDate=null;}
  cmov();toast('success','Records cleared.');reazigas();
}

function openAddEP(){
  omov('<div style="padding:22px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">+ Add Exchange Point</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Exchange Point Name</label><input id="nep-name" placeholder="e.g. Madina Exchange" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Location</label><input id="nep-loc" placeholder="e.g. Madina, Greater Accra" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveNewEP()">Add Exchange Point</button>'
    +'</div></div>');
}

function saveNewEP(){
  var name=document.getElementById('nep-name').value.trim();
  var loc=document.getElementById('nep-loc').value.trim();
  if(!name){toast('error','Exchange point name required.');return;}
  var ep={id:uid('EP'),name:name,location:loc,records:[],viewDate:null};
  EXCHANGE_POINTS.push(ep);
  cmov();curEP=ep.id;toast('success',esc(name)+' added!');reazigas();
}

function openEditEP(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep) return;
  omov('<div style="padding:22px">'
    +'<div style="font-weight:700;font-size:15px;margin-bottom:16px">✏️ Edit Exchange Point</div>'
    +'<div style="display:flex;flex-direction:column;gap:12px">'
    +'<div class="fld"><label>Name</label><input id="eep-name" value="'+esc(ep.name)+'" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'<div class="fld"><label>Location</label><input id="eep-loc" value="'+esc(ep.location)+'" style="border:1.5px solid var(--b);border-radius:7px;padding:9px 11px;font-size:13px;width:100%"/></div>'
    +'</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:18px">'
    +'<button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnp btnmd" onclick="saveEditEP(\''+epId+'\')">Save Changes</button>'
    +'</div></div>');
}

function saveEditEP(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep) return;
  var name=document.getElementById('eep-name').value.trim();
  var loc=document.getElementById('eep-loc').value.trim();
  if(!name){toast('error','Name required.');return;}
  ep.name=name;ep.location=loc;
  cmov();toast('success','Updated.');reazigas();
}

function confirmDeleteEP(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep) return;
  omov('<div style="padding:22px"><div style="font-weight:700;font-size:14px;margin-bottom:8px">Remove '+esc(ep.name)+'?</div>'
    +'<div style="font-size:12px;color:var(--m);margin-bottom:18px">This will permanently delete this exchange point and all its records.</div>'
    +'<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn btng btnmd" onclick="cmov()">Cancel</button>'
    +'<button class="btn btnd btnmd" onclick="doDeleteEP(\''+epId+'\')">Remove</button></div></div>');
}

function doDeleteEP(epId){
  EXCHANGE_POINTS=EXCHANGE_POINTS.filter(function(e){return e.id!==epId});
  if(curEP===epId) curEP=null;
  cmov();toast('success','Exchange point removed.');reazigas();
}

function epPrint(epId){
  var ep=EXCHANGE_POINTS.find(function(e){return e.id===epId});
  if(!ep||!ep.viewDate){toast('error','Select a date to print.');return;}
  var rec=ep.records.find(function(r){return r.date===ep.viewDate});
  if(!rec) return;

  // Build table rows with new columns
  var rows=EAZIGAS_CYLS.map(function(cyl,ci){
    var r=rec.rows[ci]||{ob:0,oe:0,ts:0,fr:0,er:0,ed:0};
    var cf=Math.max(0,Number(r.ob||0)-Number(r.ts||0)+Number(r.fr||0));
    var ce=Math.max(0,Number(r.oe||0)+Number(r.er||0)-Number(r.ed||0));
    var cfStyle='padding:9px 12px;text-align:center;font-weight:700;background:#dbeafe;color:'+(cf<10?'#dc2626':'#1e3a5f');
    var ceStyle='padding:9px 12px;text-align:center;font-weight:700;background:#dbeafe;color:'+(ce>10?'#d97706':'#1e3a5f');
    return '<tr>'
      +'<td style="padding:9px 12px;font-weight:700;border-bottom:1px solid #e2e8f0">'+esc(cyl)+'</td>'
      +'<td style="padding:9px 12px;text-align:center;border-bottom:1px solid #e2e8f0">'+r.ob+'</td>'
      +'<td style="padding:9px 12px;text-align:center;border-bottom:1px solid #e2e8f0">'+r.oe+'</td>'
      +'<td style="padding:9px 12px;text-align:center;border-bottom:1px solid #e2e8f0">'+r.ts+'</td>'
      +'<td style="padding:9px 12px;text-align:center;border-bottom:1px solid #e2e8f0">'+(r.fr||0)+'</td>'
      +'<td style="padding:9px 12px;text-align:center;border-bottom:1px solid #e2e8f0">'+(r.er||0)+'</td>'
      +'<td style="padding:9px 12px;text-align:center;border-bottom:1px solid #e2e8f0">'+(r.ed||0)+'</td>'
      +'<td style="'+cfStyle+';border-bottom:1px solid #bfdbfe">'+cf+(cf<10?' ⚠️':'')+'</td>'
      +'<td style="'+ceStyle+';border-bottom:1px solid #bfdbfe">'+ce+(ce>10?' ⚠️':'')+'</td>'
      +'</tr>';
  }).join('');

  var win=window.open('','_blank','width=780,height=720');
  win.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"/><title>EaziGas Daily Report — '+esc(ep.name)+'</title>'
    +'<style>'
    +'*{box-sizing:border-box;margin:0;padding:0}'
    +'body{font-family:Arial,sans-serif;padding:28px 32px;color:#0f172a;font-size:12px;background:#fff}'
    +'.header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:22px;padding-bottom:14px;border-bottom:3px solid #1e3a5f}'
    +'.subheader{display:flex;gap:0;margin-bottom:0}'
    +'table{width:100%;border-collapse:collapse}'
    +'.thead-top th{font-size:10px;font-weight:800;text-align:center;letter-spacing:.5px;text-transform:uppercase;padding:7px 10px;border:1px solid #bfdbfe}'
    +'.thead-sub th{font-size:9px;font-weight:700;text-align:center;letter-spacing:.3px;text-transform:uppercase;padding:5px 8px;border:1px solid #bfdbfe}'
    +'tbody td{font-size:12px;border:1px solid #e2e8f0}'
    +'tbody tr:nth-child(even){background:#f8faff}'
    +'.th-date{background:#1e3a5f;color:#fff}'
    +'.th-open{background:#2563eb;color:#fff}'
    +'.th-sales{background:#1e40af;color:#fff}'
    +'.th-recv{background:#1d4ed8;color:#fff}'
    +'.th-disp{background:#3b82f6;color:#fff}'
    +'.th-close{background:#1e3a5f;color:#fff}'
    +'.th-open-s{background:#dbeafe;color:#1e3a5f}'
    +'.th-sales-s{background:#bfdbfe;color:#1e40af}'
    +'.th-recv-s{background:#93c5fd;color:#1e3a5f}'
    +'.th-disp-s{background:#bfdbfe;color:#1e40af}'
    +'.th-close-s{background:#1e3a5f;color:#fff}'
    +'.footer-note{margin-top:14px;font-size:10px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px}'
    +'.sig-row{display:grid;grid-template-columns:1fr 1fr;gap:60px;margin-top:36px}'
    +'.sig-line{border-top:1.5px solid #1e3a5f;padding-top:5px;font-size:11px;color:#64748b;text-align:center}'
    +'@media print{button{display:none}body{padding:18px}}'
    +'</style></head><body>'

    // ── HEADER ──
    +'<div class="header">'
    +'<div>'
    +'<div style="background:#1e3a5f;border-radius:10px;padding:6px 16px;display:inline-flex;align-items:center;margin-bottom:8px">'
    +'<img src="https://i0.wp.com/henosenergy.com/wp/wp-content/uploads/2023/10/Henos-Logo-White1.png?fit=1000%2C416&ssl=1" alt="Henos Energy" style="height:38px;display:block"/>'
    +'</div>'
    +'<div style="font-size:9px;color:#64748b;text-transform:uppercase;letter-spacing:.6px">Energizing Progress &nbsp;·&nbsp; Ghana</div>'
    +'<div style="font-size:10px;color:#64748b;margin-top:3px">Tel: +233 XXX XXX XXXX &nbsp;|&nbsp; info@henosenergy.com</div>'
    +'</div>'
    +'<div style="text-align:right">'
    +'<div style="font-size:18px;font-weight:900;color:#1e3a5f;letter-spacing:-.5px">EaziGas Daily Report</div>'
    +'<div style="font-size:13px;font-weight:700;color:#2563eb;margin-top:3px">'+esc(ep.name)+'</div>'
    +'<div style="font-size:11px;color:#64748b;margin-top:2px">📍 '+esc(ep.location)+'</div>'
    +'<div style="font-size:11px;color:#64748b;margin-top:2px">Date: <strong style="color:#1e3a5f">'+esc(rec.date)+'</strong></div>'
    +'<div style="font-size:9px;color:#94a3b8;margin-top:2px;text-transform:uppercase;letter-spacing:.5px">Ghana Cylinder Recirculation Module</div>'
    +'</div></div>'

    // ── TABLE ──
    +'<table>'
    +'<thead>'
    +'<tr class="thead-top">'
    +'<th rowspan="2" class="th-date" style="text-align:left;min-width:90px">Cylinder</th>'
    +'<th colspan="2" class="th-open">Opening Balance</th>'
    +'<th colspan="1" class="th-sales">Total Sales</th>'
    +'<th colspan="2" class="th-recv">Received</th>'
    +'<th colspan="1" class="th-disp">Dispatched</th>'
    +'<th colspan="2" class="th-close">Closing Balance</th>'
    +'</tr>'
    +'<tr class="thead-sub">'
    +'<th class="th-open-s">Filled</th>'
    +'<th class="th-open-s">Empty</th>'
    +'<th class="th-sales-s">Filled Swapped</th>'
    +'<th class="th-recv-s">Filled</th>'
    +'<th class="th-recv-s">Empties</th>'
    +'<th class="th-disp-s">Empties</th>'
    +'<th class="th-close-s">Filled</th>'
    +'<th class="th-close-s">Empty</th>'
    +'</tr>'
    +'</thead>'
    +'<tbody>'+rows+'</tbody>'
    +'</table>'

    // ── FOOTER NOTES ──
    +'<div class="footer-note">'
    +'<strong>Formulas:</strong> Closing Filled = Opening Filled − Sales + Filled Received &nbsp;|&nbsp; Closing Empty = Opening Empty + Empties Received − Dispatched<br/>'
    +'<strong>Key:</strong> ⚠️ Red closing filled = below 10 (restock needed) &nbsp;|&nbsp; ⚠️ Orange closing empty = above 10 (dispatch for refill)'
    +'</div>'

    // ── SIGNATURES ──
    +'<div class="sig-row">'
    +'<div class="sig-line">Prepared By &amp; Date</div>'
    +'<div class="sig-line">Authorised By &amp; Date</div>'
    +'</div>'

    +'<div style="margin-top:28px;text-align:center">'
    +'<button onclick="window.print()" style="background:#1e3a5f;color:#fff;border:none;border-radius:8px;padding:10px 32px;font-size:14px;font-weight:700;cursor:pointer;letter-spacing:.3px">🖨️ Print Report</button>'
    +'</div>'
    +'</body></html>');
  win.document.close();
}

/* legacy egSave / egSetView / egDelEntry / egClearAll / egPrint kept as no-ops to avoid JS errors */
function egSave(){if(curEP)epSave(curEP);}
function egSetView(d){if(curEP)epSetView(curEP,d);}
function egDelEntry(d){if(curEP)epDelEntry(curEP,d);}
function egClearAll(){if(curEP)epClearAll(curEP);}
function doEgClear(){if(curEP)doEpClear(curEP);}
function egPrint(){if(curEP)epPrint(curEP);}


import { KEY, seed, id, permissions, report, answer } from './data.js';
const json=(data,status=200)=>new Response(status===204?null:JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
export function createDemoService(storage, now=()=>Date.now()) {
 let db; try {const saved=JSON.parse(storage?.getItem(KEY)||'null');db=saved?.version===1&&Array.isArray(saved.tasks)&&Array.isArray(saved.users)?saved:seed(now());}catch{db=seed(now());}
 const persist=()=>{try{storage?.setItem(KEY,JSON.stringify(db));}catch{/* session still works with storage disabled or full */}};
 const uuid=()=>crypto.randomUUID(); const stamp=()=>new Date(now()).toISOString();
 const error=(message,status=400)=>json({error:{code:'DEMO_INPUT',message}},status);
 const changed=()=>{persist();if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('taskflow:analytics-changed',{detail:{workspaceId:id(100)}}));};
 const find=(items,key)=>items.find(x=>x.id===key);
 async function handle(input,init={}) {
  const url=new URL(typeof input==='string'?input:input.url,'https://showcase.local'),path=url.pathname,method=(init.method||'GET').toUpperCase(),parts=path.split('/').filter(Boolean),isGet=method==='GET';
  let body={};if(typeof init.body==='string'){try{body=JSON.parse(init.body);}catch{return error('Invalid demo request.');}}
  if(path==='/api/auth/signup'){
   if(typeof body.username!=='string'||!/^[a-zA-Z0-9_-]{3,30}$/.test(body.username))return error('Choose a valid username.');
   // Only display fields are saved. Passwords are never retained by the demo.
   db.users[0].username=body.username;db.users[0].email=body.email;changed();
   return json({user:db.users[0]},201);
  }
  if(path==='/api/me'||path==='/api/auth/login')return json({user:db.users[0]});
  if(path==='/api/status')return json({status:'operational',database:'available',checkedAt:stamp(),demo:true});
  if(path==='/api/ready')return json({status:'ready',demo:true});
  if(path==='/api/health')return json({status:'ok',service:'browser-demo',demo:true});
  if(path==='/api/auth/logout'||path==='/api/presence')return json({ok:true});
  if(path==='/api/account') {
   if(method==='DELETE'){db=seed(now());changed();return json(null,204);}
   if(!isGet){if(body.username&&!/^[a-zA-Z0-9_-]{3,30}$/.test(body.username))return error('Choose a valid username.');Object.assign(db.users[0],body);if(body.coverStyle)db.users[0].coverUrl=null;changed();}
   return json({user:db.users[0]});
  }
  if(path.startsWith('/api/account/')){
   const field=parts[2]==='cover'?'coverUrl':'avatarUrl';
   if(method==='DELETE'){db.users[0][field]=null;changed();return json(null,204);}
   if(init.body instanceof Blob){if(!['image/png','image/jpeg','image/webp'].includes(init.body.type)||init.body.size>5*1024*1024)return error('Choose a small PNG, JPG or WebP image.');const bytes=new Uint8Array(await init.body.arrayBuffer());let binary='';for(const b of bytes)binary+=String.fromCharCode(b);db.users[0][field]=`data:${init.body.type};base64,${btoa(binary)}`;changed();return json({user:db.users[0]});}
  }
  if(path==='/api/notifications/unread-count')return json({count:db.notifications.filter(n=>!n.readAt).length,unreadCount:db.notifications.filter(n=>!n.readAt).length});
  if(path.startsWith('/api/notifications')){if(!isGet){db.notifications.forEach(n=>{if(parts[2]==='read-all'||parts[2]===n.id)n.readAt=stamp();});changed();}return json({notifications:db.notifications,nextCursor:null});}
  if(path==='/api/friends')return json({friends:db.friends});
  if(path.startsWith('/api/friends/')){db.friends=db.friends.filter(f=>f.friendshipId!==parts[2]);changed();return json(null,204);}
  if(path==='/api/friend-requests'){if(!isGet){db.requests.push({id:uuid(),requesterId:id(1),addresseeId:body.userId});changed();}return json({requests:db.requests});}
  if(path.startsWith('/api/friend-requests/')){db.requests=db.requests.filter(r=>r.id!==parts[2]);changed();return json({ok:true});}
  if(path==='/api/directory')return json({users:db.users.filter(u=>`${u.username} ${u.displayName}`.toLowerCase().includes((url.searchParams.get('q')||'').toLowerCase().replace('@','')))});
  if(parts[1]==='users')return json({user:find(db.users,parts[2])||db.users[1]});
  if(path.startsWith('/api/admin'))return error('Platform administration is not available in this public demo.',403);
  if(path.startsWith('/api/me/goals')){
   let goal=find(db.goals,parts[3]);
   if(method==='POST'){if(!body.title?.trim())return error('Give your goal a title.');goal={id:uuid(),...body,progress:0,createdAt:stamp()};db.goals.push(goal);}
   if(method==='PATCH'&&goal){if(!Number.isFinite(body.progress)||body.progress<0||body.progress>100)return error('Progress must be between 0 and 100.');Object.assign(goal,body);}
   if(method==='DELETE')db.goals=db.goals.filter(g=>g.id!==parts[3]);
   if(!isGet)changed();return json(parts[3]||!isGet?{goal}:{goals:db.goals},method==='POST'?201:200);
  }
  if(path==='/api/workspaces'){
   if(isGet)return json({workspaces:db.workspaces});
   if(!body.name?.trim())return error('Give your workspace a name.');
   const workspace={id:uuid(),...body,type:'TEAM',ownerId:id(1),memberCount:1,createdAt:stamp()};db.workspaces.push(workspace);changed();return json({workspace},201);
  }
  if(parts[1]==='workspaces'){
   const wsId=parts[2],ws=find(db.workspaces,wsId),resource=parts[3],key=parts[4];if(!ws)return error('This sample workspace no longer exists. Reset demo to restore it.',404);
   if(!resource){if(method==='DELETE'){db.workspaces=db.workspaces.filter(w=>w.id!==wsId);changed();return json(null,204);}if(method==='PATCH'){if(!body.name?.trim())return error('Workspace name is required.');Object.assign(ws,body);changed();}return json({workspace:ws});}
   if(resource==='access')return json({memberId:id(20),role:{id:id(200),name:'Owner'},permissions});
   if(resource==='projects'){
    if(isGet)return json({projects:db.projects.filter(p=>p.workspaceId===wsId)});
    if(!body.name?.trim())return error('Project name is required.');const project={id:uuid(),workspaceId:wsId,...body,visibility:'WORKSPACE',createdAt:stamp()};db.projects.push(project);changed();return json({project},201);
   }
   if(resource==='members'){
    if(method==='DELETE'){db.members=db.members.filter(m=>m.id!==key);changed();return json(null,204);}
    if(method==='PUT'){const member=find(db.members,key);if(member)member.roleId=body.roleId;changed();return json({member});}
    return json({members:wsId===id(101)?db.members.slice(0,1):db.members});
   }
   if(resource==='roles'){
    let role=find(db.roles,key);
    if(method==='POST'){role={id:uuid(),workspaceId:wsId,isSystem:false,...body};db.roles.push(role);}
    if(method==='PUT'&&role)Object.assign(role,body);
    if(method==='DELETE')db.roles=db.roles.filter(r=>r.id!==key);
    if(!isGet)changed();return json(isGet?{roles:db.roles}:{role});
   }
   if(resource==='invitations')return json({token:'DEMO-INVITATION-NOT-VALID-OUTSIDE-THIS-SHOWCASE',invitation:{id:uuid(),...body,expiresAt:new Date(now()+86400000).toISOString()}},201);
   if(resource==='api-keys'){
    if(isGet)return json({keys:db.keys});
    if(method==='DELETE'){const keyRow=find(db.keys,key);if(keyRow)keyRow.revokedAt=stamp();changed();return json(null,204);}
    if(!body.name?.trim())return error('Give the token a name.');const token={id:uuid(),...body,prefix:'demo_only',createdAt:stamp(),expiresAt:new Date(now()+(body.expiresInDays||90)*86400000).toISOString()};db.keys.push(token);changed();return json({key:token,token:'DEMO_ONLY_NOT_A_REAL_API_CREDENTIAL_'+uuid()},201);
   }
   if(resource==='analytics'){
    const data=report(db,wsId,url.searchParams,now());
    if(key==='export'){const escape=v=>'"'+String(v??'').replaceAll('"','""')+'"';const lines=['Project,Total,Completed,Open,Completion rate',...data.projects.map(p=>[p.name,p.total,p.completed,p.open,p.completionRate].map(escape).join(','))];return new Response(lines.join('\r\n'),{headers:{'Content-Type':'text/csv'}});}
    return json(data);
   }
   if(resource==='conversations'){
    if(isGet)return json({conversations:db.conversations.filter(c=>c.workspaceId===wsId)});
    const conversation={id:uuid(),workspaceId:wsId,...body,createdAt:stamp()};db.conversations.push(conversation);changed();return json({conversation},201);
   }
   if(resource==='assistant'){
    const conversationId=parts[5];
    if(parts[6]==='messages'){
     if(!isGet){const [content,title]=answer(body.question||'');db.assistantMessages.push({id:uuid(),conversationId,role:'USER',content:body.question,createdAt:stamp()},{id:uuid(),conversationId,role:'ASSISTANT',content,citations:content.startsWith('I do not')?[]:[{number:1,title,excerpt:content.replace(' [1]','')}],createdAt:stamp()});changed();}
     return json({messages:db.assistantMessages.filter(m=>m.conversationId===conversationId),nextCursor:null});
    }
    if(isGet)return json({conversations:db.assistantConversations.filter(c=>c.workspaceId===wsId),nextCursor:null});
    const conversation={id:uuid(),workspaceId:wsId,...body,createdAt:stamp()};db.assistantConversations.unshift(conversation);changed();return json({conversation},201);
   }
  }
  if(parts[1]==='projects'){
   const projectId=parts[2],project=find(db.projects,projectId);
   if(parts[3]==='tasks'){
    if(isGet)return json({tasks:db.tasks.filter(t=>t.projectId===projectId)});
    if(!body.title?.trim()||body.title.length>200)return error('Task title must be 1–200 characters.');
    const task={id:uuid(),projectId,description:'',status:'TODO',priority:'MEDIUM',assigneeId:id(20),version:1,createdAt:stamp(),updatedAt:stamp(),...body};db.tasks.push(task);changed();return json({task},201);
   }
   if(method==='DELETE'){if(body.confirmation!==project?.name)return error('Type the project name to confirm.');db.projects=db.projects.filter(p=>p.id!==projectId);db.tasks=db.tasks.filter(t=>t.projectId!==projectId);changed();return json(null,204);}return json({project});
  }
  if(parts[1]==='tasks'){
   const task=find(db.tasks,parts[2]);if(!task)return error('Task not found.',404);
   if(method==='DELETE'){db.tasks=db.tasks.filter(t=>t.id!==task.id);changed();return json(null,204);}
   if(method==='PATCH'){
    if(body.version!==task.version)return error('This task changed. Refresh and try again.',409);
    if(body.title!==undefined&&(!body.title.trim()||body.title.length>200))return error('Task title must be 1–200 characters.');
    if(body.status&&!['TODO','IN_PROGRESS','IN_REVIEW','DONE','CANCELLED'].includes(body.status))return error('Choose a valid task status.');
    Object.assign(task,body,{version:task.version+1,updatedAt:stamp()});task.completedAt=task.status==='DONE'?stamp():null;changed();
   }return json({task});
  }
  return error('This server-only feature is not connected in the browser demo.',501);
 }
 function socket(){
  const events=new Map();const trigger=(name,...args)=>[...(events.get(name)||[])].forEach(f=>f(...args));
  const s={connected:false,on(name,f){if(!events.has(name))events.set(name,new Set());events.get(name).add(f);return s;},off(name,f){events.get(name)?.delete(f);return s;},once(name,f){const one=(...a)=>{s.off(name,one);f(...a);};return s.on(name,one);},connect(){queueMicrotask(()=>{s.connected=true;trigger('connect');});return s;},disconnect(){s.connected=false;trigger('disconnect');},timeout(){return s;},emit(name,payload,ack){let data={};if(name==='chat:history')data={messages:db.messages.filter(m=>m.conversationId===payload.conversationId),nextCursor:null};if(name==='chat:send'){const conversation=find(db.conversations,payload.conversationId);const message={id:payload.clientMessageId,conversationId:payload.conversationId,workspaceId:conversation?.workspaceId||id(100),senderId:id(20),sender:db.users[0],body:payload.body,createdAt:stamp()};if(!db.messages.some(m=>m.id===message.id))db.messages.push(message);if(conversation)conversation.lastMessage=message;changed();data={message};}queueMicrotask(()=>ack?.(null,{ok:true,data}));return s;}};return s;
 }
 return {handle,socket,snapshot:()=>structuredClone(db),reset(){db=seed(now());persist();}};
}
export function installDemo(){
 const safely=()=>{try{return localStorage;}catch{return null;}};const service=createDemoService(safely());
 const native=window.fetch.bind(window);window.__taskflowDemo=service;window.__demoUnhandled=[];
 window.fetch=async(input,init)=>{const u=new URL(typeof input==='string'?input:input.url,location.origin);if(u.origin===location.origin&&u.pathname.startsWith('/api/')){const response=await service.handle(input,init);if(response.status===501)window.__demoUnhandled.push(u.pathname);return response;}return native(input,init);};
 window.io=()=>service.socket();
 const mark=()=>{document.cookie='taskflow_known=1; Path=/; SameSite=Lax';};
 const route=location.hash.replace(/^#\/?/,'').split('/')[0];
 // The original public and account screens stay visible. Direct app links
 // enter the local sample workspace without adding controls to the frontend.
 if(route&&!['home','privacy','terms','status','design'].includes(route)&&!['/login','/signup'].includes(location.pathname))mark();
 document.addEventListener('click',event=>{
  const link=event.target.closest?.('a[href]');
  if(link&&/^\/api\/users\/auth\/(google|github)$/.test(link.getAttribute('href'))){event.preventDefault();mark();location.assign('/#/spaces');}
 });
 try{if(!localStorage.getItem('taskflow_real_ws'))localStorage.setItem('taskflow_real_ws',id(100));}catch{}
}

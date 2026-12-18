import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
const places=JSON.parse(readFileSync('campus-data/places.json'))
const sessions=new Map(),posts=[],news=[{id:'welcome',title:'Welcome to CampusConnect',content:'Explore the sample directory and find Room 101.',status:'PUBLISHED',publisher:'CampusConnect demo'}]
const users=['a1','s1','s2','u1','o1'].map(uid=>({uid,displayName:'Demo '+uid.toUpperCase(),role:uid==='a1'?'ADMIN':'STUDENT',accountStatus:'ACTIVE',verificationStatus:uid==='u1'?'UNVERIFIED':'VERIFIED'}))
const audit=[],queue=[]
function dispatch(path,b,uid){
 const user=users.find(u=>u.uid===uid)
 if(path==='login'){
 const u=users.find(x=>x.uid+'@example.invalid'===b.email)
 if(!u||b.password!=='demo-only-'+u.uid)throw Error()
 const idToken=randomUUID();sessions.set(idToken,u.uid);return {idToken}
 }
 if(path==='news')return {items:news.filter(x=>x.status==='PUBLISHED')}
 if(path==='places')return {places:places.filter(x=>x.isPublished)}
 if(!user||user.accountStatus!=='ACTIVE')throw Error()
 if(path==='me')return user
 if(path==='posts/feed'&&user.verificationStatus==='VERIFIED')return {items:posts.filter(x=>x.status==='PUBLISHED')}
 if(path==='posts/save'&&user.verificationStatus==='VERIFIED'){
 posts.unshift({id:randomUUID(),title:b.title,description:b.description,type:b.type,locationLabel:b.locationLabel,incidentDate:new Date().toISOString().slice(0,10),status:'PENDING_REVIEW'});return {}
 }
 if(user.role!=='ADMIN')throw Error()
 const record=()=>audit.unshift({id:randomUUID(),action:path,actorId:uid,resourcePath:'Local preview',date:new Date().toISOString()})
 const pending=posts.filter(p=>p.status==='PENDING_REVIEW')
 switch(path){
 case 'admin/overview':return {Verification:0,Listings:pending.length,Reports:0,Clubs:0}
 case 'admin/queue':return {requests:queue}
 case 'admin/posts/queue':return {items:pending}
 case 'admin/posts/review':pending.find(p=>p.id===b.postId).status=b.decision==='APPROVE'?'PUBLISHED':'REJECTED';break
 case 'admin/places':return {places}
 case 'admin/place':Object.assign(places.find(p=>p.id===b.id),{name:b.name,isPublished:b.isPublished});break
 case 'admin/users':return {items:users}
 case 'admin/users/status':users.find(u=>u.uid===b.uid&&u.role==='STUDENT').accountStatus=b.status;break
 case 'admin/audit':return {items:audit}
 case 'admin/reports':return {items:[]}
 case 'admin/organizations/list':return {items:[],orgs:[],members:[]}
 case 'announcements/mine':return {items:news}
 case 'announcements/save':news.unshift({id:randomUUID(),title:b.title,content:b.content,publisher:'CampusConnect demo',status:'DRAFT'});break
 case 'announcements/publish':case 'announcements/archive':news.find(n=>n.id===b.id).status=path.endsWith('publish')?'PUBLISHED':'ARCHIVED';break
 default:throw Error()
 }
 record();return {ok:true}
}
const web=await createServer({root:'admin-web',server:{host:'127.0.0.1',port:5193,strictPort:true},plugins:[{name:'browser-preview',configureServer(server){
 server.middlewares.use(async(req,res,next)=>{
 if(!['localhost:5193','127.0.0.1:5193'].includes(req.headers.host))return res.writeHead(403).end()
 if(req.url==='/app')req.url='/student-preview.html'
 const login=req.url.startsWith('/identitytoolkit.googleapis.com/')
 if(!login&&!req.url.startsWith('/api/v1/'))return next()
 try{
 if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))throw Error()
 let raw='';req.setEncoding('utf8')
 for await(const part of req){raw+=part;if(raw.length>8192)throw Error()}
 const result=dispatch(login?'login':req.url.slice(8),JSON.parse(raw),sessions.get(req.headers.authorization?.slice(7)))
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(result))
 }catch{res.writeHead(403).end()}
 })
}}]})
await web.listen()
web.printUrls()

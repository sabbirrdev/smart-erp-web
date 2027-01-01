export type ModuleId = 'HRM' | 'TASKS' | 'CHAT' | 'PROJECTS' | 'FINANCE' | 'INVENTORY' | 'CRM' | 'OPERATIONS' | 'MARKETING' | 'DESIGN' | 'DEVELOPMENT' | 'PRODUCTION' | 'LOGISTICS'
export type PermissionAction = 'view' | 'create' | 'update' | 'delete' | 'approve' | 'manage'
export interface ModuleDefinition { id: ModuleId; name: string; description: string; category: string; version: string; dependencies: ModuleId[]; features: string[]; core?: boolean }
export interface RoleDefinition { id: string; name: string; description: string; system: boolean; permissions: string[] }
export interface PlanDefinition { id: string; name: string; description: string; price: number; interval: string; modules: ModuleId[]; userLimit: number; popular?: boolean }
export interface PlatformState { activeModules: ModuleId[]; planId: string; roles: RoleDefinition[]; currentRoleId: string; companyName: string }
export const moduleRegistry: ModuleDefinition[] = [
 {id:'HRM',name:'HR Management',description:'Employee lifecycle, attendance, leave, payroll and performance.',category:'People',version:'1.0.0',dependencies:[],features:['Employee directory','Attendance & shifts','Leave approvals','Payroll processing','Performance & KPI'],core:true},
 {id:'TASKS',name:'Task Management',description:'Plan work, track projects and coordinate cross-functional teams.',category:'Productivity',version:'1.0.0',dependencies:[],features:['Task boards','Projects','Workflows','Activity history']},
 {id:'CHAT',name:'Communication',description:'Company channels, direct messages and announcements.',category:'Collaboration',version:'1.0.0',dependencies:[],features:['Team channels','Direct messages','Announcements','Notifications']},
 {id:'PROJECTS',name:'Project Management',description:'Project portfolios, milestones, budgets and resource planning.',category:'Productivity',version:'planned',dependencies:['TASKS'],features:['Project portfolio','Milestones','Resource planning']},
 {id:'FINANCE',name:'Finance & Accounting',description:'Accounts, expenses, invoices, journals and financial reports.',category:'Operations',version:'planned',dependencies:[],features:['Chart of accounts','Expenses','Invoicing','Financial reports']},
 {id:'INVENTORY',name:'Inventory',description:'Products, stock movements, warehouses and purchasing.',category:'Operations',version:'planned',dependencies:[],features:['Products','Warehouses','Stock ledger','Purchase orders']},
 {id:'CRM',name:'CRM',description:'Leads, contacts, opportunities and customer activities.',category:'Sales',version:'planned',dependencies:[],features:['Leads','Contacts','Pipeline','Customer activities']},
 {id:'OPERATIONS',name:'Operations Management',description:'Daily coordination, team handovers and operational oversight.',category:'Management',version:'1.0.0',dependencies:[],features:['Daily operations','Team coordination','Management reports']},
 {id:'MARKETING',name:'Marketing & CRM',description:'Buyer inquiries, lead generation, campaigns and follow-ups.',category:'Sales',version:'1.0.0',dependencies:[],features:['Buyer inquiries','Lead pipeline','Campaigns','Follow-ups']},
 {id:'DESIGN',name:'Design & Graphics',description:'Creative briefs, artwork, mockups, tech packs and approvals.',category:'Product',version:'1.0.0',dependencies:[],features:['Design projects','Artwork','Tech packs','Approvals']},
 {id:'DEVELOPMENT',name:'Product Development',description:'Product specifications, samples and development handover.',category:'Product',version:'1.0.0',dependencies:[],features:['Style development','Sample tracking','Specifications','Buyer feedback']},
 {id:'PRODUCTION',name:'Production Management',description:'Factory sourcing, production orders, updates and quality control.',category:'Manufacturing',version:'1.0.0',dependencies:[],features:['Factory sourcing','Production orders','Production tracking','QC reports','Packing lists']},
 {id:'LOGISTICS',name:'Logistics & Shipment',description:'Shipping documents, dispatch, shipment tracking and delivery.',category:'Supply Chain',version:'1.0.0',dependencies:[],features:['Shipping documents','Dispatch','Tracking','Delivery updates']},
]
const all = (module:ModuleId) => ['view','create','update','delete','approve','manage'].map(a=>`${module.toLowerCase()}.${a}`)
const defaultRoles:RoleDefinition[] = [
 {id:'owner',name:'Owner',description:'Full access to workspace, billing and all enabled modules.',system:true,permissions:['*']},
 {id:'admin',name:'Administrator',description:'Manage people, settings and enabled business modules.',system:true,permissions:['workspace.manage',...moduleRegistry.flatMap(m=>all(m.id))]},
 {id:'hr-manager',name:'HR Manager',description:'Manage HR records, attendance, leave and payroll.',system:false,permissions:['hrm.view','hrm.create','hrm.update','hrm.approve','hrm.manage']},
 {id:'employee',name:'Employee',description:'View own employee information and collaborate on tasks.',system:true,permissions:['hrm.view','tasks.view','tasks.create','chat.view','chat.create']},
 {id:'team-lead',name:'Team Lead',description:'Coordinate team tasks and approve assigned work.',system:false,permissions:['tasks.view','tasks.create','tasks.update','tasks.approve','chat.view','chat.create','hrm.view']},
]
export const plans:PlanDefinition[] = [
 {id:'hrm-starter',name:'HRM Starter',description:'A focused people operations workspace.',price:1490,interval:'month',modules:['HRM'],userLimit:25},
 {id:'business',name:'Business',description:'HR, tasks and communication for growing teams.',price:3990,interval:'month',modules:['HRM','TASKS','CHAT'],userLimit:100,popular:true},
 {id:'enterprise',name:'Enterprise',description:'Full business ERP access for larger organizations.',price:9990,interval:'month',modules:['HRM','TASKS','CHAT','OPERATIONS','MARKETING','DESIGN','DEVELOPMENT','PRODUCTION','LOGISTICS','FINANCE','INVENTORY','CRM','PROJECTS'],userLimit:500},
]
const KEY='smart-erp.platform.v1'
const allModuleIds: ModuleId[] = ['HRM','TASKS','CHAT','PROJECTS','FINANCE','INVENTORY','CRM','OPERATIONS','MARKETING','DESIGN','DEVELOPMENT','PRODUCTION','LOGISTICS']
const initial:PlatformState={activeModules:allModuleIds,planId:'enterprise',roles:defaultRoles,currentRoleId:'owner',companyName:'MSR Technologies'}
function read():PlatformState { try { const raw=localStorage.getItem(KEY); if(!raw)return initial; const parsed=JSON.parse(raw) as PlatformState; return {...initial,...parsed,roles:parsed.roles?.length?parsed.roles:defaultRoles} } catch { return initial } }
let state:PlatformState=read(); const listeners=new Set<()=>void>()
const emit=()=>{localStorage.setItem(KEY,JSON.stringify(state));listeners.forEach(fn=>fn())}
export const platformStore={get:()=>state,subscribe:(fn:()=>void)=>{listeners.add(fn);return()=>listeners.delete(fn)},set:(next:PlatformState)=>{state=next;emit()},toggleModule:(id:ModuleId)=>{const enabled=state.activeModules.includes(id);if(enabled&&id==='HRM')return;const def=moduleRegistry.find(m=>m.id===id)!;if(!enabled&&def.dependencies.some(d=>!state.activeModules.includes(d)))return;state={...state,activeModules:enabled?state.activeModules.filter(x=>x!==id):[...state.activeModules,id]};emit()},setPlan:(plan:PlanDefinition)=>{state={...state,planId:plan.id,activeModules:plan.modules};emit()},saveRole:(role:RoleDefinition)=>{const exists=state.roles.some(r=>r.id===role.id);state={...state,roles:exists?state.roles.map(r=>r.id===role.id?role:r):[...state.roles,role]};emit()},setCurrentRole:(id:string)=>{state={...state,currentRoleId:id};emit()},reset:()=>{state=initial;emit()}}
export function hasPermission(permission:string, roleId=state.currentRoleId){const role=state.roles.find(r=>r.id===roleId);return !!role&&(role.permissions.includes('*')||role.permissions.includes(permission)||role.permissions.includes('workspace.manage'))}
export function moduleEnabled(id:ModuleId){return state.activeModules.includes(id)}

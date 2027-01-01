import * as T from './three.mjs';
const $=id=>document.getElementById(id), clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), lerp=(a,b,t)=>a+(b-a)*t, rad=Math.PI/180, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), fmt=n=>'$'+Math.round(n).toLocaleString(), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const airports=[{id:'NPT',name:'Northport International',x:0,z:0,runway:1700,kind:'International hub'},{id:'SBR',name:'Seabreeze Coastal',x:4900,z:-2800,runway:1350,kind:'Island connections'},{id:'WFR',name:'Westfield Regional',x:-4700,z:-4000,runway:1250,kind:'Regional airport'},{id:'MTN',name:'Mountain Ridge',x:-2900,z:4800,runway:1500,kind:'Cargo & rescue base'},{id:'FAL',name:'Falcon Air Base',x:2900,z:4700,runway:1950,kind:'Military aviation & training',military:true},{id:'OCE',name:'Oceanic International',x:8900,z:-5000,runway:1900,kind:'Overseas island airport',international:true}];
const island={x:8900,z:-5000,w:3700,d:3400};
const DECK_Y=20,HANGAR_Y=3,LIFT_RATE=2.5,SHIP_MAX=11,SHIP_CRUISE=5.5;
const shipyard={id:"SY-01",name:"Bayworks Naval Shipyard",x:5850,z:4850,berths:[{id:"B1",x:6225,z:3650,approach:{x:7050,z:3650}},{id:"B2",x:6225,z:5900,approach:{x:7050,z:5900}}]};
const carriers=[{id:'CV-01',name:'Vanguard',homeX:7600,homeZ:2200,x:7600,z:2200,width:240,length:1500,heading:0},{id:'CV-02',name:'Horizon',homeX:9300,homeZ:6500,x:9300,z:6500,width:240,length:1500,heading:0}];
function carrierLocal(c,x,z){return runwayLocal(c,x,z);}
function carrierPoint(c,x,z){return runwayPoint(c,x,z);}
function carrierAt(x,z){return carriers.find(c=>runwayContains(c,x,z));}
function carrierCompatible(s){return !s.road&&(s.heli||s.fighter||s.shortField||['skylark','patrol','lifeline','texan'].includes(s.id));}
function playerAirports(s=spec(p.aircraft)){return carrierCompatible(s)?[...airports,...carriers]:airports;}
function portById(id){return airports.find(a=>a.id===id)||carriers.find(c=>c.id===id);}
function syncCarrier(c){
 const r=c.runways[0];Object.assign(r,carrierPoint(c,-47,0),{heading:c.heading});
 for(const v of [...c.helipads,...c.gates,...(c.recoveryBay?[c.recoveryBay]:[])])Object.assign(v,carrierPoint(c,v.lx,v.lz),{hdg:c.heading});
 const ex=Math.abs(Math.cos(c.heading))*c.width/2+Math.abs(Math.sin(c.heading))*c.length/2,ez=Math.abs(Math.sin(c.heading))*c.width/2+Math.abs(Math.cos(c.heading))*c.length/2;
 c.fieldBounds={minX:c.x-ex,maxX:c.x+ex,minZ:c.z-ez,maxZ:c.z+ez};if(c.group){c.group.position.set(c.x,0,c.z);c.group.rotation.y=-c.heading;}
}
function initCarrier(c){
 Object.assign(c,{kind:'Moving naval airport',military:true,carrier:true,runway:1380,speed:SHIP_CRUISE,order:SHIP_CRUISE,helm:0,turnTimer:0,fuel:100,hull:100,dock:null});
 c.runways=[{id:c.id+'-D',airport:c.id,number:'DECK',reciprocal:'DECK-R',length:1380,width:100,heading:0}];
 c.helipads=[-620,-460,460,620].map((z,i)=>({id:c.id+'-H'+(i+1),name:'H'+(i+1),lx:76,lz:z}));c.helipad=c.helipads[0];
 c.gates=[-270,-200,-130,-60,60,130,200,270].map((z,i)=>({id:c.id+'-P'+(i+1),airport:c.id,slot:i,lx:75,lz:z}));
 c.elevators=[-355,355].map((z,i)=>({id:c.id+'-L'+(i+1),name:'LIFT '+(i+1),x:76.5,z,w:65,d:72,y:DECK_Y,target:DECK_Y,owner:null}));
 c.recoveryBay={id:c.id+'-BAY',kind:'recoveryBay',name:c.name+' recovery bay',airport:c.id,lx:75,lz:-540,w:60,d:65};c.stairs=[{x:-108,z:-410},{x:-108,z:410}];c.lights='auto';c.searchlightsOn='auto';c.lightMats=new Map();c.shipLights=[];syncCarrier(c);
}
for(const c of carriers)initCarrier(c);
function islandAt(x,z){return Math.abs(x-island.x)<island.w/2&&Math.abs(z-island.z)<island.d/2;}
function isOcean(x,z){return x>5650&&!islandAt(x,z)&&!carrierAt(x,z);}
// Runway coordinates use airport-local forward/right axes; each strip is independently usable.
function defineRunway(a,key,x,z,length,width,heading,number,reciprocal,taxiSide=1){
 return {id:a.id+'-'+key,airport:a.id,x:a.x+x,z:a.z+z,length,width,heading:heading*rad,number,reciprocal,taxiSide};
}
for(const a of airports){
 a.runways=[defineRunway(a,'R',0,0,a.runway,90,0,'36R','18L'),defineRunway(a,'L',-405,0,Math.round(a.runway*.87/50)*50,65,0,'36L','18R')];
 const cross=a.id==='NPT'||a.id==='WFR';
 if(cross)a.runways.push(defineRunway(a,'X',-1320,-40,a.id==='NPT'?1450:1150,65,60,'06','24',-1));
 else a.runways.push(defineRunway(a,'C',-710,0,Math.round(a.runway*.93/50)*50,72,0,'36C','18C'));
 const offsets=cross?[-2180,-2480,-2780]:[-1010,-1310,-1610];
 const lengths=[Math.max(1800,Math.round((a.runway+150)/50)*50),Math.max(1350,Math.round(a.runway*.95/50)*50),Math.max(1250,Math.round(a.runway*.86/50)*50)];
 for(let k=0;k<3;k++)a.runways.push(defineRunway(a,['A','B','D'][k],offsets[k],0,lengths[k],k===0?90:72,0,['35R','35C','35L'][k],['17L','17C','17R'][k]));
 // Broad shared north taxi spine sits clear of every runway end.
 a.northTaxiZ=a.z-Math.max(...a.runways.map(r=>Math.abs(r.z-a.z)+Math.abs(Math.cos(r.heading))*r.length/2+Math.abs(Math.sin(r.heading))*r.width/2))-145;
 a.fieldBounds={minX:Math.min(...a.runways.map(r=>r.x-Math.abs(Math.sin(r.heading))*r.length/2-Math.abs(Math.cos(r.heading))*r.width/2))-115,maxX:a.x+(a.military?920:530),minZ:a.northTaxiZ-45,maxZ:a.z+Math.max(650,...a.runways.map(r=>Math.abs(r.z-a.z)+Math.abs(Math.cos(r.heading))*r.length/2+Math.abs(Math.sin(r.heading))*r.width/2))+130};
}
const militaryBase=airports.find(a=>a.military),militaryBaseIndex=airports.indexOf(militaryBase);
const allRunways=airports.flatMap(a=>a.runways);
const runwayById=id=>allRunways.find(r=>r.id===id)||carriers.flatMap(c=>c.runways).find(r=>r.id===id);
const runwayAirport=r=>portById(r.airport);
const runwayName=r=>r.number+'/'+r.reciprocal;
function runwayPoint(r,x,z){let c=Math.cos(r.heading),n=Math.sin(r.heading);return {x:r.x+x*c-z*n,z:r.z+x*n+z*c};}
function runwayLocal(r,x,z){let c=Math.cos(r.heading),n=Math.sin(r.heading),dx=x-r.x,dz=z-r.z;return {x:dx*c+dz*n,z:-dx*n+dz*c};}
function runwayContains(r,x,z,widthPad=0,lengthPad=0){const t=runwayLocal(r,x,z);return Math.abs(t.x)<=r.width/2+widthPad&&Math.abs(t.z)<=r.length/2+lengthPad;}
function runwayHeadingError(r,hdg){return Math.min(Math.abs(wrap(hdg-r.heading)),Math.abs(wrap(hdg-r.heading-Math.PI)));}
function airportProtected(x,z,margin=0){
 return airports.some(a=>{const b=a.fieldBounds;return x>b.minX-margin&&x<b.maxX+margin&&z>b.minZ-margin&&z<b.maxZ+margin;})||allRunways.some(r=>runwayContains(r,x,z,margin+45,margin+180));
}
const fleet=[
{id:'skylark',shape:'single',name:'Cessna 182RG Skylane',type:'Light propeller',role:'General aviation',price:0,max:88,stall:27,acc:6.5,turn:1.12,fuel:0.06,pass:4,cargo:180,color:0x1688ac,scale:1,desc:'Retractable-gear touring prop · forgiving handling'},
{id:'swift',shape:'turboprop',name:'ATR 42-600',type:'Regional turboprop',role:'Passenger transport',price:1800,max:133,stall:36,acc:8,turn:.86,fuel:.09,pass:30,cargo:650,color:0x2672c7,scale:1.45,desc:'Twin turboprop · high wing and T-tail'},
{id:'atlas',shape:'hercules',name:'Lockheed C-130 Hercules',type:'Cargo freighter',role:'Cargo logistics',price:2700,max:148,stall:43,acc:7.0,turn:.68,fuel:.12,pass:0,cargo:4000,color:0x926c45,scale:1.8,military:true,transport:true,desc:'Four turboprops · civil and military cargo transport'},
{id:'rescue',shape:'h145',name:'Airbus H145',type:'Rescue helicopter',role:'Search & rescue',price:2000,max:64,stall:0,acc:5.6,turn:1.3,fuel:.085,pass:6,cargo:400,color:0xe95b37,scale:1.1,heli:true,winch:true,desc:'Compact search & rescue helicopter · ducted tail rotor'},
{id:'stratos',shape:'737',name:'Boeing 737-800',type:'Passenger jet',role:'International passenger',price:5300,max:230,stall:55,acc:10.3,turn:.57,fuel:.15,pass:100,cargo:1300,color:0x337bc9,scale:2.1,jet:true,desc:'Twin-engine narrow-body jet · swept wings and winglets'},
{id:'medic',shape:'aw109',name:'Leonardo AW109',type:'Medical helicopter',role:'Air ambulance',price:4200,max:82,stall:0,acc:7.2,turn:1.4,fuel:.10,pass:8,cargo:600,color:0xfa363b,scale:1.3,heli:true,winch:true,desc:'Twin-engine air ambulance · agile handling',medical:true},
{id:'lifeline',shape:'kingair',name:'Beechcraft King Air 350',type:'Medical transport plane',role:'Runway medical evacuation',price:2300,max:105,stall:29,acc:7.1,turn:1.05,fuel:.075,pass:8,cargo:650,color:0xd43939,scale:1.25,medical:true,desc:'Twin turboprop medical transport · T-tail'},
{id:'harbor',shape:'h225',name:'Airbus H225 Super Puma',type:'Heavy rescue helicopter',role:'Maritime & heavy rescue',price:3400,max:75,stall:0,acc:6.8,turn:1.15,fuel:.11,pass:12,cargo:1200,color:0xf49324,scale:1.65,heli:true,winch:true,desc:'Heavy search & rescue helicopter · five-blade rotor'},
{id:'ember',shape:'415',name:'Canadair CL-415',type:'Firefighting tanker',role:'Aerial firefighting',price:3100,max:126,stall:34,acc:7.4,turn:.86,fuel:.1,pass:0,cargo:0,color:0xf05f27,scale:1.65,tanker:true,water:2,desc:'Twin turboprop amphibious water bomber · two game water drops'},
{id:'bucket',shape:'bell',name:'Bell 412',type:'Water-bucket helicopter',role:'Wildfire response',price:2600,max:62,stall:0,acc:6.3,turn:1.22,fuel:.095,pass:4,cargo:200,color:0xffb433,scale:1.3,heli:true,tanker:true,water:2,desc:'Utility firefighting helicopter · belly-mounted water tank'},
{id:'tender',name:'Sentinel R-4',type:'Airport rescue fire engine',role:'Runway rescue & recovery',price:0,max:28,stall:0,acc:4.2,turn:1.55,fuel:.035,pass:0,cargo:0,color:0xe23c25,scale:1,road:true,desc:'Free emergency truck · siren, foam cannon & tow gear'},
{id:'patrol',shape:'otter',name:'DHC-6 Twin Otter',type:'Search & supply aircraft',role:'Aerial reconnaissance & relief',price:1300,max:101,stall:25,acc:7.3,turn:1.18,fuel:.065,pass:4,cargo:950,color:0xead13c,scale:1.15,patrol:true,desc:'High-wing twin turboprop · search and supply missions'},
{id:'cessna172',name:'Cessna 172 Skyhawk',shape:'172',type:'Training aircraft',role:'Flight training & general aviation',price:850,max:74,stall:24,acc:6.1,turn:1.2,fuel:.047,pass:3,cargo:150,color:0x9e383c,scale:.92,fixedGear:true,shortField:true,desc:'Fixed landing gear · high wing · easy training aircraft'},
{id:'a320',name:'Airbus A320neo',shape:'a320',type:'Passenger jet',role:'International passenger',price:6400,max:235,stall:54,acc:10.8,turn:.62,fuel:.14,pass:150,cargo:1900,color:0x1b8c87,scale:2.25,jet:true,desc:'Twin turbofans · large nacelles · sharklets'},
{id:'747f',name:'Boeing 747-8F',shape:'747',type:'Heavy cargo jet',role:'Heavy cargo logistics',price:9400,max:244,stall:58,acc:12.2,turn:.46,fuel:.19,pass:0,cargo:8200,color:0x794ca0,scale:2.65,jet:true,desc:'Four turbofans · raised upper deck · heavy freight'},
{id:'concorde',name:'Aérospatiale–BAC Concorde',shape:'concorde',type:'Supersonic passenger jet',role:'Premium supersonic passenger',price:25000,max:600,stall:70,acc:26,turn:.37,fuel:.27,pass:100,cargo:950,color:0x283d76,scale:2.85,jet:true,supersonic:true,desc:'Fastest & most expensive · delta wing · four engines · animated droop nose'},{id:'texan',shape:'texan',name:'T-6 Texan II',type:'Military turboprop trainer',role:'Military flight training',price:1200,max:149,stall:34,acc:8.4,turn:1.28,fuel:.075,pass:0,cargo:0,color:0x557b95,scale:1.05,military:true,trainer:true,desc:'Affordable military trainer · tandem canopy · agile handling'},
{id:'hornet',shape:'hornet',name:'F/A-18 Hornet',type:'Military fighter jet',role:'Air patrol & fast-jet training',price:10900,max:500,stall:52,acc:24,turn:.95,fuel:.195,pass:0,cargo:0,color:0x83949f,scale:1.50,military:true,fighter:true,fastJet:true,jet:true,desc:'Twin-engine fighter · swept wings, twin fins, fast acceleration'},
{id:'lightning',shape:'lightning',name:'F-35 Lightning II',type:'Military multirole jet',role:'Air patrol & advanced training',price:17900,max:530,stall:56,acc:26,turn:.83,fuel:.225,pass:0,cargo:0,color:0x687780,scale:1.48,military:true,fighter:true,fastJet:true,jet:true,desc:'Angular single-engine aircraft · canted fins · high-performance flight'},
{id:'globemaster',shape:'c17',name:'C-17 Globemaster III',type:'Military strategic airlifter',role:'Military cargo & logistics',price:10500,max:225,stall:54,acc:11.6,turn:.53,fuel:.18,pass:0,cargo:9000,color:0x7b878a,scale:2.62,military:true,transport:true,jet:true,desc:'Four-engine heavy transport · high wings, T-tail and loading ramp'},
{id:'sentry',shape:'sentry',name:'E-3 Sentry',type:'Airborne surveillance aircraft',role:'Airspace survey & reconnaissance',price:9800,max:215,stall:54,acc:10.3,turn:.55,fuel:.16,pass:0,cargo:550,color:0x73838b,scale:2.38,military:true,surveillance:true,jet:true,desc:'Four-engine surveillance platform · rotating radar dome'},
{id:'pegasus',shape:'tankerjet',name:'KC-46 Pegasus',type:'Aerial refuelling tanker',role:'Air-to-air refuelling',price:11500,max:218,stall:51,acc:11,turn:.60,fuel:.15,pass:0,cargo:2500,color:0x7f969e,scale:2.35,jet:true,military:true,transport:true,refuelTanker:true,desc:'Aerial tanker · fly receiver support contracts and transfer fuel in formation'},
{id:'blackhawk',shape:'blackhawk',name:'UH-60 Black Hawk',type:'Military utility helicopter',role:'Military rescue & transport',price:3500,max:80,stall:0,acc:7.0,turn:1.18,fuel:.105,pass:8,cargo:850,color:0x58634b,scale:1.52,military:true,transport:true,heli:true,winch:true,medical:true,desc:'Twin-engine utility helicopter · wheeled gear · rescue winch'}];
const spec=id=>fleet.find(f=>f.id===id)||fleet[0];
const rescueTypes={
 forced:{title:'Forced landing',mode:'field',reward:1450,need:'Rescue helicopter',hint:'Locate the aircraft, stabilize survivors, then transport them.'},
 medical:{title:'Remote medical evacuation',mode:'field',reward:1700,need:'Medical or rescue helicopter',hint:'Land at the field and provide medical care before evacuation.'},
 maritime:{title:'Offshore distress call',mode:'winch',reward:2250,need:'Winch-equipped helicopter',hint:'Hover above the liferaft and lower the rescue winch.'},
 wildfire:{title:'Wildfire response',mode:'fire',reward:2400,need:'CL-415 or Bell 412',hint:'Load water, make two low-level water drops, then return.'},
 runway:{title:'Runway fire & recovery',mode:'truck',reward:1100,need:'Sentinel fire engine',hint:'One response: stop at the wreck and hold E to extinguish and attach the tow rig, then deliver it to the marked recovery bay.'},
 transfer:{title:'Urgent patient transfer',mode:'transfer',reward:1650,need:'Lifeline medical plane or medical helicopter',hint:'Collect a patient at a designated airport and transport them to another.'},
 search:{title:'Missing survey aircraft',mode:'search',reward:1350,need:'Any flying aircraft',hint:'Locate the crash site with a low-altitude search pass and radio coordinates.'},
 supply:{title:'Emergency supply drop',mode:'supply',reward:1550,need:'Cargo-capable fixed-wing aircraft',hint:'Fly a low-level pass and drop a relief crate in the marked zone.'}
};
const initialIncidents=()=>[
 {id:'SOS-101',kind:'forced',x:-1700,z:-1550,created:0},
 {id:'SOS-102',kind:'runway',x:4900,z:-3070,airport:'SBR',runwayId:'SBR-R',created:0},
 {id:'SOS-103',kind:'maritime',x:6700,z:-3350,created:0},
 {id:'SOS-104',kind:'wildfire',x:-2200,z:2600,created:0,remaining:2},
 {id:'SOS-105',kind:'medical',x:-3150,z:-5400,created:0},
 {id:'SOS-106',kind:'transfer',x:-2720,z:5010,airport:'MTN',created:0},
 {id:'SOS-107',kind:'search',x:-900,z:-2650,created:0},
 {id:'SOS-108',kind:'supply',x:-1350,z:4100,created:0}
];
const start=()=>({x:0,z:720,y:2.0,hdg:0,pitch:0,bank:0,speed:0,vy:0,throttle:0,gear:true,flaps:false,fuel:100,cash:2500,militaryCompleted:0,waitOpsCompleted:0,refuel:null,fuelHoldSettings:null,flareCount:6,arcadeCharges:6,carrierClearance:null,carrierUntil:0,carrierRequest:null,carrierRequestReady:0,carrierTaxi:null,carrierControl:null,deckWalk:null,carrierAircraftLevel:"deck",carrierTransfer:null,shipStates:null,aircraft:'skylark',owned:['skylark','tender'],mission:null,ground:true,crashed:false,completed:0,time:0,worldHour:9,lightMode:'auto',lampMode:'auto',incidents:initialIncidents(),incidentTimer:0,nextIncident:75,atc:false,runwayRequest:null,holdPlan:null,approachJoin:null,atcStage:'idle',clearanceDirection:1,taxiRunway:null,taxiDirection:1,taxiPath:[],taxiIndex:0,assignedGate:null,doorOpen:false,takeoffRoll:null,landedRunway:null,landedDirection:1,airCrash:null,rotationReady:false,landingRating:'',water:0,rescueHold:false,selectedRunway:'NPT-R',clearanceRunway:null,clearanceUntil:0,clearancePad:null,autopilot:null,emergency:null,airborneSeconds:0,nextFlightEmergency:65+Math.random()*55,emergencyCount:0});
let sirenOn=false,sirenCtx=null,sirenOsc=null,sirenGain=null;
let p=start(), paused=false, menu='',tab='jobs', cameraMode=0, toastTime=8, clock=0, uiTimer=0, autosave=0, lastRadio=0, lastStatus='', activeMesh, weatherTime=0;
let hasSavedFlight=false;const SAVE='airworks.v1.save';try{const old=JSON.parse(localStorage.getItem(SAVE));if(old&&old.version===1&&old.p&&Number.isFinite(old.p.x)&&fleet.some(f=>f.id===old.p.aircraft)){hasSavedFlight=true;p={...start(),...old.p};cameraMode=old.cameraMode||0;
 if(!Array.isArray(old.p.incidents)){p.incidents=initialIncidents();if(old.p.incident){p.incidents[0]={...p.incidents[0],x:old.p.incident.x,z:old.p.incident.z};}if(p.mission?.kind==='rescue'){p.mission.incidentId=p.incidents[0].id;p.mission.rescueKind='forced';p.mission.phase=p.mission.phase==='deliver'?'deliver':'stabilize';p.mission.progress=0;}}
 p.owned=[...new Set([...(p.owned||['skylark']),'tender'])];p.rescueHold=false;p.atc=false;p.clearanceRunway=null;p.clearanceUntil=0;p.clearancePad=null;p.autopilot=null;p.carrierClearance=null;p.carrierRollStart=null;p.carrierRequest=null;p.takeoffRoll=null;p.approachJoin=null;if(p.refuel){p.refuel.phase='rendezvous';p.refuel.armed=false;p.refuel.drift=0;}if(p.mission?.militaryType==='tanker'){p.mission.connected=false;p.mission.armed=false;p.mission.drift=0;}if(!p.runwayRequest||p.holdPlan?.layout!==44)p.holdPlan=null;p.atcStage=p.ground&&p.runwayRequest?.kind==='departure'?'taxi':p.ground?'idle':'airborne';p.taxiPath=[];p.taxiIndex=0;delete p.incident;
 }}catch{}
let firstSpawnPending=!hasSavedFlight;
function groundHeight(s=spec(p.aircraft)){return (s.road?1.3:s.heli?1.5:1.95)*s.scale;}
function activeIncident(){return p.mission?.kind==='rescue'?p.incidents.find(i=>i.id===p.mission.incidentId):null;}
function nearestIncident(){return p.incidents.reduce((a,b)=>!a||dist(p,b)<dist(p,a)?b:a,null);}
function canRespond(s,i){const m=rescueTypes[i.kind].mode;return m==='field'?s.heli:m==='winch'?s.heli&&s.winch:m==='fire'?!!s.tanker:m==='truck'?!!s.road&&(carrierAt(p.x,p.z)?i.airport===carrierAt(p.x,p.z).id:!i.carrierId):m==='transfer'?!!s.medical:m==='search'?!s.road:m==='supply'?!s.heli&&!s.road&&s.cargo>=180:false;}
function incidentRunway(i){return runwayById(i.runwayId)||airports.find(a=>a.id===i.airport)?.runways[0];}
function runwayIncident(r){return p.incidents.some(i=>i.kind==='runway'&&(r.runways?i.airport===r.id:incidentRunway(i)?.id===r.id));}
function configuredMax(s){return s.supersonic?(p.flaps||p.gear?145:s.max):s.fastJet?(p.flaps||p.gear?155:s.max):s.max*(p.flaps?.78:1)*(p.gear&&!p.ground?.87:1);}
function flightDrag(s,speed){
 return (s.supersonic?.018*speed+.000020*speed*speed:s.fastJet?.014*speed+.000045*speed*speed:.011*speed+.00011*speed*speed)+(p.gear&&!p.ground?.55:0)+(p.flaps?.65:0);
}
function overspeedDrag(s,speed){return Math.max(0,speed-configuredMax(s))*(s.supersonic?.32:s.fastJet?.27:.13);}
function runwaySpd(s){return s.stall*(p.flaps?.82:1);}
function rotationSpeed(s){return runwaySpd(s)*1.12;}
function approachSpeed(s){return runwaySpd(s)*1.28;}
function agl(){return Math.max(0,p.y-carrierSurface());}
const scene=new T.Scene();scene.background=new T.Color(0x9ed6f5);scene.fog=new T.Fog(0xaad3e0,3300,18000);
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});}catch(e){renderer=softwareRenderer();}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.45,24000);const hemi=new T.HemisphereLight(0xd7eeff,0x66854e,2.1);scene.add(hemi);const sun=new T.DirectionalLight(0xfff0d0,2.5);sun.position.set(-1400,2100,900);scene.add(sun);
const DAY_SECONDS=24*60, lightPoints=[], nightMaterials=new Set();
const skyDay=new T.Color(0x9ed6f5),skyTwilight=new T.Color(0xb37870),skyNight=new T.Color(0x101b39);
const sunDay=new T.Color(0xfff0d0),sunTwilight=new T.Color(0xffaa68),moonTint=new T.Color(0x9fbff8);
let daylight=1,nightLevel=0;
function gameHour(){return ((Number.isFinite(p.worldHour)?p.worldHour:9)%24+24)%24;}
function lightingState(hour){
 const solar=Math.sin((hour-6)*Math.PI/12);
 const daylight=clamp((solar+.075)/.27,0,1),twilight=clamp(1-Math.abs(solar)/.30,0,1);
 return {solar,daylight,twilight,night:1-daylight};
}
function clockText(){const h=gameHour(),mins=Math.floor(h*60)%1440;return String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');}
function phaseName(){const h=gameHour();return h>=5&&h<7?'Dawn':h>=7&&h<17?'Day':h>=17&&h<19?'Dusk':'Night';}
const skyObjects=new T.Group();scene.add(skyObjects);
const skyOrb=(color,r)=>{const m=new T.Mesh(new T.SphereGeometry(r,20,12),new T.MeshBasicMaterial({color,fog:false}));skyObjects.add(m);return m;};
const sunDisc=skyOrb(0xffedb5,122),moonDisc=skyOrb(0xe2ebff,65);
const starGeometry=new T.BufferGeometry(),starPositions=[];
for(let i=0;i<650;i++){const t=i*2.39996323,y=.06+.94*((i+.5)/650),r=Math.sqrt(1-y*y);starPositions.push(Math.sin(t)*r*15000,y*15000,Math.cos(t)*r*15000);}
starGeometry.setAttribute('position',new T.Float32BufferAttribute(starPositions,3));
const stars=new T.Points(starGeometry,new T.PointsMaterial({color:0xc9dcff,size:2.6,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));skyObjects.add(stars);
const playerLamp=new T.SpotLight(0xfff2d1,0,220,Math.PI/7,.65,1.35);scene.add(playerLamp,playerLamp.target);
function advanceWorldTime(dt){if(p.lightMode==='auto')p.worldHour=(gameHour()+dt*24/DAY_SECONDS)%24;}
function updateLighting(){
 const h=gameHour(),ls=lightingState(h),angle=(h-6)*Math.PI/12;
 daylight=ls.daylight;nightLevel=ls.night;
 scene.background.copy(skyNight).lerp(skyDay,daylight).lerp(skyTwilight,ls.twilight*.58);
 scene.fog.color.copy(scene.background).lerp(new T.Color(0x7797af),daylight*.22);
 scene.fog.near=lerp(2200,3300,daylight);scene.fog.far=lerp(13000,18000,daylight);
 hemi.intensity=lerp(.43,2.1,daylight);hemi.color.copy(moonTint).lerp(new T.Color(0xd7eeff),daylight);
 sun.intensity=lerp(.12,2.5,daylight);sun.color.copy(sunDay).lerp(sunTwilight,ls.twilight*.85).lerp(moonTint,nightLevel);
 const x=Math.cos(angle),y=Math.sin(angle);sun.position.set(-x*2500,Math.max(.18,Math.abs(y))*2500,900*(y>=0?1:-1));
 skyObjects.position.copy(camera.position);sunDisc.position.set(-x*14500,y*14500,3100);moonDisc.position.copy(sunDisc.position).multiplyScalar(-1);
 sunDisc.visible=y>-.03;moonDisc.visible=y<.03;stars.material.opacity=nightLevel*(1-ls.twilight*.65);stars.visible=stars.material.opacity>.025;
 for(const mat of nightMaterials)mat.emissiveIntensity=lerp(.10,2.1,nightLevel);
 const sp=spec(p.aircraft),lampOn=p.lampMode==='on'||(p.lampMode!=='off'&&nightLevel>.19&&(p.ground||agl()<240));
 playerLamp.intensity=lampOn&&!p.crashed?sp.road?1800:sp.heli?2600:3500:0;
 playerLamp.distance=sp.road?100:220;
 const forward=new T.Vector3(Math.sin(p.hdg),0,-Math.cos(p.hdg));
 playerLamp.position.set(p.x,p.y+.5,p.z).addScaledVector(forward,2.5*sp.scale);
 playerLamp.target.position.copy(playerLamp.position).addScaledVector(forward,sp.road?45:95);
 playerLamp.target.position.y=Math.max(.2,p.y-(sp.road?1:15));
 if(activeMesh)updateVehicleLights(activeMesh,lampOn,p.crashed?0:p.throttle);updateShipLighting();updateShipyardVisuals();
}
function setLightMode(mode){if(!['auto','day','dusk','night','dawn'].includes(mode))return;p.lightMode=mode;if(mode!=='auto')p.worldHour={day:12,dusk:18,night:0,dawn:6}[mode];updateLighting();updateTimeHUD();save(true);}
function cycleLamp(){p.lampMode=p.lampMode==='auto'?'on':p.lampMode==='on'?'off':'auto';updateLighting();updateTimeHUD();save(true);}
function updateTimeHUD(){
 $('worldTime').textContent=clockText()+' · '+phaseName();$('timeMode').value=p.lightMode;
 $('weather').textContent=phaseName()+' · Visual flight conditions';
 $('wind').textContent=nightLevel>.35?'Airport lighting active · reduced visibility':'Wind calm · '+phaseName();
 $('lampMode').textContent='Lights: '+p.lampMode.toUpperCase()+' (L)';
}
const mats=new Map(), material=(c,extra={})=>{let k=String(c)+JSON.stringify(extra);if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.8,...extra}));return mats.get(k)};
const boxGeo=new T.BoxGeometry(1,1,1), sphereGeo=new T.SphereGeometry(1,16,10), cylGeo=new T.CylinderGeometry(1,1,1,16), coneGeo=new T.ConeGeometry(1,1,9);
function mesh(g,col,x,y,z,sx,sy,sz,geo=boxGeo,extra={}){const m=new T.Mesh(geo,material(col,extra));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;}
function airfieldLamp(x,y,z,color,size=1.2){lightPoints.push({x,y,z,color,size});}
function groundBox(x,z,sx,sz,c,y=.08){return mesh(scene,c,x,y,z,sx,.12,sz)}
const carrierInteriorLight=new T.PointLight(0xdfeef7,0,65,1.5);scene.add(carrierInteriorLight);
function carrierLabel(g,text,x,y,z,width=25,height=4,rotation=0,col='#f4e8bd'){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const cx=canvas.getContext('2d');cx.fillStyle='#16313e';cx.fillRect(0,0,512,96);cx.fillStyle=col;cx.font='bold 42px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(text,256,48);
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;m.userData.carrierLabel=text;g.add(m);return m;
}
function shipLamp(c,g,color,x,y,z,sx=1.5,sy=.8,sz=1.5,kind='deck'){
 const key=color+':'+kind;let mat=c.lightMats.get(key);if(!mat){mat=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:kind==='inside'?1.8:.8,roughness:.5});c.lightMats.set(key,mat);c.shipLights.push({mat,kind});}
 const m=new T.Mesh(boxGeo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;
}
function buildCarrierInterior(c,g){
 c.interior=new T.Group();g.add(c.interior);const h=c.interior;c.walkObstacles=[];
 const floor=HANGAR_Y,roof=DECK_Y;
 const wall=(x,z,w,d,y=floor+6,height=12,color=0x6e8288)=>{mesh(h,color,x,y,z,w,height,d);c.walkObstacles.push({x,z,w,d});};
 // The ship's lower level is above the waterline, with solid perimeter walls rather than a filled hull.
 mesh(h,0x33444e,0,floor-.55,0,c.width-8,1.1,c.length-8);
 for(const side of [-1,1]){
  mesh(g,0x344c5a,side*117.5,(floor+roof)/2,0,5,roof-floor,c.length-10);
  mesh(g,0x263b48,side*109,1.2,0,17,3.6,c.length*.95);
  mesh(g,0x657a85,side*120,DECK_Y-2,0,.7,.8,c.length*.985);
 }
 for(const end of [-1,1])mesh(g,0x344c5a,0,(floor+roof)/2,end*745,c.width-8,roof-floor,10);
 // Long central hangar with marked maintenance lanes.
 mesh(h,0x54656b,-32,floor+.025,0,140,.05,850);
 mesh(h,0x9f925e,28,floor+.075,0,1.4,.04,850);
 for(const z of [-355,-240,0,240,355]){mesh(h,0x9ba89f,-41,floor+.055,z,100,.045,1.3);}
 for(let z=-410;z<=410;z+=82){
  for(const x of [-89,12,109]){mesh(h,0x50646c,x,roof-1.6,z,3.5,1.2,4);shipLamp(c,h,0xe8f5f3,x,roof-2.3,z,20,.25,2.2,'inside');}
  for(const x of [-111,111])mesh(h,0x38515d,x,floor+7,z,2,13,3.5);
 }
 // Two maintenance stations and service shelves, leaving the lift tow corridors clear.
 for(const z of [-250,0,250]){
  for(const x of [-99,-82]){mesh(h,0x6b7e83,x,floor+1.6,z,10,3.1,12);mesh(h,0xb1bfc0,x,floor+3.3,z,11,.4,13);c.walkObstacles.push({x,z,w:11,d:13});}
  mesh(h,0xdeaf46,-95,floor+1.9,z+20,5,3.8,7);c.walkObstacles.push({x:-95,z:z+20,w:5,d:7});
 }
 // Fore and aft passageways have real openings in the bulkheads.
 for(const z of [-443,443]){wall(-64,z,105,4);wall(62,z,108,4);carrierLabel(h,z<0?'FLIGHT OPERATIONS':'CREW QUARTERS',0,floor+10,z+(z<0?3:-3),32,4,z<0?0:Math.PI);}
 for(const z of [-574,575]){wall(-64,z,105,3);wall(62,z,108,3);}
 // Crew operations room, bunks, tables, a workshop and long corridor.
 for(const z of [-520,-660,520,660]){
  for(const x of [-85,84]){
   mesh(h,0x4e6572,x,floor+1.5,z,28,3,13);mesh(h,0xc3b78c,x,floor+3.2,z,28,.5,13);
   c.walkObstacles.push({x,z,w:28,d:13});
   if(z<0)for(let j=-1;j<=1;j++){mesh(h,0x193645,x+j*8,floor+5,z-4,6,3.6,.5);shipLamp(c,h,0x79e1c8,x+j*8,floor+5,z-3.7,4,2,.1,'inside');}
   else {mesh(h,0xc6d0c8,x,floor+4.5,z,26,1.2,12);mesh(h,0x83949e,x,floor+5.4,z+3,8,.6,5);}
  }
  for(const x of [-86,0,86])shipLamp(c,h,0xf0e4c7,x,roof-1.8,z,22,.25,2,'inside');
 }
 for(const st of c.stairs){
  const x=st.x,z=st.z;mesh(g,0x3b505d,x,roof+1.25,z,12,2.5,16);mesh(g,0xe2b956,x,roof+.14,z+12,11,.08,6);mesh(g,0x1d313c,x,roof+1.2,z+8,6,2.4,.4);
  carrierLabel(g,'HANGAR',x,roof+3,z+8.5,12,2);
  mesh(h,0x324957,x,floor+1.2,z,10,2.4,12);mesh(h,0xe6bc5a,x,floor+.1,z+11,10,.08,6);carrierLabel(h,'FLIGHT DECK',x,floor+3.5,z+6.2,13,2);
 }
 carrierLabel(h,'HANGAR · AIRCRAFT MAINTENANCE',-31,roof-3,-430,72,5);
 // Two real deck openings and vertically translating lift platforms.
 for(const e of c.elevators){
  let el=e.group=new T.Group();g.add(el);el.position.set(e.x,e.y,e.z);
  mesh(el,0x617178,0,-.45,0,e.w,.9,e.d);mesh(el,0xc1c9c7,0,.025,0,2,.05,e.d-8);
  for(const side of [-1,1]){mesh(el,0xe1b54a,side*(e.w/2-2),.08,0,2,.08,e.d-3);mesh(el,0xe1b54a,0,.08,side*(e.d/2-2),e.w-3,.08,2);}
  const shaft=new T.Group();g.add(shaft);for(const x of [-1,1])for(const z of [-1,1])mesh(shaft,0x697d87,e.x+x*(e.w/2+1.2),(floor+roof)/2,e.z+z*(e.d/2+1.2),1.7,roof-floor,1.7);
  // Raised safety rails when the platform is not flush with the deck.
  e.guard=new T.Group();g.add(e.guard);
  for(const side of [-1,1]){mesh(e.guard,0xf2bd44,e.x+side*(e.w/2+.8),roof+1.0,e.z,1.3,2,e.d+2);mesh(e.guard,0xf2bd44,e.x,roof+1.0,e.z+side*(e.d/2+.8),e.w+2,2,1.3);}
  shipLamp(c,e.guard,0xff7740,e.x-e.w/2-2,roof+2.1,e.z,2,1.5,2,'deck');e.guard.visible=false;
  carrierLabel(g,e.name,e.x,roof+3,e.z+e.d/2+6,24,4);
 }
}
function buildCarrierLights(c,g){
 for(const x of [-98,4])for(let z=-665;z<=665;z+=30)shipLamp(c,g,0xf3f7ff,x,DECK_Y+.35,z,1.5,.55,1.5);
 for(const end of [-1,1])for(let x=-89;x<=-5;x+=7)shipLamp(c,g,end===1?0x59ff9a:0xff4f42,x,DECK_Y+.45,end*683,1.8,.75,1.8);
 for(let z=-630;z<=630;z+=50){shipLamp(c,g,0x438bff,28,DECK_Y+.42,z,1.6,.76,1.6);if(Math.abs(z)<545)shipLamp(c,g,0xeff6ff,-47,DECK_Y+.19,z,1.5,.3,1.5);}
 for(const h of c.helipads)for(const x of [-30,0,30])for(const z of [-30,0,30])if(x||z)shipLamp(c,g,0x4affb6,h.lx+x,DECK_Y+.44,h.lz+z,1.6,.8,1.6);
 for(const side of [-1,1]){
  shipLamp(c,g,side===-1?0xff3c32:0x44ff83,side*119,DECK_Y+1,0,4,2,5,'nav');
  for(let z=-680;z<=680;z+=80)shipLamp(c,g,0xe4d8a1,side*119,DECK_Y-1.4,z,1.1,.9,3,'deck');
 }
 shipLamp(c,g,0xff493b,103,DECK_Y+37,10,3,2,3,'beacon');shipLamp(c,g,0xf9f5dd,0,DECK_Y+1,746,3,2,2,'nav');
 for(const x of [95,111])for(const z of [-35,35])shipLamp(c,g,0xffe4b2,x,DECK_Y+12.7,z,3,1,8,'deck');
 c.searchlights=[];
 for(const side of [-1,1]){
  const origin=new T.Vector3(103+side*8,DECK_Y+20,side*29);
  mesh(g,0x708089,origin.x,origin.y-1.5,origin.z,5,3,5,cylGeo);
  const lens=shipLamp(c,g,0xe7f5ff,origin.x,origin.y,origin.z,3,3,4,'search');
  const spot=new T.SpotLight(0xdcefff,0,280,Math.PI/12,.65,1.5);spot.position.copy(origin);g.add(spot,spot.target);
  const beam=new T.Mesh(coneGeo,new T.MeshBasicMaterial({color:0xc9e8ff,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide}));beam.userData.carrierBeam=true;g.add(beam);
  c.searchlights.push({origin,spot,beam,lens,side});
 }
}
function updateShipLighting(){
 for(const c of carriers){
  for(const lamp of c.deckClosedLights||[])lamp.visible=carrierDeckClosed(c);const active=c.lights==='on'||c.lights!=='off'&&nightLevel>.16,search=c.searchlightsOn==='on'||c.searchlightsOn==='auto'&&active;
  for(const entry of c.shipLights){const k=entry.kind;entry.mat.emissiveIntensity=k==='inside'?2.1:k==='beacon'?active&&(Math.sin(p.time*3)>-.2)?4:.08:k==='search'?search?4:.04:active?k==='nav'?3.3:2.8:.08;}
  for(const q of c.searchlights){const a=p.time*.22+q.side*1.6,tar=new T.Vector3(103+Math.sin(a)*210,DECK_Y-1,q.origin.z-Math.cos(a)*210),delta=q.origin.clone().sub(tar),len=delta.length();q.spot.target.position.copy(tar);q.spot.intensity=search?28000:0;q.beam.visible=search;q.beam.position.copy(tar).addScaledVector(delta,.5);q.beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());q.beam.scale.set(len*.20,len,len*.20);}
 }
 const on=carrierForPlayer(),w=p.deckWalk,inside=!!(on&&((p.carrierControl==='walk'&&w?.level==='hangar')||(!carrierCrewMode()&&(p.carrierAircraftLevel==='hangar'||p.carrierTransfer))));
 carrierInteriorLight.intensity=inside?2200:0;if(inside){let v=carrierPoint(on,w?.level==='hangar'?w.x:carrierLocal(on,p.x,p.z).x,w?.level==='hangar'?w.z:carrierLocal(on,p.x,p.z).z);carrierInteriorLight.position.set(v.x,HANGAR_Y+9,v.z);}
}

const terrain=mesh(scene,0x6f9b5d,-3175,-1.1,0,17650,2,24000);
const water=mesh(scene,0x246a99,8825,-.20,0,6350,.18,24000,boxGeo,{roughness:.29,metalness:.24});
mesh(scene,0xb4b78c,island.x,-.65,island.z,island.w+55,1.00,island.d+55);
mesh(scene,0x769a69,island.x,-.48,island.z,island.w,.82,island.d);
buildShipyard();
for(const c of carriers){
 const g=c.group=new T.Group();scene.add(g);
 // Raised, hollow hull, with an opening for each moving lift.
 mesh(g,0x263744,0,1,0,c.width*.90,3.5,c.length*.97);
 buildCarrierInterior(c,g);
 mesh(g,0x485965,-38,DECK_Y-.55,0,164,1.1,c.length);
 mesh(g,0x485965,114.5,DECK_Y-.55,0,11,1.1,c.length);
 for(const [a,b] of [[-750,-391],[-319,319],[391,750]])mesh(g,0x485965,76.5,DECK_Y-.55,(a+b)/2,65,1.1,b-a);
 mesh(g,0x353f47,-47,DECK_Y+.035,0,100,.07,1380);
 for(let z=-620;z<=620;z+=58)mesh(g,0xd8e1e5,-47,DECK_Y+.10,z,1.6,.04,30);
 for(const side of [-1,1]){
  mesh(g,0xe4c76c,side*(c.width/2-3),DECK_Y+.12,0,1.5,.08,c.length*.98);
  mesh(g,0xffffff,-47+side*47,DECK_Y+.08,0,1.3,.04,1380);
  for(let z=-680;z<=680;z+=68)shipLamp(c,g,0xc1f2ff,side*(c.width/2-1.6),DECK_Y+.6,z,1.3,1,1.3);
 }
 for(const end of [-1,1])for(let k=0;k<8;k++)mesh(g,0xe8edec,-47-38+k*10,DECK_Y+.12,end*645,4,.04,23);
 for(const pad of c.helipads){
  const x=pad.lx,z=pad.lz;mesh(g,0x253f45,x,DECK_Y+.06,z,66,.08,66);
  for(const side of [-1,1]){mesh(g,0xefd36d,x+side*29,DECK_Y+.14,z,2,.04,60);mesh(g,0xefd36d,x,DECK_Y+.14,z+side*29,60,.04,2);mesh(g,0xf7faf9,x+side*10,DECK_Y+.18,z,4,.04,29);}
  mesh(g,0xf7faf9,x,DECK_Y+.18,z,22,.04,4);
 }
 for(const stand of c.gates){mesh(g,0x3c4c53,stand.lx,DECK_Y+.07,stand.lz,54,.04,48);mesh(g,0xe5bf68,stand.lx,DECK_Y+.13,stand.lz,2,.04,35);for(const side of [-1,1])mesh(g,0xe5bf68,stand.lx+side*25,DECK_Y+.13,stand.lz,1,.04,44);}
 mesh(g,0xc6a956,29,DECK_Y+.10,0,1.4,.05,1280);
 mesh(g,0x778690,103,DECK_Y+6,0,23,12,96);
 mesh(g,0x92a5ad,103,DECK_Y+15,-15,24,6,46);
 mesh(g,0x263f55,103,DECK_Y+16,-15,25,2.7,47);
 mesh(g,0x8298a8,103,DECK_Y+27,10,2.5,20,3);
 mesh(g,0xb4c4cd,103,DECK_Y+35,10,23,1.4,3);
 for(let z=-35;z<=35;z+=14)mesh(g,0x243b4c,90.7,DECK_Y+9,z,.6,2.2,8);
 // Walkable bridge entrance at the inner side of the superstructure.
 mesh(g,0x314b5c,90,DECK_Y+2,0,1,4,8);mesh(g,0xffdb7a,87,DECK_Y+.1,0,7,.08,15);
 const b=c.recoveryBay;mesh(g,0x1f5d5e,b.lx,DECK_Y+.06,b.lz,b.w,.08,b.d);for(const side of [-1,1]){mesh(g,0x6fefd4,b.lx+side*(b.w/2-1),DECK_Y+.16,b.lz,1.5,.08,b.d);mesh(g,0x6fefd4,b.lx,DECK_Y+.16,b.lz+side*(b.d/2-1),b.w,.08,1.5);}carrierLabel(g,'RECOVERY BAY',b.lx,DECK_Y+3,b.lz+b.d/2+2,30,4);shipLamp(c,g,0x70f9dc,b.lx-b.w/2,DECK_Y+.7,b.lz,2,1.2,2);c.deckClosedLights=[];for(const z of [-665,665])c.deckClosedLights.push(shipLamp(c,g,0xff4d32,-47,DECK_Y+.9,z,6,1.8,6,'closed'));
 buildCarrierLights(c,g);c.wake=new T.Group();g.add(c.wake);for(let k=0;k<10;k++){const w=mesh(c.wake,0xb4e7ef,0,-.04,c.length/2+25+k*30,90+k*8,.05,5,boxGeo,{transparent:true,opacity:.32-k*.023});w.rotation.y=(k%2?.08:-.08);}
 syncCarrier(c);
}
const deckAvatar=new T.Group();scene.add(deckAvatar);deckAvatar.visible=false;
mesh(deckAvatar,0xeabd88,0,1.72,0,.40,.44,.40,sphereGeo);mesh(deckAvatar,0xe3a82e,0,1.12,0,.62,.75,.35);
for(const side of [-1,1]){mesh(deckAvatar,0x183143,side*.16,.43,0,.22,.82,.25);mesh(deckAvatar,0xe3a82e,side*.40,1.11,0,.19,.72,.20);}

restoreCarrierStates();
const oceanRipples=new T.Group();scene.add(oceanRipples);
for(let i=0;i<100;i++){const x=5750+(i*191)%6000,z=-11700+(i*1517)%23400;if(!isOcean(x,z))continue;mesh(oceanRipples,0x4186ac,x,-.065,z,24+(i%5)*20,.02,1.8);}

let seed=2267;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const patches=[0x90ac69,0x789956,0x83a166,0x5e8b55,0xaba66c];for(let i=0;i<160;i++){let x=(rnd()-.5)*19000,z=(rnd()-.5)*19000;if(x>5500||airportProtected(x,z,400))continue;groundBox(x,z,350+rnd()*600,330+rnd()*650,patches[i%patches.length],.01+i*.0002);}
function road(x1,z1,x2,z2,w=13){let dx=x2-x1,dz=z2-z1,m=groundBox((x1+x2)/2,(z1+z2)/2,w,Math.hypot(dx,dz),0x5e6661,.21);m.rotation.y=Math.atan2(dx,dz);}
// Route regional roads around expanded airfield footprints. Service roads still connect at each east-side apron.
const regionalRoadSegments=[];
function regionalRoadPath(start,end){
 const fields=airports.filter(a=>!a.international).map(a=>a.fieldBounds),nodes=[start,end];
 for(const b of fields)for(const x of [b.minX-90,b.maxX+90])for(const z of [b.minZ-90,b.maxZ+90])if(x<5580)nodes.push({x,z});
 const clear=(a,b)=>!fields.some(v=>segmentHitsRunway(a,b,{x:(v.minX+v.maxX)/2,z:(v.minZ+v.maxZ)/2,width:v.maxX-v.minX,length:v.maxZ-v.minZ,heading:0},32));
 const d=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),done=new Set();d[0]=0;
 while(done.size<nodes.length){let i=-1;for(let k=0;k<nodes.length;k++)if(!done.has(k)&&(i<0||d[k]<d[i]))i=k;if(i<0||!Number.isFinite(d[i]))break;if(i===1)break;done.add(i);
  for(let k=0;k<nodes.length;k++)if(k!==i&&!done.has(k)&&clear(nodes[i],nodes[k])){const n=d[i]+dist(nodes[i],nodes[k]);if(n<d[k]){d[k]=n;prev[k]=i;}}
 }
 if(!Number.isFinite(d[1]))return null;const result=[];for(let i=1;i>=0;i=prev[i])result.unshift(nodes[i]);return result;
}
const mainland=airports.filter(a=>!a.international),roadEntrance=a=>({x:Math.min(5510,Math.max(a.x+1000,a.fieldBounds.maxX+80)),z:a.z});
for(let i=0;i<mainland.length;i++){const a=mainland[i],b=mainland[(i+1)%mainland.length],start=roadEntrance(a),end=roadEntrance(b),path=regionalRoadPath(start,end);if(!path)continue;const pts=[{x:a.x+440,z:a.z},...path,{x:b.x+440,z:b.z}];for(let k=1;k<pts.length;k++){const x=pts[k-1],y=pts[k];road(x.x,x.z,y.x,y.z);regionalRoadSegments.push([x,y]);}}

const buildingBoxes=[];function building(x,z,w,d,h,c=0xc4d1d2){mesh(scene,c,x,h/2,z,w,h,d);mesh(scene,0x6c838b,x,h+.5,z,w+2,1,d+2);buildingBoxes.push({x,z,w,d,h});}
function signTexture(txt,bg='#263940',fg='#f6f8ee'){const c=document.createElement('canvas');c.width=512;c.height=128;let ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle=fg;ctx.font='bold 63px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,256,66,490);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function sign(txt,x,y,z,w,h,rotation=0){let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:signTexture(txt),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=rotation;scene.add(m);}
function runwayNumber(num,x,z,rot,heading=0){let m=new T.Mesh(new T.PlaneGeometry(30,23),new T.MeshBasicMaterial({map:signTexture(num,'#3a4147'),side:T.DoubleSide}));m.position.set(x,.5,z);m.rotation.set(-Math.PI/2,0,rot);m.rotateOnWorldAxis(new T.Vector3(0,1,0),-heading);scene.add(m);}
const papiLights=[],runwaySignals=[],recoveryBayLights=[],runwayTiles=new Map();
function runwayGround(r,x,z,w,l,c,y=.22){const pt=runwayPoint(r,x,z);if(!runwayTiles.has(c))runwayTiles.set(c,[]);runwayTiles.get(c).push({x:pt.x,z:pt.z,y,w,l,heading:r.heading});}
function buildRunwayTiles(){const o=new T.Object3D();for(const [color,tiles] of runwayTiles){const batch=new T.InstancedMesh(boxGeo,material(color),tiles.length);batch.userData.runwayTile=true;tiles.forEach((v,i)=>{o.position.set(v.x,v.y,v.z);o.scale.set(v.w,.12,v.l);o.rotation.set(0,-v.heading,0);o.updateMatrix();batch.setMatrixAt(i,o.matrix);});batch.computeBoundingSphere();scene.add(batch);}}

function drawRunway(r){
 const rw=r.length,half=r.width/2;
 runwayGround(r,0,0,r.width+14,rw+26,0x7a8586,.13);runwayGround(r,0,0,r.width,rw,0x343d43,.22);
 for(let side of [-1,1]){
  runwayGround(r,side*(half-4),0,1.4,rw-22,0xe9eee7,.40);
  for(let z=-rw/2+25;z<rw/2;z+=47){let pt=runwayPoint(r,side*(half+4),z);airfieldLamp(pt.x,.8,pt.z,0xffffff,1.7);}
  for(let x=-half+10;x<=half-10;x+=8)runwayGround(r,x,side*(rw/2-28),3.5,20,0xf0f0e2,.43);
  let pt=runwayPoint(r,0,side*(rw/2-65));runwayNumber(side>0?r.number:r.reciprocal,pt.x,pt.z,side>0?0:Math.PI,r.heading);
  for(let n=1;n<=5;n++){const ap=runwayPoint(r,0,side*(rw/2+n*24));airfieldLamp(ap.x,.75,ap.z,0xffe4aa,2.5);}
  for(let x=-half+5;x<=half-5;x+=10){const end=runwayPoint(r,x,side*(rw/2-5));airfieldLamp(end.x,.85,end.z,0x4af2a1,1.8);}
  let lights=[];for(let j=0;j<4;j++){pt=runwayPoint(r,-half-13-j*5.5,side*(rw/2-105));let b=mesh(scene,0xffffff,pt.x,1.1,pt.z,2.4,1.5,2.1,boxGeo,{emissive:0xffffff,emissiveIntensity:1.4});b.material=b.material.clone();lights.push(b);}papiLights.push({r,side,lights});
  const signals=[];for(let k=-2;k<=2;k++){const pos=runwayPoint(r,k*half/2,side*(rw/2+9));const l=mesh(scene,0x52e6ba,pos.x,.9,pos.z,2.8,1.8,2.8,boxGeo,{emissive:0x52e6ba,emissiveIntensity:1.6});l.material=l.material.clone();signals.push(l);}runwaySignals.push({r,signals});
  // Taxiway stop bars and designation boards beside, not on, the runway.
  const board=runwayPoint(r,r.taxiSide*(half+23),side*(rw/2-105));sign(side>0?r.number:r.reciprocal,board.x,3,board.z,12,4,-r.heading);
 }
 for(let z=-rw/2+100;z<rw/2-95;z+=72)runwayGround(r,0,z,2,32,0xf0f1e9,.42);
}
const taxiSegments=new Set();
function taxiSegment(a,b,width=24){
 let dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);if(l<1)return;
 const key=[a,b].map(q=>Math.round(q.x*10)+','+Math.round(q.z*10)).sort().join(':');if(taxiSegments.has(key))return;taxiSegments.add(key);
 // Distinct heights prevent coplanar overlap flicker on intersecting or overlapping taxi segments.
 let layer=taxiSegments.size*.00025;
 let m=groundBox((a.x+b.x)/2,(a.z+b.z)/2,width,l+1,0x59666a,.27+layer);m.rotation.y=Math.atan2(dx,dz);
 let yellow=groundBox((a.x+b.x)/2,(a.z+b.z)/2,1.05,l+1,0xe5bd50,.46+layer);yellow.rotation.y=m.rotation.y;
 for(let j=15;j<l-8;j+=45){for(const side of [-1,1])airfieldLamp(a.x+dx*j/l+side*dz/l*width*.5,.65,a.z+dz*j/l-side*dx/l*width*.5,0x5687ff,1.45);}
}
function taxiPath(points){for(let i=1;i<points.length;i++)taxiSegment(points[i-1],points[i]);}
for(const a of airports){
 const rw=a.runway;
 for(const r of a.runways)drawRunway(r);
 groundBox(a.x+195,a.z,230,650,0x808d90,.23);
 const apron={x:a.x+150,z:a.z-260},junction={x:a.x+100,z:a.z-260},loopZ=a.northTaxiZ,main=a.runways[0],second=a.runways[1],mainTaxiX=a.x+100;
 // One continuous spine, with identical shared segments (no overlapping pavement or hidden shortcuts).
 const mainNorth=runwayPoint(main,100,-main.length*.455),mainSouth=runwayPoint(main,100,main.length*.455);
 const info=a.runways.map(r=>{const tx=r===main?100:r===second?140:r.id.endsWith('-X')?-115:110;return {r,entry:runwayPoint(r,0,r.length*.455),exit:runwayPoint(r,0,-r.length*.455),endIn:runwayPoint(r,tx,r.length*.455),endOut:runwayPoint(r,tx,-r.length*.455)};});
 const spurs=[...new Set([mainTaxiX,...info.slice(1).map(v=>v.endOut.x)])].sort((x,y)=>y-x).map(x=>({x,z:loopZ}));
 const top={x:mainTaxiX,z:loopZ};
 taxiPath([apron,junction,mainNorth,top,...spurs.slice(1)]);taxiPath([junction,mainSouth]);
 for(const v of info){const {r,entry,exit,endIn,endOut}=v;
  if(r===main){r.taxiOut=[apron,junction,endIn,entry];r.taxiIn=[exit,endOut,junction,apron];}
  else {
   const spurIndex=spurs.findIndex(q=>Math.abs(q.x-endOut.x)<.01),route=[apron,junction,mainNorth,...spurs.slice(0,spurIndex+1),endOut];
   r.taxiOut=[...route,endIn,entry];r.taxiIn=[exit,...route.slice().reverse()];
  }
  taxiPath(r.taxiOut);taxiPath(r.taxiIn);
  // Clear painted hold lines and runway ID boards at each entry to support manual taxiing.
  for(const [point,label] of [[endIn,r.number],[endOut,r.reciprocal]]){const local=runwayLocal(r,point.x,point.z),bar=runwayPoint(r,Math.sign(local.x)*(r.width/2+35),local.z);runwayGround(r,Math.sign(local.x)*(r.width/2+35),local.z,3,23,0xf1cd68,.53);sign('HOLD '+label,bar.x,3,bar.z+16,16,4,-r.heading);}
 }


  for(let z=-240;z<=240;z+=120){groundBox(a.x+190,a.z+z,2,72,0xf5cd55,.43);groundBox(a.x+190,a.z+z+32,30,1.7,0xf5cd55,.43);}
  building(a.x+303,a.z-100,90,260,19,a.military?0x858b73:0xcddde0);for(let z=-210;z<30;z+=24)mesh(scene,0x3f7184,a.x+257,12,a.z+z,1,7,18,boxGeo,{metalness:.08,emissive:0xffd898,emissiveIntensity:.1});nightMaterials.add(material(0x3f7184,{metalness:.08,emissive:0xffd898,emissiveIntensity:.1}));sign(a.military?'FALCON OPERATIONS':a.id+' TERMINAL',a.x+256,17,a.z-100,86,12,-Math.PI/2);
  a.gates=[];
  for(let slot=0;slot<8;slot++){
   const front=slot<4,attached=front&&!a.military,z=a.z+(front?-202+slot*66:72+(slot-4)*62),x=a.x+210,label=a.military?'M'+(slot+1):(front?'A'+(slot+1):'S'+(slot-3));
   const g={airport:a.id,id:a.id+'-'+label,slot,x,z,hdg:-Math.PI/2,kind:'gate',extension:0};
   groundBox(x,z,58,49,attached?0x4b5b62:0x65737a,.36);
   groundBox(x,z,56,1.7,0xf1cb59,.50);groundBox(x-3,z,3,15,0xf6e1a6,.52);
   for(const dz of [-24,24])groundBox(x,z+dz,56,1.3,0xdadad2,.51);
   // Large painted stand identifier and docking sign near the terminal frontage.
   runwayNumber(label,x-19,z-12,Math.PI/2);
   if(attached){
    mesh(scene,0x869ea7,a.x+254,5.9,z+10,7,5.6,11);
    mesh(scene,0x3f5663,a.x+257,5.4,z+10,.8,4.2,6.0);
    sign('GATE A'+(slot+1),a.x+256,12,z+10,30,7,-Math.PI/2);
    g.bridge=mesh(scene,0xc5d0d4,a.x+250,6,z+10,12,3.4,3.6);
    g.cab=mesh(scene,0x51849a,a.x+245,6,z+10,4.4,3.7,5.0);
    mesh(scene,0x8299a2,a.x+250,2.0,z+10,1.1,4.0,1.1);
   }
   g.lamp=mesh(scene,0x65fca6,x+26,1.0,z-22,1.7,1.8,1.7,boxGeo,{emissive:0x65fca6,emissiveIntensity:1.6});g.lamp.material=g.lamp.material.clone();a.gates.push(g);
   taxiPath([{x:a.x+143,z},{x,z}]);
  }
  for(let z of [155,245]){building(a.x+302,a.z+z,87,65,21,0x8ba5ab);mesh(scene,0x394d56,a.x+257.4,7,a.z+z,1.2,14,42);sign(a.military?'MIL HANGAR':'HANGAR',a.x+256,18,a.z+z,40,8,-Math.PI/2);}
  building(a.x+385,a.z-260,15,15,37,0xe0e3d8);mesh(scene,0x3b697d,a.x+385,39,a.z-260,26,9,26);mesh(scene,0xcbd3d6,a.x+385,44,a.z-260,29,2,29);
  for(let j=0;j<6;j++){building(a.x+390+j%2*48,a.z+10+j*49,27,28,9+rnd()*7,0x9ba8a4);}
  if(a.military){
   // Secure operations area east of the apron, clear of taxiways and the service road.
   for(const [dx,dz,w,d] of [[545,-455,105,115],[690,-455,105,115],[560,340,125,105],[700,340,105,105]]){
    building(a.x+dx,a.z+dz,w,d,23,0x707968);mesh(scene,0x4b5950,a.x+dx-w/2-.1,9,a.z+dz,1.2,15,d*.72);
    sign('SHELTER',a.x+dx-w/2-.7,19,a.z+dz,42,8,-Math.PI/2);
   }
   building(a.x+580,a.z-245,95,70,12,0x9ba38c);sign('AIR OPERATIONS',a.x+531.8,12,a.z-245,46,8,-Math.PI/2);
   mesh(scene,0x7c897b,a.x+720,16,a.z-230,8,32,8,cylGeo);mesh(scene,0xc3d5cf,a.x+720,36,a.z-230,25,25,25,sphereGeo);
   for(const x of [a.x+500,a.x+780])for(const z of [-550,435])airfieldLamp(x,3,a.z+z,0xcaddb2,3);
   for(let z=-570;z<=470;z+=31)if(Math.abs(z)>68)mesh(scene,0x6d766a,a.x+820,1.8,a.z+z,.3,3.6,.3);
   for(const z of [-570,470])for(let x=a.x+495;x<=a.x+820;x+=26)mesh(scene,0x6d766a,x,1.8,a.z+z,.3,3.6,.3);
  }
  a.helipad={id:a.id+'-H1',airport:a.id,x:a.x+210,z:a.z+330};const pad=groundBox(a.helipad.x,a.helipad.z,62,62,0x42555d,.35);let h=new T.Mesh(new T.PlaneGeometry(37,37),new T.MeshBasicMaterial({map:signTexture('H','#42555d'),side:T.DoubleSide}));h.rotation.x=-Math.PI/2;h.position.set(a.x+210,.54,a.z+330);scene.add(h);
  for(const x of [-29,0,29])for(const z of [-29,0,29])if(x||z)airfieldLamp(a.helipad.x+x,.85,a.helipad.z+z,0x53efa5,2);
  for(const z of [-260,-130,0,130,260])airfieldLamp(a.x+245,10,a.z+z,0xffdf99,3);
  airfieldLamp(a.x+385,46,a.z-260,0xff3d34,3);
  a.recoveryBay={id:a.id+'-BAY',kind:'recoveryBay',name:a.name+' recovery bay',airport:a.id,x:a.x+210,z:a.z+535,w:90,d:100};
  const bay=a.recoveryBay;
  // Service lane goes around H1; the wide bay sits outside taxi routes and all buildings.
  road(a.x+105,a.z+280,a.x+105,bay.z,19);road(a.x+105,bay.z,bay.x,bay.z,19);
  groundBox(bay.x,bay.z,bay.w+8,bay.d+8,0xf2ba40,.28);
  groundBox(bay.x,bay.z,bay.w,bay.d,0x264d50,.35);
  for(const side of [-1,1]){
   groundBox(bay.x+side*42,bay.z,2.5,bay.d-6,0x67f7dd,.48);
   groundBox(bay.x,bay.z+side*47,bay.w-6,2.5,0x67f7dd,.49);
  }
  // Painted unloading box and entrance arrows. No solid gates or barriers in the driving lane.
  for(const off of [-26,26])groundBox(bay.x+off,bay.z,1.6,60,0xf8dfa5,.51);
  for(let k=0;k<4;k++)groundBox(bay.x-34+k*8,bay.z-38,4,9,0xf8dfa5,.52);
  sign('RECOVERY BAY',bay.x,12,bay.z+49,67,13,0);
  sign('RECOVERY BAY',bay.x-43,8,bay.z-30,43,10,Math.PI/2);
  let lights=[];
  for(const dx of [-43,43])for(const dz of [-48,48]){
   mesh(scene,0x25484b,bay.x+dx,2.1,bay.z+dz,1.2,4.2,1.2);
   const light=mesh(scene,0x61f5d9,bay.x+dx,4.6,bay.z+dz,2.6,1.7,2.6,boxGeo,{emissive:0x28ffd4,emissiveIntensity:1.3});light.material=light.material.clone();lights.push(light);
  }
  recoveryBayLights.push({bay,lights});
  mesh(scene,0xf6a345,a.x+133,10,a.z+320,1,20,1,cylGeo);const windsock=mesh(scene,0xfb732d,a.x+139,19,a.z+320,2,13,2,cylGeo);windsock.rotation.z=Math.PI/2;
}
buildRunwayTiles();
// One instanced batch per colour; the software fallback also renders these as luminous markers.
const airportLamps=[];
for(const color of [...new Set(lightPoints.map(l=>l.color))]){
 const pts=lightPoints.filter(l=>l.color===color),m=new T.InstancedMesh(sphereGeo,new T.MeshBasicMaterial({color}),pts.length),o=new T.Object3D();
 pts.forEach((l,i)=>{o.position.set(l.x,l.y,l.z);o.scale.setScalar(l.size*.5);o.updateMatrix();m.setMatrixAt(i,o.matrix);});
 m.userData.airportLamp=true;scene.add(m);airportLamps.push(m);
}
for(let i=0;i<100;i++){const a=airports[i%airports.length];let x=a.x+(rnd()-.5)*1500,z=a.z+(rnd()-.5)*1800;if(airportProtected(x,z,50))continue;building(x,z,12+rnd()*25,13+rnd()*25,5+rnd()*13,[0xbdc7bd,0xc9bba7,0x8caaae][i%3]);}
const treeCount=1900,trees=new T.InstancedMesh(coneGeo,material(0x456e45),treeCount),trunks=new T.InstancedMesh(cylGeo,material(0x6a5236),treeCount),dummy=new T.Object3D();let count=0;for(let i=0;i<4000&&count<treeCount;i++){let x=(rnd()-.5)*18500,z=(rnd()-.5)*18500;if(x>5400||airportProtected(x,z,70))continue;let h=9+rnd()*17,w=h*.35;dummy.position.set(x,h*.68,z);dummy.scale.set(w,h,w);dummy.updateMatrix();trees.setMatrixAt(count,dummy.matrix);dummy.position.y=h*.16;dummy.scale.set(1,h*.35,1);dummy.updateMatrix();trunks.setMatrixAt(count,dummy.matrix);count++;}trees.count=trunks.count=count;scene.add(trees,trunks);
for(let i=0;i<29;i++){let x=-7500-rnd()*3400,z=(rnd()-.5)*19000,w=590+rnd()*1050,h=220+rnd()*500,d=650+rnd()*1000;if(airportProtected(x,z,Math.max(w,d)*.55+150))continue;mesh(scene,0x65836a,x,-35,z,w,h,d,coneGeo)}
const clouds=new T.Group();scene.add(clouds);for(let i=0;i<24;i++){let x=(rnd()-.5)*16000,z=(rnd()-.5)*16000,y=1400+rnd()*1200;for(let j=0;j<4;j++)mesh(clouds,0xf4f7f6,x+j*110,y+rnd()*40,z+rnd()*100,140+rnd()*120,45+rnd()*50,95+rnd()*65,sphereGeo);}
// Original low-poly approximations of recognizable aircraft silhouettes; model IDs remain save-compatible.
const airfoilGeos=new Map();
function wingPanel(g,color,side,x0,x1,z0,z1,c0,c1,y0,y1,thickness=.14){
 const key=[side,x0,x1,z0,z1,c0,c1,y0,y1,thickness].join('|');let geo=airfoilGeos.get(key);
 if(!geo){
  const v=[[side*x0,y0,z0],[side*x1,y1,z1],[side*x1,y1,z1+c1],[side*x0,y0,z0+c0]],points=[...v.map(a=>[a[0],a[1]+thickness/2,a[2]]),...v.map(a=>[a[0],a[1]-thickness/2,a[2]])],faces=[[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];
  const indices=faces.flatMap(f=>side>0?[f[0],f[1],f[2],f[0],f[2],f[3]]:[f[2],f[1],f[0],f[3],f[2],f[0]]);
  geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();geo.userData.airfoil={points,faces};airfoilGeos.set(key,geo);
 }
 return mesh(g,color,0,0,0,1,1,1,geo,{side:T.DoubleSide});
}
function makePlane(s,ai=false){
 const g=new T.Group(),white=s.military&&!s.trainer?s.color:0xe9edf2,dark=0x273745,col=s.color,wheels=new T.Group(),props=[],rotors=[],lamps=[],strobes=[];g.add(wheels);
 function lamp(c,x,y,z,size=.20,kind='nav'){
  const m=mesh(g,c,x,y,z,size,size,size,sphereGeo,{emissive:c,emissiveIntensity:2});m.material=m.material.clone();
  (kind==='strobe'?strobes:kind==='landing'?lamps:[]).push(m);return m;
 }
 let rotor=null,prop=null,beaconLight=null,engineCount=s.heli?2:s.road?1:0;
 function propeller(x,y,z,r=1.6,blades=3){
  const pr=new T.Group();pr.position.set(x,y,z);g.add(pr);
  mesh(pr,0x7f8993,0,0,0,.23,.23,.34,sphereGeo);
  for(let k=0;k<blades;k++){const blade=new T.Group();blade.rotation.z=2*Math.PI*k/blades;pr.add(blade);mesh(blade,dark,0,r*.53,0,.13,r*.94,.095);mesh(blade,0xf4d970,0,r*.94,0,.14,.17,.10);}
  props.push(pr);return pr;
 }
 function mainRotor(x,y,z,r,blades=4){
  const rt=new T.Group();rt.position.set(x,y,z);g.add(rt);
  for(let k=0;k<blades;k++){const blade=new T.Group();blade.rotation.y=k*2*Math.PI/blades;rt.add(blade);mesh(blade,dark,r*.51,0,0,r*.98,.075,.31);mesh(blade,0xe2d9bb,r*.94,0,0,r*.10,.079,.31);}
  rotors.push(rt);return rt;
 }
 if(s.road){
  mesh(g,col,0,.15,0,2.65,1.8,5.6);mesh(g,0xdae1e3,0,1.22,-1.55,2.6,1.1,2.1);mesh(g,0x284c64,0,1.37,-2.65,2.35,.75,.11);
  mesh(g,0xf2b23a,0,.05,2.84,2.64,.35,.14);mesh(g,0xf5e6be,0,.25,-2.83,2.65,.42,.13);
  for(const x of [-1.48,1.48])for(const z of [-1.65,.25,1.85]){let w=mesh(wheels,0x20252a,x,-.65,z,.65,.43,.65,cylGeo);w.rotation.z=Math.PI/2;}
  mesh(g,0xc8d8da,0,1.25,.65,2.2,.42,2.25);mesh(g,0x5b6470,0,1.68,.73,.4,.75,.4,cylGeo);mesh(g,0xd9e0e5,0,1.95,.15,.32,.28,1.5);mesh(g,0x303e47,0,.05,3.1,.65,.5,.95);
  lamp(0xfff2cc,-.92,.35,-2.84,.32,'landing');lamp(0xfff2cc,.92,.35,-2.84,.32,'landing');
  lamp(0xfc362e,-1.05,.25,2.84,.24);lamp(0xfc362e,1.05,.25,2.84,.24);
 }else if(s.heli){
  const shape=s.shape||'h145',heavy=shape==='h225',blackhawk=shape==='blackhawk',wheeled=heavy||blackhawk,sleek=shape==='aw109',duct=shape==='h145',bell=shape==='bell';
  const bodyW=heavy?1.65:blackhawk?1.45:sleek?1.18:1.43,bodyL=heavy?3.75:blackhawk?3.68:sleek?3.45:3.12,tail=heavy?7.3:blackhawk?7.1:6.1,rotorR=heavy?6.3:blackhawk?5.85:sleek?4.9:5.45;
  mesh(g,white,0,.47,-.2,bodyW,1.23,bodyL,sphereGeo);mesh(g,col,0,-.05,-.1,bodyW*.99,.58,bodyL*.98,sphereGeo);
  mesh(g,0x234c62,0,.65,-bodyL*.72,bodyW*.92,.84,bodyL*.36,sphereGeo,{metalness:.22});
  for(const side of [-1,1]){
   for(let k=0;k<(heavy?4:3);k++)mesh(g,0x2c485b,side*(bodyW*.92),.66,-1.2+k*.83,.09,.53,.59,sphereGeo);
   mesh(g,col,side*(bodyW*.9),.14,.4,.11,.85,2.4);mesh(g,0x63737b,side*.53,1.58,.46,.42,.45,1.35,sphereGeo);
   // Skids for the light helicopters, retractable-looking wheels on the heavy Super Puma.
   if(wheeled){mesh(wheels,col,side*1.35,-.55,.85,.70,.55,1.7,sphereGeo);const w=mesh(wheels,dark,side*1.54,-1.32,.88,.40,.40,.27,cylGeo);w.rotation.z=Math.PI/2;}
   else{mesh(wheels,dark,side*1.34,-1.27,0,.16,.15,4.7);for(const z of [-1.4,1.4])mesh(wheels,dark,side*1.34,-.72,z,.12,1.15,.13);}
   lamp(side<0?0xff281d:0x31fa70,side*(bodyW+.1),.4,.7,.19);
  }
  if(wheeled){const w=mesh(wheels,dark,0,-1.25,blackhawk?4.7:-2.1,.34,.38,.23,cylGeo);w.rotation.z=Math.PI/2;}
  mesh(g,col,0,.6,tail*.59,.35,.42,tail*.43,sphereGeo);mesh(g,col,0,1.25,tail,.19,1.50,.95);
  mesh(g,dark,0,1.96,0,.16,1.0,.16,cylGeo);rotor=mainRotor(0,2.58,0,rotorR,heavy?5:4);
  if(duct){const ductGeo=new T.TorusGeometry(.89,.20,8,20),ring=mesh(g,col,0,1.45,tail,.99,.99,.99,ductGeo);ring.rotation.y=Math.PI/2;}
  const tr=new T.Group();tr.position.set(.25,1.45,tail);g.add(tr);for(let k=0;k<3;k++){const b=new T.Group();b.rotation.x=k*Math.PI*2/3;tr.add(b);mesh(b,dark,0,.55,0,.085,1.1,.19);}g.userData.tailRotor=tr;
  lamp(0xffffff,0,1.6,tail,.17);lamp(0xfff3c8,0,-.65,-bodyL*.78,.24,'landing');
 }else if(s.fighter){
  const stealth=s.shape==='lightning',body=stealth?0x707e87:col,trim=stealth?0x9ca6aa:0xabb5ba,burners=[];
  mesh(g,body,0,-.04,.30,1.03,.63,4.25,sphereGeo);
  const nose=mesh(g,body,0,-.02,-4.15,.70,2.1,.70,coneGeo);nose.rotation.x=-Math.PI/2;
  mesh(g,0x45525b,0,.27,-3.38,.57,.35,1.18,sphereGeo);
  const canopy=new T.Group();canopy.position.set(0,.45,-1.35);g.add(canopy);
  mesh(canopy,0x24495f,0,.18,-.65,.69,.50,1.64,sphereGeo,{metalness:.42});
  mesh(canopy,0x74858c,0,-.04,-.50,.74,.12,1.60,sphereGeo);
  g.userData.door=canopy;g.userData.doorAxis='x';
  for(const side of [-1,1]){
   mesh(g,body,side*.88,-.08,.25,.72,.58,3.05,sphereGeo);
   mesh(g,0x283841,side*.98,-.08,-2.36,.50,.45,.25);
   wingPanel(g,body,side,.72,2.25,-1.64,-.65,3.83,2.62,-.13,-.13,.14);
   wingPanel(g,body,side,2.25,stealth?4.30:4.76,-.65,1.22,2.62,.77,-.13,.04,.10);
   wingPanel(g,trim,side,3.72,stealth?4.30:4.76,.75,1.22,1.04,.77,-.11,.04,.09);
   wingPanel(g,body,side,.30,2.35,2.44,3.46,1.55,.56,.02,.10,.11);
   const tail=mesh(g,body,side*(stealth?.83:1.15),.92,2.95,.21,1.80,1.58);tail.rotation.x=-.42;tail.rotation.z=-side*(stealth?.42:.26);
   lamp(side<0?0xff281d:0x31fa70,side*(stealth?4.27:4.73),.06,1.32,.17);
   lamp(0xffffff,side*3.85,.02,1.42,.13,'strobe');
   lamp(0xfff0c9,side*.55,-.39,-2.18,.15,'landing');
   mesh(wheels,0x9aa4a8,side*.87,-.93,1.34,.12,.84,.12);
   let w=mesh(wheels,dark,side*.87,-1.53,1.34,.34,.41,.23,cylGeo);w.rotation.z=Math.PI/2;
   // Original understated AirWorks service markings.
   mesh(g,0xbac3bd,side*2.45,.05,.58,.64,.035,.17);
  }
  for(const x of stealth?[0]:[-.58,.58]){
   engineCount++;
   mesh(g,0x48515a,x,-.10,3.60,stealth?.90:.56,.56,1.20,sphereGeo);
   mesh(g,0x222e36,x,-.10,4.61,stealth?.81:.49,.49,.17,sphereGeo);
   const glow=mesh(g,0xffb56c,x,-.10,4.72,stealth?.61:.36,.36,.19,sphereGeo,{emissive:0xff7322,emissiveIntensity:2});glow.visible=false;burners.push(glow);
  }
  mesh(wheels,0x9aa4a8,0,-.91,-2.82,.11,.81,.11);const nw=mesh(wheels,dark,0,-1.53,-2.82,.27,.38,.20,cylGeo);nw.rotation.z=Math.PI/2;
  lamp(0xffffff,0,.20,4.52,.15);g.userData.burners=burners;
 }else if(s.supersonic){
  const nose=new T.Group(),burners=[];g.add(nose);nose.position.set(0,.02,-5.40);
  // Narrow fuselage, tapered rear and pointed hinged nose.
  mesh(g,white,0,0,.30,.76,.80,6.35,sphereGeo);
  mesh(g,white,0,.04,4.55,.53,.49,2.55,sphereGeo);
  const noseCone=mesh(nose,white,0,0,-1.15,.62,2.65,.62,coneGeo);noseCone.rotation.x=-Math.PI/2;
  mesh(g,0x203c51,0,.57,-5.05,.61,.20,.66,sphereGeo,{metalness:.25});
  for(const side of [-1,1]){
   for(let k=0;k<19;k++){const z=-4.35+k*.46,x=side*.76*Math.sqrt(1-(z/6.7)**2);mesh(g,0x273e54,x,.19,z,.065,.155,.145,sphereGeo);}
   // Ogee delta represented by three tapered, swept sections with a long trailing edge.
   wingPanel(g,white,side,.46,1.6,-3.58,-2.04,9.04,7.48,-.20,-.22,.18);
   wingPanel(g,white,side,1.6,3.12,-2.04,.52,7.48,4.78,-.22,-.21,.16);
   wingPanel(g,white,side,3.12,4.5,.52,3.48,4.78,1.12,-.21,-.13,.12);
   // Twin rectangular nacelle pairs beneath the delta wing.
   for(const x of [1.35,2.27]){
    engineCount++;mesh(g,0xced3db,side*x,-.78,2.13,.86,.77,4.10);
    mesh(g,0x343b45,side*x,-.77,.05,.66,.54,.12);
    const exhaust=mesh(g,0x454c58,side*x,-.78,4.23,.66,.54,.20);
    const burner=mesh(g,0xffb75a,side*x,-.78,4.39,.48,.43,.20,sphereGeo,{emissive:0xff7722,emissiveIntensity:2.3});burner.visible=false;burners.push(burner);
   }
   lamp(side<0?0xff281d:0x31fa70,side*4.47,-.10,3.76,.20);
   lamp(0xffffff,side*4.35,-.10,3.9,.18,'strobe');
   lamp(0xfff0c9,side*.94,-.44,-1.78,.23,'landing');
   // Two four-wheel main bogies keep the long, low airframe above the surface.
   mesh(wheels,0xaab6be,side*1.49,-1.15,1.85,.14,1.02,.14);
   for(const dx of [-.22,.22])for(const dz of [-.34,.34]){const w=mesh(wheels,0x20252c,side*1.49+dx,-1.54,1.85+dz,.36,.38,.20,cylGeo);w.rotation.z=Math.PI/2;}
  }
  mesh(wheels,0xaab6be,0,-1.08,-4.3,.13,1.2,.13);
  for(const x of [-.15,.15]){const w=mesh(wheels,0x20252c,x,-1.53,-4.31,.30,.37,.18,cylGeo);w.rotation.z=Math.PI/2;}
  // Tall swept fin, with the original AirWorks livery instead of an airline logo.
  const fin=mesh(g,col,0,1.54,4.76,.18,2.65,1.62);fin.rotation.x=-.44;
  lamp(0xffffff,0,.14,6.85,.17);
  g.userData.nose=nose;g.userData.burners=burners;nose.rotation.x=-.22;
 }else{
  const shape=s.shape||'single',jet=s.jet,heavy=shape==='747',c17=shape==='c17',sentry=shape==='sentry',trainer=shape==='texan',herc=shape==='hercules',bomber=shape==='415',high=['single','172','turboprop','hercules','415','otter','c17'].includes(shape),single=['single','172','texan'].includes(shape),ttail=['turboprop','kingair','c17'].includes(shape);
  const L=c17?7.1:heavy?7.3:sentry?6.9:jet?6.45:herc?5.9:bomber?5.0:trainer?4.6:single?4.05:5.0,
        W=c17?1.72:heavy?1.43:jet?1.16:herc?1.35:bomber?1.10:single?.76:.95,
        H=c17?1.62:heavy?1.40:jet?1.19:herc?1.42:bomber?1.25:single?.77:.95,
        span=c17?7.65:heavy?7.0:herc?7.6:jet?6.45:trainer?4.95:single?5.6:6.4,wy=high?.55:-.24;
  // Tube, elongated nose/tail and contrasting fuselage stripe.
  mesh(g,white,0,0,0,W,H,L,sphereGeo);mesh(g,col,0,-H*.29,.2,W*.982,H*.45,L*.94,sphereGeo);
  if(heavy)mesh(g,white,0,H*.64,-L*.47,W*.79,H*.70,L*.38,sphereGeo);
  if(bomber){mesh(g,0xf1c747,0,-.59,.5,W*.97,.65,L*.86,sphereGeo);mesh(g,0xf15a22,0,-.76,-L*.07,W*.72,.45,L*.70,sphereGeo);}
  const cockpitZ=-L*.75,cockpitY=H*.48+(heavy?.67:0);
  if(jet){for(const side of [-1,1]){const wind=mesh(g,0x203f56,side*W*.39,cockpitY,cockpitZ,W*.52,.36,L*.27,sphereGeo,{metalness:.24});wind.rotation.y=side*.18;}}
  else mesh(g,0x234e67,0,H*.46,-L*.42,W*.94,H*.54,L*.35,sphereGeo,{metalness:.18});
  const n=jet?(heavy?16:15):herc?4:single?2:7;
  if(!['747','c17','texan','tankerjet'].includes(shape))for(const side of [-1,1])for(let k=0;k<n;k++){
   const z=-L*.49+k*(L*.99/Math.max(n-1,1)),x=side*W*Math.sqrt(Math.max(.3,1-(z/L)**2))*.97;
   mesh(g,0x345b71,x,H*.29,z,.075,jet?.19:.29,jet?.22:.37,sphereGeo);
  }
  const sweep=jet?1.92:herc?.44:.27,root=jet?2.75:herc?2.6:single?1.33:1.8;
  for(const side of [-1,1]){
   wingPanel(g,white,side,W*.64,span*.58,-root*.55,sweep*.49,root,root*.65,wy,wy+.10,.17);
   wingPanel(g,white,side,span*.58,span,sweep*.49,sweep,root*.65,root*.23,wy+.10,wy+.26,.12);
   if(jet){const w=mesh(g,col,side*span,wy+.52,sweep+.12,.13,.95,.54);w.rotation.z=-side*.21;}
   else wingPanel(g,col,side,span*.88,span,sweep*.91,sweep,root*.29,root*.23,wy+.22,wy+.26,.10);
   if(single&&high){let strut=mesh(g,0x8095a0,side*2.0,-.24,.2,3.3,.10,.10);strut.rotation.z=side*.30;}
   if(bomber){mesh(g,0xf0b929,side*(span*.82),-.46,.4,.43,.28,1.13,sphereGeo);}
   const tailSpan=jet?2.65:herc?3.15:2.1,tailY=ttail?H+1.40:.20;
   wingPanel(g,white,side,.10,tailSpan,L*.61,L*.83,1.30,.48,tailY,tailY+.10,.11);
   if(!single){
    const engines=heavy||herc||c17||sentry?[span*.33,span*.62]:[span*.42];
    for(const off of engines){
     engineCount++;const ey=jet?wy-.63:wy-.06,ez=jet?-1.04+sweep*(off/span):-.80;
     const size=shape==='a320'?.70:jet?.57:herc?.44:.45;
     mesh(g,col,side*off,ey,ez,size,size,jet?1.15:.91,sphereGeo);
     let intake=mesh(g,jet?0x22313b:0xcdd9de,side*off,ey,ez-(jet?.94:.76),size*.87,.105,size*.87,cylGeo);intake.rotation.x=Math.PI/2;
     if(jet){const fan=mesh(g,0x84929b,side*off,ey,ez-1.02,size*.28,size*.28,.16,sphereGeo);mesh(g,dark,side*off,ey,ez+.98,size*.68,size*.68,.16,sphereGeo);}
     else propeller(side*off,ey,ez-1.0,herc?1.60:1.40,herc?4:shape==='turboprop'?6:4);
    }
   }
   lamp(side<0?0xff281d:0x31fa70,side*(span-.03),wy+.28,sweep+.10,.22);
   lamp(0xffffff,side*(span-.35),wy+.22,sweep+.15,.18,'strobe');
   lamp(0xfff0c9,side*(span*.25),wy-.06,-root*.35,.22,'landing');
  }
  const finH=c17?3.55:heavy?3.2:jet?2.55:ttail?2.25:1.9,fin=mesh(g,col,0,H*.45+finH*.40,L*.77,.19,finH,jet?1.62:1.28);fin.rotation.x=-.34;
  if(single){engineCount=1;mesh(g,0x8999a3,0,.05,-L*.99,.30,.30,.34,sphereGeo);prop=propeller(0,.05,-L-0.3,1.75,shape==='172'?2:3);}
  for(const side of [-1,1,0]){
   const x=side*(jet?1.22:herc?1.26:W*.92),z=side===0?-L*.57:L*.19;
   mesh(wheels,0x9baab0,x,-1.06,z,.13,.85,.13);
   const wheel=mesh(wheels,0x20252c,x,-1.55,z,.39,.43,.25,cylGeo);wheel.rotation.z=Math.PI/2;
   if((heavy||herc||c17)&&side!==0)for(const dz of [-.48,.48]){const w=mesh(wheels,0x20252c,x,-1.55,z+dz,.40,.43,.25,cylGeo);w.rotation.z=Math.PI/2;}
  }
  lamp(0xffffff,0,.35,L*.97,.20);
  if(s.refuelTanker){const boom=mesh(g,0xa9c8cb,0,-.65,L*.84,.16,.16,2.6);boom.rotation.x=.32;mesh(g,0x394950,0,-.55,L*.52,.52,.30,1.3);}
  if(sentry){
   for(const x of [-.58,.58])mesh(g,0x727d83,x,H+1.10,.6,.18,1.75,.18);
   const disk=new T.Group();disk.position.set(0,H+2.0,.60);g.add(disk);
   mesh(disk,0x34444c,0,0,0,3.18,.34,3.18,cylGeo);mesh(disk,0xc1c8c7,0,.18,0,2.7,.06,.32);g.userData.radarDisc=disk;
  }
  if(trainer){
   const canopy=new T.Group();canopy.position.set(0,.36,-.5);g.add(canopy);
   mesh(canopy,0x294d61,0,.34,-.18,.72,.54,1.84,sphereGeo,{metalness:.3});
   g.userData.door=canopy;g.userData.doorAxis='x';
  }
  if(c17){
   const ramp=new T.Group();ramp.position.set(0,-.68,L*.72);g.add(ramp);mesh(ramp,0x4d585e,0,0,.45,2.0,.22,1.24);
   g.userData.door=ramp;g.userData.doorAxis='x';g.userData.ramp=true;
  }
 }
 if(s.tanker&&s.heli){mesh(g,0xe66b26,0,-.8,.1,1.45,.68,2.55,sphereGeo);mesh(g,0x394652,0,-1.19,0,.75,.23,1.6);}
 if(s.tanker&&!s.heli&&s.shape!=='415')mesh(g,0xf16828,0,-.74,.3,.86,.57,3.5,sphereGeo);
 if(s.heli&&s.winch)mesh(g,0x777b80,1.25,.6,-.3,.5,.7,.7);
 if(s.medical){mesh(g,0xe43d36,0,.96,.3,.65,.05,1.4);mesh(g,0xe43d36,0,.98,.3,1.4,.05,.65);}
 if(!s.road&&!s.heli&&!g.userData.door){
  const dx=s.supersonic?-.75:s.jet?-1.06:s.shape==='single'||s.shape==='172'?-.70:-.88,dz=s.supersonic?-3.0:s.jet?-3.25:-1.55;
  mesh(g,0x273541,dx,.09,dz,.08,.82,.56);
  const door=new T.Group();door.position.set(dx-.045,.09,dz+.28);g.add(door);
  mesh(door,0xcbd5df,0,0,-.28,.08,.82,.56);
  mesh(door,0x526d7d,-.05,.20,-.28,.05,.25,.22);
  g.userData.door=door;
 }
 const emergency=s.road||s.heli||s.tanker||s.medical||s.patrol;
 beaconLight=mesh(g,emergency?0xff5536:0xff3630,0,s.road?2.09:s.heli?2.0:1.50,s.road?-1.65:.6,.24,.21,.24,sphereGeo,{emissive:0xff3522,emissiveIntensity:.25});beaconLight.material=beaconLight.material.clone();
 g.scale.setScalar(s.scale);Object.assign(g.userData,{rotor,prop,props,rotors,wheels,spec:s,beaconLight,lamps,strobes,engineCount});scene.add(g);return g;
}
function updateConcordeVisual(g,dt,noseDown,thrust){
 if(g.userData.nose)g.userData.nose.rotation.x=lerp(g.userData.nose.rotation.x,noseDown?-.22:0,1-Math.exp(-dt*4));
 for(const b of g.userData.burners||[])b.visible=thrust>.84;
}
function animateRotors(g,dt,power){if(g.userData.radarDisc)g.userData.radarDisc.rotation.y+=dt*.65;for(const pr of g.userData.props)pr.rotation.z+=dt*(2+power*38);for(const rt of g.userData.rotors)rt.rotation.y+=dt*(5+power*38);if(g.userData.tailRotor)g.userData.tailRotor.rotation.x+=dt*(8+power*55);}
function updateVehicleLights(g,landing,power){
 for(const l of g.userData.lamps){l.visible=landing;l.material.emissiveIntensity=landing?3.2:.1;}
 const pulse=power>0&&(clock%1.2<.10||clock%1.2>.19&&clock%1.2<.26);
 for(const l of g.userData.strobes){l.visible=pulse;l.material.emissiveIntensity=pulse?4:.1;}
}

function setMesh(){if(activeMesh)scene.remove(activeMesh);sirenOn=false;if(sirenGain&&sirenCtx)sirenGain.gain.setTargetAtTime(0,sirenCtx.currentTime,.06);activeMesh=makePlane(spec(p.aircraft));}setMesh();
let traffic=[];const AI_COUNT=fleet.length*2;
const aiRoleInfo={
 skylark:{call:'GA',name:'General aviation'},swift:{call:'REG',name:'Regional passenger'},atlas:{call:'CARGO',name:'Cargo freight'},
 rescue:{call:'SAR',name:'Search & rescue',work:['forced','maritime','search']},stratos:{call:'AIR',name:'International passenger'},
 medic:{call:'MEDH',name:'Medical evacuation',work:['medical','transfer']},lifeline:{call:'MED',name:'Medical transport',work:['transfer']},
 harbor:{call:'COAST',name:'Maritime rescue',work:['maritime','forced']},ember:{call:'FIRE',name:'Fire tanker',work:['wildfire']},
 bucket:{call:'BLAZE',name:'Fire helicopter',work:['wildfire']},tender:{call:'RESCUE',name:'Airport fire & recovery',work:['runway']},
 patrol:{call:'PATROL',name:'Search & relief supply',work:['search','supply']},
 cessna172:{call:'TRAIN',name:'Flight training'},a320:{call:'AIRBUS',name:'International passenger'},'747f':{call:'HEAVY',name:'Heavy cargo logistics'},concorde:{call:'SUPERSONIC',name:'Premium supersonic passenger'},texan:{call:'CADET',name:'Military training'},hornet:{call:'FALCON',name:'Military air patrol'},lightning:{call:'VIPER',name:'Advanced military patrol'},globemaster:{call:'AIRLIFT',name:'Military transport'},sentry:{call:'WATCH',name:'Military surveillance'},pegasus:{call:'TANKER',name:'Aerial refuelling orbit'},blackhawk:{call:'GUARD',name:'Military rescue',work:['forced','medical','transfer']}
};
function shuffledFleet(){const deck=fleet.slice();for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];}return deck;}
let aiDeck=[];
function drawAIRole(){if(!aiDeck.length)aiDeck=shuffledFleet();return aiDeck.pop();}
function aiSupport(q,from,to){
 const info=aiRoleInfo[q.sp.id],a=airports[from],b=airports[to];
 if(!info.work)return null;
 const incident=p.incidents.filter(i=>i.id!==p.mission?.incidentId&&info.work.includes(i.kind)).sort((i,j)=>dist(i,a)+dist(i,b)-dist(j,a)-dist(j,b))[0];
 // Advisory support passes only: AI never clears the incident or takes a player's job.
 if(!incident)return null;
 return {id:incident.id,x:incident.x+120*Math.sin(q.i*2.4),z:incident.z+120*Math.cos(q.i*2.4)};
}
function nextAIAirport(from,i,legs,sp){
 if(sp.military&&from!==militaryBaseIndex)return militaryBaseIndex;
 return (from+1+(i+legs)%(airports.length-1))%airports.length;
}
function makeAI(i){
 const sp=drawAIRole(),info=aiRoleInfo[sp.id],g=makePlane(sp,true);let from=i%airports.length;if(sp.road){const open=airports.map((_,j)=>j).filter(j=>!traffic.some(v=>v.sp.road&&v.from===j));if(open.length){const response=open.find(j=>p.incidents.some(v=>v.kind==='runway'&&v.airport===airports[j].id&&v.id!==p.mission?.incidentId));from=response??open[Math.floor(Math.random()*open.length)];}}if(sp.military&&i%2===0)from=militaryBaseIndex;const to=sp.military?nextAIAirport(from,i,0,sp):(from+1+Math.floor(Math.random()*(airports.length-1)))%airports.length;
 const a=airports[from],b=airports[to],dep=a.runways[i%a.runways.length],arr=b.runways[(i+1)%b.runways.length];
 const q={i,from,to,legs:0,sp,g,role:info.name,depId:sp.heli||sp.road?null:dep.id,arrId:sp.heli||sp.road?null:arr.id,phase:sp.road?'roadpatrol':sp.heli?'helicruise':'cruise',t:.12+Math.random()*.60,wait:0,x:a.x+190,z:a.z+250,y:sp.road?1.3*sp.scale:500,hdg:0,speed:sp.road?0:sp.max*.62,call:info.call+' '+(101+i),parkAirport:null,parkSlot:null,padAirport:null};
 if(sp.refuelTanker){q.refuelSlot=traffic.filter(v=>v.sp.refuelTanker).length;q.orbitDistance=q.refuelSlot*4500;q.phase='refuelling';tankerOrbit(q,0);}else if(!sp.road)q.work=aiSupport(q,from,to);return q;
}
for(let i=0;i<AI_COUNT;i++)traffic.push(makeAI(i));
const CARRIER_AI_PER_SHIP=6;
function makeCarrierAI(c,i){
 const heli=i>=4,sp=spec(heli?(i===4?'blackhawk':'rescue'):(i%2?'lightning':'hornet')),g=makePlane(sp,true),s=heli?c.helipads[i===4?1:2]:c.gates[[1,2,5,6][i]];
 const q={i:AI_COUNT+traffic.length,from:militaryBaseIndex,to:militaryBaseIndex,legs:0,sp,g,role:heli?'Carrier helicopter':'Carrier deck operations',phase:'carrier-parked',t:0,wait:12+i*13,carrierId:c.id,deckIndex:i,station:s,local:{x:s.lx,z:s.lz,y:DECK_Y+groundHeight(sp)},speed:0,hdg:c.heading,call:c.id+' '+(i+1),parkAirport:heli?null:c.id,parkSlot:heli?null:s.slot,padId:heli?s.id:null,depId:c.runways[0].id,arrId:c.runways[0].id};if(i===0){q.phase='carrier-hangar';q.local={x:-70,z:-330,y:HANGAR_Y+groundHeight(sp)};q.wait=8;}Object.assign(q,carrierPoint(c,q.local.x,q.local.z),{y:q.local.y});g.position.set(q.x,q.y,q.z);return q;
}
for(const c of carriers)for(let i=0;i<CARRIER_AI_PER_SHIP;i++)traffic.push(makeCarrierAI(c,i));
function carrierAIPath(q,phase,points){
 q.phase=phase;q.deckPath=points;q.deckStep=0;q.t=0;
}
function carrierAIMove(q,dt,speed){
 let remain=dt*speed,pts=q.deckPath||[];while(remain>0&&q.deckStep<pts.length){const v=pts[q.deckStep],l=q.local,dx=v.x-l.x,dz=v.z-l.z,dy=v.y-l.y,d=Math.hypot(dx,dz,dy);if(d<.02){q.deckStep++;continue;}const move=Math.min(remain,d);l.x+=dx*move/d;l.z+=dz*move/d;l.y+=dy*move/d;remain-=move;if(Math.hypot(dx,dz)>.02)q.localHeading=Math.atan2(dx,-dz);if(move>=d-.02)q.deckStep++;}
 q.speed=speed;return q.deckStep>=pts.length;
}
function requestAICarrierLift(q,c,to){
 const e=c.elevators[0],source=to==='deck'?'hangar':'deck';
 if(carrierDeckClosed(c)||e.owner||p.carrierTransfer?.carrierId===c.id||p.carrierClearance===c.id||p.carrierRequest===c.id||carrierRunwayBusy(c))return false;
 if(p.ground&&carrierForPlayer()===c&&p.carrierAircraftLevel==='deck'&&Math.hypot(p.x-q.station.x,p.z-q.station.z)<35)return false;
 e.owner='ai:'+q.call;e.target=source==='deck'?DECK_Y:HANGAR_Y;q.liftId=e.id;q.liftFrom=source;q.liftTo=to;q.phase='carrier-lift-call';q.t=0;q.speed=0;return true;
}
function carrierAILift(q,c,dt){
 const e=carrierElevator(c,q.liftId),s=q.station,l=q.local,gh=groundHeight(q.sp),fromY=q.liftFrom==='deck'?DECK_Y:HANGAR_Y,toY=q.liftTo==='deck'?DECK_Y:HANGAR_Y;
 if(!e)return;const pt=(x,z,y)=>({x,z,y:y+gh});e.owner='ai:'+q.call;
 if(q.phase==='carrier-lift-call'&&Math.abs(e.y-fromY)<.02)carrierAIPath(q,'carrier-lift-tow',[pt(28,l.z,fromY),pt(28,e.z,fromY),pt(e.x,e.z,fromY)]);
 if(q.phase==='carrier-lift-tow'&&carrierAIMove(q,dt,22)){q.phase='carrier-lift';e.target=toY;}
 if(q.phase==='carrier-lift'){l.x=e.x;l.z=e.z;l.y=e.y+gh;q.localHeading=0;q.speed=0;if(Math.abs(e.y-toY)<.02)carrierAIPath(q,'carrier-lift-park',q.liftTo==='deck'?[pt(28,e.z,toY),pt(28,s.lz,toY),pt(s.lx,s.lz,toY)]:[pt(28,e.z,toY),pt(28,-330,toY),pt(-70,-330,toY)]);}
 if(q.phase==='carrier-lift-park'&&carrierAIMove(q,dt,22)){q.phase=q.liftTo==='deck'?'carrier-parked':'carrier-hangar';q.t=0;q.wait=14;q.hangarDue=false;q.speed=0;e.owner=null;q.liftId=null;}
}

function carrierAI(q,dt){
 const c=portById(q.carrierId),s=q.station,base=DECK_Y+groundHeight(q.sp),pt=(x,z,y=base)=>({x,z,y}),l=q.local,heli=q.sp.heli;
 const playerOn=carrierForPlayer()===c&&p.carrierAircraftLevel!=='hangar',playerClear=p.carrierClearance===c.id,playerRun=playerOn&&!spec(p.aircraft).heli&&runwayContains(c.runways[0],p.x,p.z,5,15);
 const priority=carrierPriority(c),closed=carrierDeckClosed(c);const blocked=()=>closed||p.carrierTaxi?.carrierId===c.id||carrierTowBlocksRunway(c)||carrierRunwayBusy(c)&&!['carrier-taxiout','carrier-launch','carrier-final','carrier-taxiin'].includes(q.phase)||playerRun||playerClear&&!spec(p.aircraft).heli||p.carrierRequest===c.id&&!spec(p.aircraft).heli;
 if(q.phase==='carrier-hangar'){q.speed=0;q.t+=dt;if(q.t>=q.wait)requestAICarrierLift(q,c,'deck');}
 else if(q.phase.startsWith('carrier-lift'))carrierAILift(q,c,dt);
 else if(q.phase==='carrier-parked'){
  q.speed=0;q.t+=dt;q.localHeading=0;
  const stationBlocked=playerOn&&dist(p,s)<35;
  if(q.t>=q.wait&&!stationBlocked){
   if(heli){if(!(playerClear&&spec(p.aircraft).heli&&p.carrierPadId===s.id)){carrierAIPath(q,'carrier-vertical',[pt(s.lx,s.lz,base+160)]);}}
   else if(!blocked()){if(q.hangarDue&&q.deckIndex===0){requestAICarrierLift(q,c,'hangar');}else carrierAIPath(q,'carrier-taxiout',[pt(28,s.lz),pt(28,610),pt(-47,610)]);}
  }
 }else if(q.phase==='carrier-taxiout'){
  if(priority||closed){carrierAIPath(q,'carrier-yield',[pt(28,l.z),pt(28,s.lz),pt(s.lx,s.lz)]);}
  else if(carrierAIMove(q,dt,18)){q.phase='carrier-launch';q.t=0;q.deckPath=null;}
 }else if(q.phase==='carrier-yield'){if(carrierAIMove(q,dt,24)){q.phase='carrier-parked';q.t=0;q.wait=20;}}else if(q.phase==='carrier-launch'){
  q.t+=dt;const t=clamp(q.t/15,0,1),climb=clamp((q.t-15)/11,0,1);l.x=-47;l.z=610-1100*t*t-1200*climb;l.y=base+climb*300;q.speed=75*t+25*climb;q.localHeading=0;
  if(climb>=1)carrierAIPath(q,'carrier-circuit',[pt(-1400,-1100,base+350+q.deckIndex*45),pt(-1400,1600,base+350+q.deckIndex*45),pt(-47,2200,base+135)]);
 }else if(q.phase==='carrier-vertical'){
  if(carrierAIMove(q,dt,9)){carrierAIPath(q,'carrier-heliroute',[pt(1100,s.lz-700,base+210+q.deckIndex*25),pt(1300,s.lz+500,base+210+q.deckIndex*25),pt(s.lx,s.lz,base+160)]);}
 }else if(q.phase==='carrier-heliroute'){
  if(carrierAIMove(q,dt,64)){q.phase='carrier-helihold';q.t=0;}
 }else if(q.phase==='carrier-helihold'){
  if(!(playerClear&&spec(p.aircraft).heli&&p.carrierPadId===s.id)&&!(playerOn&&dist(p,s)<40))carrierAIPath(q,'carrier-heliland',[pt(s.lx,s.lz)]);
 }else if(q.phase==='carrier-heliland'){
  if(priority&&spec(p.aircraft).heli&&!carrierLandingPad(c)&&l.y>base+8){carrierAIPath(q,'carrier-heliroute',[pt(s.lx,s.lz,base+160)]);}
  else if(carrierAIMove(q,dt,6)){q.phase='carrier-parked';q.t=0;q.wait=20+q.deckIndex*8;}
 }else if(q.phase==='carrier-circuit'){
  if(carrierAIMove(q,dt,115)){q.phase='carrier-holding';q.t=0;q.holdAngle=0;}
 }else if(q.phase==='carrier-holding'){
  // A looping approach holding pattern, starting from its current position, never teleport.
  q.holdAngle+=dt*.09;const radius=520+q.deckIndex*90;const a=q.holdAngle;l.x=-47+radius*(1-Math.cos(a));l.z=2200+radius*Math.sin(a);l.y=base+135+Math.sin(a)*25;q.localHeading=Math.atan2(Math.sin(a),-Math.cos(a));q.speed=80;
  if(!blocked()&&Math.hypot(l.x+47,l.z-2200)<90&&q.holdAngle>.05)carrierAIPath(q,'carrier-final',[pt(-47,1400,base+90),pt(-47,610,base+21),pt(-47,480),pt(-47,-560)]);
 }else if(q.phase==='carrier-final'){
  if((playerRun||priority||closed)&&l.y>base+14){carrierAIPath(q,'carrier-circuit',[pt(-47,-1700,base+360),pt(-1400,-1100,base+350+q.deckIndex*45),pt(-1400,1600,base+350+q.deckIndex*45),pt(-47,2200,base+135)]);}
  else if(carrierAIMove(q,dt,q.deckStep<3?75:34)){carrierAIPath(q,'carrier-taxiin',[pt(28,-560),pt(28,s.lz),pt(s.lx,s.lz)]);}
 }else if(q.phase==='carrier-taxiin'){
  if(carrierAIMove(q,dt,18)){q.phase='carrier-parked';q.t=0;q.wait=23+q.deckIndex*9;q.legs++;if(q.deckIndex===0&&q.legs%2===1)q.hangarDue=true;}
 }
 // Retain parking reservations for the same ship stand across all phases.
 const v=carrierPoint(c,l.x,l.z);q.x=v.x;q.z=v.z;q.y=l.y;q.hdg=wrap(c.heading+(q.localHeading||0));q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(q.phase==='carrier-launch'?.06:0,-q.hdg,0,'YXZ');q.g.visible=true;q.g.userData.wheels.visible=heli||q.y<DECK_Y+25;animateRotors(q.g,dt,q.phase==='carrier-parked'?.12:.65);
}

const fixedWing=q=>!q.sp.heli&&!q.sp.road;
function trafficOnRunway(r,exclude=null){
 if(portById(r.airport)?.carrier)return carrierRunwayBusy(portById(r.airport));
 return traffic.some(q=>q!==exclude&&!['crashing','wrecked'].includes(q.phase)&&(fixedWing(q)?((['takeoff','taxiout'].includes(q.phase)&&q.depId===r.id)||((['approach','landing'].includes(q.phase)||q.phase==='taxiin'&&runwayContains(r,q.x,q.z,20,25))&&q.arrId===r.id)):q.y<15&&runwayContains(r,q.x,q.z,8,16)));
}
function emergencyReserved(r){return !!(p.emergency?.declared&&p.atc&&p.clearanceRunway===r.id&&p.clearanceUntil>p.time&&!p.crashed);}
function playerRunwayReserved(r){if(portById(r.airport)?.carrier)return p.carrierClearance===r.airport&&!spec(p.aircraft).heli&&!p.crashed;return !!(p.atc&&p.clearanceRunway===r.id&&p.clearanceUntil>p.time&&!p.crashed);}
function playerOnRunway(r){return !p.crashed&&p.ground&&p.carrierAircraftLevel!=='hangar'&&runwayContains(r,p.x,p.z,12,28);}
function runwayBusy(r,exclude=null,ignorePlayer=false){if(r.runways)r=r.runways[0];return runwayIncident(r)||trafficOnRunway(r,exclude)||(!ignorePlayer&&(playerOnRunway(r)||emergencyReserved(r)||(playerRunwayReserved(r))));}
function nearestAirport(){const deck=p.ground&&carrierAt(p.x,p.z);if(deck)return deck;return playerAirports().reduce((a,b)=>Math.min(dist(p,a),...a.runways.map(r=>dist(p,r)))<Math.min(dist(p,b),...b.runways.map(r=>dist(p,r)))?a:b);}
function airportOnGround(){if(!p.ground||p.crashed||Math.abs(p.speed)>=2.5)return null;const deck=carrierAt(p.x,p.z);if(deck)return (carrierCompatible(spec(p.aircraft))||spec(p.aircraft).road)?deck:null;const a=nearestAirport();if(a.carrier)return null;return p.ground&&Math.abs(p.speed)<2.5&&(dist(p,a)<a.runway/2+460||a.runways.some(r=>runwayContains(r,p.x,p.z,240,260))||p.x>=a.fieldBounds.minX&&p.x<=a.fieldBounds.maxX&&p.z>=a.fieldBounds.minZ&&p.z<=a.fieldBounds.maxZ)?a:null;}
function airportOfRunway(x,z){return allRunways.find(r=>runwayContains(r,x,z,3,12));}
function headingForRunway(r,hdg=p.hdg){return Math.abs(wrap(hdg-r.heading))<=Math.abs(wrap(hdg-r.heading-Math.PI))?r.heading:r.heading+Math.PI;}
function runwayDirection(r,hdg=p.hdg){return Math.abs(wrap(hdg-r.heading))<=Math.abs(wrap(hdg-r.heading-Math.PI))?r.number:r.reciprocal;}
function nearbyRunway(a=nearestAirport()){return airportOfRunway(p.x,p.z)||a.runways.slice().sort((r,s)=>dist(p,r)-dist(p,s))[0];}
function selectedRunway(a=nearestAirport()){
 let r=runwayById(p.selectedRunway);if(r?.airport===a.id)return r;r=nearbyRunway(a);p.selectedRunway=r.id;return r;
}
function chooseRunway(a,q,preferredId=null){
 const open=a.runways.filter(r=>!runwayBusy(r,q));if(!open.length)return null;
 return open.find(r=>r.id===preferredId)||open[(q.i||0)%open.length];
}
function flightPoint(r,z){return runwayPoint(r,0,z);}
// Shared FIFO queues per strip. Only emergency arrivals can jump the normal line.
let runwaySequence=Number.isFinite(p.runwayRequest?.seq)?p.runwayRequest.seq:0;
function runwayQueue(r){
 const id=typeof r==='string'?r:r?.id;if(!id)return [];
 const entries=[];
 if(p.runwayRequest?.runway===id&&playerFixed()&&!p.crashed&&p.ground===(p.runwayRequest.kind==='departure'))entries.push({owner:p,req:p.runwayRequest});
 for(const q of traffic)if(q.runwayRequest?.runway===id&&fixedWing(q)&&q.phase===(q.runwayRequest.kind==='departure'?'parked':'holding'))entries.push({owner:q,req:q.runwayRequest});
 return entries.sort((a,b)=>Number(!!b.req.priority)-Number(!!a.req.priority)||a.req.seq-b.req.seq);
}
function queuePosition(){return p.runwayRequest?runwayQueue(p.runwayRequest.runway).findIndex(v=>v.owner===p)+1:0;}
function queueCount(r){return runwayQueue(r).length;}
function atDepartureHold(r,dir){
 return !p.doorOpen&&((dist(p,runwayHold(r,dir))<38&&Math.abs(p.speed)<8)||(onThreshold(r,dir)&&p.speed<18));
}
function runwayUnavailable(r,priority=false){
 if(!priority)return runwayBusy(r,null,true);
 // An emergency may displace airborne approaches but never a surface movement.
 return runwayIncident(r)||traffic.some(q=>!['wrecked','crashing'].includes(q.phase)&&((q.y<12&&runwayContains(r,q.x,q.z,10,35))||fixedWing(q)&&['takeoff','taxiout'].includes(q.phase)&&q.depId===r.id));
}
// Visual game-world holding guidance. It never modifies flight controls.
function holdingSpeed(s=spec(p.aircraft)){return Math.max(s.stall*1.60,36);}
function holdingAltitude(s=spec(p.aircraft)){return s.jet?460:300;}
function holdBearing(target,pos=p){return Math.atan2(target.x-pos.x,-(target.z-pos.z));}
function holdTurn(target,pos=p){
 const angle=wrap(holdBearing(target,pos)-pos.hdg),bearing=(Math.round(holdBearing(target,pos)/rad)+360)%360;
 return {bearing,angle,action:Math.abs(angle)<12*rad?'STRAIGHT AHEAD':angle>0?'TURN RIGHT':'TURN LEFT'};
}
// Segment-to-rectangle test in runway-local axes prevents a holding leg from clipping a runway.
function segmentHitsRunway(a,b,r,pad=135){
 const c=Math.cos(r.heading),sn=Math.sin(r.heading),ax=(a.x-r.x)*c+(a.z-r.z)*sn,az=-(a.x-r.x)*sn+(a.z-r.z)*c,bx=(b.x-r.x)*c+(b.z-r.z)*sn,bz=-(b.x-r.x)*sn+(b.z-r.z)*c;
 let lo=0,hi=1;for(const [start,end,limit] of [[ax,bx,r.width*.5+pad],[az,bz,r.length*.5+pad]]){const d=end-start;if(Math.abs(d)<.001){if(Math.abs(start)>limit)return false;continue;}let t1=(-limit-start)/d,t2=(limit-start)/d;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false;}return true;
}
function holdingCircuit(r,dir,s=spec(p.aircraft),pos=p){
 const speed=holdingSpeed(s),radius=clamp(speed/(.40*s.turn)*1.42,230,1450),baseOffset=760+radius*.22,baseNear=r.length*.5+930,straight=Math.max(1050,speed*11);
 let best=null;
 function route(side,holdDir,shift,offset,angle=0){
  const near=baseNear+shift,far=near+straight,inner=offset,outer=offset+2*radius,center=offset+radius,c=Math.cos(angle),sn=Math.sin(angle);
  const point=(x,z)=>{const a=side*x,b=holdDir*z;return runwayPoint(r,a*c-b*sn,a*sn+b*c);};
  const points=[point(inner,far),point(inner,near)];
  for(let k=1;k<=7;k++){const theta=Math.PI*(1-k/7);points.push(point(center+radius*Math.cos(theta),near-radius*Math.sin(theta)));}
  points.push(point(outer,far));
  for(let k=1;k<7;k++){const theta=Math.PI*k/7;points.push(point(center+radius*Math.cos(theta),far+radius*Math.sin(theta)));}
  const overflow=points.reduce((n,v)=>n+Math.max(0,Math.abs(v.x)-10300)**2+Math.max(0,Math.abs(v.z)-10300)**2+Math.max(0,dist(v,r)-7550)**2,0);
  let crossing=0;for(let k=0;k<points.length;k++){const a=points[k],b=points[(k+1)%points.length];if(allRunways.some(v=>segmentHitsRunway(a,b,v)))crossing++;}
  let entry=0,entryScore=Infinity;
  for(let k=0;k<points.length;k++){const v=points[k],d=dist(v,pos),a=Math.abs(wrap(holdBearing(v,pos)-pos.hdg)),score=d+a*Math.min(1200,Math.max(180,pos.speed*7));if(score<entryScore){entryScore=score;entry=k;}}
  const score=entryScore+overflow*20+crossing*1e10+Math.abs(shift)*.8+Math.abs(offset-baseOffset)*.3+(holdDir===dir?0:350)+Math.abs(angle)*200;
  const plan={layout:44,runway:r.id,dir,side,radius,speed,altitude:holdingAltitude(s),points,index:entry,entry,lap:0,score,valid:crossing===0&&overflow===0};
  if(!best||score<best.score)best=plan;
 }
 for(const side of [1,-1])for(const shift of [0,450,900])route(side,dir,shift,baseOffset);
 // New strips need more room: consider displaced, opposite-side and rotated circuits if the conventional one intersects a neighbor.
 if(!best.valid)for(const holdDir of [dir,-dir])for(const side of [1,-1])for(const offset of [100,baseOffset,baseOffset+850,baseOffset+1600,baseOffset+2500])for(const shift of [-650,0,650,1300])route(side,holdDir,shift,offset);
 if(!best.valid)for(const angle of [Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4])for(const holdDir of [dir,-dir])for(const side of [1,-1])for(const offset of [200,baseOffset+900])for(const shift of [-650,250,1200])route(side,holdDir,shift,offset,angle);
 delete best.score;delete best.valid;return best;
}
function activeHoldPlan(){
 const req=p.runwayRequest;if(p.ground||p.crashed||!playerFixed()||req?.kind!=='arrival')return null;
 const r=runwayById(req.runway);if(!r)return null;
 if(p.holdPlan?.runway!==r.id||p.holdPlan?.dir!==req.dir||!Array.isArray(p.holdPlan?.points)||p.holdPlan.points.length<4)p.holdPlan=holdingCircuit(r,req.dir);
 return p.holdPlan;
}
function activeApproachJoin(){
 const j=p.approachJoin;
 return !p.ground&&!p.crashed&&p.atc&&p.atcStage==='landing'&&j?.runway===p.clearanceRunway?j:null;
}
function makeApproachJoin(r,dir,hold){
 if(!hold)return null;
 const l=runwayLocal(r,p.x,p.z),aligned=Math.abs(wrap(p.hdg-r.heading-(dir<0?Math.PI:0)))<.32;
 if(aligned&&Math.abs(l.x)<200&&l.z*dir>r.length*.5+180)return null;
 const distance=Math.max(1800,hold.speed*18);
 return {...runwayPoint(r,0,dir*(r.length*.5+distance)),runway:r.id,dir,altitude:Math.tan(3*rad)*distance,kind:'final-join',id:'JOIN FINAL '+runwayDirectionFor(r,dir)};
}
function updateHoldingNavigation(){
 const hold=activeHoldPlan();
 if(hold){
  const v=hold.points[hold.index],prev=hold.points[(hold.index+hold.points.length-1)%hold.points.length];
  if(!v||!prev){p.holdPlan=null;return;}
  const d=dist(p,v),capture=clamp(hold.radius*.32,100,290),dx=v.x-prev.x,dz=v.z-prev.z,passed=(p.x-v.x)*dx+(p.z-v.z)*dz>0;
  if(d<capture||passed&&d<capture*1.65){hold.index=(hold.index+1)%hold.points.length;if(hold.index===hold.entry)hold.lap++;}
 }
 const j=activeApproachJoin();
 if(j){
  const r=runwayById(j.runway),l=runwayLocal(r,p.x,p.z),aligned=Math.abs(wrap(p.hdg-r.heading-(j.dir<0?Math.PI:0)))<.38,along=l.z*j.dir;
  if(dist(p,j)<230||aligned&&Math.abs(l.x)<180&&along>r.length*.5+220&&along<r.length*.5+3400)p.approachJoin=null;
 }
}
function holdingTarget(){
 const h=activeHoldPlan();if(!h)return null;const target=h.points[h.index];if(!target)return null;
 return {...target,kind:'hold-air',id:h.lap?'HOLDING ROUTE':'HOLD WAYPOINT',altitude:h.altitude};
}
function holdingStatus(){
 const h=activeHoldPlan(),j=activeApproachJoin();
 if(!h&&!j)return null;
 const target=h?holdingTarget():j;if(!target)return null;
 const steer=holdTurn(target),speed=h?h.speed:approachSpeed(spec(p.aircraft)),altitude=h?h.altitude:j.altitude;
 const speedError=p.speed-speed,altError=agl()-altitude;
 const r=runwayById(h?.runway||j.runway),local=runwayLocal(r,p.x,p.z);
 const runwayNear=!!h&&Math.abs(local.x)<340&&Math.abs(local.z)<r.length*.5+1250;
 const speedHint=speedError>speed*.15?'S + SPACE TO SLOW':speedError<-speed*.15?'W TO ADD POWER':'SPEED OK';
 const altitudeHint=altError>70?'DESCEND':altError<-70?'CLIMB':'LEVEL';
 return {hold:h,join:j,target,speed,altitude,steer,runwayNear,title:h?(runwayNear?'RUNWAY NOT CLEARED · TURN AWAY':'HOLDING PATTERN · QUEUE #'+queuePosition()):'CLEARED TO LAND · JOIN FINAL',detail:steer.action+' · '+String(steer.bearing).padStart(3,'0')+'° · '+(dist(p,target)/1000).toFixed(1)+' km',instruments:'TARGET '+Math.round(speed*1.94384)+' KT · '+speedHint+'  |  '+Math.round(altitude*3.28084)+' FT · '+altitudeHint};
}
function atcAirportForPlayer(){
 const deck=carrierLandingDeck()||carrierForPlayer();if(deck)return deck;
 if(!p.ground&&playerFixed()){
  const r=runwayById(p.runwayRequest?.runway||p.clearanceRunway);
  if(r)return runwayAirport(r);
 }
 const near=nearestAirport();if(near.carrier&&dist(p,near)<3200)return near;return airports.reduce((a,b)=>Math.min(dist(p,a),...a.runways.map(r=>dist(p,r)))<Math.min(dist(p,b),...b.runways.map(r=>dist(p,r)))?a:b);
}
function runwayRequestReady(r,req){
 return p.time>=(req.readyAfter||0)&&(req.kind==='departure'?atDepartureHold(r,req.dir):!p.ground&&dist(p,r)<=7800);
}
function eligibleRunwayHead(r){
 return runwayQueue(r).find(v=>v.owner!==p||runwayRequestReady(r,v.req))?.owner;
}
function holdingRadarBounds(h,j,w,hgt){
 const r=runwayById(h?.runway||j?.runway);if(!r)return null;
 const runwayEnds=[runwayPoint(r,0,-r.length*.5),runwayPoint(r,0,r.length*.5)];
 const points=[p,...runwayEnds,...(h?h.points:[j])],minX=Math.min(...points.map(v=>v.x)),maxX=Math.max(...points.map(v=>v.x)),minZ=Math.min(...points.map(v=>v.z)),maxZ=Math.max(...points.map(v=>v.z));
 return {cx:(minX+maxX)*.5,cz:(minZ+maxZ)*.5,scale:Math.min(.072,(w-42)/Math.max(1500,maxX-minX),(hgt-42)/Math.max(1500,maxZ-minZ))};
}
function drawHoldingRadar(h,j,px,pz){
 if(h){
  map.strokeStyle='#ffcf71';map.lineWidth=2;map.setLineDash([6,3]);map.beginPath();
  h.points.forEach((v,k)=>k?map.lineTo(px(v.x),pz(v.z)):map.moveTo(px(v.x),pz(v.z)));map.closePath();map.stroke();map.setLineDash([]);
  const target=h.points[h.index],after=h.points[(h.index+1)%h.points.length];
  map.strokeStyle='#ffe09e';map.lineWidth=3;map.beginPath();map.moveTo(px(target.x),pz(target.z));map.lineTo(px(after.x),pz(after.z));map.stroke();
  map.fillStyle='#ffcf71';map.beginPath();map.arc(px(target.x),pz(target.z),5,0,Math.PI*2);map.fill();
  map.font='bold 10px system-ui';map.fillText('HOLD',px(target.x)+7,pz(target.z)-7);
 }else if(j){
  const r=runwayById(j.runway),end=runwayPoint(r,0,j.dir*r.length*.42);
  map.strokeStyle='#65f1bd';map.lineWidth=2.5;map.setLineDash([6,3]);map.beginPath();map.moveTo(px(j.x),pz(j.z));map.lineTo(px(end.x),pz(end.z));map.stroke();map.setLineDash([]);map.fillStyle='#65f1bd';map.beginPath();map.arc(px(j.x),pz(j.z),5,0,Math.PI*2);map.fill();map.font='bold 10px system-ui';map.fillText('FINAL',px(j.x)+6,pz(j.z)-6);
 }
}

function grantPlayerRunway(r,req){
 const dir=req.dir,dep=req.kind==='departure',label=runwayDirectionFor(r,dir);
 const hold=p.holdPlan;p.holdPlan=null;p.approachJoin=dep?null:makeApproachJoin(r,dir,hold);
 p.runwayRequest=null;p.atc=true;p.clearanceRunway=r.id;p.clearanceDirection=dir;p.clearanceUntil=p.time+(dep?240:180);
 p.atcStage=dep?'departure':'landing';
 if(dep){p.taxiPath=[];p.takeoffRoll=null;radio(r.airport+' Tower: runway '+label+', cleared for takeoff. Line up at the threshold.');}
 else radio(r.airport+' Tower: '+(req.priority?'MAYDAY acknowledged — priority landing. ':'')+'cleared to land runway '+label+'. '+(p.approachJoin?'Exit hold, follow the green final-join route.':'Continue final approach.'));
 toast('CLEARED '+(dep?'FOR TAKEOFF':'TO LAND')+' · RWY '+label+' — proceed manually.');save(true);
}
function cancelRunwayQueue(message=true){
 if(p.carrierRequest)return cancelCarrierRequest(message);if(!p.runwayRequest)return false;p.runwayRequest=null;p.holdPlan=null;p.approachJoin=null;
 p.atcStage=p.ground?'idle':'airborne';p.taxiPath=[];p.taxiIndex=0;
 if(message){radio('Tower: runway request cancelled.');toast('Runway queue cancelled. Press R to request again.');save(true);}return true;
}
function processPlayerRunwayQueue(){
 if(!playerFixed()||p.crashed){p.runwayRequest=null;p.holdPlan=null;p.approachJoin=null;return;}
 if(p.ground&&p.atcStage==='taxi-in'&&p.assignedGate&&playerGate()?.id===p.assignedGate){p.atcStage='idle';p.taxiPath=[];p.taxiIndex=0;}
 // A taxi clearance automatically queues the aircraft when it reaches the hold point.
 if(!p.runwayRequest&&!p.atc&&p.ground&&p.atcStage==='taxi'){
  const r=runwayById(p.taxiRunway),dir=p.taxiDirection||1;
  if(r&&atDepartureHold(r,dir))queuePlayerRunway(r,dir,'departure',false);
 }
 const req=p.runwayRequest;if(!req)return;
 const r=runwayById(req.runway),dep=req.kind==='departure';
 if(!r||p.ground!==dep||(dep&&dist(p,runwayHold(r,req.dir))>100&&!onThreshold(r,req.dir))){cancelRunwayQueue(false);return;}
 if(!runwayRequestReady(r,req))return;
 if(eligibleRunwayHead(r)!==p||runwayUnavailable(r,req.priority))return;
 grantPlayerRunway(r,req);
}
function waitingOpsFor(req=p.runwayRequest){
 if(!req)return null;
 if(!req.ops)req.ops={readback:false,briefing:false,inspection:0,inspectionPart:0,steady:0,score:0,activity:null,notice:''};
 return req.ops;
}
function queueAlternates(req=p.runwayRequest){
 const r=runwayById(req?.runway);if(!r||p.crashed||(p.ground&&(req.kind!=='departure'||Math.abs(p.speed)>1.5||airportOfRunway(p.x,p.z))))return [];
 return runwayAirport(r).runways.filter(v=>v!==r&&!runwayUnavailable(v,req.priority)&&queueCount(v)===0&&dist(p,v)<7800).sort((a,b)=>dist(p,a)-dist(p,b));
}
function changeQueuedRunway(){
 const req=p.runwayRequest,alt=queueAlternates(req)[0];if(!alt){toast('No clear alternate runway right now.');return false;}
 const dir=Math.abs(wrap(p.hdg-alt.heading))<Math.PI/2?1:-1,ops=req.ops,oldHold=p.holdPlan,minWait=Math.max(0,(req.readyAfter||0)-p.time);
 cancelRunwayQueue(false);p.selectedRunway=alt.id;p.taxiRunway=alt.id;p.taxiDirection=dir;
 if(p.ground){prepareTaxi(runwayAirport(alt),alt,dir);toast('Alternate '+runwayDirectionFor(alt,dir)+' assigned. Taxi manually to the new hold point.');save(true);return true;}
 queuePlayerRunway(alt,dir,'arrival',req.priority,minWait);
 if(p.runwayRequest&&ops){p.runwayRequest.ops={...ops,readback:false,score:Math.max(0,ops.score-Number(!!ops.readback)),notice:'Assigned runway changed. Check ATC readback.'};}
 else if(p.atc&&p.clearanceRunway===alt.id&&oldHold)p.approachJoin=makeApproachJoin(alt,dir,oldHold);
 toast('Request transferred to '+runwayDirectionFor(alt,dir)+'. Follow new ATC instructions.');save(true);return true;
}
function markWaitCheck(ops,key){
 if(ops[key])return false;ops[key]=true;ops.score=(ops.score||0)+1;p.waitOpsCompleted=(p.waitOpsCompleted||0)+1;return true;
}
function waitingQuestion(req=p.runwayRequest){
 const r=runwayById(req?.runway),ops=req&&waitingOpsFor(req);if(!r||!ops)return null;
 if(!ops.readback){const label=runwayDirectionFor(r,req.dir),others=runwayAirport(r).runways.filter(v=>v!==r).slice(0,2).map(v=>runwayDirectionFor(v,req.dir)),options=[label,...others].sort();return {key:'readback',prompt:'Read back your assigned runway from ATC.',options,answer:label};}
 if(!ops.briefing){const label=req.kind==='arrival'?'Landing clearance':'Takeoff clearance';return {key:'briefing',prompt:'Confirm the clearance you are waiting for.',options:['Gate assignment','Landing clearance','Takeoff clearance'],answer:label};}
 return null;
}
function answerWaiting(value){
 const req=p.runwayRequest;if(!req||p.crashed)return false;const ops=waitingOpsFor(req),q=waitingQuestion(req);if(!q)return false;
 if(value!==q.answer){ops.notice='Not quite — check the ATC clearance above.';return false;}
 markWaitCheck(ops,q.key);ops.notice='Confirmed ✓';save(true);return true;
}
function beginWaitingInspection(){
 const req=p.runwayRequest;if(!req||req.kind!=='departure'||!p.ground||p.crashed||Math.abs(p.speed)>1.5)return false;
 const ops=waitingOpsFor(req);if(ops.inspectionPart>=3||ops.activity)return false;ops.activity='inspection';ops.inspection=0;ops.notice='Checking '+['instruments','flight controls','fuel & lights'][ops.inspectionPart]+'…';return true;
}
function tickWaitingOps(dt){
 const req=p.runwayRequest;if(!req||p.crashed||p.emergency)return;const ops=waitingOpsFor(req);
 if(req.kind==='departure'){
  if(ops.activity==='inspection'){
   if(!p.ground||Math.abs(p.speed)>1.5){ops.activity=null;ops.inspection=0;ops.notice='Inspection paused — stop at the hold point to retry.';return;}
   ops.inspection=Math.min(2.5,ops.inspection+dt);
   if(ops.inspection>=2.5){ops.activity=null;ops.inspectionPart++;ops.inspection=0;ops.notice=['Instruments checked.','Flight controls checked.','Fuel and lights checked.'][ops.inspectionPart-1];if(ops.inspectionPart>=3){markWaitCheck(ops,'inspectionDone');save(true);}}
  }
 }else if(!ops.holdDone){
  const hold=activeHoldPlan();if(!hold)return;
  const aligned=Math.abs(p.speed-hold.speed)<Math.max(12,hold.speed*.25)&&Math.abs(agl()-hold.altitude)<85&&Math.abs(p.vy)<8;
  ops.steady=aligned?Math.min(8,ops.steady+dt):Math.max(0,ops.steady-dt*.7);
  if(ops.steady>=8){markWaitCheck(ops,'holdDone');ops.notice='Holding practice complete. Maintain your circuit.';save(true);}
 }
}
function updateWaitingUI(){
 const req=p.runwayRequest,box=$('waitingOps');box.hidden=!req||p.crashed||!!p.emergency;if(box.hidden)return;
 const r=runwayById(req.runway),ops=waitingOpsFor(req);if(!r){box.hidden=true;return;}
 const q=waitingQuestion(req);$('waitingCount').textContent=ops.score+'/3 completed · optional';
 $('waitingPrompt').textContent=q?q.prompt:'Radio checks confirmed. '+(req.kind==='departure'?'Complete your aircraft inspection.':'Fly the holding circuit while checking speed and altitude.');
 const buttons=$('waitAnswers');const signature=q?q.key+'|'+q.options.join('|'):'done';
 if(buttons.dataset.sig!==signature){buttons.dataset.sig=signature;buttons.innerHTML=q?q.options.map(v=>'<button data-answer="'+v+'">'+v+'</button>').join(''):'';buttons.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>answerWaiting(b.dataset.answer));}
 const ground=req.kind==='departure',check=$('waitInspect');check.hidden=!ground||!!ops.inspectionDone;check.disabled=!!ops.activity||Math.abs(p.speed)>1.5;
 check.textContent=ops.activity?'Checking… '+Math.floor(ops.inspection*100/2.5)+'%':['Test instruments','Check flight controls','Check fuel & lights'][ops.inspectionPart]||'Complete';
 $('waitTask').textContent=ground?'Inspection · '+ops.inspectionPart+'/3 systems':('Manual hold practice · '+Math.floor(ops.steady)+'/8 s · '+(ops.holdDone?'COMPLETE':'match amber speed & altitude'));
 $('waitFill').style.width=(ground?(ops.inspectionPart+ops.inspection/2.5)/3*100:ops.steady/8*100)+'%';
 $('waitNotice').textContent=ops.notice||'ATC remains active. Fly or taxi manually.';
 const alt=queueAlternates(req)[0];$('waitAlternate').hidden=!alt;if(alt)$('waitAlternate').textContent=(p.ground?'Taxi to clear runway ':'Request clear runway ')+runwayName(alt);
}
function queuePlayerRunway(r,dir,kind,priority=false,minWait=0){
 const old=p.runwayRequest, same=old&&old.runway===r.id&&old.kind===kind&&old.dir===dir;
 if(same){old.priority=old.priority||priority;return;}
 p.holdPlan=null;p.approachJoin=null;p.runwayRequest={runway:r.id,dir,kind,priority:!!priority,seq:++runwaySequence,readyAfter:p.time+minWait};
 p.atc=false;p.clearanceRunway=null;p.clearanceUntil=0;
 p.atcStage=kind==='departure'?'taxi':'airborne';
 if(runwayRequestReady(r,p.runwayRequest)&&eligibleRunwayHead(r)===p&&!runwayUnavailable(r,priority)){grantPlayerRunway(r,p.runwayRequest);return;}
 if(kind==='arrival')activeHoldPlan();
 const label=runwayDirectionFor(r,dir),pos=queuePosition();
 radio(r.airport+' Tower: '+(priority?'MAYDAY acknowledged. ':'')+(kind==='departure'?'HOLD SHORT ':'HOLD CLEAR OF ')+label+'. Queue #'+pos+'. '+(runwayIncident(r)?'Runway closed. ':'')+(kind==='arrival'?'Follow the amber holding circuit and slow down. ':'')+'Clearance will be issued automatically.');
 toast('Runway '+label+' · queued #'+pos+' — no further R presses required.');save(true);
}
function requestGoAround(){
 if(carrierLandingDeck()&&!p.ground)return carrierGoAround();if(p.ground||p.crashed||!playerFixed()||!p.atc||p.atcStage!=='landing'){toast('Go-around available with an active landing clearance.');return false;}
 const r=runwayById(p.clearanceRunway);if(!r)return false;
 const dir=p.clearanceDirection||1;clearPlayerClearance();
 queuePlayerRunway(r,dir,'arrival',!!p.emergency?.declared,20);
 radio(r.airport+' Tower: Go-around acknowledged. Follow amber hold route; clearance will be reissued when available.');
 toast('GO AROUND · turn toward holding waypoint, regain altitude manually.');return true;
}
function requestAIRunway(a,q,kind,preferredId=null){
 let req=q.runwayRequest,r=runwayById(req?.runway);
 if(!r||r.airport!==a.id||req.kind!==kind||(runwayIncident(r)&&a.runways.some(v=>!runwayIncident(v)))){
  const candidates=a.runways.filter(v=>!runwayIncident(v));
  if(!candidates.length){q.runwayRequest=null;return null;}
  const score=v=>queueCount(v)+(runwayBusy(v,q)?1:0);
  r=candidates.sort((x,y)=>score(x)-score(y)||Number(y.id===preferredId)-Number(x.id===preferredId)||x.id.localeCompare(y.id))[0];
  q.runwayRequest={runway:r.id,kind,priority:false,seq:++runwaySequence};
 }
 if(eligibleRunwayHead(r)!==q||runwayBusy(r,q))return null;
 q.runwayRequest=null;return r;
}

// Gate and runway operations. All distances are game-world metres, not flight training procedures.
const gateById=id=>[...airports,...carriers].flatMap(a=>a.gates).find(g=>g.id===id);
function runwayEnd(r,dir=1){return runwayPoint(r,0,dir*r.length*.455);}
function runwayDirectionFor(r,dir){return dir===-1?r.reciprocal:r.number;}
function runwayHold(r,dir){const path=dir===1?r.taxiOut:r.taxiIn.slice().reverse();return path[path.length-2];}
function takeoffRequired(r,s){return r.length*(s.supersonic?.85:s.jet?.81:.76);}
function onThreshold(r,dir,pos=p){const l=runwayLocal(r,pos.x,pos.z);return Math.abs(l.x)<r.width*.43&&l.z*dir>=r.length*.37&&l.z*dir<=r.length*.50&&Math.abs(wrap(pos.hdg-r.heading-(dir===-1?Math.PI:0)))<.23;}
function playerFixed(){const s=spec(p.aircraft);return !s.road&&!s.heli;}
function playerGate(a=null){
 if(!playerFixed()||!p.ground||Math.abs(p.speed)>2.5)return null;
 a=a||nearestAirport();return a.gates.find(g=>dist(g,p)<14&&!traffic.some(q=>q.phase!=='crashing'&&q.phase!=='wrecked'&&q.parkAirport===a.id&&q.parkSlot===g.slot&&dist(q,g)<24))||null;
}
function gateFree(g,except=null){return !traffic.some(q=>q!==except&&q.parkAirport===g.airport&&q.parkSlot===g.slot)&&(!(playerFixed()&&!p.crashed&&((p.ground&&dist(p,g)<25)||(p.assignedGate===g.id&&p.atcStage==='taxi-in')))||except===p);}
function pickGate(a,s,except=null){const order=s.pass>0?[...a.gates]:[...a.gates.slice(4),...a.gates.slice(0,4)];return order.find(g=>gateFree(g,except))||null;}
function gateTaxiPath(a,g){return [{x:g.x,z:g.z},{x:a.x+143,z:g.z},{x:a.x+143,z:a.z-260},{x:a.x+150,z:a.z-260}];}
function taxiGraph(a){
 if(a.taxiGraph)return a.taxiGraph;
 const nodes=new Map(),edges=new Map(),segments=[],key=v=>Math.round(v.x*10)+','+Math.round(v.z*10);
 const register=v=>{const k=key(v);if(!nodes.has(k)){nodes.set(k,{x:v.x,z:v.z});edges.set(k,new Map());}return k;};
 const add=(x,y)=>{const k=register(x),l=register(y),d=dist(x,y);if(d<.5||edges.get(k).has(l))return;edges.get(k).set(l,d);edges.get(l).set(k,d);segments.push({k,l,x:nodes.get(k),y:nodes.get(l),d});};
 const path=pts=>{for(let i=1;i<pts.length;i++)add(pts[i-1],pts[i]);};
 for(const r of a.runways){path(r.taxiOut.slice(0,-1));path(r.taxiIn.slice(1));}
 for(const g of a.gates)path(gateTaxiPath(a,g));
 return a.taxiGraph={nodes,edges,segments,key};
}
function taxiRouteToHold(a,r,dir){
 const graph=taxiGraph(a),target=graph.key(runwayHold(r,dir)),startRunway=airportOfRunway(p.x,p.z),gate=playerGate(a);
 let origin={x:p.x,z:p.z},prefix=[];
 if(startRunway){const local=runwayLocal(startRunway,p.x,p.z),side=local.z>=0?1:-1,end=runwayEnd(startRunway,side),hold=runwayHold(startRunway,side);prefix=[end,hold];origin=hold;}
 if(gate)origin=gate;
 let best=null;for(const e of graph.segments){const dx=e.y.x-e.x.x,dz=e.y.z-e.x.z,t=clamp(((origin.x-e.x.x)*dx+(origin.z-e.x.z)*dz)/(e.d*e.d),0,1),v={x:e.x.x+dx*t,z:e.x.z+dz*t},d=dist(origin,v);
  // Do not choose a connector which requires crossing any active runway surface.
  if(!startRunway&&allRunways.some(run=>segmentHitsRunway(origin,v,run,6)))continue;
  if(!best||d<best.d)best={...e,v,t,d};
 }
 if(!best||!graph.nodes.has(target))return null;
 const distances=new Map([[best.k,best.d+best.t*dist(best.x,best.y)],[best.l,best.d+(1-best.t)*dist(best.x,best.y)]]),prev=new Map(),pending=new Set(graph.nodes.keys());
 while(pending.size){let k=null,val=Infinity;for(const v of pending){const d=distances.get(v)??Infinity;if(d<val){val=d;k=v;}}if(k===null)break;pending.delete(k);if(k===target)break;
  for(const [v,d] of graph.edges.get(k)){if(!pending.has(v))continue;const next=val+d;if(next<(distances.get(v)??Infinity)){distances.set(v,next);prev.set(v,k);}}
 }
 if(!distances.has(target))return null;const route=[];for(let k=target;k;k=prev.get(k))route.unshift(graph.nodes.get(k));
 return [...prefix,best.v,...route].filter((v,i,pts)=>i===0||dist(v,pts[i-1])>1);
}
function setTaxiPath(path,stage){p.taxiPath=path.map(v=>({x:v.x,z:v.z}));p.taxiIndex=0;p.atcStage=stage;advanceTaxiRoute();}
function advanceTaxiRoute(){
 if(!p.ground||!p.taxiPath?.length)return;
 while(p.taxiIndex<p.taxiPath.length&&dist(p,p.taxiPath[p.taxiIndex])<22)p.taxiIndex++;
}
function taxiTarget(){return p.ground&&p.taxiPath?.[p.taxiIndex]?{...p.taxiPath[p.taxiIndex],id:'TAXI',kind:'taxi'}:null;}
function airportNavigation(){
 const deckNav=carrierNavigation();if(deckNav||carrierForPlayer()||carrierLandingDeck())return deckNav;
 if(!playerFixed()||p.crashed)return null;
 const r=runwayById(p.clearanceRunway||p.taxiRunway),dir=p.clearanceDirection||p.taxiDirection||1;
 if(p.ground){
  if(p.atcStage==='departure'&&r&&!onThreshold(r,dir)&&!p.takeoffRoll)return {...runwayEnd(r,dir),kind:'threshold',id:'RWY '+runwayDirectionFor(r,dir)};
  return taxiTarget()||(p.atcStage==='taxi'&&r?{...runwayHold(r,dir),kind:'hold',id:'HOLD '+runwayDirectionFor(r,dir)}:p.atcStage==='taxi-in'?gateById(p.assignedGate):null);
 }
 const hold=holdingTarget(),join=activeApproachJoin();if(hold||join)return hold||join;
 if(p.atcStage==='landing'&&r){const l=runwayLocal(r,p.x,p.z),near=Math.abs(l.x)<220&&l.z*dir<r.length*.5+650;return {...runwayPoint(r,0,dir*(near?r.length*.38:r.length*.5+550)),kind:'approach',id:(near?'FINAL ':'APPROACH ')+runwayDirectionFor(r,dir)};}
 return null;
}
function gateDoorToggle(){
 if(carrierCrewMode()){toast('Board your aircraft first.');return false;}if(carrierForPlayer()&&p.speed<1.5){if(playerFixed()&&!playerGate()&&p.carrierAircraftLevel!=='hangar'){toast('Taxi to a parking stand to operate the aircraft door.');return false;}p.doorOpen=!p.doorOpen;save(true);toast(p.doorOpen?'Aircraft door open.':'Aircraft door closed.');return true;}
 const g=playerGate();if(!g){toast('Stop at an available aircraft gate or stand to operate the door.');return false;}
 p.doorOpen=!p.doorOpen;p.assignedGate=g.id;toast(g.id+' · '+(p.doorOpen?'Aircraft door open — boarding / unloading available.':'Door closed — ready to taxi.'));save(true);return true;
}
function setDoorVisual(g,dt,open){
 if(!g.userData.door)return;const axis=g.userData.doorAxis||'y';g.userData.door.rotation[axis]=lerp(g.userData.door.rotation[axis],open?(axis==='x'?(g.userData.ramp?-.56:-.82):1.95):0,1-Math.exp(-dt*6));g.userData.door.visible=true;
}
function updateGates(dt){
 const parked=playerGate();
 for(const a of airports)for(const g of a.gates){
  const q=traffic.find(v=>v.phase==='parked'&&v.parkAirport===a.id&&v.parkSlot===g.slot);
  const usePlayer=parked===g,present=usePlayer||!!q,sp=usePlayer?spec(p.aircraft):q?.sp,open=!!(usePlayer?p.doorOpen:q&&q.t<q.wait-2);
  if(q)setDoorVisual(q.g,dt,open);
  if(g.bridge){
   // Move only when a parked jet occupies the stand. Extension retracts before departure.
   const connect=present&&open&&sp?.jet,amount=connect?1:0;g.extension=lerp(g.extension,amount,1-Math.exp(-dt*1.4));
   const x=connect?(usePlayer?p.x:q.x):g.x,heading=connect?(usePlayer?p.hdg:q.hdg):-Math.PI/2;
   const doorZ=connect?(usePlayer?p.z:q.z)-Math.sin(heading)*(sp.scale*.76)-Math.cos(heading)*(sp.scale*2.8):g.z+8;
   const doorX=connect?x+Math.cos(heading)*(-sp.scale*.76)+Math.sin(heading)*(sp.scale*2.8):g.x-7;
   // The gate's passenger walkway stays at the terminal side when retracted.
   const endX=lerp(a.x+245,doorX,g.extension),endZ=lerp(g.z+10,doorZ,g.extension);
   const dx=endX-(a.x+256),dz=endZ-(g.z+10);g.bridge.position.set(a.x+256+dx/2,lerp(6,groundHeight(sp||fleet[0])+1.0,g.extension),g.z+10+dz/2);
   g.bridge.rotation.y=Math.atan2(dz,-dx);g.bridge.scale.x=Math.max(5,Math.hypot(dx,dz));g.bridge.visible=true;
   g.cab.position.set(endX,g.bridge.position.y,endZ);g.cab.visible=g.extension>.05;
  }
  g.lamp.material.color.setHex(p.assignedGate===g.id?0x55e9ff:present?0xffb34e:0x65fca6);g.lamp.material.emissive.setHex(g.lamp.material.color.getHex());
 }
 if(activeMesh)setDoorVisual(activeMesh,dt,!!parked&&p.doorOpen);
}
function prepareTaxi(a,r,dir){
 if(p.doorOpen){toast('Close the aircraft door with B before taxiing.');return false;}
 p.runwayRequest=null;p.taxiRunway=r.id;p.taxiDirection=dir;p.assignedGate=null;p.takeoffRoll=null;
 const g=playerGate(a),base=dir===1?r.taxiOut:r.taxiIn.slice().reverse(),route=taxiRouteToHold(a,r,dir)||(g?[...gateTaxiPath(a,g),...base.slice(1,-1)]:base.slice(0,-1));
 setTaxiPath(route,'taxi');p.atc=false;p.clearanceRunway=null;p.clearanceUntil=0;
 radio(a.id+' Ground: taxi to runway '+runwayDirectionFor(r,dir)+' via the highlighted taxiway. HOLD SHORT — tower will queue you and issue clearance automatically.');toast('Taxi to hold point · RWY '+runwayDirectionFor(r,dir));return true;
}
function requestGate(a){
 const existing=gateById(p.assignedGate),g=existing?.airport===a.id&&gateFree(existing,p)?existing:pickGate(a,spec(p.aircraft),p);
 if(!g){radio(a.id+' Ground: All stands occupied. Hold on the apron and request again.');return false;}
 p.assignedGate=g.id;p.takeoffRoll=null;
 const r=runwayById(p.landedRunway)||airportOfRunway(p.x,p.z)||selectedRunway(a),dir=p.landedDirection||1,base=dir===1?r.taxiIn:r.taxiOut.slice().reverse(),path=[...base,...gateTaxiPath(a,g).reverse().slice(1)];
 let near=0;for(let i=1;i<path.length;i++)if(dist(p,path[i])<dist(p,path[near]))near=i;
 setTaxiPath(path.slice(near),'taxi-in');radio(a.id+' Ground: taxi clear of runway to '+g.id+'. Stop on the stand, press B to open the door.');return true;
}
function takeoffState(r,s){
 if(!r||!p.atc||p.atcStage!=='departure'||p.clearanceRunway!==r.id||p.clearanceUntil<=p.time||runwayIncident(r)){p.takeoffRoll=null;return null;}
 const dir=p.clearanceDirection||1,l=runwayLocal(r,p.x,p.z),aligned=Math.abs(l.x)<r.width*.42&&Math.abs(wrap(p.hdg-r.heading-(dir<0?Math.PI:0)))<.24;
 if(!aligned){p.takeoffRoll=null;return null;}
 let run=p.takeoffRoll;
 if(!run||run.runway!==r.id||run.dir!==dir){if(!onThreshold(r,dir)||p.speed>18)return null;run=p.takeoffRoll={runway:r.id,dir,start:l.z};}
 const distance=Math.max(0,(run.start-l.z)*dir),need=takeoffRequired(r,s);
 return {distance,need,ready:distance>=need,pct:clamp(distance/need,0,1)};
}
function atcTrafficConflict(){
 if(p.ground||p.crashed)return null;const f={x:Math.sin(p.hdg)*p.speed,z:-Math.cos(p.hdg)*p.speed};
 let best=null;
 for(const q of traffic){if(q.sp.road||q.y<20||['crashing','wrecked'].includes(q.phase))continue;
  const dx=q.x-p.x,dz=q.z-p.z,dy=q.y-p.y,vx=Math.sin(q.hdg)*q.speed-f.x,vz=-Math.cos(q.hdg)*q.speed-f.z,t=clamp(-(dx*vx+dz*vz)/Math.max(1,vx*vx+vz*vz),0,7),d=Math.hypot(dx+vx*t,dz+vz*t);
  if(q===activeTanker()&&d>65&&Math.hypot(dx,dz)>65&&Math.abs(wrap(p.hdg-q.hdg))<.8)continue;
  if(d<260&&Math.abs(dy)<90&&Math.hypot(dx,dz)<1800&&(!best||d<best.d))best={q,d,t,dy};
 }
 return best;
}

// Actual mid-air contacts, falling aircraft and dynamic SOS wrecks. No real-world incident recreation.
let crashSerial=0;
function newCrashSite(x,z,aircraft){
 const deck=carrierAt(x,z);if(deck&&runwayContains(deck.runways[0],x,z,5,15)){carrierDeckIncident(deck,x,z,aircraft);return;}const r=airportOfRunway(x,z),a=r?runwayAirport(r):null,kind=r?'runway':isOcean(x,z)||carrierAt(x,z)?'maritime':'forced';
 if(p.incidents.some(i=>dist(i,{x,z})<90))return;
 const id='CRASH-'+Date.now()+'-'+(++crashSerial);
 p.incidents.push({id,kind,x,z,created:p.time,aircraft:aircraft||'skylark',...(r?{airport:a.id,runwayId:r.id}:{})});
 radio('Dispatch: new aircraft crash reported. '+(r?'Runway '+runwayName(r)+' CLOSED.':'SOS location marked on radar.'));
}
function airCrashStart(q){
 if(q.crashData||q.phase==='wrecked'||q.phase==='crashing')return;
 releaseParkSlot(q);q.runwayRequest=null;q.padAirport=null;q.path=null;q.work=null;q.supporting=false;q.phase='crashing';
 q.crashData={vx:Math.sin(q.hdg)*q.speed*.62,vz:-Math.cos(q.hdg)*q.speed*.62,vy:-8,spin:0,age:0};
 const smoke=new T.Group();scene.add(smoke);for(let k=0;k<6;k++)mesh(smoke,0x5a514c,0,0,0,1,1,1,sphereGeo,{transparent:true,opacity:.52});q.crashData.smoke=smoke;
}
function animateFalling(q,dt){
 const c=q.crashData;c.age+=dt;c.vy-=dt*15;c.spin+=dt*1.6;
 q.x=clamp(q.x+c.vx*dt,-10900,10900);q.z=clamp(q.z+c.vz*dt,-10900,10900);q.y+=c.vy*dt;
 c.vx*=Math.exp(-dt*.08);c.vz*=Math.exp(-dt*.08);
 q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(-.55,-q.hdg,c.spin,'YXZ');
 c.smoke.position.set(q.x,q.y,q.z);c.smoke.children.forEach((o,k)=>{o.position.set(-c.vx*.16*k,4+k*5,-c.vz*.16*k);o.scale.setScalar(2+k*1.4);});
 const surface=carrierSurface(q.sp,q.x,q.z);if(q.y>surface)return;
 q.y=surface;q.g.position.y=q.y;q.g.visible=false;scene.remove(c.smoke);newCrashSite(q.x,q.z,q.sp.id);q.crashData=null;q.phase='wrecked';q.wait=35;q.speed=0;q.t=0;
}
function resetCrashedAI(q){
 if(q.carrierId){const c=portById(q.carrierId),s=q.station;q.phase='carrier-parked';q.t=0;q.wait=45;q.local={x:s.lx,z:s.lz,y:DECK_Y+groundHeight(q.sp)};carrierAI(q,0);return;}
 if(q.sp.refuelTanker){q.phase='refuelling';q.fuelMode=null;q.orbitDistance=(q.orbitDistance||0)+800;q.g.visible=true;tankerOrbit(q,0);return;}
 const idx=(q.from+1+q.i%(airports.length-1))%airports.length,a=airports[idx],to=nextAIAirport(idx,q.i,q.legs,q.sp),b=airports[to];q.from=idx;q.to=to;q.depId=a.runways[0].id;q.arrId=b.runways[0].id;q.phase=q.sp.heli?'helicruise':'cruise';q.t=.10;q.y=550+q.i*25;q.x=a.x;q.z=a.z;q.speed=q.sp.max*.6;q.g.visible=true;q.parkAirport=null;q.parkSlot=null;q.padAirport=null;q.work=null;q.routeStart=null;q.g.position.set(q.x,q.y,q.z);
}
function airborneVehicle(q){return !q.sp.road&&!(q.carrierId&&['carrier-parked','carrier-taxiout','carrier-taxiin'].includes(q.phase))&&q.y>groundHeight(q.sp)+(q.carrierId?DECK_Y:0)+8&&!['crashing','wrecked'].includes(q.phase);}
function sweptContact(a,b,ra,rb){
 const ap=a.prevAir||a,bp=b.prevAir||b,dx=ap.x-bp.x,dz=ap.z-bp.z,dy=ap.y-bp.y,
 vx=(a.x-ap.x)-(b.x-bp.x),vz=(a.z-ap.z)-(b.z-bp.z),vy=(a.y-ap.y)-(b.y-bp.y),t=clamp(-(dx*vx+dy*vy+dz*vz)/Math.max(.0001,vx*vx+vy*vy+vz*vz),0,1);
 return Math.hypot(dx+vx*t,dz+vz*t)<ra+rb&&Math.abs(dy+vy*t)<Math.max(4,(ra+rb)*.42);
}
function checkAirCollisions(){
 const active=traffic.filter(airborneVehicle);
 if(!p.ground&&!p.crashed&&agl()>8){
  for(const q of active)if(sweptContact(p,q,spec(p.aircraft).scale*4.3,q.sp.scale*4.3)){airCrashStart(q);crash('Mid-air collision with '+q.call);break;}
 }
 for(let i=0;i<active.length;i++){const a=active[i];if(a.phase==='crashing')continue;for(let j=i+1;j<active.length;j++){const b=active[j];if(b.phase!=='crashing'&&sweptContact(a,b,a.sp.scale*4.3,b.sp.scale*4.3)){airCrashStart(a);airCrashStart(b);radio('Tower: collision reported — emergency services alerted.');break;}}}
}
function updatePlayerCrash(dt){
 const c=p.airCrash;if(!c)return;
 c.vy-=dt*15;c.spin+=dt*1.6;p.x=clamp(p.x+c.vx*dt,-10900,10900);p.z=clamp(p.z+c.vz*dt,-10900,10900);p.y+=c.vy*dt;p.bank=c.spin;p.pitch=-.55;
 c.vx*=Math.exp(-dt*.08);c.vz*=Math.exp(-dt*.08);
 if(p.y>carrierSurface())return;
 p.y=carrierSurface();p.ground=true;p.bank=.42;p.airCrash=null;newCrashSite(p.x,p.z,p.aircraft);save(true);showRecovery();
}

function updateAITaxi(q,dt){
 let path=q.path,i=q.pathIndex||0,remain=dt*22;while(remain>0&&i<path.length){
  const dest=path[i],d=Math.hypot(dest.x-q.x,dest.z-q.z);if(d<.1){i++;continue;}let move=Math.min(remain,d);q.x+= (dest.x-q.x)*move/d;q.z+=(dest.z-q.z)*move/d;remain-=move;if(move>=d-.1)i++;
 }q.pathIndex=i;q.speed=i<path.length?22:0;q.y=1.95*q.sp.scale;return i>=path.length;
}
function reserveParkSlot(a,q){
 if(q.parkAirport===a.id&&Number.isInteger(q.parkSlot))return true;
 for(let j=0;j<8;j++){const slot=(q.i+j)%8;if(gateFree(a.gates[slot],q)){q.parkAirport=a.id;q.parkSlot=slot;return true;}}
 return false;
}
function releaseParkSlot(q){q.parkAirport=null;q.parkSlot=null;}
function apronSlot(a,q){const slot=q.parkSlot??q.i%8;return a.gates[slot];}
function parkRoute(a,q){const slot=apronSlot(a,q);return gateTaxiPath(a,slot).reverse();}
function beginAITaxi(q,path,phase){q.path=path.map(v=>({...v}));q.pathIndex=0;q.phase=phase;q.t=0;}
function aiRoutePoint(q,start,end,t){
 const w=q.work;if(!w)return {x:lerp(start.x,end.x,t),z:lerp(start.z,end.z,t),support:false};
 const d1=dist(start,w),d2=dist(w,end),split=clamp(d1/Math.max(1,d1+d2),.12,.88);
 const left=t<split,f=left?t/split:(t-split)/(1-split),a=left?start:w,b=left?w:end;
 return {x:lerp(a.x,b.x,f),z:lerp(a.z,b.z,f),support:Math.abs(t-split)<.07};
}
function aiRouteDistance(q,start,end){return q.work?dist(start,q.work)+dist(q.work,end):dist(start,end);}
function playerPadReserved(a){
 return !!(!p.crashed&&spec(p.aircraft).heli&&((p.atc&&p.clearancePad===a.helipad.id&&p.clearanceUntil>p.time)||(p.ground&&dist(p,a.helipad)<48)));
}
function heliPadOccupied(a,q=null){
 return playerPadReserved(a)||traffic.some(v=>v!==q&&v.sp.heli&&v.padAirport===a.id)||traffic.some(v=>v!==q&&v.y<18&&dist(v,a.helipad)<42);
}
function heliStart(q,a,b){q.phase='helicruise';q.t=0;q.padAirport=null;q.work=aiSupport(q,q.from,q.to);q.routeStart={x:q.x,z:q.z};}
function heliAI(q,dt){
 const a=airports[q.from],b=airports[q.to],pad=b.helipad,baseY=groundHeight(q.sp),cruiseSp=q.sp.max*.64;
 const start=q.routeStart||a.helipad,arrive={x:pad.x+Math.cos(q.i)*260,z:pad.z+Math.sin(q.i)*260};
 if(q.phase==='helicruise'){
  q.t+=dt*cruiseSp/Math.max(1000,aiRouteDistance(q,start,arrive));let t=clamp(q.t,0,1),pt=aiRoutePoint(q,start,arrive,t);
  q.x=pt.x;q.z=pt.z;q.y=lerp(q.y,pt.support?85+q.i*1.5:180+Math.sin(t*Math.PI)*170+(q.i%7)*24,1-Math.exp(-dt*.6));q.speed=cruiseSp;q.supporting=pt.support;
  if(t>=1){q.phase='helihold';q.t=0;q.wait=0;q.supporting=false;}
 }else if(q.phase==='helihold'){
  q.t+=dt*.12;q.wait+=dt;q.x=arrive.x+Math.cos(q.t+q.i)*155;q.z=arrive.z+Math.sin(q.t+q.i)*155;q.y=145+(q.i%8)*16;q.speed=19;
  if(!heliPadOccupied(b,q)){q.padAirport=b.id;q.phase='heliapproach';q.t=0;q.approachStart={x:q.x,z:q.z,y:q.y};}
  else if(q.wait>55){q.from=q.to;q.to=(q.to+1+q.i%(airports.length-1))%airports.length;heliStart(q,b,airports[q.to]);}
 }else if(q.phase==='heliapproach'){
  if(playerPadReserved(b)&&q.y>15){q.padAirport=null;q.phase='helihold';q.t=0;q.wait=0;return;}
  q.t+=dt/22;const t=clamp(q.t,0,1);q.x=lerp(q.approachStart.x,pad.x,Math.min(1,t/.67));q.z=lerp(q.approachStart.z,pad.z,Math.min(1,t/.67));q.y=lerp(q.approachStart.y,baseY,t);q.speed=t<.67?10:0;
  if(t>=1){q.phase='heliparked';q.t=0;q.wait=8+q.i%8;}
 }else if(q.phase==='heliparked'){
  q.t+=dt;q.speed=0;if(q.t>q.wait){q.phase='helidepart';q.t=0;}
 }else if(q.phase==='helidepart'){
  q.t+=dt/10;const t=clamp(q.t,0,1);q.y=lerp(baseY,180,t);q.speed=0;
  if(t>=1){q.from=q.to;q.legs++;q.to=nextAIAirport(q.from,q.i,q.legs,q.sp);heliStart(q,b,airports[q.to]);}
 }
}
function roadPatrolPath(a,q){
 const lane=a.x+118+(Math.floor(q.i/4)%2)*18;
 return [{x:a.x+190,z:a.z+245},{x:lane,z:a.z+245},{x:lane,z:a.z-240},{x:a.x+220,z:a.z-240},{x:lane,z:a.z-220},{x:lane,z:a.z+245},{x:a.x+190,z:a.z+245}];
}
function groundAI(q,dt){
 const a=airports[q.from];q.y=groundHeight(q.sp);
 if(!q.roadPath){
  const incident=p.incidents.find(v=>v.kind==='runway'&&v.airport===a.id&&v.id!==p.mission?.incidentId);
  const r=incident&&incidentRunway(incident);
  if(r){
   // Follow the actual airport taxi route to the closed runway and stand back from the wreck.
   const entry=r.taxiOut[0],local=runwayLocal(r,incident.x,incident.z),stand=runwayPoint(r,0,local.z+(local.z<0?55:-55));
   q.roadPath=[{x:a.x+190,z:a.z+245},{x:a.x+118,z:a.z+245},{x:a.x+118,z:entry.z},...r.taxiOut,stand,...r.taxiOut.slice().reverse(),{x:a.x+118,z:entry.z},{x:a.x+118,z:a.z+245},{x:a.x+190,z:a.z+245}];
   q.roadResponse=incident.id;
  }else{q.roadPath=roadPatrolPath(a,q);q.roadResponse=null;}
  q.roadIndex=0;
 }
 const pt=q.roadPath[q.roadIndex],d=dist(q,pt);let move=Math.min(d,dt*14);q.speed=dt>0?move/dt:0;
 if(d>.01){q.x+=(pt.x-q.x)*move/d;q.z+=(pt.z-q.z)*move/d;}
 if(d<.1||move>=d-.01){q.roadIndex++;if(q.roadIndex>=q.roadPath.length){q.roadPath=null;q.roadIndex=0;}}
 q.phase=q.roadResponse?'roadresponse':'roadpatrol';
}
function updateAIRender(q,oldx,oldz,dt){
 if(Math.abs(q.x-oldx)+Math.abs(q.z-oldz)>.01)q.hdg=Math.atan2(q.x-oldx,-(q.z-oldz));
 if(q.phase==='parked')q.hdg=-Math.PI/2;
 q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(q.phase==='takeoff'?.10:q.phase==='landing'?-.04:0,-q.hdg,0,'YXZ');q.g.userData.wheels.visible=q.sp.heli||q.sp.road||q.sp.fixedGear||q.y<65;
 animateRotors(q.g,dt,q.phase==='parked'||q.phase==='heliparked'?.14:.65);updateConcordeVisual(q.g,dt,q.y<100,q.phase==='takeoff'?.95:.7);updateVehicleLights(q.g,nightLevel>.19&&q.y<245,q.speed>0?.7:0);
 if(q.g.userData.beaconLight)q.g.userData.beaconLight.material.emissiveIntensity=(q.supporting||q.roadResponse||q.speed>8)&&Math.sin(clock*7+q.i)>.6?2.8:.18;
}
function aiUpdate(dt){
 if(dt>0)processPlayerRunwayQueue();
 for(const q of traffic){
  q.prevAir={x:q.x,y:q.y,z:q.z};
  if(q.phase==='crashing'){animateFalling(q,dt);continue;}if(q.phase==='wrecked'){q.t+=dt;if(q.t>=q.wait)resetCrashedAI(q);continue;}
  if(q.carrierId){carrierAI(q,dt);continue;}
  if(q.sp.refuelTanker&&q.phase==='refuelling'){const oldx=q.x,oldz=q.z;tankerOrbit(q,dt);updateAIRender(q,oldx,oldz,dt);continue;}
  if(q.sp.heli||q.sp.road){const oldx=q.x,oldz=q.z;q.sp.heli?heliAI(q,dt):groundAI(q,dt);updateAIRender(q,oldx,oldz,dt);continue;}
  let a=airports[q.from],b=airports[q.to],dep=runwayById(q.depId)||a.runways[0],arr=runwayById(q.arrId)||b.runways[0],aDep=flightPoint(dep,-dep.length/2-950),bApp=flightPoint(arr,arr.length/2+1050),oldx=q.x,oldz=q.z;
  if(q.phase==='cruise'){
   let d=aiRouteDistance(q,aDep,bApp);q.t+=dt*(q.sp.max*.60)/Math.max(d,1200);let t=clamp(q.t,0,1),pt=aiRoutePoint(q,aDep,bApp,t);q.x=pt.x;q.z=pt.z;q.y=lerp(q.y,pt.support?185+q.i*4:lerp(270,190,t)+Math.sin(t*Math.PI)*(430+q.i*35),1-Math.exp(-dt*.6));q.supporting=pt.support;q.speed=q.sp.max*.60;
   if(t>=1){q.phase='holding';q.t=0;q.supporting=false;}
  }else if(q.phase==='holding'){
   q.t+=dt*.12;q.x=bApp.x+Math.sin(q.t+q.i*.31)*(500+q.i%4*75);q.z=bApp.z+Math.cos(q.t+q.i*.31)*(500+q.i%4*75);q.y=240+q.i*20;q.speed=80;
   let candidate=null;
   if(q.t>.75&&b.gates.some(g=>gateFree(g,q)))candidate=requestAIRunway(b,q,'arrival',q.arrId);else q.runwayRequest=null;
   if(candidate&&reserveParkSlot(b,q)){q.arrId=candidate.id;q.approachStart={x:q.x,z:q.z,y:q.y};q.phase='approach';q.t=0;}
  }else if(q.phase==='approach'){
   if(runwayIncident(arr)||playerOnRunway(arr)||(playerRunwayReserved(arr)&&q.y>8)){releaseParkSlot(q);q.go={x:q.x,z:q.z,y:q.y};q.phase='goaround';q.t=0;continue;}
   q.t+=dt/14;let t=clamp(q.t,0,1);q.x=lerp(q.approachStart.x,bApp.x,t);q.z=lerp(q.approachStart.z,bApp.z,t);q.y=lerp(q.approachStart.y,105,t);q.speed=75;if(t>=1){q.phase='landing';q.t=0;}
  }else if(q.phase==='goaround'){
   q.t+=dt/14;const t=clamp(q.t,0,1),end=flightPoint(arr,-arr.length/2-1100);q.x=lerp(q.go.x,end.x,t);q.z=lerp(q.go.z,end.z,t);q.y=lerp(q.go.y,260+q.i*20,t);q.speed=70+50*t;if(t>=1){q.phase='holding';q.t=0;}
  }else if(q.phase==='landing'){
   if(runwayIncident(arr)||playerOnRunway(arr)||(playerRunwayReserved(arr)&&q.y>8)){releaseParkSlot(q);q.go={x:q.x,z:q.z,y:q.y};q.phase='goaround';q.t=0;continue;}
   q.t+=dt/32;let t=clamp(q.t,0,1),end=flightPoint(arr,-arr.length*.455);q.x=lerp(bApp.x,end.x,t);q.z=lerp(bApp.z,end.z,t);q.y=1.95*q.sp.scale+Math.max(0,105*(1-t*1.45));q.speed=lerp(q.sp.stall*1.6,0,t);
   if(t>=1){beginAITaxi(q,[...arr.taxiIn,...parkRoute(b,q)],'taxiin');}
  }else if(q.phase==='taxiin'){
   if(updateAITaxi(q,dt)){q.phase='parked';q.hdg=-Math.PI/2;q.t=0;q.wait=9+q.i*2;}
  }else if(q.phase==='parked'){
   q.speed=0;q.t+=dt;let candidate=q.t>q.wait?requestAIRunway(b,q,'departure',q.arrId):null;
   if(candidate){q.from=q.to;q.legs++;q.to=nextAIAirport(q.from,q.i,q.legs,q.sp);q.depId=candidate.id;q.arrId=airports[q.to].runways[q.i%airports[q.to].runways.length].id;q.work=aiSupport(q,q.from,q.to);beginAITaxi(q,[...parkRoute(b,q).reverse(),...candidate.taxiOut],'taxiout');}
  }else if(q.phase==='taxiout'){
   if(runwayIncident(dep)||playerRunwayReserved(dep)){if(!q.returning){q.returning=true;beginAITaxi(q,[...q.path.slice(0,Math.max(1,q.pathIndex)).reverse()],'taxiout');}}
   if(updateAITaxi(q,dt)){if(q.returning){q.returning=false;q.to=q.from;q.phase='parked';q.wait=4;q.t=0;}else if(!playerOnRunway(dep)){releaseParkSlot(q);q.phase='takeoff';q.t=0;}}
  }else if(q.phase==='takeoff'){
   q.t+=dt;const required=takeoffRequired(dep,q.sp),duration=Math.max(15,required/(q.sp.stall*.88)),t=clamp(q.t/duration,0,1),start=dep.length*.455,rotate=start-required,climb=clamp((q.t-duration)/13,0,1);
   const pos=q.t<duration?flightPoint(dep,lerp(start,rotate,t*t)):flightPoint(dep,lerp(rotate,-dep.length/2-950,climb));
   q.x=pos.x;q.z=pos.z;q.y=groundHeight(q.sp)+climb*260;q.speed=q.t<duration?lerp(0,q.sp.stall*1.3,t):lerp(q.sp.stall*1.3,q.sp.max*.6,climb);if(climb>=1){q.phase='cruise';q.t=0;}
  }
  updateAIRender(q,oldx,oldz,dt);
 }
 if(dt>0)checkAirCollisions();
}

const incidentObjects=new Map(),fx=new T.Group();scene.add(fx);let effect=null;const recoveredDisplay=[];
function newIncidentMesh(i){
 const g=new T.Group();scene.add(g);g.position.set(i.x,i.carrierId?DECK_Y:0,i.z);const kind=i.kind,flames=[],smoke=new T.Group(),patients=[],debris=[];g.add(smoke);
 const beacon=mesh(g,0xff6c36,0,14,0,.8,8,.8,cylGeo,{emissive:0xff4400,emissiveIntensity:2});
 const r=new T.Mesh(new T.RingGeometry(kind==='wildfire'?35:24,kind==='wildfire'?38:26,48),new T.MeshBasicMaterial({color:0xffb245,side:T.DoubleSide}));r.rotation.x=-Math.PI/2;r.position.y=.65;g.add(r);
 const human=(x,z,vest=0xffa633)=>{const a=new T.Group();g.add(a);a.position.set(x,0,z);mesh(a,vest,0,1.1,0,.48,.9,.32);mesh(a,0xe4c7a8,0,1.8,0,.27,.27,.27,sphereGeo);mesh(a,0x2f4550,-.14,.37,0,.18,.72,.19);mesh(a,0x2f4550,.14,.37,0,.18,.72,.19);patients.push(a);return a;};
 if(kind==='maritime'){mesh(g,0xef8c28,0,.5,0,8,1,5,sphereGeo);mesh(g,0x38464b,0,1,0,4.5,.2,2.7);for(let k=0;k<3;k++)human(-1.5+k*1.5,0,0xffbf21);mesh(g,0xfb3f32,3,1.6,0,.3,1.2,.3);}
 else if(kind==='wildfire'){for(let k=0;k<12;k++){let x=Math.sin(k*2.399)*(.4+k/12)*29,z=Math.cos(k*2.399)*(.4+k/12)*29;mesh(g,0x524736,x,1,z,5,2,5);let a=mesh(g,0xff6b18,x,4,z,3.5,8,3.5,coneGeo,{emissive:0xff5b05,emissiveIntensity:1.6});flames.push(a);mesh(g,0x393c25,x,6,z,.7,11,.7,cylGeo);}}
 else if(kind==='transfer'||kind==='medical'){mesh(g,0xf1f4ef,0,1.1,0,2.6,2.2,5.8);mesh(g,0xf45146,0,2.25,0,2.5,.14,1);mesh(g,0xf45146,0,2.28,0,.9,.12,2.5);mesh(g,0x235d7a,0,1.6,-2.94,2.2,.9,.1);mesh(g,0xff5b32,0,2.5,-1,.8,.3,.6);human(5,1,0xe54c3c);human(6,2,0x50a2b8);}
 else if(kind==='supply'){for(let k=0;k<4;k++){mesh(g,0xb89a55,Math.sin(k*1.5)*5,.8,Math.cos(k*1.5)*5,2,1.6,2);human(11+k*1.5,5);}}
 else{const wreck=makePlane({...spec(i.aircraft||'skylark'),color:0xaf4539});scene.remove(wreck);g.add(wreck);wreck.position.y=1.4;wreck.rotation.z=.28;wreck.rotation.y=kind==='runway'?(i.carrierId?0:-(incidentRunway(i)?.heading||0))+.18:1.05;for(let k=0;k<7;k++){let d=mesh(g,0x646b6b,Math.sin(k*2.4)*12,.5,Math.cos(k*2.4)*10,1.6,.5,2.8);debris.push(d);}if(kind==='runway'){for(let k=0;k<5;k++)flames.push(mesh(g,0xff6c16,Math.sin(k)*2.5,2.8,Math.cos(k)*4,1.5,5,1.5,coneGeo,{emissive:0xff4800,emissiveIntensity:2}));}else for(let k=0;k<3;k++)human(12+k*2,8);}
 if(['wildfire','runway','forced','search'].includes(kind))for(let k=0;k<7;k++)mesh(smoke,0x9a958d,0,7+k*7,0,4,4,4,sphereGeo,{transparent:true,opacity:.3});
 const obj={g,beacon,flames,smoke,patients,debris};incidentObjects.set(i.id,obj);return obj;
}
function spawnIncident(kind=null){const kinds=Object.keys(rescueTypes);kind=kind||kinds[Math.floor(Math.random()*kinds.length)];const a=airports[Math.floor(Math.random()*airports.length)],ang=Math.random()*Math.PI*2;if(kind==='runway'&&Math.random()<.20){const c=carriers.find(v=>dist(p,v)<3000&&!carrierDeckClosed(v)&&!carrierRunwayBusy(v)&&!playerOnRunway(v.runways[0])&&p.carrierClearance!==v.id);if(c){const v=carrierPoint(c,-47,-250);return carrierDeckIncident(c,v.x,v.z,'hornet');}}let closedRunway=null;let x=clamp(a.x+Math.sin(ang)*1550,-7200,5150),z=clamp(a.z+Math.cos(ang)*1550,-7200,7200);
 if(kind==='maritime'){x=6100+Math.random()*2400;z=-5000+Math.random()*8000;}
 if(kind==='runway'){let open=a.runways.filter(r=>!runwayIncident(r)&&!trafficOnRunway(r)&&!playerOnRunway(r));if(!open.length)return false;closedRunway=open[Math.floor(Math.random()*open.length)];let pt=runwayPoint(closedRunway,0,-closedRunway.length*.25);x=pt.x;z=pt.z;}else if(kind==='transfer'){x=a.x+180;z=a.z+210;}
 else if(kind!=='maritime'){for(let j=0;j<12&&buildingBoxes.some(b=>Math.abs(x-b.x)<b.w/2+45&&Math.abs(z-b.z)<b.d/2+45);j++)x-=100;}
 if(p.incidents.some(i=>Math.hypot(i.x-x,i.z-z)<180))return false;
 p.incidents.push({id:'SOS-'+Math.floor(Date.now()%10000000)+'-'+Math.floor(Math.random()*90),kind,x,z,airport:(kind==='runway'||kind==='transfer')?a.id:undefined,created:p.time,runwayId:closedRunway?.id,remaining:kind==='wildfire'?2:undefined});return true;
}
function incidentUpdate(dt){
 for(let k=recoveredDisplay.length-1;k>=0;k--){const item=recoveredDisplay[k];if(item.carrierId&&item.local){const c=portById(item.carrierId),v=carrierPoint(c,item.local.x,item.local.z);item.g.position.set(v.x,DECK_Y,v.z);item.g.rotation.y=item.heading-c.heading;}item.remaining-=dt;if(item.remaining<=0){scene.remove(item.g);recoveredDisplay.splice(k,1);}}
 p.incidentTimer+=dt;
 if(p.incidentTimer>=p.nextIncident&&p.incidents.length<9){p.incidentTimer=0;p.nextIncident=55+Math.random()*50;if(spawnIncident()){toast('New SOS reported. Open the SOS dispatch board at an airport.');}}
 for(const [id,obj] of incidentObjects)if(!p.incidents.some(i=>i.id===id)){scene.remove(obj.g);incidentObjects.delete(id);}
 for(const i of p.incidents){const c=i.carrierId&&portById(i.carrierId),o=incidentObjects.get(i.id)||newIncidentMesh(i),m=p.mission?.incidentId===i.id?p.mission:null;
  o.beacon.scale.y=6+Math.sin(clock*4)*2;const fireFraction=i.kind==='wildfire'?(i.remaining??2)/2:i.kind==='runway'?(m&&['towattach','towdrive','towrelease'].includes(m.phase)?0:1-clamp((m?.progress||0)/9,0,.98)):1;
  o.flames.forEach((fl,k)=>{fl.visible=fireFraction>(k/o.flames.length)*.93;fl.scale.y=(5+Math.sin(clock*7+k)*1.2)*Math.max(.4,fireFraction);});
  o.smoke.visible=fireFraction>0;o.smoke.children.forEach((obj,k)=>{obj.position.x=Math.sin(clock*.65+k)*k*1.5;obj.position.y=8+((clock*4+k*7)%54);obj.scale.setScalar(3+k*.55);});
  if(m?.phase==='load')o.patients.forEach((h,k)=>{const t=clamp(m.progress/7,0,1);h.position.x=lerp(12+k*2,p.x-i.x,t);h.position.z=lerp(8,p.z-i.z,t);});
  if(m&&['towdrive','towrelease'].includes(m.phase)){const tx=p.x-Math.sin(p.hdg)*10,tz=p.z+Math.cos(p.hdg)*10;m.towX=lerp(m.towX??i.x,tx,1-Math.exp(-dt*1.8));m.towZ=lerp(m.towZ??i.z,tz,1-Math.exp(-dt*1.8));o.g.position.set(m.towX,c?DECK_Y:0,m.towZ);o.g.rotation.y=-p.hdg;o.debris.forEach(d=>d.visible=false);}else{o.g.position.set(i.x,c?DECK_Y:0,i.z);o.g.rotation.y=c?-c.heading:0;}
 }
 if(effect){effect.t+=dt;effect.group.position.y-=effect.fall*dt;if(effect.t>effect.duration){scene.remove(effect.group);effect=null;}}
}
function leaveRecoveredWreck(i){const o=incidentObjects.get(i.id);if(!o)return;o.beacon.visible=false;o.smoke.visible=false;o.flames.forEach(f=>f.visible=false);o.debris.forEach(d=>d.visible=false);incidentObjects.delete(i.id);const c=i.carrierId&&portById(i.carrierId),l=c&&carrierLocal(c,o.g.position.x,o.g.position.z);recoveredDisplay.push({g:o.g,remaining:25,carrierId:c?.id,local:l,heading:c?o.g.rotation.y+c.heading:0});}
function finishIncident(i){if(i){p.incidents=p.incidents.filter(v=>v.id!==i.id);p.incidentTimer=Math.min(p.incidentTimer,35);}}
function dropEffect(kind){if(effect)scene.remove(effect.group);const g=new T.Group();scene.add(g);g.position.set(p.x,p.y-2,p.z);for(let k=0;k<(kind==='water'?28:5);k++){const m=mesh(g,kind==='water'?0x70d8ff:0xd5af65,(Math.random()-.5)*12,Math.random()*4,(Math.random()-.5)*14,kind==='water'?1.9:2,kind==='water'?2.2:1.5,2,sphereGeo,{transparent:kind==='water',opacity:.65});}effect={group:g,t:0,fall:kind==='water'?13:8,duration:3.5};}
const onboardSmoke=new T.Group();scene.add(onboardSmoke);for(let k=0;k<8;k++)mesh(onboardSmoke,0x6a6d6d,0,0,0,1,1,1,sphereGeo,{transparent:true,opacity:.35});onboardSmoke.visible=false;
const towLine=mesh(scene,0xd9dce0,0,0,0,.11,.11,1);towLine.visible=false;
const foamFx=new T.Group();scene.add(foamFx);for(let k=0;k<18;k++)mesh(foamFx,0xe0f6ff,0,0,0,.32,.32,.32,sphereGeo);foamFx.visible=false;
const winchLine=new T.Group();scene.add(winchLine);let cable=mesh(winchLine,0xe8e8e4,0,0,0,.13,1,.13,cylGeo),basket=mesh(winchLine,0xf5a23a,0,0,0,1.4,.65,1.2);winchLine.visible=false;
function updateRescueFx(){onboardSmoke.visible=!!(p.airCrash||p.emergency&&!p.emergency.mitigated&&['engine','smoke','rotor'].includes(p.emergency.kind)&&!p.crashed);if(onboardSmoke.visible){onboardSmoke.position.set(p.x,p.y,p.z);onboardSmoke.rotation.y=-p.hdg;onboardSmoke.children.forEach((o,k)=>{const t=(clock*2+k/8)%1;o.position.set(Math.sin(k+clock)*1.3,t*7,2+t*32);o.scale.setScalar(1.3+t*3);});}const i=activeIncident(),m=p.mission;const towing=!!(i&&m&&['towdrive','towrelease'].includes(m.phase));towLine.visible=towing;if(towing){const floor=i.carrierId?DECK_Y:0,a=new T.Vector3(p.x,floor+.6,p.z),b=new T.Vector3(m.towX??i.x,floor+.6,m.towZ??i.z);towLine.position.copy(a).lerp(b,.5);towLine.scale.z=a.distanceTo(b);towLine.lookAt(b);}
 foamFx.visible=!!(i&&m?.phase==='foam'&&m.progress>0&&(keys.has('KeyE')||p.rescueHold));if(foamFx.visible)foamFx.children.forEach((o,k)=>{const t=(clock*1.8+k/18)%1;o.position.set(lerp(p.x,i.x,t),(i.carrierId?DECK_Y:0)+2.8+Math.sin(t*Math.PI)*4,lerp(p.z,i.z,t));});
 const active=i&&m?.phase==='winch'&&m.progress>0;winchLine.visible=!!active;if(active){const t=clamp(m.progress/10,0,1),length=clamp(agl()*(t<.5?t*2:2-2*t),1,agl());winchLine.position.set(p.x,p.y-2,p.z);cable.position.y=-length/2;cable.scale.y=length;basket.position.y=-length;}}

function toggleSiren(){const s=spec(p.aircraft);if(!s.road&&!s.heli&&!s.tanker&&!s.medical&&!s.patrol){toast('No emergency beacon fitted to this aircraft.');return;}sirenOn=!sirenOn;
 if(s.road){try{if(!sirenCtx){sirenCtx=new (window.AudioContext||window.webkitAudioContext)();sirenOsc=sirenCtx.createOscillator();sirenOsc.type='sine';sirenGain=sirenCtx.createGain();sirenGain.gain.value=0;sirenOsc.connect(sirenGain);sirenGain.connect(sirenCtx.destination);sirenOsc.start();}sirenCtx.resume();sirenGain.gain.setTargetAtTime(sirenOn?.028:0,sirenCtx.currentTime,.08);}catch{}}
 toast(sirenOn?(s.road?'Siren and emergency lights active.':'Emergency beacon active.'):'Emergency beacon off.');}
function save(silent=false){if(firstSpawnPending)return false;saveCarrierStates();try{localStorage.setItem(SAVE,JSON.stringify({version:1,p,cameraMode}));if(!silent)toast('Progress saved — aircraft, position, jobs and incidents.');return true;}catch{if(!silent)toast('Storage unavailable: unable to save progress.');return false;}}
function toast(message){$('toast').textContent=message;toastTime=7;}
function radio(message){$('radio').textContent=message;lastRadio=clock;}
const flightFaults={
 manual:{title:'Pilot-reported emergency',action:'Check essential aircraft systems',duration:4,detail:'Pilot-declared emergency. Verify the simulated instruments and prepare for diversion.'},
 engine:{title:'Engine power loss',action:'Reset standby power',duration:5,detail:'Thrust reduced. Restore standby power, then divert.'},
 fuel:{title:'Fuel system leak',action:'Isolate leaking tank',duration:5,detail:'Fuel is being lost faster than normal. Isolate the leak and divert.'},
 gear:{title:'Landing gear fault',action:'Deploy backup gear',duration:6,detail:'Normal landing gear controls are jammed. Use the backup extension.'},
 controls:{title:'Flight control fault',action:'Reset control system',duration:4,detail:'Steering response reduced. Reset the controls and divert.'},
 rotor:{title:'Rotor power fault',action:'Reset rotor controller',duration:5,detail:'Helicopter lift reduced. Restore backup rotor power and divert.'},
 medical:{title:'Onboard medical emergency',action:'Stabilize passenger',duration:7,detail:'A passenger needs urgent care. Coordinate first aid and divert.'},
 smoke:{title:'Electrical smoke warning',action:'Isolate faulty circuit',duration:6,detail:'Smoke detected onboard. Isolate the circuit and divert.'}
};
function possibleFlightFaults(s=spec(p.aircraft)){return ['engine','fuel','controls','smoke',...(s.pass>0?['medical']:[]),...(s.heli?['rotor']:!s.fixedGear&&!p.gear?['gear']:[])];}
function startFlightEmergency(kind=null){
 const s=spec(p.aircraft);if(p.ground||p.crashed||s.road||p.emergency||agl()<35)return false;
 const choices=possibleFlightFaults(s);kind=kind||choices[Math.floor(Math.random()*choices.length)];if(!choices.includes(kind))return false;
 p.emergency={kind,declared:false,mitigated:false,progress:0,reportProgress:0,elapsed:0};
 stopAutopilot();clearPlayerClearance();p.carrierClearance=null;p.carrierRequest=null;p.carrierRequestReady=0;p.carrierPadId=null;p.carrierRollStart=null;
 toast('IN-FLIGHT EMERGENCY: '+flightFaults[kind].title+' — press R to declare Mayday.');
 radio('Airborne alert: '+flightFaults[kind].title+'. Contact tower (R).');save(true);return true;
}
function emergencyPower(){
 const e=p.emergency;if(!e)return 1;
 if(e.kind==='engine')return e.mitigated?.83:.58;
 if(e.kind==='rotor')return e.mitigated?.90:.64;
 return 1;
}
function emergencyControls(){return p.emergency?.kind==='controls'?(p.emergency.mitigated?.86:.55):1;}
function clearPlayerClearance(){p.runwayRequest=null;p.holdPlan=null;p.approachJoin=null;p.atc=false;p.clearanceRunway=null;p.clearancePad=null;p.clearanceUntil=0;}
function flightEmergencyStatus(){
 const e=p.emergency;if(!e||!flightFaults[e.kind])return null;const d=flightFaults[e.kind],a=airportOnGround();
 if(!e.mitigated)return {title:d.title,text:d.detail+(e.declared?' MAYDAY acknowledged'+(e.divertPort?' by '+e.divertPort:'')+'.': ' Press R or N to declare Mayday.'),action:d.action,duration:d.duration,progress:e.progress||0,ready:!p.crashed};
 if(!e.declared)return {title:d.title,text:'Backup systems ready. Press R to declare Mayday and request priority.',action:'Declare Mayday first',duration:0,progress:0,ready:false};
 return {title:d.title,text:a?'Stopped at '+a.name+'. Hold J to submit the incident report and restore the aircraft.':'Land manually at any airport and stop. Hold J to submit the report.',action:'Complete report & repair',duration:4,progress:e.reportProgress||0,ready:!!a&&!p.crashed&&!p.carrierTransfer};
}
function tickFlightEmergency(dt){
 const s=spec(p.aircraft);if(p.crashed||s.road)return;
 if(!p.emergency){
  if(!p.ground&&agl()>35){p.airborneSeconds+=dt;if(p.airborneSeconds>=p.nextFlightEmergency){p.airborneSeconds=0;p.nextFlightEmergency=85+Math.random()*65;startFlightEmergency();}}
  else if(p.ground)p.airborneSeconds=0;
  return;
 }
 const e=p.emergency;e.elapsed+=dt;const status=flightEmergencyStatus();if(!status||!status.ready||!keys.has('KeyJ'))return;
 if(!e.mitigated){
  e.progress=Math.min(status.duration,(e.progress||0)+dt);
  if(e.progress>=status.duration){e.mitigated=true;e.progress=0;if(e.kind==='gear')p.gear=true;keys.delete('KeyJ');toast(e.declared?'Backup systems ready. Land at a compatible airport or carrier, then hold J for the repair report.':'Backup systems ready. Declare Mayday (R/N), then land at any airport.');save(true);}
 }else{
  e.reportProgress=(e.reportProgress||0)+dt;
  if(e.reportProgress>=status.duration){p.emergency=null;p.emergencyCount=(p.emergencyCount||0)+1;p.airborneSeconds=0;p.nextFlightEmergency=85+Math.random()*65;clearPlayerClearance();p.carrierClearance=null;p.carrierRequest=null;p.carrierRequestReady=0;p.carrierPadId=null;p.carrierRollStart=null;keys.delete('KeyJ');toast('Emergency resolved. Aircraft checked and ready for flight.');radio((airportOnGround()?.id||'Tower')+' Control: Emergency closed. Aircraft released to service.');save(true);}
 }
}
function emergencyTarget(){
 if(!p.emergency)return null;
 const s=spec(p.aircraft),a=portById(p.emergency.divertPort)||nearestAirport();
 if(s.heli)return carrierLandingDeck()?carrierPad(carrierLandingDeck(),p.carrierPadId):airports.find(v=>v.helipad?.id===p.clearancePad)?.helipad||a.helipad;
 const r=runwayById(p.clearanceRunway);return r||a;
}
function navigationTarget(){return carrierNavigation()||holdingTarget()||activeApproachJoin()||emergencyTarget()||refuelTarget()||airportNavigation()||missionTarget();}
function crash(cause){
 if(p.crashed)return;const airborne=!p.ground&&agl()>12;const speed=p.speed;
 clearCarrierTransfer();p.carrierAircraftLevel='deck';p.autopilot=null;p.refuel=null;p.carrierControl=null;p.deckWalk=null;p.carrierRequest=null;p.carrierClearance=null;p.crashed=true;p.speed=0;p.vy=0;p.throttle=0;p.cash=Math.max(0,p.cash-200);p.doorOpen=false;clearPlayerClearance();
 if(airborne){cameraMode=0;$('camera').textContent='Camera · Chase';p.airCrash={vx:Math.sin(p.hdg)*speed*.62,vz:-Math.cos(p.hdg)*speed*.62,vy:-8,spin:0};toast(cause+' — aircraft falling, emergency services notified.');radio('MAYDAY: aircraft lost control.');save(true);return;}
 p.ground=true;p.bank=.42;const deck=carrierAt(p.x,p.z);if(deck&&runwayContains(deck.runways[0],p.x,p.z,5,15)&&!spec(p.aircraft).road)carrierDeckIncident(deck,p.x,p.z,p.aircraft);toast(cause+' — recovery is available.');showRecovery();
}
const keys=new Set();const controlKeys=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyE','KeyR','KeyG','KeyC','KeyF','KeyP','KeyX','KeyH','KeyJ','KeyL','KeyB','KeyY','KeyU','KeyT','KeyV','KeyQ','KeyM','KeyZ','KeyN','Escape']);
const manualFlightKeys=['KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyA','KeyD','Space'];
function stopAutopilot(message=null){if(!p.autopilot)return;const fuel=p.autopilot.mode==='refuel';p.autopilot=null;toast(message||(fuel?'Refuelling hold OFF — manual flight.':'Autopilot OFF — manual flight.'));}
function toggleAutopilot(){
 if(p.autopilot){stopAutopilot();return false;}
 const s=spec(p.aircraft);
 if(s.road||p.ground||p.crashed){toast('Autopilot is available only during flight.');return false;}
 if(p.emergency){toast('Autopilot unavailable during an onboard emergency. Fly manually.');return false;}
 if(agl()<30){toast('Climb to at least 100 ft AGL before engaging autopilot.');return false;}
 if(p.speed<(s.heli?5:runwaySpd(s)*1.18)||p.fuel<=1){toast('Establish a safe forward cruise and enough fuel first.');return false;}
 p.autopilot={heading:p.hdg,altitude:p.y,speed:p.speed,aircraft:p.aircraft};
 toast('Autopilot ON — straight and level. H or any flight control returns to manual.');
 return true;
}
// Optional refuelling hold: speed and altitude only. Heading and bank remain under pilot control.
const FUEL_HOLD_MIN_FT=350,FUEL_HOLD_MAX_FT=10000;
function fuelHoldEnabled(){return p.autopilot?.mode==='refuel';}
function fuelHoldAvailable(s=spec(p.aircraft)){return !p.ground&&!p.crashed&&!p.emergency&&(receiverCompatible(s)||s.refuelTanker);}
function fuelHoldBounds(s=spec(p.aircraft)){
 const lim=refuelLimits(s),min=Math.ceil(lim.min*1.94384),max=Math.max(min,Math.floor(Math.min(lim.max,configuredMax(s)*.96)*1.94384));return {min,max,minFt:FUEL_HOLD_MIN_FT,maxFt:FUEL_HOLD_MAX_FT};
}
function normalizeFuelHold(kt,ft,s=spec(p.aircraft)){
 const b=fuelHoldBounds(s),n=v=>v===null||v===undefined||String(v).trim()===''?NaN:Number(v),speed=n(kt),alt=n(ft);
 return {aircraft:s.id,kt:Math.round(clamp(Number.isFinite(speed)?speed:p.speed*1.94384,b.min,b.max)),ft:Math.round(clamp(Number.isFinite(alt)?alt:agl()*3.28084,b.minFt,b.maxFt))};
}
function fuelHoldTargets(){
 const s=spec(p.aircraft),old=p.fuelHoldSettings;
 if(!old||old.aircraft!==s.id||!Number.isFinite(old.kt)||!Number.isFinite(old.ft))p.fuelHoldSettings=normalizeFuelHold(p.speed*1.94384,agl()*3.28084,s);
 return normalizeFuelHold(p.fuelHoldSettings.kt,p.fuelHoldSettings.ft,s);
}
function setFuelHoldTargets(kt,ft,announce=true){
 const s=spec(p.aircraft);if(!receiverCompatible(s)&&!s.refuelTanker)return false;
 const cfg=normalizeFuelHold(kt,ft,s);p.fuelHoldSettings=cfg;
 if(fuelHoldEnabled()){p.autopilot.speed=cfg.kt/1.94384;p.autopilot.altitude=groundHeight(s)+cfg.ft/3.28084;}
 if(announce)toast('Refuelling targets · '+cfg.kt+' kt · '+cfg.ft.toLocaleString()+' ft AGL.');
 save(true);return cfg;
}
function useCurrentFuelTargets(){return setFuelHoldTargets(Math.round(p.speed*1.94384),Math.round(agl()*3.28084));}
function toggleFuelHold(){
 if(fuelHoldEnabled()){stopAutopilot();return false;}
 const s=spec(p.aircraft);
 if(!fuelHoldAvailable(s)){toast('Refuelling hold: fly a compatible aircraft without an active emergency.');return false;}
 if(p.runwayRequest||p.atc||p.carrierClearance){toast('Finish or cancel the runway request before using refuelling hold.');return false;}
 if(agl()<30||p.speed<runwaySpd(s)*1.18||p.fuel<=1){toast('Establish safe airborne speed above 100 ft AGL first.');return false;}
 const cfg=fuelHoldTargets();p.fuelHoldSettings=cfg;
 p.autopilot={mode:'refuel',aircraft:s.id,speed:cfg.kt/1.94384,altitude:groundHeight(s)+cfg.ft/3.28084};
 toast('REFUELLING HOLD ON · '+cfg.kt+' kt / '+cfg.ft.toLocaleString()+' ft · steer manually. M or throttle/pitch/brake exits.');save(true);return true;
}
function applyFuelHoldInputs(){
 const old=fuelHoldTargets(),v=$('fuelHoldSpeed').value,a=$('fuelHoldAltitude').value;
 const cfg=setFuelHoldTargets(v===''||v==null?old.kt:v,a===''||a==null?old.ft:a);
 if(cfg){$('fuelHoldSpeed').value=String(cfg.kt);$('fuelHoldAltitude').value=String(cfg.ft);}return cfg;
}
function updateFuelHoldUI(){
 const s=spec(p.aircraft),available=fuelHoldAvailable(s),active=fuelHoldEnabled(),box=$('fuelHoldControls');
 box.hidden=!available;
 if(!available)return;
 const cfg=fuelHoldTargets(),b=fuelHoldBounds(s),speed=$('fuelHoldSpeed'),alt=$('fuelHoldAltitude');
 speed.min=String(b.min);speed.max=String(b.max);alt.min=String(b.minFt);alt.max=String(b.maxFt);
 if(document.activeElement!==speed&&speed.value!==String(cfg.kt))speed.value=String(cfg.kt);
 if(document.activeElement!==alt&&alt.value!==String(cfg.ft))alt.value=String(cfg.ft);
 const toggle=$('fuelHoldToggle');toggle.classList.toggle('refuel-ready',active);toggle.ariaPressed=String(active);
 toggle.textContent=active?'HOLD ON · M: OFF':'Enable hold (M)';
 toggle.disabled=!active&&(agl()<30||p.speed<runwaySpd(s)*1.18||p.fuel<=1||!!p.runwayRequest||!!p.atc||!!p.carrierClearance);
 const speedErr=Math.abs(p.speed*1.94384-cfg.kt),altErr=Math.abs(agl()*3.28084-cfg.ft),stable=active&&speedErr<2&&altErr<25;
 $('fuelHoldStatus').textContent=active?(stable?'HOLDING TARGETS':'ADJUSTING · '+Math.round(speedErr)+' kt / '+Math.round(altErr)+' ft error')+(stable?' · steer manually':' · steer manually'):'Set targets, then M. Steer normally; W/S, pitch or Space returns to manual.';
 $('fuelHoldStatus').classList.toggle('ready',stable);
}
function carrierElevator(c,id){return c?.elevators.find(e=>e.id===id);}
function elevatorContains(e,x,z,pad=0){return Math.abs(x-e.x)<=e.w/2+pad&&Math.abs(z-e.z)<=e.d/2+pad;}
function aircraftFloor(c=carrierForPlayer()){
 if(!c)return 0;const t=p.carrierTransfer,e=t&&carrierElevator(c,t.liftId);
 if(t?.stage==='lift'&&e)return e.y;
 return p.carrierAircraftLevel==='hangar'?HANGAR_Y:DECK_Y;
}
function tickCarrierElevators(c,dt){
 for(const e of c.elevators){
  if(e.owner==='player'&&p.carrierTransfer?.liftId!==e.id)e.owner=null;
  if(e.owner?.startsWith('ai:')&&!traffic.some(q=>e.owner==='ai:'+q.call&&q.liftId===e.id&&q.phase.startsWith('carrier-lift')))e.owner=null;
  const d=e.target-e.y;e.y+=Math.sign(d)*Math.min(Math.abs(d),dt*LIFT_RATE);e.group.position.y=e.y;e.guard.visible=e.y<DECK_Y-.08;
 }
}
function clearCarrierTransfer(){
 const c=carrierForPlayer(),t=p.carrierTransfer,e=t&&carrierElevator(c,t.liftId);if(e?.owner==='player')e.owner=null;
 p.carrierTransfer=null;
}
function carrierTransferPath(t,stage,path){t.stage=stage;t.path=path;t.index=0;}
function transferAircraft(to){
 const c=carrierForPlayer();if(!c||p.crashed||Math.abs(p.speed)>1.5||!carrierCompatible(spec(p.aircraft))||p.carrierTransfer)return false;
 const from=p.carrierAircraftLevel==='hangar'?'hangar':'deck';if(to===from)return false;
 const l=carrierLocal(c,p.x,p.z),e=c.elevators.filter(v=>!v.owner).sort((a,b)=>Math.hypot(a.x-l.x,a.z-l.z)-Math.hypot(b.x-l.x,b.z-l.z))[0];
 if(!e){toast('Both aircraft elevators are occupied. Wait for a free lift.');return false;}
 if(p.carrierControl==='walk'&&elevatorContains(e,p.deckWalk.x,p.deckWalk.z,1)){toast('Step clear of the elevator before aircraft transfer.');return false;}
 e.owner='player';e.target=from==='deck'?DECK_Y:HANGAR_Y;p.carrierTransfer={carrierId:c.id,liftId:e.id,from,to,stage:carrierRunwayBusy(c)?'wait':'call',path:[],index:0};p.speed=0;p.throttle=0;p.autopilot=null;p.carrierClearance=null;p.carrierRequest=null;p.carrierRollStart=null;p.carrierTaxi=null;clearPlayerClearance();
 p.doorOpen=false;save(true);toast(e.name+' called — moving aircraft to the '+to+'.');return true;
}
function tickAircraftTransfer(c,dt){
 const t=p.carrierTransfer;if(!t||t.carrierId!==c.id)return;
 const e=carrierElevator(c,t.liftId);if(!e){p.carrierTransfer=null;return;}e.owner='player';
 const fromY=t.from==='deck'?DECK_Y:HANGAR_Y,toY=t.to==='deck'?DECK_Y:HANGAR_Y;
 const loc=carrierLocal(c,p.x,p.z),s=spec(p.aircraft);if(t.stage==='wait'){if(carrierRunwayBusy(c))return;t.stage='call';}
 if(t.stage==='call'&&Math.abs(e.y-fromY)<.02){
  const path=[{x:28,z:loc.z},{x:28,z:e.z},{x:e.x,z:e.z}];carrierTransferPath(t,'tow',path);
 }
 if(t.stage==='tow'||t.stage==='park'){
  let remain=dt*24,l={...loc};
  while(remain>0&&t.index<t.path.length){
   const v=t.path[t.index],dx=v.x-l.x,dz=v.z-l.z,d=Math.hypot(dx,dz);if(d<.02){t.index++;continue;}
   const dist=Math.min(d,remain);l.x+=dx*dist/d;l.z+=dz*dist/d;remain-=dist;p.hdg=wrap(c.heading+Math.atan2(dx,-dz));if(dist>=d-.02)t.index++;
  }
  Object.assign(p,carrierPoint(c,l.x,l.z));p.y=(t.stage==='tow'?fromY:toY)+groundHeight(s);
  if(t.index>=t.path.length){
   if(t.stage==='tow'){p.hdg=c.heading;t.stage='lift';e.target=toY;toast(e.name+' · aircraft elevator '+(t.to==='deck'?'raising':'lowering')+'.');}
   else{p.carrierAircraftLevel=t.to;p.hdg=c.heading;p.carrierTransfer=null;e.owner=null;p.speed=0;p.throttle=0;save(true);toast(t.to==='deck'?'Aircraft on the flight deck — ready for ATC.':'Aircraft safely stored in the hangar.');}
  }
 }
 if(t.stage==='lift'){
  Object.assign(p,carrierPoint(c,e.x,e.z));p.y=e.y+groundHeight(s);p.hdg=c.heading;
  if(Math.abs(e.y-toY)<.02){p.carrierAircraftLevel=t.to;const stand=c.gates.find(g=>g.slot===(e.z<0?0:7));carrierTransferPath(t,'park',t.to==='deck'?[{x:28,z:e.z},{x:28,z:stand.lz},{x:stand.lx,z:stand.lz}]:[{x:28,z:e.z},{x:-37,z:e.z}]);}
 }
}
function carrierTowBlocksRunway(c){
 return !!(p.carrierTransfer?.carrierId===c.id&&(p.carrierTransfer.from==='deck'||p.carrierTransfer.to==='deck'));
}
function walkLevel(){return p.deckWalk?.level==='hangar'?'hangar':'deck';}
function nearestCarrierStair(c,w=p.deckWalk){
 return c.stairs.slice().sort((a,b)=>Math.hypot(a.x-w.x,a.z-w.z)-Math.hypot(b.x-w.x,b.z-w.z))[0];
}
function toggleCarrierInterior(){
 const c=carrierForPlayer();if(!c||p.crashed||p.carrierControl==='bridge')return false;
 if(!carrierCrewMode()&&!exitCarrierAircraft())return false;
 const w=p.deckWalk,st=nearestCarrierStair(c,w),lower=walkLevel()==='hangar';
 w.x=st.x;w.z=st.z+14;w.hdg=0;w.level=lower?'deck':'hangar';camera.position.set(...[carrierPoint(c,w.x,w.z).x,(lower?DECK_Y:HANGAR_Y)+2,carrierPoint(c,w.x,w.z).z]);save(true);
 toast(lower?'Flight deck — W/S walk, E at stairs or bridge.':'Inside the carrier — explore the hangar, operations room and crew quarters. W/S walk, A/D steer.');return true;
}
function carrierWalkAllowed(c,w,x,z){
 if(walkLevel()==='hangar'){
  if(Math.abs(x)>113||Math.abs(z)>737)return false;
  if(c.walkObstacles.some(b=>Math.abs(x-b.x)<b.w/2+.8&&Math.abs(z-b.z)<b.d/2+.8))return false;
  if(c.elevators.some(e=>elevatorContains(e,x,z,1)&&(Math.abs(e.target-e.y)>.03||e.owner)))return false;
  return true;
 }
 if(x>90&&Math.abs(z)<51)return false;
 if(c.elevators.some(e=>elevatorContains(e,x,z,1)&&(e.y<DECK_Y-.08||e.owner)))return false;
 return true;
}
function carrierArea(c,w=p.deckWalk){
 if(!w||walkLevel()!=='hangar')return 'FLIGHT DECK';
 if(w.z<-574)return 'OPERATIONS ROOM';if(w.z<-443)return 'FORWARD PASSAGE';if(w.z>574)return 'CREW QUARTERS';if(w.z>443)return 'CREW MESS';return 'AIRCRAFT HANGAR';
}
function carrierToggleLights(search=false){
 const c=carrierForPlayer();if(!c)return;const k=search?'searchlightsOn':'lights';c[k]=c[k]==='auto'?'on':c[k]==='on'?'off':'auto';updateShipLighting();save(true);toast((search?'Searchlights':'Ship lights')+' · '+c[k].toUpperCase());
}

// Naval harbor. Ship fuel and maintenance are independent from aircraft fuel.
function shipBerth(c){return shipyard.berths.find(b=>b.id===c.dock?.berthId)||null;}
function berthAvailable(b,c){return !carriers.some(o=>o!==c&&(o.dock?.berthId===b.id||dist(o,b)<1650));}
function shipyardNotify(c,msg){if(carrierForPlayer()===c){radio(shipyard.id+' Harbor: '+msg);toast(msg);}}
function requestShipDock(c,auto=false){
 if(!c||c.dock)return false;
 const b=shipyard.berths.filter(b=>berthAvailable(b,c)).sort((a,b)=>dist(c,a)-dist(c,b))[0];
 if(!b){shipyardNotify(c,'No available berth. Wait outside the harbor.');return false;}
 c.dock={berthId:b.id,phase:auto?'approach':'reserved',auto,service:null,serviceTarget:0,free:false,blocked:false};
 shipyardNotify(c,'Berth '+b.id+' reserved. Navigate to the amber tug pickup mark.');if(!auto)save(true);return true;
}
function startShipDock(c){
 if(!c||c.dock?.phase!=='reserved')return false;
 const b=shipBerth(c),near=dist(c,b)<190&&Math.abs(wrap(c.heading))<.12&&c.speed<3.5,pickup=dist(c,b.approach)<1100;
 if(!near&&!pickup){shipyardNotify(c,'Reach the amber tug pickup area before requesting docking assistance.');return false;}
 c.dock.phase=near?'berthing':'approach';c.dock.blocked=false;c.order=0;c.helm=0;shipyardNotify(c,'Tugs taking control for the final approach.');save(true);return true;
}
function cancelShipDock(c){
 if(!c?.dock||!['reserved','approach','align','berthing'].includes(c.dock.phase))return false;
 c.dock=null;c.order=0;c.speed=0;c.helm=0;shipyardNotify(c,'Docking order cancelled. Manual helm restored.');save(true);return true;
}
function departShipyard(c){
 if(c?.dock?.phase!=='docked'||c.dock.service)return false;
 c.dock.phase='departing';c.dock.blocked=false;c.order=0;c.speed=0;shipyardNotify(c,'Lines released. Tugs will move the ship into the harbor channel.');save(true);return true;
}
function serviceShip(c,kind){
 if(c?.dock?.phase!=='docked'||!['fuel','hull','aircraft'].includes(kind))return false;
 const own=carrierForPlayer()===c,aircraft=kind==='aircraft';
 if(aircraft&&(!own||!p.ground||p.crashed||p.carrierTransfer||Math.abs(p.speed)>2.5))return false;
 const property=aircraft?'fuel':kind,value=aircraft?p.fuel:c[property],cost=kind==='hull'?6:kind==='aircraft'?4:3,free=!c.dock.auto&&kind==='fuel'&&p.cash<cost&&value<25;
 if(value>=99.999){shipyardNotify(c,'Already fully serviced.');return false;}
 if(!c.dock.auto&&p.cash<cost&&!free){shipyardNotify(c,'Insufficient funds.');return false;}
 c.dock.service=kind;c.dock.serviceTarget=free?25:100;c.dock.free=free;shipyardNotify(c,free?'Emergency reserve fuel connected.':(kind==='hull'?'Hull maintenance':aircraft?'Aircraft refuelling':'Ship bunkering')+' started.');save(true);return true;
}
function stopShipService(c){if(!c?.dock?.service)return false;c.dock.service=null;shipyardNotify(c,'Service stopped. Only completed work has been charged.');save(true);return true;}
function tickShipService(c,dt){
 const d=c.dock,k=d.service;if(!k)return;
 const aircraft=k==='aircraft',own=carrierForPlayer()===c;
 if(aircraft&&(!own||!p.ground||p.crashed||p.carrierTransfer||Math.abs(p.speed)>2.5)){d.service=null;return;}
 const obj=aircraft?p:c,prop=aircraft?'fuel':k,cost=k==='hull'?6:aircraft?4:3,rate=d.free?.42:k==='hull'?1.1:2.3;
 const amount=Math.max(0,Math.min(d.serviceTarget-obj[prop],rate*dt,d.free||d.auto?Infinity:Math.max(0,p.cash)/cost));obj[prop]=clamp(obj[prop]+amount,0,100);if(!d.free&&!d.auto)p.cash=Math.max(0,p.cash-amount*cost);
 if(obj[prop]>=d.serviceTarget-.00001||!d.free&&!d.auto&&p.cash<.00001){d.service=null;shipyardNotify(c,'Service '+(obj[prop]>=d.serviceTarget-.00001?'complete.':'paused — funds exhausted.'));save(true);}
}
function shipFuelLimit(c){return c.fuel<=0?2:c.fuel<8?3.5:c.hull<40?5.5:SHIP_MAX;}
function moveShipTow(c,target,dt,max){
 const dx=target.x-c.x,dz=target.z-c.z,d=Math.hypot(dx,dz),step=Math.min(d,max*dt);
 if(d<.01){c.speed=0;return true;}
 const nx=c.x+dx/d*step,nz=c.z+dz/d*step;
 if(!shipSafe(c,nx,nz,c.heading)){c.speed=0;c.dock.blocked=true;return false;}
 c.x=nx;c.z=nz;c.speed=step/Math.max(dt,.001);c.dock.blocked=false;return d<=step+.01;
}
function tickShipyard(c,dt,manual){
 if(!c.dock&&!manual&&carrierForPlayer()!==c&&c.fuel<20)requestShipDock(c,true);
 const d=c.dock,b=shipBerth(c);if(!d||!b)return false;
 if(d.phase==='reserved'){if(manual)return false;c.order=0;c.speed=0;c.helm=0;return true;}
 c.order=0;c.helm=0;
 if(d.phase==='approach'){
  if(moveShipTow(c,b.approach,dt,9)){c.speed=0;d.phase='align';}
 }else if(d.phase==='align'){
  c.speed=0;const error=wrap(-c.heading),h=wrap(c.heading+clamp(error,-dt*.065,dt*.065));
  if(shipSafe(c,c.x,c.z,h)){c.heading=h;d.blocked=false;if(Math.abs(error)<.002){c.heading=0;d.phase='berthing';}}else d.blocked=true;
 }else if(d.phase==='berthing'){
  if(Math.abs(wrap(c.heading))>.002){const h=wrap(c.heading+clamp(wrap(-c.heading),-dt*.045,dt*.045));if(shipSafe(c,c.x,c.z,h)){c.heading=h;d.blocked=false;}else d.blocked=true;c.speed=0;}
  else if(moveShipTow(c,b,dt,5.5)){c.x=b.x;c.z=b.z;c.speed=0;c.heading=0;d.phase='docked';shipyardNotify(c,'Moored at '+b.id+'. Fuel and maintenance services available.');if(d.auto)serviceShip(c,c.fuel<99?'fuel':'hull');else save(true);}
 }else if(d.phase==='docked'){
  c.speed=0;tickShipService(c,dt);
  if(d.auto&&!d.service){if(c.fuel<99)serviceShip(c,'fuel');else if(c.hull<99)serviceShip(c,'hull');else departShipyard(c);}
 }else if(d.phase==='departing'){
  if(moveShipTow(c,b.approach,dt,6)){c.dock=null;c.speed=0;shipyardNotify(c,'Harbor channel clear. Manual helm available.');save(true);}
 }
 return true;
}
function shipyardStatus(c){
 const d=c.dock,b=shipBerth(c);if(!d)return 'Under way · '+shipyard.name+' '+(dist(c,shipyard)/1000).toFixed(1)+' km';
 if(d.blocked)return b.id+' · TUGS HOLD — channel obstructed';
 if(d.phase==='reserved'){const bearing=(Math.round(Math.atan2(b.approach.x-c.x,c.z-b.approach.z)/rad+360)%360)||360;return b.id+' reserved · tug pickup '+Math.round(dist(c,b.approach))+' m · '+bearing+'°';}
 if(d.phase==='docked')return b.id+' · MOORED'+(d.service?' · '+({fuel:'BUNKERING',hull:'REPAIRS',aircraft:'AIRCRAFT REFUEL'})[d.service]:'');
 return b.id+' · '+({approach:'TUG APPROACH',align:'ALIGNING HULL',berthing:'MOORING',departing:'LEAVING BERTH'})[d.phase];
}
function updateShipyardUI(c,on,bridge){
 const d=c.dock,b=shipBerth(c),docked=d?.phase==='docked',working=!!d?.service;
 $('shipyardPanel').hidden=!on;
 if(!on)return;
 $('shipyardStatus').textContent=shipyardStatus(c);
 $('shipFuelText').textContent=Math.round(c.fuel)+'%';$('shipFuelFill').style.width=c.fuel+'%';
 $('shipHullText').textContent=Math.round(c.hull)+'%';$('shipHullFill').style.width=c.hull+'%';
 $('shipyardGuide').textContent=docked?'Aircraft services remain available while moored.':d?.phase==='reserved'?'Follow the amber harbour marker. Tugs can assist near the berth.':d?'Tug movement is automatic until moored or clear of the berth.':'Take the helm and request a berth to access the shipyard.';
 $('shipyardRequest').hidden=!bridge||!!d;$('shipyardDock').hidden=!bridge||d?.phase!=='reserved';$('shipyardDock').disabled=!b||!(dist(c,b.approach)<1100||dist(c,b)<190&&Math.abs(wrap(c.heading))<.12&&c.speed<3.5);
 $('shipyardCancel').hidden=!bridge||!d||!['reserved','approach','align','berthing'].includes(d.phase);
 $('shipyardFuel').hidden=!docked;$('shipyardFuel').disabled=working||c.fuel>=99.999;$('shipyardFuel').textContent=p.cash<3&&c.fuel<25?'Free reserve fuel':'Refuel ship · '+fmt((100-c.fuel)*3);
 $('shipyardRepair').hidden=!docked;$('shipyardRepair').disabled=working||c.hull>=99.999||p.cash<6;$('shipyardRepair').textContent='Repair hull · '+fmt((100-c.hull)*6);
 $('shipyardAir').hidden=!docked;$('shipyardAir').disabled=working||p.fuel>=99.999||p.cash<4||!!p.carrierTransfer||Math.abs(p.speed)>2.5;$('shipyardAir').textContent='Refuel aircraft · '+fmt((100-p.fuel)*4);
 $('shipyardStop').hidden=!working;$('shipyardDepart').hidden=!docked;$('shipyardDepart').disabled=working;
}
// Static port geometry, illuminated approach markers, working cranes and fuel connections.
function buildShipyard(){
 const g=shipyard.group=new T.Group();scene.add(g);
 const {x,z}=shipyard;mesh(g,0x7e969b,5850,1.8,z,400,4,4300);mesh(g,0x495d65,5850,4.0,z,398,.45,4290);
 mesh(g,0x263840,6044,4.4,z,12,1.5,4300);
 for(let zz=z-2050;zz<=z+2050;zz+=125){mesh(g,0xf0c04f,6031,4.28,zz,7,.12,48);mesh(g,0x26323b,6040,7,zz,9,5,12);airfieldLamp(6038,10,zz,0xffd06c,1.8);}
 mesh(g,0x344752,5730,17,z,128,26,310);mesh(g,0x91a7ae,5730,31,z,138,3,320);
 carrierLabel(g,'BAYWORKS NAVAL SHIPYARD',5800,23,z,240,17,Math.PI/2);
 for(const b of shipyard.berths){
  const bz=b.z;b.cranes=[];b.lamps=[];
  for(let k=0;k<3;k++){const zz=bz-475+k*475;mesh(g,0x253c47,5980,9,zz,30,10,30);mesh(g,0xe3ad45,5980,31,zz,9,43,9);const boom=new T.Group();boom.position.set(5980,51,zz);g.add(boom);mesh(boom,0xe3ad45,35,0,0,100,5,5);mesh(boom,0x253c47,71,-10,0,2,19,2);mesh(boom,0x4e6269,71,-21,0,9,5,9);b.cranes.push(boom);}
  for(let k=0;k<3;k++){const zz=bz-240+k*220;mesh(g,0xd6d9d4,5752,15,zz,64,22,64,cylGeo);mesh(g,0x677b80,5752,27,zz,63,3,63,cylGeo);mesh(g,0xe9af47,5752,29,zz,7,5,7);mesh(g,0x8f9a95,5850,7,zz,132,4,4);}
  mesh(g,0xd9d6c9,5880,12,bz-580,138,16,135);mesh(g,0x2c4452,5880,21,bz-580,145,3,140);carrierLabel(g,'BERTH '+b.id,5952,16,bz-580,90,10,Math.PI/2);
  for(let k=0;k<6;k++)mesh(g,[0x987456,0x2d6378,0x9f5742][k%3],5880+32*(k%2),7,bz+510+25*Math.floor(k/2),26,6,20);
  for(const zz of [bz-740,bz+740]){mesh(g,0x5b6c72,6070,2,zz,40,4,18);mesh(g,0xf0ba45,6090,5,zz,4,6,4);airfieldLamp(6090,9,zz,0xf5c050,3);}
  // Two tangible buoy markers flank the offshore pickup position.
  for(const dz of [-110,110]){mesh(g,0xa34b36,b.approach.x,1.8,bz+dz,12,3,12,cylGeo);mesh(g,0xf6c14f,b.approach.x,6,bz+dz,5,8,5);airfieldLamp(b.approach.x,11,bz+dz,0xffb347,4);}
  b.line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xe0bf7a}));b.lines=[b.line,b.line.clone()];for(const l of b.lines){l.geometry=l.geometry.clone();l.visible=false;scene.add(l);}
  b.hose=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0x26d5df}));b.hose.visible=false;scene.add(b.hose);
 }
 for(const c of carriers){const t=c.tugGroup=new T.Group();scene.add(t);for(const side of [-1,1]){const boat=new T.Group();boat.position.set(side*(c.width/2+18),1.4,side*300);t.add(boat);mesh(boat,0x353f45,0,0,0,22,5,42);mesh(boat,0xe3b34c,0,3.7,-3,17,4,28);mesh(boat,0x354f5b,0,8,-7,12,5,15);mesh(boat,0xcbdce3,0,10,-7,14,1,16);mesh(boat,0xc55a44,0,12,5,3,5,3);}}
}
function updateShipyardVisuals(){
 for(const c of carriers){if(!c.tugGroup)continue;c.tugGroup.position.set(c.x,0,c.z);c.tugGroup.rotation.y=-c.heading;c.tugGroup.visible=!!c.dock&&['approach','align','berthing','departing'].includes(c.dock.phase);}
 for(const b of shipyard.berths){const c=carriers.find(c=>c.dock?.berthId===b.id&&c.dock.phase==='docked'),working=c?.dock.service;
  for(let i=0;i<b.lines.length;i++){const l=b.lines[i];l.visible=!!c;if(c){const z=b.z+(i?620:-620);l.geometry.attributes.position.setXYZ(0,6044,6,z);l.geometry.attributes.position.setXYZ(1,c.x-c.width/2,DECK_Y,z);l.geometry.attributes.position.needsUpdate=true;l.geometry.computeBoundingSphere();}}
  b.hose.visible=working==='fuel'||working==='aircraft';if(b.hose.visible){const a=b.hose.geometry.attributes.position;a.setXYZ(0,6035,7,b.z);a.setXYZ(1,(6035+c.x-c.width/2)/2,13,b.z);a.setXYZ(2,c.x-c.width/2,DECK_Y-2,b.z);a.needsUpdate=true;b.hose.geometry.computeBoundingSphere();}
  b.cranes.forEach((v,i)=>v.rotation.y=working?Math.sin(p.time*.17+i)*.55:0);
 }
}
function drawShipyardRadar(c){
 const w=310,h=244,b=shipBerth(c),target=b&&(['reserved','approach','departing'].includes(c.dock.phase)?b.approach:b),center=target||shipyard,scale=clamp(170/(Math.max(700,dist(c,center))+1000),.025,.12),cx=(c.x+center.x)/2,cz=(c.z+center.z)/2,px=x=>w/2+(x-cx)*scale,pz=z=>h/2+(z-cz)*scale;
 $('radarTitle').textContent='HARBOR NAVIGATION';map.clearRect(0,0,w,h);map.fillStyle='#102e42';map.fillRect(0,0,w,h);map.fillStyle='#375749';map.fillRect(0,0,Math.max(0,px(5650)),h);map.fillStyle='#728a93';map.fillRect(px(5650),pz(shipyard.z-2150),400*scale,4300*scale);
 for(const v of shipyard.berths){const o=carriers.find(o=>o.dock?.berthId===v.id);map.strokeStyle=o?'#c7a55b':'#84e3bb';map.lineWidth=1;map.strokeRect(px(v.x-120),pz(v.z-750),240*scale,1500*scale);map.font='bold 10px system-ui';map.fillStyle=o?'#ffcf78':'#a4f3d4';map.fillText(v.id,px(v.x)-6,pz(v.z)-5);map.fillStyle='#f9b845';map.beginPath();map.arc(px(v.approach.x),pz(v.approach.z),3,0,Math.PI*2);map.fill();}
 if(target&&c.dock.phase!=='docked'){map.strokeStyle='#f9b845';map.lineWidth=1.5;map.setLineDash([5,4]);map.beginPath();map.moveTo(px(c.x),pz(c.z));map.lineTo(px(target.x),pz(target.z));map.stroke();map.setLineDash([]);}
 for(const o of carriers){map.save();map.translate(px(o.x),pz(o.z));map.rotate(o.heading);map.fillStyle=o===c?'#b9edff':'#698eaa';map.fillRect(-o.width*scale/2,-o.length*scale/2,o.width*scale,o.length*scale);map.fillStyle='#0c3148';map.fillRect(-3,-o.length*scale/2,6,o.length*scale);map.restore();map.fillStyle='#e4eefa';map.fillText(o.id,px(o.x)+o.width*scale/2+3,pz(o.z)+8);}
 map.fillStyle='#c7e6f0';map.font='10px system-ui';map.fillText('N ↑    '+Math.round(100/scale)+' m / 100px',10,15);map.fillStyle='#f9b845';map.fillText(target?Math.round(dist(c,target))+' m to '+(target===b.approach?'tug pickup':'berth'):'Request a berth from bridge',10,h-10);
}

function carrierSurface(s=spec(p.aircraft),x=p.x,z=p.z){const c=carrierAt(x,z);return groundHeight(s)+(c?(p.ground&&x===p.x&&z===p.z?aircraftFloor(c):DECK_Y):0);}
function saveCarrierStates(){p.shipStates=carriers.map(c=>({id:c.id,x:c.x,z:c.z,heading:c.heading,speed:c.speed,order:c.order,helm:c.helm,fuel:c.fuel,hull:c.hull,dock:c.dock?{...c.dock}:null,lights:c.lights,searchlightsOn:c.searchlightsOn,elevators:c.elevators.map(e=>({id:e.id,y:e.y,target:e.target}))}));}
function restoreCarrierStates(){
 for(const c of carriers){let v=p.shipStates?.find(s=>s.id===c.id);if(v&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&Number.isFinite(v.heading)&&!shipSafe(c,v.x,v.z,v.heading)&&v.x<6900&&Math.abs(v.z-shipyard.z)<2950){const dx=Math.max(0,6980-v.x);if(dx&&shipSafe(c,v.x+dx,v.z,v.heading)){const aboard=p.ground&&runwayContains({x:v.x,z:v.z,heading:v.heading,width:c.width,length:c.length},p.x,p.z);if(aboard){p.x+=dx;if(p.mission?.rescueKind==='runway'&&p.mission.dest===c.id&&Number.isFinite(p.mission.towX))p.mission.towX+=dx;}v={...v,x:v.x+dx,dock:null};}}if(v&&Number.isFinite(v.x)&&Number.isFinite(v.z)&&Number.isFinite(v.heading)&&shipSafe(c,v.x,v.z,v.heading)){Object.assign(c,{x:v.x,z:v.z,heading:wrap(v.heading),speed:clamp(Number(v.speed)||0,0,SHIP_MAX),order:clamp(Number(v.order)||0,0,SHIP_MAX),helm:clamp(Number(v.helm)||0,-1,1),fuel:Number.isFinite(v.fuel)?clamp(v.fuel,0,100):100,hull:Number.isFinite(v.hull)?clamp(v.hull,0,100):100});const d=v.dock,b=shipyard.berths.find(b=>b.id===d?.berthId);if(b&&['reserved','approach','align','berthing','docked','departing'].includes(d.phase)&&!carriers.some(o=>o!==c&&o.dock?.berthId===b.id)){c.dock={...d,auto:!!d.auto,service:['fuel','hull','aircraft'].includes(d.service)?d.service:null,serviceTarget:clamp(Number(d.serviceTarget)||100,0,100),free:!!d.free,blocked:false};if(d.phase==='docked'&&dist(c,b)>10)c.dock.phase='reserved';}syncCarrier(c);c.lights=['auto','on','off'].includes(v.lights)?v.lights:'auto';c.searchlightsOn=['auto','on','off'].includes(v.searchlightsOn)?v.searchlightsOn:'auto';for(const e of c.elevators){const old=v.elevators?.find(f=>f.id===e.id);if(old&&Number.isFinite(old.y)&&Number.isFinite(old.target)){e.y=clamp(old.y,HANGAR_Y,DECK_Y);e.target=clamp(old.target,HANGAR_Y,DECK_Y);e.group.position.y=e.y;e.guard.visible=e.y<DECK_Y-.08;}}}}
 const deck=carrierAt(p.x,p.z),t=p.carrierTransfer,e=t&&carrierElevator(deck,t.liftId);if(!deck||!p.ground){p.carrierAircraftLevel='deck';p.carrierTransfer=null;}else if(t&&e&&t.carrierId===deck.id){e.owner='player';}else p.carrierTransfer=null;
 if(p.ground&&deck)p.y=carrierSurface();
 if(p.carrierControl&&(!carrierAt(p.x,p.z)||!p.deckWalk)){p.carrierControl=null;p.deckWalk=null;}if(p.deckWalk)p.deckWalk.level=p.deckWalk.level==='hangar'?'hangar':'deck';
}
function shipSafe(c,x,z,h){
 // Entire rotating hull must stay within the navigable water, clear of the island and other ships.
 for(const lx of [-c.width/2,c.width/2])for(const lz of [-c.length/2,0,c.length/2]){
  const v=runwayPoint({x,z,heading:h},lx,lz);
  if(v.x<5775||v.x<6080&&Math.abs(v.z-shipyard.z)<2180||v.x>10800||Math.abs(v.z)>10800||Math.abs(v.x-island.x)<island.w/2+110&&Math.abs(v.z-island.z)<island.d/2+110)return false;
 }
 return !carriers.some(other=>other!==c&&dist({x,z},other)<(c.length+other.length)*.53);
}
function carrierForPlayer(){return p.ground?carrierAt(p.x,p.z):null;}
function carrierCrewMode(){return p.carrierControl==='walk'||p.carrierControl==='bridge';}
function carrierLandingDeck(){return carriers.find(c=>c.id===p.carrierClearance);}
function carrierPad(c,id){return c.helipads.find(a=>a.id===id)||c.helipad;}
function carrierPadBusy(c,pad){return traffic.some(q=>q.carrierId===c.id&&!['wrecked','crashing'].includes(q.phase)&&q.sp.heli&&q.padId===pad.id&&['carrier-parked','carrier-vertical','carrier-heliland'].includes(q.phase));}
function carrierRunwayBusy(c){return traffic.some(q=>q.carrierId===c.id&&!q.sp.heli&&(['carrier-taxiout','carrier-launch','carrier-final','carrier-taxiin','carrier-yield'].includes(q.phase)||q.phase.startsWith('carrier-lift')));}
function carrierLandingPad(c){return c.helipads.find(a=>!carrierPadBusy(c,a))||null;}
function carrierPriority(c){return !p.ground&&!!p.emergency?.declared&&(p.carrierRequest===c.id||p.carrierClearance===c.id);}
function carrierDeckClosed(c){return runwayIncident(c.runways[0]);}
function carrierClearanceBusy(c,s=spec(p.aircraft)){return s.heli?!carrierLandingPad(c):carrierDeckClosed(c)||carrierRunwayBusy(c);}
function markMayday(port){
 if(!p.emergency)return false;
 const first=!p.emergency.declared||p.emergency.divertPort!==port?.id;
 p.emergency.declared=true;p.emergency.divertPort=port?.id||null;
 if(p.refuel)p.refuel=null;if(p.autopilot)stopAutopilot('Emergency declared — manual flight.');
 if(first){radio((port?.id||'Tower')+' Control: MAYDAY acknowledged. Priority assistance requested.');save(true);}return true;
}
function declareMayday(port=null){
 const s=spec(p.aircraft);if(s.road||p.crashed||carrierCrewMode()||p.ground&&!p.emergency){toast('Mayday is available in flight or during an existing onboard emergency.');return false;}
 if(port?.carrier&&(!carrierCompatible(s)||!p.ground&&dist(p,port)>4500)){toast('Carrier cannot accept this aircraft or is out of radio range.');return false;}
 if(!p.emergency)p.emergency={kind:'manual',declared:false,mitigated:false,progress:0,reportProgress:0,elapsed:0};
 if(port?.carrier)return carrierClearanceRequest(port);
 requestClearance();return true;
}
function carrierGoAround(){
 const c=carrierLandingDeck();if(!c||p.ground)return false;
 p.carrierClearance=null;p.carrierPadId=null;p.carrierRollStart=null;p.carrierRequest=c.id;p.carrierRequestReady=p.time+15;
 radio(c.id+' Deck: go-around acknowledged. Hold clear of the flight deck; priority retained if MAYDAY declared.');
 toast('GO AROUND — fly the amber holding point manually.');save(true);return true;
}
function cancelCarrierRequest(message=true){
 if(!p.carrierRequest)return false;const c=portById(p.carrierRequest);p.carrierRequest=null;p.carrierRequestReady=0;
 if(message){radio((c?.id||'Deck')+' Control: clearance request cancelled.');toast('Deck queue cancelled — request again with R.');save(true);}return true;
}
function carrierParkingRequest(c,standId=null){
 const s=spec(p.aircraft);if(!p.ground||carrierForPlayer()!==c||s.road||s.heli||p.carrierTransfer||p.carrierAircraftLevel==='hangar'||carrierCrewMode())return false;
 const here=playerGate(c);if(here&&!standId){p.atcStage='idle';p.assignedGate=here.id;toast('Already parked at '+here.id+'.');return true;}
 const stand=c.gates.find(g=>g.id===standId&&gateFree(g,p))||c.gates.filter(g=>gateFree(g,p)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
 if(!stand){toast('All parking stands occupied. Wait clear of the flight deck.');return false;}
 const l=carrierLocal(c,p.x,p.z);p.carrierClearance=null;p.carrierRequest=null;p.carrierRollStart=null;p.carrierTaxi=null;clearPlayerClearance();p.atcStage='taxi-in';p.assignedGate=stand.id;
 p.carrierTaxi={carrierId:c.id,gate:stand.id,index:0,path:[{x:28,z:l.z},{x:28,z:stand.lz},{x:stand.lx,z:stand.lz}]};radio(c.id+' Ground: taxi to parking stand '+stand.id+'.');toast('Taxi manually to '+stand.id+' along the marked deck route.');save(true);return true;
}
function carrierTaxiTarget(c){
 const t=p.carrierTaxi;if(!t||t.carrierId!==c.id||!p.ground)return null;const v=t.path[t.index];
 if(v)return {...carrierPoint(c,v.x,v.z),kind:'taxi',id:'TAXI TO '+t.gate};
 return gateById(t.gate);
}
function tickCarrierTaxi(c){
 const t=p.carrierTaxi;if(!t||t.carrierId!==c.id)return;
 const l=carrierLocal(c,p.x,p.z);while(t.index<t.path.length&&Math.hypot(l.x-t.path[t.index].x,l.z-t.path[t.index].z)<12)t.index++;
 const stand=gateById(t.gate);if(t.index>=t.path.length&&stand&&dist(p,stand)<14&&Math.abs(p.speed)<2.5){p.carrierTaxi=null;p.atcStage='idle';radio(c.id+' Ground: parked at '+stand.id+' — boarding and maintenance available.');toast('Parked at '+stand.id+'. Open aircraft door (B) for loading.');save(true);}
}
function carrierDeckIncident(c,x,z,aircraft='hornet'){
 if(!c||carrierDeckClosed(c))return false;let l=carrierLocal(c,x,z);l.x=clamp(l.x,-93,0);l.z=clamp(l.z,-640,640);const at=carrierPoint(c,l.x,l.z);
 p.incidents.push({id:'DECK-'+Date.now()+'-'+(++crashSerial),kind:'runway',airport:c.id,runwayId:c.runways[0].id,carrierId:c.id,localX:l.x,localZ:l.z,...at,created:p.time,aircraft});
 radio(c.id+' Deck: FLIGHT DECK CLOSED — fire and recovery team requested.');toast(c.name+' runway closed. Use a deck fire engine to recover the disabled aircraft.');save(true);return true;
}
function bayContains(b,x,z,margin=0){
 if(!b)return false;const c=portById(b.airport),l=c?.carrier?carrierLocal(c,x,z):{x:x-b.x,z:z-b.z};
 return Math.abs(l.x-(c?.carrier?b.lx:0))<=b.w/2-margin&&Math.abs(l.z-(c?.carrier?b.lz:0))<=b.d/2-margin;
}

function carrierClearanceRequest(c){
 const s=spec(p.aircraft);
 if(s.road){radio(c.id+' Ground: rescue vehicle cleared for deck response. Remain clear of active aircraft.');toast('Deck ground control acknowledged.');return true;}
 if(!carrierCompatible(s)){toast('This aircraft is too large for the carrier. Divert to a land airport.');return false;}
 if(carrierCrewMode()||p.carrierTransfer)return false;
 const priority=!!p.emergency;if(priority){markMayday(c);if(p.ground){p.carrierRequest=null;p.carrierClearance=null;radio(c.id+' Deck: emergency aircraft secured. Complete checklist and report (J).');toast('MAYDAY acknowledged — complete checklist and repair report with J.');return true;}}
 if(p.carrierAircraftLevel==='hangar'){toast('Raise the aircraft to the flight deck before requesting ATC.');return false;}
 if(p.carrierClearance===c.id&&p.carrierUntil>p.time){toast(c.id+' Deck: clearance already granted.');return true;}
 if(p.ground&&p.doorOpen){toast('Close the aircraft door before requesting launch.');return false;}
 if(p.carrierRequest===c.id&&p.carrierRequestReady>p.time){toast('Maintain the holding pattern until the deck reissues clearance.');return false;}
 const pad=s.heli?carrierLandingPad(c):null,busy=carrierClearanceBusy(c,s);
 clearPlayerClearance();p.carrierTaxi=null;
 if(busy){const fresh=p.carrierRequest!==c.id;p.carrierClearance=null;p.carrierPadId=null;p.carrierRollStart=null;p.carrierRequest=c.id;p.carrierRequestReady=p.time;
  if(fresh||priority)radio(c.id+' Deck: '+(priority?'MAYDAY — priority arrival, clearing traffic. ': '')+(carrierDeckClosed(c)&&!s.heli?'Flight deck closed, hold clear or divert.':'Hold clear; clearance will issue automatically.'));
  toast((priority?'MAYDAY PRIORITY · ':'')+(s.heli?'all helipads occupied':carrierDeckClosed(c)?'deck closed':'flight deck occupied')+' — queued for clearance.');save(true);return false;
 }
 p.carrierRequest=null;p.carrierRequestReady=0;p.carrierClearance=c.id;p.carrierUntil=p.time+(priority?240:135);
 p.carrierPadId=pad?.id||null;p.carrierRollStart=null;
 const dir=Math.abs(wrap(p.hdg-c.heading))<Math.PI/2?1:-1;p.carrierDir=dir;
 radio(c.id+' Deck: '+(priority?'MAYDAY acknowledged — priority landing. ':'')+(p.ground?'departure approved':'landing approved')+(pad?' · '+pad.name:' · flight deck')+'.');
 toast((priority?'MAYDAY PRIORITY · ':'')+(p.ground?s.heli?'Helicopter launch approved.':'Launch approved. Taxi to the end of the flight deck, then accelerate and rotate.':pad?'Cleared to land on '+pad.name+'.':'Deck landing cleared. Align with the moving flight deck.'));save(true);return true;
}
function tickCarriers(dt){
 const deck=carrierForPlayer(),control=carrierCrewMode();
 for(const c of carriers){
  // An aircraft parked on the flight deck is carried rigidly with the hull.
  const local=deck===c?carrierLocal(c,p.x,p.z):null,oldH=c.heading,tow=p.mission?.rescueKind==='runway'&&p.mission.dest===c.id&&Number.isFinite(p.mission.towX)?carrierLocal(c,p.mission.towX,p.mission.towZ):null;
  const manual=control&&deck===c&&p.carrierControl==='bridge',handled=tickShipyard(c,dt,manual);
  if(!handled){
  if(manual){
   if(keys.has('KeyW'))c.order=clamp(c.order+dt*2.5,0,SHIP_MAX);if(keys.has('KeyS'))c.order=clamp(c.order-dt*3,0,SHIP_MAX);if(keys.has('Space'))c.order=0;
   c.helm=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);
  }else{
   c.order=SHIP_CRUISE;
   // A wide, continuous ocean patrol; steer back before reaching the map/island.
   const target={x:c.homeX,z:c.homeZ};const d=dist(c,target);
   if(d>1500){const angle=Math.atan2(target.x-c.x,c.z-target.z);c.helm=clamp(wrap(angle-c.heading)*1.4,-1,1);}
   else c.helm=Math.sin((p.time+c.homeX)*.015)*.45;
  }
  c.speed=lerp(c.speed,Math.min(c.order,shipFuelLimit(c)),1-Math.exp(-dt*.55));const hdg=wrap(c.heading+c.helm*dt*.042*clamp(c.speed/2,.25,1));
  const nx=c.x+Math.sin(hdg)*c.speed*dt,nz=c.z-Math.cos(hdg)*c.speed*dt;
  if(shipSafe(c,nx,nz,hdg)){c.x=nx;c.z=nz;c.heading=hdg;}
  else{if(c.speed>1.5)c.hull=clamp(c.hull-Math.min(5,(c.speed-1.5)*.6),0,100);c.speed=0;c.order=0;const safeTurn=wrap(c.heading+dt*.14);if(shipSafe(c,c.x,c.z,safeTurn))c.heading=safeTurn;else{const alternate=wrap(c.heading-dt*.14);if(shipSafe(c,c.x,c.z,alternate))c.heading=alternate;}if(control&&deck===c&&p.carrierControl==='bridge'&&dt>0&&Math.floor(p.time)!==Math.floor(p.time-dt))toast('Shallow water / navigation limit — turn away.');}
  }
  if(c.speed>.1&&c.dock?.phase!=='docked')c.fuel=clamp(c.fuel-dt*(.014+.026*c.speed/SHIP_MAX),0,100);
  syncCarrier(c);for(const i of p.incidents)if(i.carrierId===c.id)Object.assign(i,carrierPoint(c,i.localX,i.localZ));if(tow){const v=carrierPoint(c,tow.x,tow.z);p.mission.towX=v.x;p.mission.towZ=v.z;}tickCarrierElevators(c,dt);if(c.wake)c.wake.visible=c.speed>.7;
  if(local){Object.assign(p,carrierPoint(c,local.x,local.z));p.hdg=wrap(p.hdg+wrap(c.heading-oldH));p.y=carrierSurface();tickAircraftTransfer(c,dt);tickCarrierTaxi(c);}
 }
 const reserved=carrierLandingDeck();if(reserved&&!spec(p.aircraft).heli&&carrierDeckClosed(reserved)){p.carrierClearance=null;p.carrierRequest=reserved.id;p.carrierRequestReady=p.time;p.carrierRollStart=null;radio(reserved.id+' Deck: landing clearance withdrawn — deck closed. Go around or divert.');toast('DECK CLOSED — go around or divert.');save(true);}
 if(p.carrierClearance&&p.carrierUntil&&p.time>=p.carrierUntil){p.carrierClearance=null;p.carrierPadId=null;p.carrierRollStart=null;}
 if(p.carrierRequest&&!control){const c=portById(p.carrierRequest);if(!c||dist(p,c)>4500||p.crashed)cancelCarrierRequest(false);else if(p.time>=(p.carrierRequestReady||0)&&!carrierClearanceBusy(c))carrierClearanceRequest(c);}
 if(control&&deck&&p.carrierControl==='walk'){
  const w=p.deckWalk,turn=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),move=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
  w.hdg=wrap(w.hdg+turn*dt*1.9);const nx=clamp(w.x+Math.sin(w.hdg)*move*dt*7,-deck.width/2+3,deck.width/2-3),nz=clamp(w.z-Math.cos(w.hdg)*move*dt*7,-deck.length/2+3,deck.length/2-3);
  if(carrierWalkAllowed(deck,w,nx,nz)){w.x=nx;w.z=nz;}
 }
}
function exitCarrierAircraft(){
 const c=carrierForPlayer();if(!c||p.crashed||Math.abs(p.speed)>1.5||carrierCrewMode()||p.carrierTransfer){toast('Stop your aircraft on the carrier before exiting.');return false;}
 p.throttle=0;p.speed=0;p.autopilot=null;p.carrierClearance=null;p.carrierRequest=null;clearPlayerClearance();const pos=carrierLocal(c,p.x,p.z);
 p.carrierControl='walk';p.deckWalk={x:clamp(pos.x+7,-c.width/2+3,c.width/2-3),z:pos.z,hdg:wrap(p.hdg-c.heading),level:p.carrierAircraftLevel==='hangar'?'hangar':'deck'};p.doorOpen=true;save(true);toast('On deck — W/S to walk, A/D to turn. E near aircraft/bridge, or use deck controls.');return true;
}
function boardCarrierAircraft(){
 if(!carrierCrewMode()||!carrierForPlayer()||p.carrierTransfer)return false;p.carrierControl=null;p.deckWalk=null;p.doorOpen=false;p.speed=0;p.throttle=0;deckAvatar.visible=false;save(true);toast('Back in your parked aircraft.');return true;
}
function takeCarrierHelm(){
 const c=carrierForPlayer();if(!c||p.crashed||Math.abs(p.speed)>1.5)return false;if(!carrierCrewMode()&&!exitCarrierAircraft())return false;
 p.carrierControl='bridge';p.deckWalk={x:87,z:0,hdg:0,level:'deck'};if(c.dock?.auto){c.dock.auto=false;c.dock.service=null;}c.order=c.speed;save(true);toast('Bridge control — W/S engine order, A/D or arrows steer, Space stops.');return true;
}
function leaveCarrierHelm(){if(p.carrierControl!=='bridge')return false;p.carrierControl='walk';p.deckWalk={x:87,z:0,hdg:0,level:'deck'};save(true);toast('On deck beside the bridge.');return true;}
function carrierInteract(){const c=carrierForPlayer();if(!c||!carrierCrewMode())return false;if(p.carrierControl==='bridge'){leaveCarrierHelm();return true;}const w=p.deckWalk,l=carrierLocal(c,p.x,p.z),st=nearestCarrierStair(c,w),same=walkLevel()===(p.carrierAircraftLevel==='hangar'?'hangar':'deck');
 if(Math.hypot(w.x-st.x,w.z-(st.z+12))<20)toggleCarrierInterior();else if(same&&Math.hypot(w.x-l.x,w.z-l.z)<15&&!p.carrierTransfer)boardCarrierAircraft();else if(walkLevel()==='deck'&&Math.hypot(w.x-87,w.z)<18)takeCarrierHelm();else {const e=c.elevators.find(e=>Math.hypot(w.x-e.x,w.z-e.z)<50);if(e)transferAircraft(p.carrierAircraftLevel==='hangar'?'deck':'hangar');else toast('E at the stairs, your aircraft, bridge or an aircraft elevator.');}return true;}
function drawCarrierCrew(dt){
 const c=carrierForPlayer();deckAvatar.visible=!!(c&&p.carrierControl==='walk');if(!c||!carrierCrewMode())return false;
 let pos,offset,target;
 if(p.carrierControl==='bridge'){const v=carrierPoint(c,103,-15);pos=new T.Vector3(v.x,DECK_Y+18,v.z);const forward=new T.Vector3(Math.sin(c.heading),0,-Math.cos(c.heading));offset=cameraMode===1?pos.clone().addScaledVector(forward,24):pos.clone().addScaledVector(forward,-c.length*.52).add(new T.Vector3(0,210,0));target=pos.clone().addScaledVector(forward,170);}
 else{const w=p.deckWalk,v=carrierPoint(c,w.x,w.z),hdg=c.heading+w.hdg,low=walkLevel()==='hangar',floor=low?HANGAR_Y:DECK_Y;deckAvatar.position.set(v.x,floor,v.z);deckAvatar.rotation.y=-hdg;pos=new T.Vector3(v.x,floor+1.65,v.z);const forward=new T.Vector3(Math.sin(hdg),0,-Math.cos(hdg));const back=low?3.5:9,camX=w.x-Math.sin(w.hdg)*back,camZ=w.z+Math.cos(w.hdg)*back,first=cameraMode===1||low&&!carrierWalkAllowed(c,w,camX,camZ);offset=pos.clone().addScaledVector(forward,first?.4:-back).add(new T.Vector3(0,first?.15:low?2:5,0));target=pos.clone().addScaledVector(forward,low?12:18);if(first)deckAvatar.visible=false;}
 if(cameraMode===1||p.carrierControl==='walk'&&walkLevel()==='hangar')camera.position.copy(offset);else camera.position.lerp(offset,1-Math.exp(-dt*6));camera.up.set(0,1,0);camera.lookAt(target);return true;
}
function carrierNavigation(){
 const c=carrierLandingDeck()||carrierForPlayer()||portById(p.carrierRequest);if(!c||!c.carrier||carrierCrewMode())return null;const taxi=carrierTaxiTarget(c);if(taxi)return taxi;if(p.carrierRequest===c.id&&!p.ground)return {...carrierPoint(c,-850,1500),kind:'carrier',id:c.id+' HOLD CLEAR',altitude:250};
 if(p.ground&&p.carrierClearance===c.id&&!spec(p.aircraft).heli){const r=c.runways[0],dir=p.carrierDir||1;if(p.carrierRollStart)return null;return {...runwayPoint(r,0,dir*r.length*.445),kind:'threshold',id:c.id+' LAUNCH END'};}
 if(!p.ground&&p.carrierClearance===c.id){if(spec(p.aircraft).heli)return {...carrierPad(c,p.carrierPadId),kind:'carrier',altitude:DECK_Y};return {...c.runways[0],kind:'carrier',altitude:DECK_Y};}return null;
}
function positionOnCarrier(c,site,dir=1){
 if(carrierForPlayer()!==c||Math.abs(p.speed)>2.5||carrierCrewMode()||p.carrierTransfer||p.carrierAircraftLevel==='hangar')return false;
 const s=spec(p.aircraft);if(s.heli){const pad=carrierPad(c,site);if(carrierPadBusy(c,pad)){toast('Helipad occupied.');return false;}Object.assign(p,{x:pad.x,z:pad.z,hdg:c.heading});}
 else{if(carrierDeckClosed(c)||carrierRunwayBusy(c)){toast('Flight deck occupied or closed.');return false;}if(!carrierCompatible(s))return false;Object.assign(p,runwayPoint(c.runways[0],0,dir*c.runways[0].length*.445),{hdg:wrap(c.heading+(dir===-1?Math.PI:0))});}
 Object.assign(p,{y:carrierSurface(),speed:0,throttle:0,pitch:0,bank:0,vy:0,doorOpen:false,carrierClearance:null,carrierRequest:null,carrierRollStart:null,carrierTaxi:null,atcStage:'idle'});clearPlayerClearance();save(true);closeModal();toast('Positioned on '+(s.heli?'helipad':'launch deck')+'. Request clearance (R).');return true;
}
function updateCarrierUI(){
 const c=carrierForPlayer()||carrierLandingDeck()||portById(p.carrierRequest)||((!p.ground&&carrierCompatible(spec(p.aircraft)))?carriers.find(a=>dist(p,a)<3200):null),box=$('carrierPanel');box.hidden=!c||p.crashed;if(!c||p.crashed)return;
 const on=carrierForPlayer()===c,walk=p.carrierControl==='walk',bridge=p.carrierControl==='bridge',busy=carrierRunwayBusy(c),priority=carrierPriority(c),closed=carrierDeckClosed(c);updateShipyardUI(c,on,bridge);
 $('carrierName').textContent=c.name+' · '+c.id;$('carrierStatus').textContent=Math.round(c.speed*1.94384)+' kt · '+c.runways[0].length+' m runway · '+c.helipads.filter(a=>!carrierPadBusy(c,a)).length+'/4 pads clear';
 $('carrierClearanceStatus').textContent=p.carrierRequest===c.id?(priority?'MAYDAY PRIORITY · ':'QUEUED · ')+(closed&&!spec(p.aircraft).heli?'DECK CLOSED — DIVERT OR HOLD':'CLEARING TRAFFIC'):p.carrierClearance===c.id?(priority?'MAYDAY PRIORITY · CLEARED ':'CLEARED · ')+(spec(p.aircraft).heli?carrierPad(c,p.carrierPadId).name:'DECK'):closed?'DECK CLOSED · FIRE / RECOVERY':busy?'DECK BUSY · AI OPERATIONS':'DECK AVAILABLE';
 $('carrierExit').hidden=!on||walk||bridge;$('carrierExit').disabled=Math.abs(p.speed)>1.5||!!p.carrierTransfer;$('carrierHelm').hidden=!on||bridge;$('carrierHelm').disabled=Math.abs(p.speed)>1.5;$('carrierBoard').hidden=!on||!carrierCrewMode();$('carrierBoard').disabled=!!p.carrierTransfer;$('carrierLeaveHelm').hidden=!bridge;$('carrierServices').hidden=!on||carrierCrewMode();$('carrierServices').disabled=Math.abs(p.speed)>2.5||!!p.carrierTransfer||p.carrierAircraftLevel==='hangar';
 $('carrierInterior').hidden=!on||bridge;$('carrierInterior').textContent=walk&&walkLevel()==='hangar'?'Return to flight deck':'Enter carrier interior';$('carrierInterior').disabled=!walk&&!!p.carrierTransfer;
 $('carrierTransfer').hidden=!on||bridge||spec(p.aircraft).road;$('carrierTransfer').disabled=!!p.carrierTransfer||Math.abs(p.speed)>1.5;$('carrierTransfer').textContent=p.carrierAircraftLevel==='hangar'?'Raise aircraft to deck':'Lower aircraft to hangar';
 $('carrierLiftStatus').hidden=!on;const trans=p.carrierTransfer,e=trans&&carrierElevator(c,trans.liftId);$('carrierLiftStatus').textContent=trans?(e?.name||'LIFT')+' · '+(trans.stage==='lift'?'MOVING '+Math.round((e.y-HANGAR_Y)/(DECK_Y-HANGAR_Y)*100)+'%':trans.stage==='call'?'CALLING PLATFORM':trans.stage==='wait'?'WAITING FOR DECK':'TOWING AIRCRAFT'):'Aircraft '+(p.carrierAircraftLevel==='hangar'?'in hangar':'on flight deck')+' · '+c.elevators.filter(v=>!v.owner).length+'/2 lifts available';
 $('carrierLights').hidden=!on;$('carrierLights').textContent='Ship lights · '+c.lights.toUpperCase();$('carrierSearch').hidden=!on;$('carrierSearch').textContent='Searchlights · '+c.searchlightsOn.toUpperCase();
 $('carrierMayday').hidden=on||p.crashed||spec(p.aircraft).road||!carrierCompatible(spec(p.aircraft));$('carrierMayday').textContent=priority?'MAYDAY acknowledged':'Declare MAYDAY (N)';$('carrierMayday').classList.toggle('engaged',priority);$('carrierPark').hidden=!on||!playerFixed()||carrierCrewMode()||p.carrierAircraftLevel==='hangar'||!!p.carrierTransfer;$('carrierPark').disabled=Math.abs(p.speed)>2.5;
 $('carrierArea').hidden=!on;$('carrierArea').textContent=bridge?'BRIDGE':walk?carrierArea(c):p.carrierAircraftLevel==='hangar'?'HANGAR · AIRCRAFT':'FLIGHT DECK';
 if(on||p.carrierClearance===c.id||p.carrierRequest===c.id){$('cancelRunwayQueue').hidden=!p.carrierRequest;$('goAround').hidden=on||!p.carrierClearance;$('atcPad').hidden=!spec(p.aircraft).heli;if(spec(p.aircraft).heli)$('atcPad').textContent=p.carrierPadId?'Helipad '+carrierPad(c,p.carrierPadId).name+' · CLEARED':c.helipads.filter(a=>!carrierPadBusy(c,a)).length+'/4 helipads clear';$('radioButton').textContent=p.carrierRequest===c.id?'Deck queued · wait for clearance':'Request deck clearance (R)';$('atcOps').hidden=false;$('atcOps').textContent=p.carrierRequest===c.id?'HOLD CLEAR · AI DECK OPERATIONS · AUTO CLEARANCE':p.carrierClearance===c.id?'DECK CLEARED · '+(on?'DEPARTURE':'LANDING'):'DECK CONTROL · R TO REQUEST';$('clearance').textContent=p.carrierClearance===c.id?'DECK CLEARED':p.carrierRequest===c.id?(priority?'MAYDAY PRIORITY':'DECK QUEUED'):closed?'DECK CLOSED':busy?'DECK OCCUPIED':'DECK AVAILABLE';$('clearance').classList.toggle('hold',p.carrierRequest===c.id||busy||closed);}
 $('carrierControlHelp').textContent=bridge?'W/S engine order · A/D steer · Space stop · E leave bridge':walk?'W/S walk · A/D turn · E at stairs, aircraft or lifts':'R request deck clearance / parking · N Mayday · Z exit aircraft';
 if(bridge){$('planeName').textContent=c.name;$('role').textContent='Carrier bridge · helm control';$('throttle').textContent=Math.round(c.order/SHIP_MAX*100)+'%';$('throttleBar').style.width=(c.order/SHIP_MAX*100)+'%';$('speedLabel').textContent='SHIP SPEED';$('speed').textContent=Math.round(c.speed*1.94384);$('speedUnit').textContent=' KTS';$('heading').textContent=String((Math.round(c.heading/rad+360)%360)||360)+'°';$('flightGuide').textContent='HELM '+(c.helm<0?'PORT':c.helm>0?'STARBOARD':'MIDSHIPS')+' · '+Math.round(c.order*1.94384)+' KT ORDER';$('flightStatus').textContent=c.dock?.phase==='docked'?'MOORED':c.dock&&c.dock.phase!=='reserved'?'TUG ASSIST':'UNDER WAY';}
 else if(walk){$('planeName').textContent='Deck crew';$('role').textContent=carrierArea(c)+' · '+c.name;$('flightGuide').textContent='ON FOOT · W/S walk · A/D turn · E interact';$('flightStatus').textContent=walkLevel()==='hangar'?'INSIDE SHIP':'ON DECK';}else if(p.carrierTransfer||p.carrierAircraftLevel==='hangar'){$('flightGuide').textContent=p.carrierTransfer?'AIRCRAFT TRANSFER · '+$('carrierLiftStatus').textContent:'HANGAR · Raise aircraft to deck to fly';$('flightStatus').textContent=p.carrierTransfer?'AIRCRAFT TOW':'HANGAR';}
}

function updateFlight(dt){tickCarriers(dt);if(carrierCrewMode()||p.carrierTransfer||p.ground&&p.carrierAircraftLevel==='hangar'){p.speed=0;p.throttle=0;return;}p.prevAir={x:p.x,y:p.y,z:p.z};if(p.crashed){updatePlayerCrash(dt);return;}if(p.atc&&p.clearanceUntil<=p.time){clearPlayerClearance();if(p.atcStage==='departure'){p.atcStage='taxi';p.takeoffRoll=null;}else if(p.atcStage==='landing')p.atcStage='airborne';}advanceTaxiRoute();updateHoldingNavigation();let s=spec(p.aircraft),groundY=carrierSurface(s);if(s.fixedGear)p.gear=true;
 if(p.autopilot){
  const fuel=fuelHoldEnabled(),override=fuel?['KeyW','KeyS','ArrowUp','ArrowDown','Space']:manualFlightKeys;
  if(override.some(key=>keys.has(key)))stopAutopilot(fuel?'Refuelling hold OFF — manual override.':'Autopilot OFF — pilot input.');
  else if(p.ground||s.road||p.emergency||p.autopilot.aircraft!==p.aircraft||p.fuel<=1||agl()<15||(!s.heli&&p.speed<runwaySpd(s)*1.06)||(fuel&&(p.atc||p.runwayRequest||p.carrierClearance)))stopAutopilot(fuel?'Refuelling hold OFF — resume manual flight.':'Autopilot OFF — resume manual flight.');
 }
 const ap=p.autopilot,fuelHold=ap?.mode==='refuel';let holdSpeedBrake=0;
 if(ap){
  // Cruise only: never change the captured heading or altitude, follow a route, or land.
  // Normal thrust, fuel burn, lift and collision rules still apply.
  if(s.heli){
   const desiredV=clamp((ap.altitude-p.y)*.55,-4,4);
   p.throttle=clamp(desiredV>0?.54+desiredV/27:desiredV<0?.46+desiredV/21:.5,0,1);
  }else{
   const drag=flightDrag(s,p.speed)+overspeedDrag(s,p.speed);
   const requested=drag+Math.sin(p.pitch)*2.2+(ap.speed-p.speed)*(fuelHold?.88:.6);
   p.throttle=clamp(requested/s.acc,0,1);
   // Only the explicitly enabled refuelling hold may use the speed brake automatically.
   if(fuelHold&&requested<0)holdSpeedBrake=clamp(-requested,0,Math.min(s.fastJet?19:s.jet?13:8,Math.max(0,p.speed-runwaySpd(s)*1.10)*.20));
  }
 }

 if(keys.has('KeyW'))p.throttle=clamp(p.throttle+dt*.30,0,1);if(keys.has('KeyS'))p.throttle=clamp(p.throttle-dt*.34,0,1);
 if(p.doorOpen&&p.ground)p.throttle=0;if(p.fuel<=0)p.throttle=0;else p.fuel=Math.max(0,p.fuel-dt*(s.fuel*p.throttle+(p.emergency?.kind==='fuel'&&!p.emergency.mitigated ? .20 : 0)));
 const pitchInput=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0),turn=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*emergencyControls(),rudder=((keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0))*emergencyControls(),brake=keys.has('Space');
 if(s.road){
   const desired=brake?0:p.throttle*(p.mission?.phase==='towdrive'?Math.min(s.max,12.5):s.max);p.speed=lerp(p.speed,desired,1-Math.exp(-dt*(brake?3.6:0.46)));if(p.speed<.07)p.speed=0;p.hdg=wrap(p.hdg+dt*(turn+rudder)*clamp(p.speed/5,0,1)*1.25);p.pitch=0;p.bank=lerp(p.bank,0,dt*3);p.y=groundY;p.ground=true;p.vy=0;
 }else if(s.heli){
   p.pitch=lerp(p.pitch,ap?clamp(-ap.speed/230,-.27,0):pitchInput*.27,1-Math.exp(-dt*3.0));p.bank=lerp(p.bank,-turn*.44,dt*3);p.hdg=ap?ap.heading:wrap(p.hdg+dt*(turn*.65+rudder*.9));let wantSpeed=clamp(-p.pitch*230,-18,s.max);p.speed=lerp(p.speed,wantSpeed,1-Math.exp(-dt*1.1));
   const power=emergencyPower(),lift=p.throttle>.54?(p.throttle-.54)*27*power:p.throttle<.46?(p.throttle-.46)*21:0;
   p.vy=lerp(p.vy,lift,1-Math.exp(-dt*2.1));if(brake){p.speed=lerp(p.speed,0,dt*2.7);p.vy=lerp(p.vy,-2.5,dt*2.4);}
   if(p.ground){p.speed=0;if(p.throttle>.58&&!brake){p.ground=false;p.carrierClearance=null;p.carrierRequest=null;p.vy=1.2;toast('Helicopter airborne — 46–54% power holds altitude.');}else p.vy=0;}
 }else{
   const stall=runwaySpd(s),vr=rotationSpeed(s),deck=carrierAt(p.x,p.z),runway=airportOfRunway(p.x,p.z)||deck;
   let drag=flightDrag(s,p.speed);
   let roll=p.ground?(runway?.40:1.1):0,overspeed=overspeedDrag(s,p.speed);
   // Optional pilot-controlled speed brake for the compact game world, never automatic flight assistance.
   const brakeForce=brake?(p.ground?(s.supersonic?27:10):s.supersonic||s.fastJet?Math.min(s.supersonic?24:19,Math.max(0,p.speed-stall*1.10)*.23):Math.min(s.jet?13:7,Math.max(0,p.speed-stall*1.10)*.20)):0;
   let accel=s.acc*p.throttle*emergencyPower()-drag-roll-overspeed-brakeForce-holdSpeedBrake;
   const takeoff=p.ground?(deck?carrierLaunchState(deck,s):takeoffState(runway,s)):null;
   if(p.ground&&takeoff&&accel>0){
    const target=vr*1.75,rollAccel=target*target/(2*takeoff.need)*1.10+.10;
    accel=Math.min(accel,rollAccel);
   }
   // Taxi at low throttle. Open doors interlock thrust; no automatic steering or signal braking.
   if(!p.ground)accel-=Math.sin(p.pitch)*2.2;
   p.speed=clamp(p.speed+accel*dt,0,s.max*(s.supersonic||s.fastJet?1:1.08));if(p.ground&&p.speed<.08&&accel<=0)p.speed=0;
   if(p.ground){
     p.bank=lerp(p.bank,0,dt*5);let steer=clamp(p.speed/8,0,1)*lerp(1.1,.38,clamp(p.speed/vr,0,1));
     p.hdg=wrap(p.hdg+dt*(turn+rudder)*steer*s.turn);
     const ready=!!takeoff?.ready&&p.speed>=vr*.92;if(ready&&!p.rotationReady){p.rotationReady=true;toast('ROTATE — hold ↓ gently to lift the nose.');}if(!ready)p.rotationReady=false;
     let targetPitch=takeoff?.ready&&p.speed>vr*.78&&pitchInput>0?.19:0;
     p.pitch=lerp(p.pitch,targetPitch,1-Math.exp(-dt*2.3));
     if(takeoff?.ready&&p.speed>=vr&&p.pitch>.085){
      p.ground=false;p.carrierClearance=null;p.carrierRequest=null;p.carrierRollStart=null;p.vy=.8;p.landingRating='';p.landedRunway=null;p.takeoffRoll=null;p.taxiPath=[];p.atcStage='airborne';clearPlayerClearance();
      radio((deck?deck.id:nearestAirport().id)+' Tower: airborne, departure complete. Contact destination tower when ready.');
      toast(s.supersonic?'Positive climb — G raises gear; F raises nose / cruise configuration.':'Positive climb — retract gear with G and flaps with F when safe.');
     }
   }else{
     // Inertia, pitch, coordinated turns and a progressive stall. No automatic landing or braking.
     if(ap){
      const desiredV=fuelHold?clamp((ap.altitude-p.y)*.36,-10,10):clamp((ap.altitude-p.y)*.55,-5,5);
      // Damp vertical motion and offset the game's bank-induced sink in fuel mode.
      const liftRatio=p.speed/Math.max(1,stall),comp=fuelHold?Math.max(0,1-liftRatio)*15+Math.abs(p.bank)*Math.max(0,1.3-liftRatio)*6:0;
      const command=fuelHold?clamp(desiredV+(desiredV-p.vy)*.55,-12,12)+comp:desiredV;
      const pitchTarget=Math.asin(clamp(command/Math.max(1,p.speed*.48),fuelHold?-.26:-.20,fuelHold?.26:.20));
      p.pitch=lerp(p.pitch,pitchTarget,1-Math.exp(-dt*2.8));
     }else{
      p.pitch=clamp(p.pitch+pitchInput*dt*.34*s.turn,-.42,.37);
      if(!pitchInput)p.pitch=lerp(p.pitch,0,dt*.23);
     }
     p.bank=lerp(p.bank,-turn*.62,1-Math.exp(-dt*2.0));
     p.hdg=ap&&!fuelHold?ap.heading:wrap(p.hdg+dt*(-p.bank*.69+rudder*.29)*s.turn);
     const liftRatio=p.speed/Math.max(1,stall),stallSink=Math.max(0,1-liftRatio)*15,
       bankSink=Math.abs(p.bank)*Math.max(0,1.3-liftRatio)*6;
     let targetV=p.speed*Math.sin(p.pitch)*.48-stallSink-bankSink;
     if(liftRatio<.72)targetV=Math.min(targetV,-5.8);
     // Ground effect reduces sink only in a manually flown, gear-down near-runway flare.
     if(p.gear&&agl()<9&&agl()>0&&targetV<0&&p.pitch>-.07&&liftRatio>=.85)targetV*=lerp(.60,1,agl()/9);
     p.vy=lerp(p.vy,targetV,1-Math.exp(-dt*1.35));
   }
 }
 if(!p.ground){p.y+=p.vy*dt;if(p.y<=groundY){
   const deck=carrierAt(p.x,p.z),runway=airportOfRunway(p.x,p.z),sink=Math.max(0,-p.vy),absSpeed=Math.abs(p.speed),headingError=runway?runwayHeadingError(runway,p.hdg)/rad:0;
   const light=s.shortField||['skylark','patrol','lifeline'].includes(s.id),stall=runwaySpd(s),maxTouch=stall*1.95;
   const deckOccupied=deck&&traffic.some(q=>q.carrierId===deck.id&&!['wrecked','crashing'].includes(q.phase)&&q.y>DECK_Y-1&&q.y<DECK_Y+12&&dist(q,p)<(s.scale+q.sp.scale)*4);
   const soft=deck?!deckOccupied&&((s.heli&&sink<9&&absSpeed<18)||(!s.heli&&!carrierDeckClosed(deck)&&carrierCompatible(s)&&p.gear&&p.carrierClearance===deck.id&&runwayContains(deck.runways[0],p.x,p.z,5,10)&&sink<9&&absSpeed<maxTouch&&Math.abs(p.bank)<.46&&runwayHeadingError(deck,p.hdg)<.60)):s.heli?sink<9&&absSpeed<18:p.gear&&sink<9.0&&absSpeed<maxTouch&&Math.abs(p.bank)<.46&&Math.abs(p.pitch)<.31&&(runway?headingError<48:light&&absSpeed<stall*1.33);
   if(!soft){p.y=groundY;crash(!p.gear&&!s.heli?'Landing gear was retracted':!runway&&!s.heli&&!light?'Runway required':'Hard landing — reduce descent rate and align with runway');return;}
   p.landingRating=s.heli?(sink<2?'SMOOTH HOVER LANDING':'SAFE LANDING'):sink<2.4&&headingError<15&&absSpeed<stall*1.5?'EXCELLENT LANDING':sink<5.2&&absSpeed<stall*1.7?'GOOD LANDING':'FIRM LANDING';
   p.autopilot=null;p.ground=true;p.y=groundY;p.vy=0;p.pitch=0;p.bank=0;p.rotationReady=false;
   if(!s.heli&&runway){const dir=Math.abs(wrap(p.hdg-runway.heading))<Math.PI/2?1:-1,cleared=p.atc&&p.clearanceRunway===runway.id&&p.clearanceDirection===dir&&p.atcStage==='landing'&&p.clearanceUntil>=p.time;
    p.landedRunway=runway.id;p.landedDirection=dir;p.atcStage='arrived';p.taxiPath=[];p.takeoffRoll=null;
    if(!cleared){p.cash=Math.max(0,p.cash-100);radio(runway.airport+' Tower: landing without clearance. $100 game penalty. Clear runway and request gate (R).');}
    else radio(runway.airport+' Tower: landing acknowledged. Brake, exit runway, then request a gate (R).');
    clearPlayerClearance();
   }
   if(deck){p.speed=0;p.throttle=0;p.carrierClearance=null;p.carrierRequest=null;p.carrierRollStart=null;p.carrierTaxi=null;p.atcStage='arrived';clearPlayerClearance();radio(deck.id+' Deck: aircraft secured on deck.');}if(s.heli){p.speed=0;p.throttle=Math.min(p.throttle,.5);} 
   if(p.landingRating==='FIRM LANDING')p.cash=Math.max(0,p.cash-25);
   toast(p.landingRating+(s.heli?' — lower power or hold Space.':' — hold Space for wheel braking.'));
 }}
 else p.y=groundY;
 let movement=p.speed*(s.heli||s.road?1:Math.cos(p.pitch));p.x+=Math.sin(p.hdg)*movement*dt;p.z-=Math.cos(p.hdg)*movement*dt;
 if(Math.abs(p.x)>11000||Math.abs(p.z)>11000){p.x=clamp(p.x,-10995,10995);p.z=clamp(p.z,-10995,10995);if(p.autopilot)stopAutopilot('Autopilot OFF — map boundary. Turn back manually.');else toast('Map boundary — turn back toward the airports.');}
 if(p.y<80&&Math.abs(p.speed)>4){const obstacle=buildingBoxes.find(b=>Math.abs(p.x-b.x)<b.w/2+2&&Math.abs(p.z-b.z)<b.d/2+2&&p.y<b.h+2);if(obstacle){crash('Collision with a building');return;}}
 if(p.ground&&isOcean(p.x,p.z)||isOcean(p.x,p.z)&&p.y<groundHeight(s)+1){crash('Water landing');return;}
 if(p.ground&&carrierAt(p.x,p.z)){const c=carrierAt(p.x,p.z),l=carrierLocal(c,p.x,p.z);if(c.elevators.some(e=>elevatorContains(e,l.x,l.z,1.5)&&e.y<DECK_Y-.08)){p.x=p.prevAir.x;p.z=p.prevAir.z;p.speed=0;p.throttle=0;toast('Elevator opening protected — wait for the platform to return.');return;}if(l.x>91&&Math.abs(l.z)<50){crash('Collision with carrier bridge');return;}if(Math.abs(p.speed)>3&&traffic.some(q=>q.carrierId===c.id&&!['wrecked','crashing'].includes(q.phase)&&q.y>DECK_Y-1&&q.y<DECK_Y+10&&dist(q,p)<(q.sp.scale+s.scale)*4)){crash('Collision with aircraft on carrier deck');return;}}
 if(p.ground&&!s.road&&p.speed>12&&traffic.some(q=>!q.sp.road&&q.y<groundHeight(q.sp)+6&&q.phase!=='wrecked'&&q.phase!=='crashing'&&dist(q,p)<(s.scale+q.sp.scale)*4)){crash('Ground collision with aircraft');return;}
 if(p.ground&&!s.road&&!s.heli&&p.speed>16&&p.incidents.some(i=>i.kind==='runway'&&Math.hypot(p.x-i.x,p.z-i.z)<12)){crash('Collision with disabled runway aircraft');return;}
}
function drawPlayer(dt){let s=spec(p.aircraft);activeMesh.position.set(p.x,p.y,p.z);activeMesh.rotation.set(p.pitch,-p.hdg,p.bank,'YXZ');activeMesh.userData.wheels.visible=p.gear||s.heli||s.road||s.fixedGear;animateRotors(activeMesh,dt,p.throttle);updateConcordeVisual(activeMesh,dt,p.ground||p.flaps,p.crashed?0:p.throttle);if(activeMesh.userData.beaconLight){let lit=(sirenOn||p.mission?.kind==='rescue')&&Math.sin(clock*12)>.1;activeMesh.userData.beaconLight.material.emissiveIntensity=lit?3.2:.12;}if(sirenOn&&s.road&&sirenCtx&&sirenOsc)sirenOsc.frequency.setTargetAtTime(620+Math.sin(clock*4.2)*230,sirenCtx.currentTime,.04);activeMesh.visible=cameraMode!==1||p.crashed||carrierCrewMode()||!!p.carrierTransfer;if(drawCarrierCrew(dt))return;
 if(p.ground&&carrierForPlayer()&&(p.carrierAircraftLevel==='hangar'||p.carrierTransfer)){
  const c=carrierForPlayer(),l=carrierLocal(c,p.x,p.z),e=p.carrierTransfer&&carrierElevator(c,p.carrierTransfer.liftId),inLift=p.carrierTransfer?.stage==='lift';
  const v=inLift?carrierPoint(c,e.x-14,e.z+21):carrierPoint(c,clamp(l.x-13,-105,105),clamp(l.z+24,-720,720));camera.position.set(v.x,inLift?p.y+3:p.carrierAircraftLevel==='deck'?p.y+8:Math.min(p.y+6,DECK_Y-2),v.z);camera.up.set(0,1,0);camera.lookAt(new T.Vector3(p.x,p.y+1,p.z));return;
 }
 const forward=new T.Vector3(Math.sin(p.hdg),0,-Math.cos(p.hdg)),pos=new T.Vector3(p.x,p.y,p.z);let offset,target;
 if(cameraMode===0){offset=pos.clone().addScaledVector(forward,-(25+s.scale*13)).add(new T.Vector3(0,11+s.scale*5,0));target=pos.clone().addScaledVector(forward,13).add(new T.Vector3(0,3.2,0));}
 else if(cameraMode===1){offset=pos.clone().addScaledVector(forward,2.15*s.scale).add(new T.Vector3(0,1.25*s.scale,0));target=offset.clone().addScaledVector(forward,150).add(new T.Vector3(0,Math.tan(p.pitch)*150,0));}
 else{offset=pos.clone().add(new T.Vector3(0,170+Math.min(p.y*.12,150),90));target=pos.clone();}
 if(cameraMode===1){camera.position.copy(offset);camera.up.set(Math.sin(p.bank)*.65,Math.cos(p.bank),0);}else{camera.position.lerp(offset,1-Math.exp(-dt*5));camera.up.set(0,1,0);}camera.lookAt(target);
}
// The incident and towing bay remain fixed; air rescue handovers and refills do not.
function flexibleRescuePhase(m){return m?.kind==='rescue'&&['deliver','return','handover','refill'].includes(m.phase);}
function rescueAirportEligible(a,m){return !!a&&!(m.rescueKind==='transfer'&&m.phase==='deliver'&&a.id===m.pickupAirport&&!m.departedPickup);}
function rescueReturnAirport(m){
 const landed=airportOnGround(),s=spec(p.aircraft);
 if(rescueAirportEligible(landed,m))return landed;
 const available=playerAirports(s).filter(a=>rescueAirportEligible(a,m));
 const open=available.filter(a=>s.heli||s.road||a.runways.some(r=>!runwayIncident(r)));
 return (open.length?open:available).slice().sort((a,b)=>dist(p,a)-dist(p,b))[0];
}
// Fictional base assignments: training, observation, rescue logistics and transport.
const militaryContracts={
 intercept:{title:'Hostile aircraft interception',reward:4700,need:'Fighter jet',hint:'Locate the moving hostile aircraft, verify its game radio code (hold E), and escort it out of the sector.'},
 drone:{title:'Drone interception & target range',reward:5400,need:'Fighter jet',hint:'Intercept fictional hostile unmanned targets. Verify the target code with E, then use Q to fire an arcade pulse; V releases flares during warnings.'},
 escort:{title:'International military escort',reward:3900,need:'Fighter jet',hint:'Rendezvous with a moving friendly transport, keep formation and escort it toward Oceanic International.'},
 refuel:{title:'Air-to-air refuelling qualification',reward:2800,need:'Military fixed-wing receiver',hint:'Depart Falcon, call tanker (U), fly steadily, arm the connection (T) while it joins you and receive at least 25% fuel.'},
 tanker:{title:'Aerial tanker support',reward:3800,need:'KC-46 Pegasus',hint:'An AI receiver joins your aircraft. Maintain steady flight, arm the connection with T and transfer fuel.'},
 naval:{title:'Naval aviation deck qualification',reward:3600,need:'Fighter or military helicopter',hint:'Fly to an offshore carrier, request deck clearance (R) within 3.2 km, land and stop, then report with E.'},
 training:{title:'Flight training circuit',reward:1600,need:'T-6 or fighter jet',hint:'Fly through four altitude-marked navigation rings, then return to Falcon.'},
 patrol:{title:'Airspace patrol',reward:2200,need:'Military aircraft',hint:'Visit three patrol sectors. Press E at each sector to submit a report.'},
 survey:{title:'Airborne radar survey',reward:3400,need:'E-3 Sentry',hint:'Fly through three observation zones and hold E to finish each radar scan.'},
 airlift:{title:'Military relief airlift',reward:0,need:'Military transport aircraft',hint:'Load humanitarian supplies at Falcon and deliver them to another airport.'}
};
function canMilitary(s,type){
 if(['intercept','drone','escort'].includes(type))return !!s.fighter;
 if(type==='refuel')return receiverCompatible(s);if(type==='tanker')return !!s.refuelTanker;if(type==='naval')return !!(s.fighter||s.military&&s.heli);
 if(type==='training')return !!(s.trainer||s.fighter);
 if(type==='patrol')return !!(s.military&&!s.road);
 if(type==='survey')return !!s.surveillance;
 return type==='airlift'&&!!(s.military&&s.transport&&s.cargo>=600);
}
function militaryRoute(type,s){
 const b=militaryBase,points=type==='training'?[[-1500,-1650,280],[-2250,-3600,450],[-100,-4250,620],[1650,-2200,320]]:
 type==='survey'?[[-1600,-1900,600],[-900,-4600,750],[1800,-2800,600]]:[[-1450,-1700,300],[-1500,-3400,420],[1650,-2100,300]];
 return points.map(([x,z,y],i)=>({id:(type==='training'?'RING ':type==='survey'?'SURVEY ':'PATROL ')+(i+1),kind:'military-checkpoint',x:b.x+x,z:b.z+z,altitude:s.heli?155+i*20:y}));
}
function beginMilitaryJob(type,destId=null){
 const a=airportOnGround(),s=spec(p.aircraft),d=militaryContracts[type];if(!a?.military||p.mission||!d||!canMilitary(s,type)){toast('Military assignments require Falcon Air Base and a compatible aircraft.');return false;}
 if(type==='airlift'){
  const b=playerAirports(s).find(v=>v.id===destId&&v!==a);if(!b)return false;
  const quantity=Math.floor(s.cargo*.70),reward=Math.round(1000+dist(a,b)*.15+quantity*.20);
  p.mission={kind:'military',militaryType:type,title:d.title,origin:a.id,dest:b.id,quantity,reward,gateService:!s.heli,phase:s.heli?'deliver':'board'};
  toast(s.heli?'Relief supplies loaded. Deliver to '+b.name+'.':'Relief supplies assigned. Open door at the stand (B) and load (E).');
 }else if(['intercept','drone','escort','refuel','tanker','naval'].includes(type)){
  p.mission={kind:'military',militaryType:type,title:d.title,origin:a.id,dest:a.id,reward:d.reward,phase:type==='naval'?'deck':type==='refuel'?'refuel':'launch',progress:0,received:0,contact:null,code:'QG-'+(100+Math.floor(Math.random()*900)),carrierId:carriers[Math.floor(Math.random()*carriers.length)].id};if(type==='refuel')p.fuel=Math.min(p.fuel,62);if(type==='tanker')p.fuel=100;if(type==='drone'){p.arcadeCharges=6;p.flareCount=6;p.mission.targetsLeft=3;}toast('Falcon command: '+d.hint);
 }else{
  p.mission={kind:'military',militaryType:type,title:d.title,origin:a.id,dest:a.id,reward:d.reward,phase:'route',checkpoint:0,checkpoints:militaryRoute(type,s),progress:0};
  toast('Falcon command: '+d.hint);
 }
 radio(a.id+' Operations: '+d.title+' assigned.');closeModal();save(true);return true;
}
function militaryTarget(){
 const m=p.mission;if(m?.kind!=='military'||m.militaryType==='airlift')return null;
 if(m.phase==='return'||m.phase==='failed')return portById(m.origin)||militaryBase;if(m.phase==='deck'){const c=carriers.find(c=>c.id===m.carrierId);return {...c,kind:'carrier',altitude:0};}if(m.phase==='refuel')return refuelTarget();if(m.phase==='support'){const t=servicePosition(p,800,0);return {...t,altitude:t.y-groundHeight(),kind:'military-contact',id:'MAINTAIN COURSE'};}if(m.contact&&['intercept','escort','engage','support'].includes(m.phase)){const c=m.contact,back=m.phase==='support'?-60:150;return {x:c.x-Math.sin(c.hdg)*back,z:c.z+Math.cos(c.hdg)*back,altitude:c.y-groundHeight(),kind:'military-contact',id:m.militaryType==='escort'?'FRIENDLY TRANSPORT':m.militaryType==='tanker'?'AI RECEIVER':'HOSTILE CONTACT'};}
 return m.phase==='route'?m.checkpoints?.[m.checkpoint]||null:militaryBase;
}
function militaryStatus(){
 const m=p.mission;if(m?.kind!=='military'||m.militaryType==='airlift')return null;
 if(m.phase==='return'){const origin=portById(m.origin)||militaryBase,ready=airportOnGround()?.id===origin.id&&!p.crashed;return {ready,text:ready?'Stopped at '+origin.name+'. Press E to file your report.':'Assignment objectives complete. Return to '+origin.name+', land and stop to submit your report.',action:'Submit military report',duration:0,progress:0};}
 if(specialMilitary(m))return specialMilitaryStatus(m);
 const target=militaryTarget(),s=spec(p.aircraft);if(!target)return null;
 const n=m.checkpoint+1,total=m.checkpoints.length,d=dist(p,target),deltaAlt=Math.abs(agl()-target.altitude),range=m.militaryType==='training'?210:m.militaryType==='survey'?520:370;
 const minSpeed=s.heli?3:s.stall*1.12,maxSpeed=s.heli?65:m.militaryType==='training'?(s.fighter?155:110):s.fighter?170:Math.min(s.max*.85,150);
 const ready=!p.ground&&!p.crashed&&d<range&&deltaAlt<130&&p.speed>=minSpeed&&p.speed<=maxSpeed;
 const action=m.militaryType==='training'?'Fly through ring':m.militaryType==='survey'?'Scan sector':'Report sector';
 const instruction=p.ground?'Take off and follow the radar marker.':d>=range?'Fly toward the purple marker.':deltaAlt>=130?'Adjust altitude toward target.':p.speed>maxSpeed?'Too fast — reduce power and hold Space.':p.speed<minSpeed?'Increase forward speed.':m.militaryType==='training'?'Pass through the ring.':m.militaryType==='survey'?'Hold E to scan.':'Press E to report.';
 const steer=holdTurn(target);return {ready,text:target.id+' · '+n+'/'+total+' · '+(d/1000).toFixed(2)+' km · '+steer.action+' '+String(steer.bearing).padStart(3,'0')+'° · '+Math.round(target.altitude*3.28084)+' ft · '+Math.round(minSpeed*1.94384)+'–'+Math.round(maxSpeed*1.94384)+' kt. '+instruction,action,duration:m.militaryType==='survey'?2.5:0,progress:m.progress||0,minSpeed,maxSpeed};
}
function advanceMilitary(){
 const m=p.mission;if(m?.kind!=='military'||m.militaryType==='airlift')return false;
 if(m.phase==='return'){if(!militaryStatus()?.ready)return false;completeJob();return true;}
 if(specialMilitary(m)){if(m.phase==='failed'){p.mission=null;save(true);return true;}if(m.phase==='deck'&&militaryStatus()?.ready){m.phase='return';m.progress=0;toast('Carrier landing logged. Return to Falcon to report.');save(true);return true;}return false;}
 if(!militaryStatus()?.ready)return false;
 m.checkpoint++;m.progress=0;p.rescueHold=false;
 if(m.checkpoint>=m.checkpoints.length){m.phase='return';radio('Falcon Operations: All sectors complete. Return to base.');toast('Assignment complete in the air — land at Falcon and report (E).');}
 else{radio('Falcon Operations: Checkpoint acknowledged. Proceed to next marker.');toast('Checkpoint '+m.checkpoint+'/'+m.checkpoints.length+' complete.');}
 save(true);return true;
}
function tickMilitary(dt){
 if(carrierCrewMode())return;const m=p.mission;if(m?.kind==='military'&&specialMilitary(m)){tickSpecialMilitary(m,dt);return;}hideContact();if(m?.kind!=='military'||m.phase!=='route'||p.crashed)return;
 const status=militaryStatus();if(!status)return;
 if(m.militaryType==='training'&&status.ready){advanceMilitary();return;}
 if(m.militaryType==='survey'){
  if(status.ready&&(keys.has('KeyE')||p.rescueHold)){m.progress=(m.progress||0)+dt;if(m.progress>=status.duration){advanceMilitary();keys.delete('KeyE');}}
  else if(!status.ready)m.progress=Math.max(0,(m.progress||0)-dt*.5);
 }
}
const militaryRing=new T.Mesh(new T.TorusGeometry(96,3.3,7,36),new T.MeshBasicMaterial({color:0xb3afff,transparent:true,opacity:.86}));
militaryRing.visible=false;scene.add(militaryRing);
function updateMilitaryMarker(){
 const m=p.mission,t=militaryTarget(),show=!!(m?.phase==='route'&&t&&!p.crashed&&!p.ground);
 militaryRing.visible=show;if(!show)return;
 const prev=m.checkpoints[m.checkpoint-1]||militaryBase;
 militaryRing.position.set(t.x,t.altitude+groundHeight(),t.z);
 militaryRing.rotation.y=Math.atan2(t.x-prev.x,t.z-prev.z);
 militaryRing.material.color.setHex(militaryStatus()?.ready?0x97ffb2:0xb3afff);
}
function drawMilitaryRadar(px,pz){
 const m=p.mission;if(m?.kind!=='military')return;if(m.contact&&['intercept','escort','engage','support'].includes(m.phase)){const c=m.contact;map.fillStyle=m.militaryType==='escort'||m.militaryType==='tanker'?'#53f2bb':'#ff646d';map.beginPath();map.arc(px(c.x),pz(c.z),6,0,Math.PI*2);map.fill();map.font='bold 10px system-ui';map.fillText(m.militaryType==='tanker'?'RECEIVER':m.militaryType==='escort'?'FRIEND':'HOSTILE',px(c.x)+8,pz(c.z)-6);}if(m.phase!=='route')return;
 map.lineWidth=1.8;map.strokeStyle='#b3afff';map.setLineDash([5,4]);map.beginPath();map.moveTo(px(p.x),pz(p.z));
 for(const v of m.checkpoints.slice(m.checkpoint))map.lineTo(px(v.x),pz(v.z));map.stroke();map.setLineDash([]);
 m.checkpoints.forEach((v,i)=>{map.fillStyle=i<m.checkpoint?'#719c8e':i===m.checkpoint?'#d0c9ff':'#8885be';map.beginPath();map.arc(px(v.x),pz(v.z),i===m.checkpoint?6:3.5,0,Math.PI*2);map.fill();if(i===m.checkpoint){map.font='bold 10px system-ui';map.fillText(v.id,px(v.x)+8,pz(v.z)-6);}});
}
function militaryBoard(a,s,content){
 if(!a.military){content.innerHTML='<div class="military-banner"><strong>Falcon Air Base</strong><p>Military dispatch operates from FAL. Fly there or select Falcon in Spawn / Recovery.</p></div>';return;}
 let html='<div class="military-banner"><strong>'+a.name.toUpperCase()+' OPERATIONS</strong><p>Military flight assignments · '+(p.militaryCompleted||0)+' completed</p></div>';
 if(p.mission){content.innerHTML=html+'<p class="note">Finish or abandon your active assignment under Contracts.</p>';return;}
 for(const type of ['training','patrol','survey','intercept','drone','escort','refuel','tanker','naval']){
  const d=militaryContracts[type],ok=canMilitary(s,type);
  html+='<div class="job military-job"><div><span class="tag mil-tag">'+d.need.toUpperCase()+'</span><h3>'+d.title+'</h3><p>'+d.hint+'</p><p class="price">'+fmt(d.reward)+'</p></div><button data-military="'+type+'" '+(!ok?'disabled':'')+'>'+(ok?'Accept':'Wrong aircraft')+'</button></div>';
 }
 for(const b of playerAirports(s).filter(v=>v!==a)){
  const ok=canMilitary(s,'airlift'),quantity=Math.floor(s.cargo*.70),reward=Math.round(1000+dist(a,b)*.15+quantity*.20);
  html+='<div class="job military-job"><div><span class="tag mil-tag">RELIEF AIRLIFT</span><h3>'+b.name+'</h3><p>'+(ok?quantity.toLocaleString()+' kg supplies · '+fmt(reward):'Military transport aircraft required')+'</p></div><button data-military="airlift" data-dest="'+b.id+'" '+(!ok?'disabled':'')+'>'+(ok?'Accept':'Wrong aircraft')+'</button></div>';
 }
 html+='<button id="militaryFleet">View aircraft fleet</button>';content.innerHTML=html;
 $('militaryFleet').onclick=()=>showTab('fleet');content.querySelectorAll('[data-military]').forEach(b=>b.onclick=()=>beginMilitaryJob(b.dataset.military,b.dataset.dest));
}

function missionTarget(){let m=p.mission;if(!m)return null;if(m.phase==='board')return gateById(p.assignedGate)||portById(m.origin);if(m.kind==='military'&&m.militaryType!=='airlift')return militaryTarget();if(m.kind==='rescue'){
 if(m.phase==='towdrive'||m.phase==='towrelease'){const a=portById(m.dest);return a?.recoveryBay||null;}
 if(flexibleRescuePhase(m))return rescueReturnAirport(m);
 return activeIncident();
 }return portById(m.dest);}
function rescuePhase(i){return ({field:'stabilize',winch:'winch',fire:'drop',truck:'foam',transfer:'load',search:'scan',supply:'supply'})[rescueTypes[i.kind].mode];}
function beginJob(kind,destId){let a=airportOnGround()||(kind==='rescue'?nearestAirport():null),s=spec(p.aircraft);if(!a||p.mission)return;
 if(kind==='rescue'){
  const i=p.incidents.find(i=>i.id===destId);if(!i||!canRespond(s,i))return;
  const d=rescueTypes[i.kind],dest=i.kind==='transfer'?airports.filter(airport=>airport.id!==i.airport).sort((a,b)=>dist(i,a)-dist(i,b))[0].id:i.kind==='runway'?i.airport:a.id;
  p.mission={kind:'rescue',rescueKind:i.kind,incidentId:i.id,phase:rescuePhase(i),dest,reward:d.reward,title:d.title,origin:a.id,progress:0,drops:0};
  if(s.tanker){if(airportOnGround())p.water=s.water||2;else if(p.water<=0)p.mission.phase='refill';}
  if(i.kind==='runway'&&s.road&&a.id!==i.airport){toast('Drive to '+portById(i.airport).name+'; follow the radar.');}
  else toast('SOS assigned: '+d.hint);
  radio('Dispatch: '+d.title+'. Your unit has priority.');
 }else{
  if(s.road)return;
  const b=playerAirports(s).find(a=>a.id===destId);if(!b||b===a)return;let d=dist(a,b),quantity=kind==='ferry'?1:kind==='passenger'?Math.min(s.pass,Math.ceil(s.pass*.75)):Math.floor(s.cargo*.72);if(!quantity)return;let reward=Math.round(270+d*.081+quantity*(kind==='passenger'?9:.25)+(kind==='ferry'?950:0));p.mission={kind,dest:b.id,origin:a.id,reward,quantity,phase:s.heli||kind==='ferry'?'deliver':'board',gateService:!s.heli&&kind!=='ferry',title:kind==='ferry'?'International aircraft ferry':(a.international||b.international?'International ':'')+(kind==='passenger'?'Passenger charter':'Cargo delivery')};toast(kind==='ferry'?'Ferry flight assigned. Fly to '+b.name+' and stop.':s.heli?'Loaded. Fly to '+b.name+' and stop.':'Contract assigned. Stop at a gate, open door (B), then press E to load.');
 }
 closeModal();save(true);
}
function completeJob(){const m=p.mission;if(!m)return;p.cash+=m.reward;p.completed++;if(m.kind==='military')p.militaryCompleted=(p.militaryCompleted||0)+1;if(m.kind==='rescue')finishIncident(activeIncident());toast('Contract complete! Earned '+fmt(m.reward)+'.');radio('Dispatch: mission completed. Thank you.');p.mission=null;p.rescueHold=false;save(true);}
function phaseStatus(){
 const m=p.mission,i=activeIncident(),s=spec(p.aircraft),target=missionTarget(),d=target?dist(p,target):Infinity,a=airportOnGround(),h=agl(),v=Math.abs(p.speed),near=i?dist(p,i):Infinity;
 if(!m||m.kind!=='rescue')return null;
 function result(ready,text,action,duration=0){return {ready,text,action,duration,progress:m.progress||0};}
 if(['deliver','return','handover'].includes(m.phase)){
  const ready=!p.crashed&&rescueAirportEligible(a,m),verb=s.road?'Drive to':'Land at',action=m.phase==='deliver'?'hand over patients/survivors':'complete the operation';
  const leave=m.rescueKind==='transfer'&&m.phase==='deliver'&&!!a&&a.id===m.pickupAirport&&!m.departedPickup;
  return result(ready,ready?'Stopped at '+a.name+'. Hold E to '+action+'.':(leave?'Take off with your patient first. ': '')+verb+' ANY airport; stop and hold E to '+action+'. Suggested: '+(target?.name||'nearest airport')+'.',m.phase==='deliver'?'Handover survivors':'File rescue report',5);
 }
 if(m.phase==='refill')return result(!!a&&!p.crashed,a?'Stopped at '+a.name+'. Hold E to reload water.':'Land at ANY airport to reload the water tank. Suggested: '+(target?.name||'nearest airport')+'.','Reload water',6);
 if(!i)return result(false,'Incident no longer available. Return to an airport to abandon the job.','Incident unavailable');
 if(m.phase==='stabilize')return result(p.ground&&v<2.5&&near<75,'Land within 75 m of the scene, stop and hold E to stabilize survivors.','Provide first aid',8);
 if(m.phase==='load')return result(p.ground&&v<2.5&&(i.kind==='transfer'?!!a&&a.id===i.airport:near<75),'Stop '+(i.kind==='transfer'?'at '+portById(i.airport).name:'within 75 m of the incident')+' and hold E to board patients.','Load survivors',7);
 if(m.phase==='winch')return result(!p.ground&&h>=11&&h<=36&&v<=5.5&&near<38&&Math.abs(p.vy)<3.3,'Hover 36–118 ft above the raft, within 38 m, under 11 kt. Hold E to lower and raise the winch.','Operate winch',10);
 if(m.phase==='foam')return result(p.ground&&v<2.5&&near<38,!p.ground||v>=2.5?'Stop the truck beside the burning aircraft.':near>=38?'Drive to the burning aircraft (orange marker). Get within 38 m.':'Hold E until the fire is out and the tow cable attaches automatically. The runway stays closed.','Extinguish + attach tow',11);
 if(m.phase==='towattach')return result(p.ground&&v<2.5&&near<45,'Fire already extinguished in your saved mission. Stop near the wreck and hold E to finish the tow connection.','Connect tow',2);
 if(m.phase==='towdrive'||m.phase==='towrelease'){
  const bay=target,truckIn=bayContains(bay,p.x,p.z,8),
   wreckIn=bayContains(bay,m.towX??i.x,m.towZ??i.z),
   ready=!!(p.ground&&v<2.5&&truckIn&&wreckIn);
  return result(ready,ready?'Truck and wreck inside the recovery bay. Press E to unload and finish the entire job.':truckIn?v>=2.5?'Hold Space to stop inside the marked bay.':'Wait for the tow to settle inside the bay.':'Tow the disabled aircraft to the turquoise RECOVERY BAY. Follow the bearing below; stop inside the marked box.','Unload wreck & finish job',0);
 }
 if(m.phase==='drop'){const ready=!p.ground&&h>16&&h<110&&near<150&&(s.heli?v<36:v<Math.max(s.stall*1.8,70))&&p.water>0;return result(ready,'Fly over the fire at 55–360 ft, within 150 m. '+(s.heli?'Below 70 kt.':'Below '+Math.round(Math.max(s.stall*1.8,70)*1.94384)+' kt.')+' Press E to release water ('+p.water+' loads).','Release water',0);}
 if(m.phase==='scan')return result(!p.ground&&near<250&&h>=45&&h<300&&v<100,'Fly within 250 m of the marked area at 150–980 ft and hold E to scan for the missing aircraft.','Search / radio coordinates',4);
 if(m.phase==='supply')return result(!p.ground&&near<150&&h>=22&&h<120&&v<85,'Fly within 150 m at 72–394 ft and below 165 kt; press E to release the relief crate.','Drop supply crate',0);
 return result(false,'Follow your radar to the marked emergency.','Approach incident');
}
function advanceRescue(){
 const m=p.mission,i=activeIncident(),s=spec(p.aircraft);if(!m)return;m.progress=0;p.rescueHold=false;
 if(m.phase==='stabilize'){m.phase='load';toast('Survivors stabilized. Hold E again to load them.');}
 else if(m.phase==='load'||m.phase==='winch'){if(i?.kind==='transfer'){m.pickupAirport=i.airport;m.departedPickup=false;}finishIncident(i);m.phase='deliver';toast('Survivors aboard. Land at any airport to hand them over.');}
 else if(m.phase==='foam'||m.phase==='towattach'){if(!i)return;m.phase='towdrive';m.towX=i.x;m.towZ=i.z;toast('Fire out — tow attached! Follow the turquoise marker to the recovery bay.');radio('Dispatch: Fire extinguished. Tow the wreck to the marked bay; one job, one reward.');}
 else if(m.phase==='towdrive'||m.phase==='towrelease'){if(!i||!phaseStatus()?.ready)return;leaveRecoveredWreck(i);completeJob();radio('Dispatch: Wreck delivered, fire response complete. Runway reopened.');toast('Runway clear! Fire & recovery complete — earned '+fmt(m.reward)+'.');return;}
 else if(m.phase==='drop'){if(!i||p.water<=0)return;dropEffect('water');p.water--;i.remaining=Math.max(0,(i.remaining??2)-1);m.drops++;
  if(i.remaining===0){finishIncident(i);m.phase='return';toast('Fire extinguished! Land at any airport to file your report.');}
  else if(p.water===0){m.phase='refill';toast('Water tank empty. Land at any airport for a refill.');}
  else{m.cooldown=6;toast('Water drop successful. Make another pass to extinguish the remaining fire.');}
 }
 else if(m.phase==='refill'){p.water=s.water||2;m.phase='drop';toast('Tank reloaded. Return to the wildfire.');}
 else if(m.phase==='scan'){finishIncident(i);m.phase='return';toast('Aircraft located! Coordinates transmitted. Land at any airport to file your report.');radio('Dispatch: Ground response dispatched to your coordinates.');}
 else if(m.phase==='supply'){dropEffect('crate');finishIncident(i);m.phase='return';toast('Supply crate delivered. Land at any airport to file your report.');}
 else if(['deliver','return','handover'].includes(m.phase)){completeJob();return;}
 save(true);
}
function tickRescue(dt){const m=p.mission;if(!m||m.kind!=='rescue'||p.crashed||carrierCrewMode())return;if(m.rescueKind==='transfer'&&m.phase==='deliver'&&!p.ground)m.departedPickup=true;if(m.cooldown>0)m.cooldown=Math.max(0,m.cooldown-dt);const status=phaseStatus();if(!status||!status.duration)return;
 const holding=keys.has('KeyE')||p.rescueHold;if(holding&&status.ready){m.progress=(m.progress||0)+dt;if(m.progress>=status.duration){advanceRescue();keys.delete('KeyE');}}
 else if(!status.ready&&m.progress>0)m.progress=Math.max(0,m.progress-dt*.6);
}
function interact(){
 if(carrierInteract())return;if(p.carrierTransfer||p.carrierAircraftLevel==='hangar'){toast('Raise aircraft to the flight deck to resume airport operations.');return;}
 if(p.crashed){if(!p.airCrash)showRecovery();return;}let m=p.mission,a=airportOnGround();
 if(m?.kind==='military'&&m.militaryType!=='airlift'){if(m.phase==='refuel'&&!p.ground){if(!p.refuel)requestRefuel();else connectRefuel();return;}if(m.phase==='support'&&!p.ground){connectRefuel();return;}const status=militaryStatus();if(status?.ready&&!status.duration){advanceMilitary();return;}if(a&&m.phase==='route'){openServices();return;}toast(status?.text||'Follow the military waypoint.');return;}
 if(m?.kind==='rescue'){const status=phaseStatus();if(status?.ready&&!status.duration){if(m.cooldown>0){toast('Prepare the next pass — '+Math.ceil(m.cooldown)+' seconds.');return;}advanceRescue();return;}if(status?.ready&&status.duration){toast('Hold E or hold the action button to continue the rescue.');return;}if(a&&!flexibleRescuePhase(m)&&m.rescueKind!=='runway'){openServices();return;}toast(status?.text||'Follow the SOS marker.');return;}
 if(m?.gateService&&m.phase==='board'){
  if(!a||a.id!==m.origin||!playerGate(a)||!p.doorOpen){toast('Board at an origin gate: stop, open door with B, then press E.');return;}
  m.phase='deliver';toast('Loaded. Close door (B), contact ground (R), taxi to runway.');save(true);return;
 }
 if(m&&m.phase==='deliver'&&a&&a.id===m.dest){
  if(m.gateService&&(!playerGate(a)||!p.doorOpen)){toast('Taxi to a gate and open the aircraft door (B) before unloading.');return;}completeJob();return;
 }
 if(a){openServices();return;}toast('Airport services are available when landed and stopped at an airport.');
}

function padBusy(a,priority=false){if(a.carrier)return !carrierLandingPad(a);return traffic.some(q=>(q.sp.heli&&q.padAirport===a.id&&!(priority&&q.phase==='heliapproach'&&q.y>18))||(q.y<18&&dist(q,a.helipad)<42));}
function requestClearance(){
 if(fuelHoldEnabled())stopAutopilot('Refuelling hold OFF — airport approach.');
 if(carrierCrewMode()){toast('Board your aircraft to contact deck control.');return;}
 const dest=carrierLandingDeck()||portById(p.carrierRequest),deck=carrierForPlayer()||(!p.ground&&carrierCompatible(spec(p.aircraft))?(dest?.carrier&&dist(p,dest)<4500?dest:carriers.slice().sort((a,b)=>dist(p,a)-dist(p,b)).find(c=>dist(p,c)<3200)):null);
 if(deck){if(p.ground&&!p.emergency&&playerFixed()&&p.atcStage==='arrived'){carrierParkingRequest(deck);return;}if(p.ground&&p.carrierTaxi){toast('Taxi to '+p.carrierTaxi.gate+' and stop.');return;}carrierClearanceRequest(deck);return;}
 p.carrierClearance=null;p.carrierRequest=null;p.carrierRequestReady=0;
 if(!p.ground&&p.refuel){p.refuel=null;toast('Refuelling cancelled for airport approach.');}
 const a=atcAirportForPlayer(),s=spec(p.aircraft),e=p.emergency,priority=!!e;
 if(priority)markMayday(a);
 if(!playerFixed())clearPlayerClearance();
 const callsign=s.road?'Rescue ground unit':s.heli?(s.military?'Military helicopter':'AirWorks helicopter'):(s.military?'AirWorks military flight':'AirWorks fixed-wing');
 if(s.road){radio(a.id+' Ground: '+callsign+', proceed on service roads. '+(sirenOn?'Emergency response acknowledged. ':'')+'Coordinate runway crossings with tower.');toast('Ground control acknowledged. No flight clearance assigned.');return;}
 if(s.heli){
  if(padBusy(a,priority)){radio(a.id+' Tower: '+callsign+', H1 occupied. Hold clear of the helipad.');toast('Helipad H1 occupied — hold clear.');return;}
  p.atc=true;p.clearancePad=a.helipad.id;p.clearanceUntil=p.time+(priority?180:120);
  radio(a.id+' Tower: '+callsign+', '+(priority?'MAYDAY acknowledged. Priority: ':'')+(p.ground?'cleared for vertical departure from':'cleared for helicopter landing at')+' H1. Remain clear of runways.');
  toast((priority?'Mayday — priority ':'')+'Helipad H1 cleared. Fly manually.');return;
 }
 // Repeated calls acknowledge the current request without moving anyone to the back.
 const waiting=p.runwayRequest;
 if(waiting){
  if(priority&&!p.ground&&!waiting.priority)waiting.priority=true;
  processPlayerRunwayQueue();
  if(p.runwayRequest)toast("You are in runway queue #"+queuePosition()+" — clearance is automatic.");
  return;
 }
 if(p.atc&&p.clearanceUntil>p.time&&['departure','landing'].includes(p.atcStage)){
  toast(p.atcStage==='departure'?'Already cleared for takeoff.':'Already cleared to land.');return;
 }
 let r=runwayById(p.taxiRunway)||selectedRunway(a);if(!r||r.airport!==a.id)r=selectedRunway(a);
 let dir=p.ground&&p.taxiRunway===r.id?p.taxiDirection:(Math.abs(wrap(p.hdg-r.heading))<Math.PI/2?1:-1);
 if(p.ground){
  if(p.atcStage==='arrived'||p.atcStage==='taxi-in'&&playerGate()?.id!==p.assignedGate){requestGate(a);return;}
  if(p.doorOpen){toast('Close the aircraft door (B) before departure.');return;}
  if(!atDepartureHold(r,dir)){prepareTaxi(a,r,dir);return;}
  p.taxiRunway=r.id;p.taxiDirection=dir;
  queuePlayerRunway(r,dir,'departure',false);return;
 }
 if(priority&&runwayUnavailable(r,true)){const alt=a.runways.find(v=>!runwayUnavailable(v,true));if(alt){r=alt;p.selectedRunway=r.id;p.taxiRunway=r.id;dir=Math.abs(wrap(p.hdg-r.heading))<Math.PI/2?1:-1;}}
 queuePlayerRunway(r,dir,'arrival',priority);
}

function selectRunway(id){if(runwayById(id)&&portById(runwayById(id).airport)?.carrier){p.selectedRunway=id;return;}if(spec(p.aircraft).heli||spec(p.aircraft).road)return;const r=runwayById(id);if(!r)return;p.selectedRunway=r.id;p.taxiRunway=r.id;p.taxiDirection=Math.abs(wrap(p.hdg-r.heading))<Math.PI/2?1:-1;p.taxiPath=[];p.takeoffRoll=null;p.atcStage=p.ground?'idle':'airborne';clearPlayerClearance();toast('Selected runway '+runwayName(r)+' · '+r.length+' m.');}
function positionOnHelipad(a){
 if(a.carrier)return positionOnCarrier(a,carrierLandingPad(a)?.id);
 if(!spec(p.aircraft).heli||!p.ground||Math.abs(p.speed)>2.5||airportOnGround()?.id!==a.id||padBusy(a))return false;
 Object.assign(p,{x:a.helipad.x,z:a.helipad.z,hdg:0,throttle:0,pitch:0,bank:0,speed:0,vy:0,autopilot:null});clearPlayerClearance();save(true);closeModal();toast('Positioned on helipad H1.');return true;
}
function positionOnRunway(r,reverse=false){
 if(r&&portById(r.airport)?.carrier)return positionOnCarrier(portById(r.airport),r.id,reverse?-1:1);
 if(!r||!p.ground||Math.abs(p.speed)>2.5||!playerFixed()||nearestAirport().id!==r.airport)return false;
 p.selectedRunway=r.id;p.taxiRunway=r.id;p.taxiDirection=reverse?-1:1;clearPlayerClearance();p.takeoffRoll=null;
 const result=prepareTaxi(runwayAirport(r),r,p.taxiDirection);if(result){save(true);closeModal();}return result;
}

function setPaused(on){paused=on;keys.clear();p.rescueHold=false;if(sirenGain&&sirenCtx)sirenGain.gain.setTargetAtTime(!on&&sirenOn?.028:0,sirenCtx.currentTime,.08);$('pause').textContent=paused?'▶':'Ⅱ';if(paused&&!menu){$('warning').textContent='PAUSED';$('warning').hidden=false;}else if(!paused)$('warning').hidden=true;}
function openDispatch(){menu='dispatch';setPaused(true);$('modal').hidden=false;$('modalKicker').textContent='EMERGENCY DISPATCH';$('modalTitle').textContent='Live SOS incidents';showTab('sos');}
function openServices(){if(p.carrierTransfer||p.carrierAircraftLevel==='hangar'){toast('Raise aircraft to the flight deck for airport services.');return;}if(carrierCrewMode()){toast('Board your aircraft to access airport services.');return;}let a=airportOnGround();if(!a){toast('Land and stop at an airport to use services.');return;}menu='services';setPaused(true);tab=a.military&&!a.carrier?'military':'jobs';$('modal').hidden=false;$('modalKicker').textContent='AIRPORT OPERATIONS · '+a.id;$('modalTitle').textContent=a.name;showTab(tab);}
function showTab(name){tab=name;let a=airportOnGround(),s=spec(p.aircraft);if(!a&&name!=='sos')return;$('tabs').innerHTML=(a?'<button data-tab="jobs">Contracts</button><button data-tab="military">Military</button><button data-tab="sos">SOS dispatch</button><button data-tab="fleet">Fleet</button><button data-tab="runways">'+(s.heli?'Helipad':s.road?'Ground':'Runways')+'</button><button data-tab="service">Maintenance</button>':'<button data-tab="sos">SOS dispatch</button>');[...$('tabs').querySelectorAll('button')].forEach(b=>{b.classList.toggle('active',b.dataset.tab===name);b.onclick=()=>showTab(b.dataset.tab);});let content=$('modalContent');
 if(name==='sos'){
  let rows=p.incidents.slice().sort((i,j)=>dist(p,i)-dist(p,j)).map(i=>{const d=rescueTypes[i.kind],compatible=canRespond(s,i),claimed=p.mission?.incidentId===i.id;return '<div class="job sos-job"><div><span class="tag sos-tag">'+(claimed?'ASSIGNED':i.kind==='runway'?'RUNWAY '+(incidentRunway(i)?runwayName(incidentRunway(i)):'')+' CLOSED · '+i.airport:'SOS · '+d.mode.toUpperCase())+'</span><h3>'+d.title+'</h3><p>'+d.hint+'</p><p class="price">'+(dist(p,i)/1000).toFixed(1)+' km · '+fmt(d.reward)+' · '+d.need+'</p></div><button data-sos="'+i.id+'" '+(!compatible||p.mission?'disabled':'')+'>'+(claimed?'Assigned':compatible?'Respond':'Wrong vehicle')+'</button></div>';});
  content.innerHTML='<p class="note">'+(p.mission?'Finish or abandon your current contract before taking another SOS.':'Select an incident appropriate for your current vehicle. Multiple emergencies can remain active at once.')+'</p>'+ (rows.join('')||'<p>No open SOS calls. New incidents will appear as you play.</p>')+(a?'<p class="note">The free Sentinel R-4 fire engine is available under Fleet. Helicopter and tanker crews can respond in flight.</p>':'<p class="note">To switch vehicles, land and stop at an airport.</p>');
  content.querySelectorAll('[data-sos]').forEach(b=>b.onclick=()=>beginJob('rescue',b.dataset.sos));return;
 }else if(name==='military'){militaryBoard(a,s,content);return;
 }else if(name==='jobs'){
  if(p.mission){content.innerHTML='<p class="note">You already have an active contract. Follow the active contract instructions to complete it.</p><div class="job"><div><h3>'+p.mission.title+'</h3><p>Reward '+fmt(p.mission.reward)+' · '+p.mission.phase+'</p></div><button class="danger" id="cancelJob">Abandon</button></div>';$('cancelJob').onclick=()=>{p.mission=null;p.rescueHold=false;save(true);toast('Contract abandoned.');showTab('jobs');};return;}
  let html='<p class="note">Choose a contract. All flying aircraft can take international ferry assignments; passenger and freight contracts depend on capacity.</p>';
  if(!s.road)for(const b of playerAirports(s).filter(b=>b!==a&&(a.international||b.international||a.carrier||b.carrier)))html+='<div class="job"><div><span class="tag mil-tag">INTERNATIONAL FERRY</span><h3>'+b.name+'</h3><p>'+(dist(a,b)/1000).toFixed(1)+' km · '+fmt(Math.round(1220+dist(a,b)*.081+.25))+' · any aircraft</p></div><button data-job="ferry" data-dest="'+b.id+'">Accept</button></div>';
  for(let b of playerAirports(s).filter(b=>b!==a)){let km=(dist(a,b)/1000).toFixed(1);for(let kind of ['passenger','cargo']){let amount=kind==='passenger'?Math.ceil(s.pass*.75):Math.floor(s.cargo*.72);if(!amount||s.road)continue;let reward=Math.round(270+dist(a,b)*.081+amount*(kind==='passenger'?9:.25));html+='<div class="job"><div><span class="tag">'+((b.international||a.international?'INTERNATIONAL ':'')+(kind==='passenger'?'PASSENGER CHARTER':'AIR FREIGHT'))+'</span><h3>'+b.name+'</h3><p>'+km+' km · '+amount+(kind==='passenger'?' passengers':' kg cargo')+' · '+fmt(reward)+'</p></div><button data-job="'+kind+'" data-dest="'+b.id+'">Accept</button></div>';}}
  html+='<button class="primary" id="seeSOS">Open SOS dispatch · '+p.incidents.length+' open calls</button>';content.innerHTML=html;$('seeSOS').onclick=()=>showTab('sos');content.querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>beginJob(b.dataset.job,b.dataset.dest));
 }else if(name==='runways'){
  if(a.carrier){content.innerHTML='<p class="note">Moving airport · '+(carrierDeckClosed(a)?'FLIGHT DECK CLOSED — emergency recovery required.':'Flight deck and helicopter operations available.')+'</p>'+(s.road?'<div class="job"><div><h3>Deck rescue ground control</h3><p>Drive to the burning aircraft, then tow it to the marked recovery bay.</p></div><button id="carrierGroundRadio">Contact ground</button></div>':'')+(!s.heli&&!s.road?'<div class="job"><div><h3>Parking stands</h3><p>Request a taxi route and park before loading or unloading.</p></div><button id="carrierParkRequest">Request stand</button></div>':'')+(s.road?'':s.heli?a.helipads.map(h=>'<div class="job"><div><h3>'+h.name+'</h3><p>'+(carrierPadBusy(a,h)?'Occupied':'Clear')+'</p></div><button data-deck-pad="'+h.id+'" '+(carrierPadBusy(a,h)?'disabled':'')+'>Position</button></div>').join(''):'<div class="job"><div><h3>Flight deck</h3><p>1,380 m runway · '+(carrierDeckClosed(a)?'CLOSED · SOS':carrierRunwayBusy(a)?'AI operations':'Available')+'</p></div><button data-deck-dir="1">Bow launch</button><button data-deck-dir="-1">Stern launch</button></div>');content.querySelectorAll('[data-deck-pad]').forEach(b=>b.onclick=()=>positionOnCarrier(a,b.dataset.deckPad));content.querySelectorAll('[data-deck-dir]').forEach(b=>b.onclick=()=>positionOnCarrier(a,null,Number(b.dataset.deckDir)));if(s.road)$('carrierGroundRadio').onclick=()=>{closeModal();requestClearance();};else if(!s.heli)$('carrierParkRequest').onclick=()=>{closeModal();carrierParkingRequest(a);};return;}
  if(s.heli){content.innerHTML='<p class="note">Helicopter operations use the marked H1 helipad, separate from fixed-wing runway traffic.</p><div class="job"><div><h3>Helipad H1</h3><p>'+a.name+' · '+(padBusy(a)?'Occupied':'Clear')+'</p></div><button id="padPosition" '+(padBusy(a)?'disabled':'')+'>Position</button></div>';$('padPosition').onclick=()=>positionOnHelipad(a);return;}
  if(s.road){content.innerHTML='<p class="note">Ground vehicles use service roads and the apron. Request ground control with R.</p>';return;}
  content.innerHTML='<p class="note">Choose a runway and departure direction. The aircraft is not teleported: follow the taxiway to the hold point, then press R for takeoff clearance.</p>'+a.runways.map(r=>{let closed=runwayIncident(r),busy=runwayBusy(r,null,true);return '<div class="job"><div><span class="tag '+(closed?'sos-tag':'')+'">'+(closed?'CLOSED · SOS':busy?'TRAFFIC':'AVAILABLE')+'</span><h3>Runway '+runwayName(r)+'</h3><p>'+r.length.toLocaleString()+' m × '+r.width+' m · '+(r.heading?'Crosswind':'Parallel')+'</p></div><div class="runway-actions"><button data-runway="'+r.id+'" '+(busy||s.road?'disabled':'')+'>'+r.number+'</button><button data-runway="'+r.id+'" data-reverse="1" '+(busy||s.road?'disabled':'')+'>'+r.reciprocal+'</button></div></div>';}).join('');
  content.querySelectorAll('[data-runway]').forEach(b=>b.onclick=()=>positionOnRunway(runwayById(b.dataset.runway),b.dataset.reverse==='1'));return;
 }else if(name==='fleet'){
  content.innerHTML='<p class="note">Purchase or switch vehicles while parked. Available funds: <b>'+fmt(p.cash)+'</b>.</p>'+fleet.filter(f=>!a.carrier||carrierCompatible(f)||f.road).map(f=>'<div class="aircraft-card"><div><span class="tag">'+(f.military?'MIL · ':'')+f.type.toUpperCase()+'</span><h3>'+f.name+(p.aircraft===f.id?' · Current':'')+'</h3><p>'+f.desc+'</p><p class="aircraft-specs">'+(f.road?Math.round(f.max*3.6)+' km/h':Math.round(f.max*1.94384)+' kt game max'+(f.supersonic?' · '+Math.round(f.max*3.6).toLocaleString()+' km/h':'')+(f.heli?' · vertical takeoff':' · rotate '+Math.round(f.stall*1.12*1.94384)+' kt'))+(f.pass?' · '+f.pass+' seats':'')+(f.cargo?' · '+f.cargo.toLocaleString()+' kg cargo':'')+'</p><div class="price">'+(p.owned.includes(f.id)?'Owned':fmt(f.price))+'</div></div><button data-aircraft="'+f.id+'" '+(p.aircraft===f.id||(!p.owned.includes(f.id)&&p.cash<f.price)||(p.mission||p.emergency)?'disabled':'')+'>'+(p.aircraft===f.id?'Selected':p.owned.includes(f.id)?(f.road?'Drive':'Fly'):(f.road?'Buy & drive':'Buy & fly'))+'</button></div>').join('');
  content.querySelectorAll('[data-aircraft]').forEach(b=>b.onclick=()=>{let f=spec(b.dataset.aircraft);if(p.mission||p.emergency||a.carrier&&!carrierCompatible(f)&&!f.road)return;if(!p.owned.includes(f.id)){if(p.cash<f.price)return;p.cash-=f.price;p.owned.push(f.id);}p.aircraft=f.id;p.refuel=null;p.flareCount=6;p.arcadeCharges=6;p.carrierClearance=null;p.carrierRequest=null;p.carrierRequestReady=0;p.carrierTaxi=null;p.autopilot=null;p.airborneSeconds=0;clearPlayerClearance();p.throttle=0;p.speed=0;p.gear=true;p.flaps=false;p.y=groundHeight(f);p.pitch=0;p.bank=0;p.vy=0;p.water=f.water||0;p.rotationReady=false;p.landingRating='';if(a.carrier){const pos=spawnLocation(a,f);Object.assign(p,{x:pos.x,z:pos.z,hdg:pos.hdg,y:DECK_Y+groundHeight(f),assignedGate:pos.gate||null});}else if(f.road){p.x=a.x+190;p.z=a.z+250;p.hdg=0;}else if(f.heli){p.x=a.helipad.x;p.z=a.helipad.z;p.hdg=0;}else{const pos=spawnLocation(a,f);p.x=pos.x;p.z=pos.z;p.hdg=pos.hdg;p.assignedGate=pos.gate||null;}p.atcStage='idle';p.doorOpen=false;p.takeoffRoll=null;p.taxiRunway=null;p.taxiPath=[];p.landedRunway=null;setMesh();updateLighting();radio(a.id+(f.road?' Ground: ground rescue unit ready.':f.heli?' Tower: helicopter registered. Request '+(a.carrier?'an available deck helipad':'H1')+'.':' Tower: fixed-wing aircraft registered. Request runway clearance.'));toast(f.name+(f.road?' ready for ground response.':' ready for flight.'));save(true);showTab('fleet');});
 }else{let cost=Math.ceil((100-p.fuel)*4);content.innerHTML='<div class="job"><div><h3>Refuel aircraft</h3><p>Fuel remaining '+Math.round(p.fuel)+'% · '+fmt(cost)+'</p></div><button id="refuel" '+(p.cash<cost||cost===0?'disabled':'')+'>Refuel</button></div><div class="job"><div><h3>Select departure runway</h3><p>Choose a departure runway and taxi route, or park a truck on the apron.</p></div><button id="relocate">Reposition</button></div><div class="job"><div><h3>Reset game progress</h3><p>Erase aircraft purchases, contracts and saved flight.</p></div><button id="restart" class="danger">Restart</button></div><p class="muted">Completed contracts: '+p.completed+' · Optional operations checks: '+(p.waitOpsCompleted||0)+'</p>';$('refuel').onclick=()=>{p.cash-=cost;p.fuel=100;save(true);toast('Fuel tank full.');showTab('service');};$('relocate').onclick=()=>{if(s.road){p.x=a.x+190;p.z=a.z+250;}else{showTab('runways');return;}p.hdg=0;p.throttle=0;closeModal();toast('Parked on airport apron.');};$('restart').onclick=()=>{if(confirm('Erase all AirWorks progress and start a new game?'))showAirportPicker('new');};}
}
function closeModal(){if(firstSpawnPending&&menu==='spawn-new'){toast('Choose an airport to start flying.');return;}p.rescueHold=false;menu='';$('modal').hidden=true;$('close').hidden=false;setPaused(false);}
// All initial spawns and recovery moves share the same aircraft-appropriate safe placement.
function spawnLocation(a,s=spec(p.aircraft)){
 if(a.carrier){if(s.road)return {...a.recoveryBay,hdg:a.heading,site:'deck recovery bay',runway:null};const pt=s.heli?carrierLandingPad(a)||a.helipad:a.gates.find(g=>[0,3,4,7].includes(g.slot)&&gateFree(g,p))||a.gates[3];return {x:pt.x,z:pt.z,hdg:a.heading,site:s.heli?pt.name:pt.id,gate:s.heli?null:pt.id,runway:a.runways[0]};}
 if(s.road)return {x:a.x+190,z:a.z+250,hdg:0,site:'service apron',runway:null};
 if(s.heli){
  const point=padBusy(a)?{x:a.x+175,z:a.z+280}:a.helipad;
  return {...point,hdg:0,site:point===a.helipad?'helipad H1':'parking apron',runway:null};
 }
 const gate=pickGate(a,s,p);
 if(gate)return {x:gate.x,z:gate.z,hdg:gate.hdg,site:gate.id,gate:gate.id,runway:null};
 return {x:a.x+175,z:a.z+280,hdg:0,site:'parking apron',runway:null};
}
function spawnAtAirport(id,mode='recovery'){
 const a=portById(id);if(!a||a.carrier&&!carrierCompatible(mode==='new'?fleet[0]:spec(p.aircraft))&&!spec(p.aircraft).road)return false;
 if(mode==='new'){p=start();cameraMode=0;}
 else if(mode!=='recovery')return false;
 const s=spec(p.aircraft),pos=spawnLocation(a,s),oldFuel=p.fuel;
 Object.assign(p,{x:pos.x,z:pos.z,y:groundHeight(s)+(a.carrier?DECK_Y:0),hdg:pos.hdg,pitch:0,bank:0,speed:0,vy:0,throttle:0,ground:true,crashed:false,gear:true,flaps:false,autopilot:null,emergency:null,airborneSeconds:0,nextFlightEmergency:65+Math.random()*55,mission:null,refuel:null,flareCount:6,arcadeCharges:6,carrierClearance:null,rescueHold:false,rotationReady:false,landingRating:'',atcStage:'idle',doorOpen:false,taxiRunway:null,taxiPath:[],taxiIndex:0,takeoffRoll:null,landedRunway:null,assignedGate:pos.gate||null,airCrash:null,fuel:mode==='new'?100:Math.max(oldFuel,18),selectedRunway:(pos.runway||a.runways[0]).id});
 for(const c of carriers)for(const e of c.elevators)if(e.owner==='player')e.owner=null;p.carrierControl=null;p.deckWalk=null;p.carrierTransfer=null;p.carrierAircraftLevel='deck';p.carrierRequest=null;p.carrierRequestReady=0;p.carrierTaxi=null;p.carrierRollStart=null;clearPlayerClearance();firstSpawnPending=false;hasSavedFlight=true;
 setMesh();camera.position.set(p.x,p.y+18,p.z+45);drawPlayer(1);
 $('camera').textContent='Camera · '+['Chase','Cockpit','Overview'][cameraMode];
 radio(a.id+(s.road?' Ground: rescue unit at the service apron.':s.heli?' Tower: helicopter ready at '+pos.site+'.':' Tower: aircraft ready at '+pos.site+'. Request clearance (R).'));
 closeModal();save(true);ui();toast('Spawned at '+a.name+' · '+pos.site+'.');return true;
}
function showAirportPicker(mode='recovery'){
 const isNew=mode==='new',s=isNew?fleet[0]:spec(p.aircraft),closest=nearestAirport();
 menu='spawn-'+mode;setPaused(true);$('modal').hidden=false;$('close').hidden=firstSpawnPending&&isNew;
 $('modalKicker').textContent=isNew?'START A FLIGHT':'AIRCRAFT SPAWN / RECOVERY';$('modalTitle').textContent='Choose your airport';$('tabs').innerHTML='';
 const note=isNew?'Start a new sandbox with the free Cessna 182RG Skylane. Pick any airport.':p.crashed?'Recover at an airport of your choice for free. Your fleet and balance are kept.':'Move your current '+s.name+' to any airport for free. Your fleet and balance are kept.';
 const rows=(s.road?[...airports,...carriers]:playerAirports(s)).map(a=>{const open=a.runways.filter(r=>!runwayBusy(r,null,true)).length;return '<article class="spawn-card'+(a.military?' military-spawn':'')+'"><div class="spawn-card-head"><span class="spawn-code">'+a.id+'</span>'+(!isNew&&a===closest?'<span class="tag">NEAREST</span>':'')+'</div><h3>'+a.name+'</h3><p>'+a.kind+'</p><p class="spawn-details">'+(a.carrier?'1,380 m moving deck · 4 helipads':a.runways.length+' runways · H1 helipad')+(!isNew?' · '+(dist(p,a)/1000).toFixed(1)+' km':'')+'</p><p class="spawn-strip">'+(s.road?'Service apron':s.heli?'Helipad H1':a.military?'Military stand · '+open+' clear runways':'Gate / parking apron · '+open+' clear runways')+'</p><button data-spawn-airport="'+a.id+'">Spawn here</button></article>';}).join('');
 $('modalContent').innerHTML='<p class="note">'+note+(!isNew&&(p.mission||p.emergency)?' <strong>Active contracts and onboard emergencies will be cancelled.</strong>':'')+'</p><div class="spawn-grid">'+rows+'</div>'+(!firstSpawnPending?'<div class="dialog-footer"><button id="abortSpawn">Cancel</button></div>':'');
 $('modalContent').querySelectorAll('[data-spawn-airport]').forEach(b=>b.onclick=()=>spawnAtAirport(b.dataset.spawnAirport,mode));
 if(!firstSpawnPending)$('abortSpawn').onclick=closeModal;
}
function showRecovery(){if(p.airCrash){toast('Aircraft falling — recovery available after impact.');return;}showAirportPicker('recovery');}
function cycleCamera(){cameraMode=(cameraMode+1)%3;$('camera').textContent='Camera · '+['Chase','Cockpit','Overview'][cameraMode];toast(['Chase camera','Cockpit view','Overhead view'][cameraMode]);}
function keyAction(code){if(code==='KeyN'){declareMayday();return;}if(code==='KeyZ'){if(carrierCrewMode())boardCarrierAircraft();else exitCarrierAircraft();return;}if(carrierCrewMode()){if(code==='KeyE')carrierInteract();else if(code==='KeyC')cycleCamera();return;}if(code==='KeyM'){toggleFuelHold();return;}if(code==='KeyU'){requestRefuel();return;}if(code==='KeyT'){connectRefuel();return;}if(code==='KeyV'){useFlare();return;}if(code==='KeyQ'){arcadePulse();return;}if(code==='KeyY'){requestGoAround();return;}if(code==='KeyB'){gateDoorToggle();return;}if(code==='KeyL'){cycleLamp();return;}if(code==='KeyH'){toggleAutopilot();return;}if(code==='KeyE')interact();if(code==='KeyX')toggleSiren();if(code==='KeyR')requestClearance();if(code==='KeyC')cycleCamera();if(code==='KeyG'){if(spec(p.aircraft).heli||spec(p.aircraft).road||spec(p.aircraft).fixedGear){toast('Landing gear is fixed on this vehicle.');return;}if(p.ground){toast('Landing gear must remain down on the ground.');return;}if(p.emergency?.kind==='gear'&&!p.emergency.mitigated){toast('Landing gear jammed. Hold J for backup extension.');return;}stopAutopilot();p.gear=!p.gear;toast(p.gear?'Landing gear lowered.':'Landing gear retracted.');}if(code==='KeyF'){if(spec(p.aircraft).heli||spec(p.aircraft).road){toast('This vehicle has no flaps.');return;}stopAutopilot();p.flaps=!p.flaps;toast(spec(p.aircraft).supersonic?(p.flaps?'Nose lowered · landing configuration.':'Nose raised · cruise configuration.'):(p.flaps?'Flaps extended — lower stall speed.':'Flaps retracted.'));}}
window.addEventListener('keydown',e=>{if(['SELECT','INPUT','TEXTAREA'].includes(e.target?.tagName))return;if(!controlKeys.has(e.code))return;e.preventDefault();if(e.code==='Escape'){if(menu)closeModal();else setPaused(!paused);return;}if(e.code==='KeyP'&&!e.repeat&&!menu){setPaused(!paused);return;}if(paused||menu)return;keys.add(e.code);if(!e.repeat)keyAction(e.code);});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();p.rescueHold=false;});document.querySelectorAll('[data-key]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(b.dataset.key));});
$('action').onclick=interact;$('action').addEventListener('pointerdown',e=>{let status=p.mission?.kind==='military'?militaryStatus():phaseStatus();if(status?.ready&&status.duration){p.rescueHold=true;$('action').setPointerCapture(e.pointerId);}});for(const event of ['pointerup','pointercancel','lostpointercapture'])$('action').addEventListener(event,()=>p.rescueHold=false);
$('faultMayday').onclick=requestClearance;$('maydayButton').onclick=()=>declareMayday();
$('faultAction').addEventListener('pointerdown',e=>{e.preventDefault();$('faultAction').setPointerCapture(e.pointerId);keys.add('KeyJ');});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('faultAction').addEventListener(event,()=>keys.delete('KeyJ'));
$('goAround').onclick=requestGoAround;$('cancelRunwayQueue').onclick=()=>cancelRunwayQueue();$('doorButton').onclick=gateDoorToggle;$('timeMode').onchange=e=>setLightMode(e.target.value);$('lampMode').onclick=cycleLamp;$('autopilot').onclick=toggleAutopilot;$('runwaySelect').onchange=e=>selectRunway(e.target.value);$('dispatch').onclick=openDispatch;$('services').onclick=openServices;$('radioButton').onclick=requestClearance;$('camera').onclick=cycleCamera;$('reset').onclick=showRecovery;$('save').onclick=()=>save();$('pause').onclick=()=>{if(!menu)setPaused(!paused);};$('close').onclick=closeModal;
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true);});
const map=$('radar').getContext('2d'),att=$('attitude').getContext('2d');function groundRescueNav(){
 const m=p.mission,t=missionTarget();if(!spec(p.aircraft).road||m?.rescueKind!=='runway'||!t||!['foam','towattach','towdrive','towrelease'].includes(m.phase))return null;
 const d=dist(p,t),bearing=Math.atan2(t.x-p.x,-(t.z-p.z)),angle=wrap(bearing-p.hdg)/rad;
 return {target:t,d,bearing:(Math.round(bearing/rad)+360)%360,turn:d<10?'AT TARGET':Math.abs(angle)<15?'STRAIGHT AHEAD':Math.abs(angle)>150?'BEHIND YOU':angle>0?'TURN RIGHT':'TURN LEFT',towing:['towdrive','towrelease'].includes(m.phase)};
}
function drawCarrierInteriorRadar(c){
 const w=p.deckWalk,px=x=>155+x*.93,pz=z=>122+z*.145;
 $('radarTitle').textContent='CARRIER INTERIOR · LOWER DECK';map.clearRect(0,0,310,244);map.fillStyle='#132b36';map.fillRect(0,0,310,244);
 map.fillStyle='#334e58';map.fillRect(px(-116),pz(-738),232*.93,1476*.145);map.fillStyle='#58717a';map.fillRect(px(-112),pz(-440),224*.93,880*.145);
 map.fillStyle='#263c47';for(const r of c.walkObstacles)map.fillRect(px(r.x-r.w/2),pz(r.z-r.d/2),r.w*.93,Math.max(1,r.d*.145));
 map.font='bold 9px sans-serif';map.fillStyle='#bddbe5';map.fillText('FLIGHT OPERATIONS',px(-72),pz(-650));map.fillText('AIRCRAFT HANGAR',px(-63),pz(-35));map.fillText('CREW QUARTERS',px(-61),pz(675));
 for(const e of c.elevators){map.fillStyle=e.owner?'#d5a950':'#72cfb5';map.fillRect(px(e.x-e.w/2),pz(e.z-e.d/2),e.w*.93,e.d*.145);map.fillStyle='#132b36';map.fillText(e.name,px(e.x-20),pz(e.z)+3);}
 for(const st of c.stairs){map.fillStyle='#f4c761';map.fillRect(px(st.x)-4,pz(st.z)-4,8,8);}
 if(p.carrierAircraftLevel==='hangar'||p.carrierTransfer){const l=carrierLocal(c,p.x,p.z);map.fillStyle='#85d5f4';map.beginPath();map.arc(px(l.x),pz(l.z),4,0,Math.PI*2);map.fill();}
 map.fillStyle='#fff3a5';map.beginPath();map.arc(px(w.x),pz(w.z),5,0,Math.PI*2);map.fill();map.strokeStyle='#fff3a5';map.lineWidth=2;map.beginPath();map.moveTo(px(w.x),pz(w.z));map.lineTo(px(w.x)+Math.sin(w.hdg)*10,pz(w.z)-Math.cos(w.hdg)*10);map.stroke();
}
function drawRadar(){if(p.carrierControl==='bridge'&&carrierForPlayer()){drawShipyardRadar(carrierForPlayer());return;}if(p.carrierControl==='walk'&&walkLevel()==='hangar'&&carrierForPlayer()){drawCarrierInteriorRadar(carrierForPlayer());return;}let w=310,h=244,nav=groundRescueNav(),hold=activeHoldPlan(),join=activeApproachJoin(),fuelBounds=refuelRadarBounds(w,h),bounds=holdingRadarBounds(hold,join,w,h)||fuelBounds,local=!!(nav&&nav.d<2600||playerFixed()&&p.ground),aLocal=nearestAirport(),field=aLocal.fieldBounds,scale=bounds?bounds.scale:local?nav?clamp(185/(nav.d+350),.055,.19):Math.min((w-32)/(field.maxX-field.minX+160),(h-32)/(field.maxZ-field.minZ+160)):.0117,cx=bounds?bounds.cx:local?nav?(p.x+nav.target.x)/2:(field.maxX+field.minX)/2:0,cz=bounds?bounds.cz:local?nav?(p.z+nav.target.z)/2:(field.maxZ+field.minZ)/2:0,px=x=>w/2+(x-cx)*scale,pz=z=>h/2+(z-cz)*scale;$('radarTitle').textContent=hold?'HOLDING PATTERN':join?'FINAL APPROACH MAP':fuelBounds?'REFUELLING FORMATION':local?(nav?'LOCAL RESCUE MAP':'AIRPORT TAXI MAP'):'REGIONAL RADAR';map.clearRect(0,0,w,h);map.fillStyle='#12323b';map.fillRect(0,0,w,h);map.fillStyle='#284a41';map.fillRect(0,0,px(5650),h);map.fillStyle='#567b60';map.fillRect(px(island.x-island.w/2),pz(island.z-island.d/2),island.w*scale,island.d*scale);map.fillStyle='#91abb2';map.fillRect(px(5650),pz(shipyard.z-2150),400*scale,4300*scale);map.font='bold 10px system-ui';map.fillText('SHIPYARD',px(5650)+4,pz(shipyard.z));for(const c of carriers){map.fillStyle='#c1cbd3';map.fillRect(px(c.x)-3,pz(c.z)-6,6,12);map.font='bold 10px system-ui';map.fillText(c.id,px(c.x)+5,pz(c.z));}map.strokeStyle='#6a928522';const step=local?200:fuelBounds&&scale>.075?250:bounds?1000:2000;for(let x=-10000;x<10000;x+=step){map.beginPath();map.moveTo(px(x),0);map.lineTo(px(x),h);map.stroke();}for(let z=-10000;z<10000;z+=step){map.beginPath();map.moveTo(0,pz(z));map.lineTo(w,pz(z));map.stroke();}
 if(local){map.fillStyle='#6d7978';for(const b of buildingBoxes){map.fillRect(px(b.x-b.w/2),pz(b.z-b.d/2),Math.max(1,b.w*scale),Math.max(1,b.d*scale));}for(const a of airports){for(const r of a.runways){for(const path of [r.taxiIn,r.taxiOut]){map.strokeStyle='#91a9a4';map.lineWidth=1.5;map.beginPath();path.forEach((point,i)=>i?map.lineTo(px(point.x),pz(point.z)):map.moveTo(px(point.x),pz(point.z)));map.stroke();}}}}
 if(local&&playerFixed()){for(const a of airports)for(const g of a.gates){map.fillStyle=p.assignedGate===g.id?'#5be9ef':'#a9b6bb';map.fillRect(px(g.x)-3,pz(g.z)-3,6,6);map.font='9px system-ui';map.fillText(g.id.split('-')[1],px(g.x)+5,pz(g.z)+3);}if(p.taxiPath?.length){map.strokeStyle='#ffd05b';map.lineWidth=2.5;map.beginPath();map.moveTo(px(p.x),pz(p.z));for(const v of p.taxiPath.slice(p.taxiIndex))map.lineTo(px(v.x),pz(v.z));map.stroke();}}
 if(hold||join)drawHoldingRadar(hold,join,px,pz);else if(!local)drawMilitaryRadar(px,pz);
 let target=navigationTarget();if(target){map.setLineDash([6,5]);map.strokeStyle=hold?'#ffcf71':join?'#65f1bd':target.kind==='military-checkpoint'?'#b3afff':'#55e5f3';map.lineWidth=1.5;map.beginPath();map.moveTo(px(p.x),pz(p.z));map.lineTo(px(target.x),pz(target.z));map.stroke();map.setLineDash([]);}
 for(let a of airports){for(let r of a.runways){let head=runwayPoint(r,0,-r.length/2),tail=runwayPoint(r,0,r.length/2);map.strokeStyle=runwayIncident(r)?'#ff826c':r.id===p.selectedRunway?'#57e2ec':'#b6d1d6';map.lineWidth=local?Math.max(3,r.width*scale):2.6;map.beginPath();map.moveTo(px(head.x),pz(head.z));map.lineTo(px(tail.x),pz(tail.z));map.stroke();if(local&&a===aLocal){map.font='bold 9px system-ui';map.fillStyle=r.id===p.selectedRunway?'#69f1f4':'#d0d9dc';map.fillText(r.number,px(tail.x)+4,pz(tail.z)+9);map.fillText(r.reciprocal,px(head.x)+4,pz(head.z)-4);}}map.fillStyle=a.military?'#c3bfff':'#f4f7f4';map.font='bold 12px system-ui';map.fillText(a.id,px(a.x)+8,pz(a.z)+4);if(nav){if(local){map.fillStyle='#49696c';map.fillRect(px(a.helipad.x-31),pz(a.helipad.z-31),62*scale,62*scale);map.fillStyle='#b6c6cc';map.font='bold 9px system-ui';map.fillText('H1',px(a.helipad.x)-5,pz(a.helipad.z)+3);map.strokeStyle='#78b8ac';map.lineWidth=2;map.beginPath();map.moveTo(px(a.x+105),pz(a.z+280));map.lineTo(px(a.x+105),pz(a.recoveryBay.z));map.lineTo(px(a.recoveryBay.x),pz(a.recoveryBay.z));map.stroke();}const bay=a.recoveryBay;map.fillStyle=target?.id===bay.id?'#63f6d9':'#478e83';map.fillRect(px(bay.x)-Math.max(4,bay.w*scale/2),pz(bay.z)-Math.max(4,bay.d*scale/2),Math.max(8,bay.w*scale),Math.max(8,bay.d*scale));map.font='bold 10px system-ui';map.fillStyle='#c4fff5';map.fillText('BAY',px(bay.x)+8,pz(bay.z)+4);}if(spec(p.aircraft).heli){map.fillStyle='#8af1c0';map.font='bold 10px system-ui';map.fillText('H',px(a.helipad.x)+6,pz(a.helipad.z)+15);}}
 for(const c of carriers){map.save();map.translate(px(c.x),pz(c.z));map.rotate(c.heading);map.fillStyle='#587b8b';map.fillRect(-c.width*scale/2,-c.length*scale/2,Math.max(3,c.width*scale),Math.max(6,c.length*scale));map.fillStyle=carrierDeckClosed(c)?'#f66b6b':'#bcd7e2';map.fillRect(-47*scale-2,-c.runways[0].length*scale/2,Math.max(2,100*scale),c.runways[0].length*scale);map.fillStyle='#8de3c2';for(const h of c.helipads)map.fillRect(h.lx*scale-2,h.lz*scale-2,Math.max(2,45*scale),Math.max(2,45*scale));map.restore();map.font='bold 10px system-ui';map.fillStyle='#9be5f5';map.fillText(c.id,px(c.x)+7,pz(c.z)+4);}
 for(let q of traffic){if(q.phase==='wrecked')continue;map.save();map.translate(px(q.x),pz(q.z));map.rotate(q.hdg);map.fillStyle=q.sp.refuelTanker?'#43eede':q.sp.military?'#b7b5ff':q.sp.road?'#ff937d':q.sp.heli?'#9aeac0':'#ffdda6';if(q.sp.road){map.fillRect(-3,-3,6,6);}else if(q.sp.heli){map.fillRect(-1.3,-5,2.6,10);map.fillRect(-5,-1,10,2);}else{map.beginPath();map.moveTo(0,-5);map.lineTo(4,4);map.lineTo(0,2);map.lineTo(-4,4);map.closePath();map.fill();}map.restore();if(q.sp.refuelTanker&&q.phase==='refuelling'&&!local){map.fillStyle='#5bf4da';map.font='bold 9px system-ui';map.fillText('TANKER',px(q.x)+7,pz(q.z)-5);}}
 for(const i of p.incidents){const selected=p.mission?.incidentId===i.id;if(selected&&nav?.towing)continue;map.fillStyle=selected?'#ffd074':'#ff7569';map.beginPath();map.arc(px(i.x),pz(i.z),selected?6:4+Math.sin(clock*4),0,Math.PI*2);map.fill();map.strokeStyle=selected?'#fff4b6':'#692f2c';map.stroke();map.font='bold 10px system-ui';map.fillText(({wildfire:'FIRE',maritime:'SEA',runway:'RWY',transfer:'MED',medical:'MED',search:'SAR',supply:'DROP'})[i.kind]||'SOS',px(i.x)+7,pz(i.z)-5);}
 if(fuelBounds&&!hold&&!join)drawRefuelRadar(px,pz,scale);
 if(nav?.towing){const m=p.mission;map.strokeStyle='#ffcc77';map.lineWidth=1.6;map.beginPath();map.moveTo(px(p.x),pz(p.z));map.lineTo(px(m.towX??p.x),pz(m.towZ??p.z));map.stroke();map.fillStyle='#ffc87a';map.fillRect(px(m.towX??p.x)-3,pz(m.towZ??p.z)-3,6,6);}
 map.save();map.translate(clamp(px(p.x),5,w-5),clamp(pz(p.z),5,h-5));map.rotate(p.hdg);map.strokeStyle='#062b3d';map.fillStyle='#54e9f5';map.lineWidth=2;map.beginPath();map.moveTo(0,-11);map.lineTo(4,-2);map.lineTo(10,3);map.lineTo(9,5);map.lineTo(2,3);map.lineTo(0,9);map.lineTo(-2,3);map.lineTo(-9,5);map.lineTo(-10,3);map.lineTo(-4,-2);map.closePath();map.stroke();map.fill();map.restore();map.strokeStyle='#9fc2ce';map.fillStyle='#c4d7db';map.font='10px system-ui';map.fillText('N',12,14);map.beginPath();map.moveTo(15,20);map.lineTo(15,40);map.stroke();map.beginPath();const barM=fuelBounds&&scale>.09?250:bounds?(scale>.045?1000:2000):local?(scale>.12?200:500):3000,len=barM*scale;map.moveTo(w-12-len,h-13);map.lineTo(w-12,h-13);map.stroke();map.fillText(local?barM+' m':(barM/1000)+' km',w-44,h-18);
}
function drawAttitude(){let w=112,h=84;att.clearRect(0,0,w,h);att.save();att.beginPath();att.arc(w/2,h/2,40,0,Math.PI*2);att.clip();att.translate(w/2,h/2);att.rotate(-p.bank);let shift=p.pitch*60;att.fillStyle='#5396c9';att.fillRect(-150,-160+shift,300,160);att.fillStyle='#886343';att.fillRect(-150,shift,300,160);att.strokeStyle='#fff';att.lineWidth=2;att.beginPath();att.moveTo(-100,shift);att.lineTo(100,shift);att.stroke();att.lineWidth=1;for(let i=-3;i<=3;i++)if(i){att.beginPath();att.moveTo(-11,shift+i*13);att.lineTo(11,shift+i*13);att.stroke();}att.restore();att.strokeStyle='#ffe47a';att.lineWidth=2.5;att.beginPath();att.moveTo(19,42);att.lineTo(42,42);att.lineTo(47,47);att.lineTo(56,42);att.lineTo(65,47);att.lineTo(70,42);att.lineTo(93,42);att.stroke();att.strokeStyle='#96afbe';att.lineWidth=1;att.beginPath();att.arc(56,42,40,0,Math.PI*2);att.stroke();}
function ui(){updateTimeHUD();updateMilitaryMarker();updateMilitaryExtras();updateWaitingUI();
 const gate=playerGate(),op=airportNavigation(),s0=spec(p.aircraft),rw=airportOfRunway(p.x,p.z),run=p.ground&&carrierForPlayer()&&!s0.heli?carrierLaunchState(carrierForPlayer(),s0):rw&&p.ground&&p.takeoffRoll?takeoffState(rw,s0):null;
 $('doorButton').hidden=!playerFixed()&&!carrierForPlayer();$('doorButton').disabled=(!gate&&(!carrierForPlayer()||playerFixed()&&p.carrierAircraftLevel!=='hangar'))||carrierCrewMode();$('doorButton').textContent=(p.doorOpen?'Close aircraft door':'Open aircraft door')+' (B)';
 const stage=p.atcStage,holdStatus=holdingStatus(),opEl=$('atcOps');opEl.hidden=!playerFixed();
 const queue=p.runwayRequest,place=queuePosition(),queuedRunway=runwayById(queue?.runway);$('cancelRunwayQueue').hidden=!place;$('goAround').hidden=!(playerFixed()&&!p.ground&&p.atc&&stage==='landing'&&!p.crashed);
 const conflict=atcTrafficConflict();let text=stage==='departure'?'CLEARED FOR TAKEOFF · '+(rw?runwayDirectionFor(rw,p.clearanceDirection):'LINE UP'):stage==='taxi'?'TAXI · HOLD SHORT':stage==='landing'?'CLEARED TO LAND · '+runwayDirectionFor(runwayById(p.clearanceRunway)||selectedRunway(),p.clearanceDirection):stage==='taxi-in'?'TAXI TO '+(p.assignedGate||'GATE'):stage==='arrived'?'LANDING COMPLETE · R: GATE':p.ground?'R: REQUEST TAXI CLEARANCE':'R: REQUEST LANDING CLEARANCE';
 if(place&&queuedRunway)text=(queue.kind==='departure'?'HOLD SHORT':'HOLD CLEAR')+' · RWY '+runwayDirectionFor(queuedRunway,queue.dir)+' · QUEUE #'+place+' · '+(place-1)+' AHEAD'+(runwayIncident(queuedRunway)?' · CLOSED':runwayUnavailable(queuedRunway,queue.priority)?' · RUNWAY BUSY':'')+(queue.kind==='arrival'&&dist(p,queuedRunway)>7800?' · RETURN TO AIRPORT':'')+(queue.readyAfter>p.time?' · GO-AROUND '+Math.ceil(queue.readyAfter-p.time)+'s':'')+' · AUTO CLEARANCE';
 if(run)text+=' · ROLL '+Math.round(run.distance)+' / '+Math.round(run.need)+' m'+(run.ready?' · ROTATE':'');
 else if(op&&p.ground)text+=' · '+op.id+' '+Math.round(dist(p,op))+' m';
 if(gate)text+=' · '+gate.id+(p.doorOpen?' DOOR OPEN':' DOOR CLOSED');
 if(conflict){text+=' · TRAFFIC '+conflict.q.call+' '+(conflict.dy>0?'ABOVE':'BELOW');if(clock-(p.lastTrafficAlert||-100)>5){p.lastTrafficAlert=clock;radio(nearestAirport().id+' Tower: TRAFFIC ALERT '+conflict.q.call+' nearby. Change heading or altitude manually.');}}
 opEl.textContent=text;$('radioButton').textContent=place?'Queued · waiting for clearance':(s0.road?'Contact ground (R)':s0.heli?'Request helipad (R)':p.ground?stage==='arrived'||stage==='taxi-in'?'Request gate (R)':stage==='taxi'?'Taxi to hold point · auto queue':'Contact ground / tower (R)':'Request landing (R)');
 let a=nearestAirport(),atcA=atcAirportForPlayer(),s=spec(p.aircraft),r=selectedRunway(atcA),busy=runwayBusy(r,null,true),h=(Math.round(p.hdg/rad+360)%360)||360;let alt=Math.round(agl()*3.28084);$('airport').textContent=a.name.toUpperCase();$('clearance').textContent=s.road?'GROUND CONTROL':s.heli?'HELIPAD H1 · '+(padBusy(a)?'OCCUPIED':'CLEAR'):'RWY '+(queue?.runway===r.id?runwayDirectionFor(r,queue.dir):p.atc&&p.clearanceRunway===r.id?runwayDirectionFor(r,p.clearanceDirection):runwayDirection(r))+' · '+(runwayIncident(r)?'CLOSED · SOS':busy?'OCCUPIED':'CLEAR');$('clearance').classList.toggle('hold',s.road?false:s.heli?padBusy(a):busy);$('cash').textContent=fmt(p.cash);$('planeName').textContent=s.name;$('role').textContent=s.role;$('throttle').textContent=Math.round(p.throttle*100)+'%';$('throttleBar').style.width=(p.throttle*100)+'%';$('fuel').textContent=Math.round(p.fuel)+'%';$('fuelBar').style.width=p.fuel+'%';$('gear').textContent=s.road?'FIRE ENGINE':s.heli?'FIXED SKIDS':s.fixedGear?'FIXED GEAR':p.gear?'GEAR DOWN':'GEAR UP';$('flightStatus').textContent=p.crashed?'DAMAGED':p.ground?'ON GROUND':p.flaps?(s.supersonic?'NOSE DOWN':'FLAPS DOWN'):'AIRBORNE';$('speedLabel').textContent=s.road?'GROUND SPEED':'AIRSPEED';$('speedUnit').textContent=s.road?' KM/H':s.supersonic?' KT · M '+(Math.abs(p.speed)/343).toFixed(2):' KTS';$('speed').textContent=Math.round(Math.abs(p.speed)*(s.road?3.6:1.94384));$('altitude').textContent=alt;$('heading').textContent=String(h).padStart(3,'0')+'°';$('compass').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(h/45)%8];$('vspeed').textContent=Math.round(p.vy*196.85/10)*10;$('location').textContent=a.id+' · '+(p.ground?'GROUND':'EN ROUTE');$('heliHint').textContent=s.road?'Truck: W/S throttle · arrows steer · Space brakes.':s.heli?'Heli: 46–54% hover · ↑ moves forward · Space descends.':s.supersonic?'Concorde: F nose / approach config · Space speed brake.':playerFixed()&&!p.ground?'Space: in-flight speed brake.':'';
 const apButton=$('autopilot'),ap=p.autopilot;apButton.disabled=(!ap&&(s.road||p.ground||p.crashed||!!p.emergency));apButton.classList.toggle('engaged',!!ap);apButton.ariaPressed=String(!!ap);
 apButton.textContent=fuelHoldEnabled()?'REFUEL HOLD ON · M/H: OFF':ap?'AP ON · '+String((Math.round(ap.heading/rad+360)%360)||360).padStart(3,'0')+'° · '+Math.round((ap.altitude-groundHeight(s))*3.28084)+' ft':s.road?'Autopilot unavailable':p.ground?'Autopilot · airborne only':'Autopilot OFF (H)';
 const fault=flightEmergencyStatus();$('onboardEmergency').hidden=!fault;$('maydayButton').hidden=s.road||p.crashed||p.ground&&!p.emergency||carrierCrewMode();$('maydayButton').textContent=p.emergency?.declared?'MAYDAY declared · contact ATC (N)':'Declare MAYDAY (N)';
 if(fault){$('faultTitle').textContent=fault.title;$('faultText').textContent=fault.text;$('faultAction').textContent='Hold J · '+fault.action;$('faultAction').disabled=!fault.ready;$('faultFill').style.width=(fault.duration?clamp(fault.progress/fault.duration,0,1)*100:0)+'%';$('faultProgress').textContent=fault.duration?Math.floor(fault.progress)+' / '+fault.duration+' s':'';$('faultMayday').textContent=p.emergency.declared?'Mayday declared · request clearance (R)':'Declare MAYDAY (R)';}
 const guide=$('flightGuide');if(fuelHoldEnabled()){const cfg=fuelHoldTargets();guide.textContent='REFUEL HOLD · '+cfg.kt+' KT · '+cfg.ft.toLocaleString()+' FT · MANUAL STEER';}else if(s.road)guide.textContent='GROUND RESPONSE · '+Math.round(p.speed*3.6)+' km/h'+(sirenOn?' · SIREN ON':'');else if(s.heli)guide.textContent='LIFT · '+(p.throttle>.54?'CLIMB':p.throttle<.46?'DESCEND':'HOVER POWER');else if(p.ground)guide.textContent=run?('RUNWAY ROLL · '+Math.round(run.distance)+' / '+Math.round(run.need)+' m · '+(run.ready?'ROTATE':'CONTINUE ROLL')):(p.speed<2?p.landingRating:'')||('ROTATE '+Math.round(rotationSpeed(s)*1.94384)+' KT · '+(s.supersonic?(p.flaps?'NOSE LOWERED':'F: TAKEOFF CONFIG'):(p.flaps?'FLAPS SET':'F: TAKEOFF FLAPS')));else guide.textContent='APPROACH '+Math.round(approachSpeed(s)*1.94384)+' KT · STALL '+Math.round(runwaySpd(s)*1.94384)+' KT';
 $('dispatch').textContent='SOS dispatch · '+p.incidents.length;
 const active=r,local=runwayLocal(active,p.x,p.z),align=runwayHeadingError(active,p.hdg)/rad;
 let approachDist=Math.max(20,Math.abs(local.z)-active.length/2),desiredAlt=Math.tan(3*rad)*approachDist,glide=agl()-desiredAlt;
 $('approach').hidden=!holdStatus&&(s.road||s.heli||p.ground||Math.abs(local.x)>350||Math.abs(local.z)>active.length/2+2200||align>45);$('approach').classList.toggle('holding',!!holdStatus?.hold);$('approach').classList.toggle('joining',!!holdStatus?.join);
 for(const entry of papiLights){const pos=runwayLocal(entry.r,p.x,p.z);const dz=pos.z*entry.side-entry.r.length/2;const angle=dz>10?Math.atan2(agl(),dz)/rad:3;const red=angle<2.3?4:angle<2.8?3:angle<=3.2?2:angle<=3.7?1:0;entry.lights.forEach((l,k)=>{const c=k<red?0xe94332:0xffffff;l.material.color.setHex(c);l.material.emissive.setHex(c);});}
 for(const entry of runwaySignals){let color=runwayIncident(entry.r)?0xff4839:trafficOnRunway(entry.r)?0xffbb38:0x52e6ba;entry.signals.forEach(l=>{l.material.color.setHex(color);l.material.emissive.setHex(color);});}
 const selector=$('runwaySelect');$('runwayPicker').hidden=s.heli||s.road;$('atcType').textContent=s.road?'GROUND CONTROL':s.heli?(s.military?'MIL HELICOPTER · H1':'HELICOPTER CONTROL · H1'):(s.military||atcA.military?'MILITARY FLIGHT CONTROL':'FIXED-WING CONTROL');$('atcPad').hidden=!s.heli;$('atcPad').textContent='Helipad H1 · '+(padBusy(a)?'OCCUPIED':p.atc&&p.clearancePad===a.helipad.id&&p.clearanceUntil>p.time?'CLEARED':'AVAILABLE');const sig=atcA.runways.map(v=>v.id+':'+runwayIncident(v)+':'+trafficOnRunway(v)+':'+queueCount(v)+':'+playerRunwayReserved(v)).join('|');
 if(selector.dataset.sig!==sig){selector.innerHTML=atcA.runways.map(v=>'<option value="'+v.id+'">'+runwayName(v)+' · '+v.length+'m · '+(runwayIncident(v)?'CLOSED':trafficOnRunway(v)||playerRunwayReserved(v)?'BUSY':'CLEAR')+(queueCount(v)?' · Q '+queueCount(v):'')+'</option>').join('');selector.dataset.sig=sig;}
 selector.value=r.id;$('runwayCount').textContent=atcA.id+' · '+atcA.runways.filter(v=>!runwayBusy(v,null,true)&&!playerRunwayReserved(v)).length+' / '+atcA.runways.length+' CLEAR · '+atcA.runways.reduce((n,v)=>n+queueCount(v),0)+' queued';
 $('approach').textContent='RWY '+runwayDirection(active)+' · '+(glide>30?'HIGH':glide<-20?'LOW':'ON GLIDE PATH')+' · '+(align<15&&Math.abs(local.x)<35?'ALIGNED':'ALIGN RUNWAY')+' · '+(p.gear?'GEAR DOWN':'GEAR UP')+' · '+(s.supersonic?(p.flaps?'NOSE LOWERED':'F: LANDING CONFIG'):(p.flaps?'FLAPS SET':'EXTEND FLAPS'))+' · '+(p.speed>runwaySpd(s)*1.65?'TOO FAST':p.speed<runwaySpd(s)*1.1?'SLOW':'SPEED GOOD');

 if(holdStatus)$('approach').textContent=holdStatus.title+'\n'+holdStatus.detail+'\n'+holdStatus.instruments;
 else if(!p.ground&&playerFixed()&&p.atcStage==='landing'&&p.atc&&p.speed>approachSpeed(s)*1.35){$('approach').hidden=false;$('approach').textContent='CLEARED TO LAND · TOO FAST — REDUCE THROTTLE + SPACE · Y: GO AROUND';}
 let m=p.mission,target=missionTarget(),act=$('action'),progress=$('rescueProgress'),status=m?.kind==='rescue'?phaseStatus():m?.kind==='military'?militaryStatus():null;progress.hidden=!status||!status.duration;
 const groundNav=groundRescueNav();$('fireJobSteps').hidden=!groundNav;$('groundNav').hidden=!groundNav;
 if(groundNav){const n=groundNav;$('fireStep1').classList.toggle('done',n.towing);$('fireStep1').classList.toggle('current',!n.towing);$('fireStep2').classList.toggle('current',n.towing);$('groundNav').textContent=(n.towing?'TOW ATTACHED · RECOVERY BAY':'BURNING AIRCRAFT')+' · '+(n.d>=1000?(n.d/1000).toFixed(1)+' km':Math.round(n.d)+' m')+' · '+(status?.ready&&n.towing?'STOPPED — UNLOAD (E)':n.turn+' ('+String(n.bearing).padStart(3,'0')+'°)');}
 for(const entry of recoveryBayLights){const active=groundNav?.towing&&groundNav.target.id===entry.bay.id;entry.lights.forEach((l,k)=>l.material.emissiveIntensity=active?2.2+Math.sin(clock*6+k)*.9:lerp(.5,2.0,nightLevel));}

 if(!m){const n=nearestIncident();$('missionTitle').textContent='Free flight';$('missionDesc').textContent='Explore the region or accept passenger, cargo or SOS work.';$('missionMeta').textContent=n?p.incidents.length+' SOS calls · nearest '+(dist(p,n)/1000).toFixed(1)+' km':'';act.textContent='Open airport services';}
 else if(status){$('missionTitle').textContent=m.title;$('missionDesc').textContent=status.text;$('missionMeta').textContent=(target?(dist(p,target)/1000).toFixed(2)+' km · ':'')+fmt(m.reward)+' · '+(status.ready?'READY':flexibleRescuePhase(m)?'ANY AIRPORT':'APPROACH');act.textContent=m.kind==='military'&&(m.militaryType==='training'&&m.phase==='route'||specialMilitary(m)&&['escort','support','refuel','engage','launch'].includes(m.phase))?status.action:(status.duration?'Hold E · ':'Press E · ')+status.action;if(status.duration){$('rescueFill').style.width=clamp(status.progress/status.duration*100,0,100)+'%';$('rescueLabel').textContent=Math.floor(status.progress)+' / '+status.duration+' s';}}
 else{$('missionTitle').textContent=m.title;$('missionDesc').textContent=m.phase==='board'?'Stop at origin gate, open door (B), press E to load.':m.gateService?'Land at '+(portById(m.dest)?.name||'destination')+', request gate (R), stop, open door (B), press E to unload.':'Land and stop at '+(target?.name||'destination')+'; press E to unload.';$('missionMeta').textContent=(target?(dist(p,target)/1000).toFixed(1)+' km · ':'')+fmt(m.reward)+' reward';act.textContent=m.phase==='board'?'Load at gate (E)':'Complete delivery (E)';}
 let warn=p.crashed?'AIRCRAFT DAMAGED':paused?'PAUSED':p.emergency?'MAYDAY · '+flightFaults[p.emergency.kind].title.toUpperCase():conflict?'TRAFFIC ALERT · ALTER COURSE':!p.ground&&!s.heli&&!s.road&&p.speed<runwaySpd(s)?'STALL · LOWER NOSE / ADD POWER':!p.ground&&p.y<25&&!p.gear?'LOW ALTITUDE · GEAR UP':p.fuel<8?'LOW FUEL':busy&&p.ground&&!s.road&&runwayContains(r,p.x,p.z,20,35)?'HOLD · RUNWAY OCCUPIED / CLOSED':'';
 $('warning').hidden=!warn;$('warning').textContent=warn;
 $('trafficCount').textContent=traffic.length+' AI · '+traffic.filter(q=>q.sp.military).length+' MIL · '+traffic.filter(q=>q.sp.heli).length+' HELI · '+traffic.filter(q=>q.sp.road).length+' GROUND';
 $('trafficList').innerHTML=traffic.slice().sort((q,r)=>dist(p,q)-dist(p,r)).slice(0,5).map(q=>'<div class="traffic-line"><span>'+q.call+' · '+(q.carrierId||airports[q.sp.road?q.from:q.to].id)+'<small class="ai-role">'+q.sp.name+' · '+q.role+'</small></span><span>'+(q.supporting?'Support pass':({cruise:Math.round(q.y*3.28)+' ft',holding:'Holding',landing:'Landing',parked:'Parked',takeoff:'Departure',goaround:'Go-around',approach:'Approach',taxiin:'Taxi in',taxiout:'Taxi out',helicruise:Math.round(q.y*3.28)+' ft',helihold:'Helipad hold',heliapproach:'H1 approach',heliparked:'H1 parked',helidepart:'Vertical departure',roadpatrol:'Ground patrol',roadresponse:'Runway response',refuelling:q.fuelMode==='rendezvous'?'Joining player':q.fuelMode==='return'?'Returning to orbit':'Tanker orbit'}[q.phase]||q.phase))+'</span></div>').join('');
 updateCarrierUI();drawRadar();drawAttitude();
 target=navigationTarget();if(!target&&s.heli&&p.atc&&p.clearancePad===a.helipad.id&&!p.ground)target=a.helipad;if(target&&(!p.ground||s.road||m?.kind==='rescue'||p.emergency||op)){let v=new T.Vector3(target.x,target.kind==='hold-air'||target.kind==='final-join'||target.kind==='military-checkpoint'||target.kind==='military-contact'||target.kind==='refuel-point'||target.kind==='carrier'?target.altitude+groundHeight(s):target.kind==='recoveryBay'?(portById(target.airport)?.carrier?DECK_Y+14:14):op&&p.ground?(carrierForPlayer()?DECK_Y+3:3):s.road?(carrierForPlayer()?DECK_Y+8:8):35,target.z).project(camera),t=$('target');if(v.z<1&&Math.abs(v.x)<.62&&Math.abs(v.y)<.72){t.hidden=false;t.classList.toggle('bay-target',target.kind==='recoveryBay');t.style.left=((v.x+1)*50)+'%';t.style.top=((1-v.y)*50)+'%';$('targetText').textContent=(target.kind==='recoveryBay'?'RECOVERY BAY':rescueTypes[target.kind]?.title||target.id||'RESCUE')+' · '+(s.road?Math.round(dist(p,target))+' m':(dist(p,target)/1000).toFixed(1)+' km');}else t.hidden=true;}else $('target').hidden=true;
}

// Arcade-only military missions and manually flown aerial formation service.
// Forgiving arcade refuelling: the AI flies the rendezvous, never the player's controls.
const FUEL_JOIN_GAP=170,FUEL_RATE=8,FUEL_GRACE=3;
function orbitPoint(q,d){
 const R=1050,L=5100,total=2*L+2*Math.PI*R;d=((d%total)+total)%total;
 let x,z,h;
 if(d<L){x=-L/2+d;z=-R;h=Math.PI/2;}else if((d-=L)<Math.PI*R){const a=d/R-Math.PI/2;x=L/2+Math.cos(a)*R;z=Math.sin(a)*R;h=a+Math.PI;}else if((d-=Math.PI*R)<L){x=L/2-d;z=R;h=-Math.PI/2;}else{d-=L;const a=d/R+Math.PI/2;x=-L/2+Math.cos(a)*R;z=Math.sin(a)*R;h=a+Math.PI;}
 const slot=q.refuelSlot||0;return {x:(slot?-1600:1100)+x,z:(slot?-4900:6800)+z,y:slot?1020:740,speed:88,hdg:wrap(h)};
}
function refuelLimits(s=spec(p.aircraft)){return {min:Math.max(60,s.stall*1.2),max:Math.min(145,s.max*.88)};}
function fuelPilotSpeed(s=spec(p.aircraft)){const lim=refuelLimits(s);return clamp(p.speed,lim.min,lim.max);}
function forwardGap(a,b){return (a.x-b.x)*Math.sin(b.hdg)-(a.z-b.z)*Math.cos(b.hdg);}
function behind(q,offset=FUEL_JOIN_GAP){return {x:q.x-Math.sin(q.hdg)*offset,z:q.z+Math.cos(q.hdg)*offset,y:q.y-10,hdg:q.hdg,speed:q.speed};}
function servicePosition(owner,offset,alt){return {x:clamp(owner.x+Math.sin(owner.hdg)*offset,-10700,10700),z:clamp(owner.z-Math.cos(owner.hdg)*offset,-10700,10700),y:Math.max(100,owner.y+alt),hdg:owner.hdg,speed:fuelPilotSpeed()};}
// Velocity guidance with finite turn, acceleration and climb rates, including when the player changes course.
function followFuelPosition(q,target,dt,maxSpeed=205){
 if(dt<=0)return;
 const dx=target.x-q.x,dz=target.z-q.z,gain=.25;
 let vx=Math.sin(target.hdg)*target.speed+dx*gain,vz=-Math.cos(target.hdg)*target.speed+dz*gain;
 if(Math.abs(q.x)>10750&&Math.sign(vx)===Math.sign(q.x))vx=-Math.sign(q.x)*75;
 if(Math.abs(q.z)>10750&&Math.sign(vz)===Math.sign(q.z))vz=-Math.sign(q.z)*75;
 const wish=clamp(Math.hypot(vx,vz),50,maxSpeed),heading=Math.hypot(vx,vz)>1?Math.atan2(vx,-vz):target.hdg;
 q.hdg=wrap(q.hdg+clamp(wrap(heading-q.hdg),-dt*.60,dt*.60));q.speed=clamp(q.speed+clamp(wish-q.speed,-dt*26,dt*22),50,maxSpeed);
 q.x=clamp(q.x+Math.sin(q.hdg)*q.speed*dt,-10900,10900);q.z=clamp(q.z-Math.cos(q.hdg)*q.speed*dt,-10900,10900);
 q.y+=clamp((target.y-q.y)*.55,-24,24)*dt;q.y=Math.max(90,q.y);
}
function tankerOrbit(q,dt){
 const total=10200+2*Math.PI*1050;q.orbitDistance=((q.orbitDistance||0)+dt*88)%total;
 const idle=orbitPoint(q,q.orbitDistance),called=dt>0&&p.refuel?.slot===q.refuelSlot&&!p.ground&&!p.crashed&&!p.emergency&&receiverCompatible(spec(p.aircraft));
 if(called){
  q.fuelMode='rendezvous';
  // Hold vertically separated during the interception; descend to the offset only once safely ahead.
  const gap=forwardGap(q,p),aligned=gap>85&&dist(p,q)>90&&Math.abs(wrap(q.hdg-p.hdg))<.92;
  const target=servicePosition(p,FUEL_JOIN_GAP,aligned?10:95);
  followFuelPosition(q,target,dt);return;
 }
 if(dt>0&&(q.fuelMode==='rendezvous'||q.fuelMode==='return')){
  q.fuelMode='return';followFuelPosition(q,idle,dt);
  if(formation(q,idle,2.5,2,3,.08))q.fuelMode=null;
  return;
 }
 // New or idle tankers follow their regular orbit.
 q.fuelMode=null;Object.assign(q,idle);
}
function receiverCompatible(s){return !!(s.military&&!s.heli&&!s.road&&!s.refuelTanker);}
function nearestTanker(){return traffic.filter(q=>q.sp.refuelTanker&&q.phase==='refuelling').sort((a,b)=>Math.hypot(dist(p,a),(p.y-a.y)*.5)-Math.hypot(dist(p,b),(p.y-b.y)*.5))[0]||null;}
function activeTanker(){return traffic.find(q=>q.sp.refuelTanker&&q.phase==='refuelling'&&q.refuelSlot===p.refuel?.slot)||null;}
function refuelTarget(){const q=activeTanker();if(!q||!p.refuel)return null;const t=behind(q);return {...t,altitude:t.y-groundHeight(),id:p.refuel.phase==='connected'?'FUEL CONNECTED':'REFUEL JOIN ZONE',kind:'refuel-point'};}
function formation(a,b,range=42,alt=20,speed=14,angle=.42){return dist(a,b)<range&&Math.abs(a.y-b.y)<alt&&Math.abs(a.speed-b.speed)<speed&&Math.abs(wrap(a.hdg-b.hdg))<angle;}
function fuelFormation(receiver,tanker,holding=false){
 const limits=refuelLimits(),minSafe=holding?45:55,gap=-forwardGap(receiver,tanker),d=dist(receiver,tanker);
 const speedOk=p.speed>=limits.min-(holding?13:8)&&p.speed<=limits.max+(holding?25:15),heightOk=agl()>=90;
 return !p.ground&&!p.crashed&&!p.emergency&&heightOk&&speedOk&&gap>minSafe&&d>minSafe&&formation(receiver,behind(tanker),holding?175:115,holding?70:48,holding?43:30,holding?1.0:.76);
}
function requestRefuel(){
 if(p.refuel){p.refuel=null;toast('Aerial refuelling request cancelled.');save(true);return false;}
 if(p.ground||p.crashed||p.emergency||!receiverCompatible(spec(p.aircraft))){toast('Aerial refuelling: fly a compatible military receiver first.');return false;}
 if(p.fuel>=99.99){toast('Fuel tank is already full. Call when you need fuel.');return false;}
 const q=nearestTanker();if(!q){toast('No tanker currently available.');return false;}
 clearPlayerClearance();p.atcStage='airborne';p.refuel={slot:q.refuelSlot,phase:'rendezvous',added:0,armed:false,drift:0};
 radio(q.call+': flying to your position. Maintain steady flight. Press T now to arm connection or when READY.');toast('Tanker inbound — press T to arm the connection.');save(true);return true;
}
function fuelFlightAdvice(){
 const lim=refuelLimits(),kt=v=>Math.round(v*1.94384);
 if(agl()<90)return 'CLIMB ABOVE 300 FT';
 if(p.speed>lim.max+5)return 'SLOW TO '+kt(lim.max)+' KT OR LESS';
 if(p.speed<lim.min)return 'INCREASE TO '+kt(lim.min)+' KT';
 if(Math.abs(p.vy)>12||Math.abs(p.bank)>.45)return 'LEVEL OUT AND FLY STEADILY';
 if(Math.abs(p.x)>10000||Math.abs(p.z)>10000)return 'TURN BACK TOWARD THE REGION';
 return fuelHoldEnabled()?'REFUEL HOLD · '+fuelHoldTargets().kt+' KT / '+fuelHoldTargets().ft+' FT — STEER MANUALLY':'HOLD STEADY · '+kt(lim.min)+'–'+kt(lim.max)+' KT · M: SPEED/ALT HOLD';
}
function refuelStatus(){
 const q=activeTanker(),t=refuelTarget();if(!q||!t)return null;
 const ready=fuelFormation(p,q),holding=fuelFormation(p,q,true),distance=dist(p,t),altError=p.y-t.y,speedError=p.speed-q.speed,angle=Math.abs(wrap(p.hdg-q.hdg)),safe=-forwardGap(p,q)>55&&dist(p,q)>55,
 connected=p.refuel.phase==='connected',state=connected?(holding?'TRANSFERRING':'CONNECTION PAUSED'):ready?'READY TO CONNECT':p.refuel.armed?'CONNECTION ARMED':'TANKER INBOUND';
 let advice=fuelFlightAdvice();
 if(ready)advice='Press T to connect — keep a safe gap.';
 else if(connected)advice=holding?'Maintain steady flight.':'Rejoin the green zone before the connection releases.';
 else if((advice.startsWith('HOLD STEADY')||advice.startsWith('REFUEL HOLD'))&&distance<550)advice='Keep flying steadily. The tanker is matching your position.';
 return {ready,holding,q,t,distance,altError,speedError,angle,safe,state,advice,text:q.call+' · '+state+' · '+(distance>1000?(distance/1000).toFixed(1)+' km':Math.round(distance)+' m')+' to join · '+advice};
}
function setFuelConnection(state,connected){
 state.armed=false;state.drift=0;
 if(state===p.refuel)state.phase=connected?'connected':'rendezvous';else state.connected=connected;
 if(connected)toast('Fuel connection established — transfer underway.');else toast('Fuel disconnected. Press T when ready to reconnect.');
 save(true);
}
function connectRefuel(){
 const m=p.mission;if(m?.militaryType==='tanker'&&m.phase==='support'){
  if(m.connected){setFuelConnection(m,false);return;}
  if(supportReady(m)){setFuelConnection(m,true);return true;}
  m.armed=!m.armed;toast(m.armed?'Receiver connection armed — it will attach when in formation.':'Receiver connection disarmed.');save(true);return;
 }
 const r=refuelStatus();if(!r){toast('Call tanker with U first.');return;}
 if(p.refuel.phase==='connected'){setFuelConnection(p.refuel,false);return;}
 if(r.ready){setFuelConnection(p.refuel,true);return true;}
 p.refuel.armed=!p.refuel.armed;toast(p.refuel.armed?'Connection armed — tanker will join you. Maintain steady flight.':'Connection disarmed.');save(true);
}
function tickRefuel(dt){
 if(!p.refuel)return;if(p.ground||p.crashed||p.emergency||!receiverCompatible(spec(p.aircraft))){p.refuel=null;return;}
 const r=refuelStatus();if(!r){p.refuel=null;toast('Tanker unavailable. Call U to choose another.');return;}
 const st=p.refuel;if(st.phase!=='connected'){if(st.armed&&r.ready)setFuelConnection(st,true);else return;}
 if(!r.holding){
  st.drift=(st.drift||0)+dt;
  if(dist(p,r.q)<45||-forwardGap(p,r.q)<20||st.drift>=FUEL_GRACE){st.phase='rendezvous';st.armed=true;st.drift=0;toast('Connection released — tanker will regroup and reconnect.');}
  return;
 }
 st.drift=0;const amount=Math.min(100-p.fuel,dt*FUEL_RATE);p.fuel+=amount;st.added=(st.added||0)+amount;const m=p.mission;
 if(m?.militaryType==='refuel'&&m.phase==='refuel'){m.received=(m.received||0)+amount;if(m.received>=25){m.phase='return';radio('Falcon: refuelling qualification complete. Return to base.');}}
 if(p.fuel>=99.999){p.fuel=100;p.refuel=null;toast('Aerial refuelling complete. Tank full.');save(true);}
}
function refuelRadarBounds(w,h){
 if(p.ground||p.crashed)return null;const r=refuelStatus(),m=p.mission,support=m?.militaryType==='tanker'&&m.phase==='support'&&m.contact;if(!r&&!support)return null;
 const q=r?r.q:m.contact,minX=Math.min(p.x,q.x),maxX=Math.max(p.x,q.x),minZ=Math.min(p.z,q.z),maxZ=Math.max(p.z,q.z);
 return {cx:(minX+maxX)*.5,cz:(minZ+maxZ)*.5,scale:Math.min(.26,(w-55)/Math.max(900,maxX-minX+480),(h-52)/Math.max(740,maxZ-minZ+480))};
}
function drawRefuelRadar(px,pz,scale){
 const r=refuelStatus(),m=p.mission,support=m?.militaryType==='tanker'&&m.phase==='support'&&m.contact;if(!r&&!support)return;
 const t=r?r.t:behind(p),q=r?r.q:m.contact,ready=r?r.ready:supportReady(m);
 map.strokeStyle=ready?'#64f7c9':'#e9c375';map.lineWidth=1.7;map.setLineDash([5,4]);map.beginPath();map.arc(px(t.x),pz(t.z),Math.max(9,115*scale),0,Math.PI*2);map.stroke();map.setLineDash([]);
 map.fillStyle=ready?'#64f7c9':'#e9c375';map.font='bold 10px system-ui';map.fillText('JOIN ZONE',px(t.x)+7,pz(t.z)+12);
 map.fillStyle='#8ffce6';map.beginPath();map.arc(px(q.x),pz(q.z),4,0,Math.PI*2);map.fill();map.fillText(r?'TANKER':'RECEIVER',px(q.x)+7,pz(q.z)-8);
}
function carrierLaunchState(c,s){const r=c.runways[0],dir=p.carrierDir||1,l=runwayLocal(r,p.x,p.z);if(carrierDeckClosed(c)||!carrierCompatible(s)||s.heli||p.carrierClearance!==c.id||Math.abs(l.x)>r.width*.43||Math.abs(wrap(p.hdg-c.heading-(dir===-1?Math.PI:0)))>.30){p.carrierRollStart=null;return null;}if(!p.carrierRollStart&&l.z*dir>=r.length*.37&&p.speed<12)p.carrierRollStart={id:c.id,z:l.z*dir};const start=p.carrierRollStart;if(!start||start.id!==c.id)return null;const d=Math.max(0,start.z-l.z*dir),need=r.length*.73;return {distance:d,need,ready:d>=need,pct:clamp(d/need,0,1)};}
function specialMilitary(m){return ['intercept','drone','escort','refuel','tanker','naval'].includes(m.militaryType);}
function makeContact(m){
 const support=m.militaryType==='tanker',phi=Math.PI*.84;
 return {x:support?p.x-Math.sin(p.hdg)*300:1100+1900*Math.cos(phi),z:support?p.z+Math.cos(p.hdg)*300:2800+1400*Math.sin(phi),y:support?p.y-30:480,hdg:support?p.hdg:Math.atan2(-1900*Math.sin(phi),-1400*Math.cos(phi)),speed:support?p.speed:94,angle:phi,age:0,identified:false};
}
function contactReady(m){const q=m.contact;if(!q)return false;const d=dist(p,q);return !p.ground&&!p.crashed&&d>75&&d<520&&Math.abs(p.y-q.y)<145&&Math.abs(p.speed-q.speed)<55&&Math.abs(wrap(p.hdg-q.hdg))<.85;}
function escortReady(m){const q=m.contact;return q&&!p.ground&&dist(p,q)>70&&dist(p,q)<720&&Math.abs(p.y-q.y)<190&&Math.abs(wrap(p.hdg-q.hdg))<1.05;}
function supportReady(m,holding=false){return !!(m.contact&&fuelFormation(m.contact,p,holding)&&Math.abs(p.bank)<(holding?.65:.45)&&Math.abs(p.vy)<(holding?16:11));}
function specialMilitaryStatus(m){
 if(m.phase==='failed')return {ready:true,duration:0,progress:0,text:'Assignment failed: '+(m.failure||'contact lost')+'. Press E to dismiss.',action:'Dismiss failed assignment'};
 if(m.phase==='launch')return {ready:false,duration:0,progress:0,text:'Depart Falcon and climb above 100 m. Command code '+m.code+'.',action:'Depart Falcon'};
 if(m.phase==='deck'){const c=carriers.find(c=>c.id===m.carrierId),ready=p.ground&&carrierAt(p.x,p.z)===c&&Math.abs(p.speed)<2;return {ready,duration:0,progress:0,text:ready?'Stopped aboard '+c.name+'. E logs carrier landing.':'Navigate to '+c.name+' '+c.id+' · request R for deck clearance. Fighter or helicopter landing.',action:'Log deck landing'};}
 if(m.phase==='refuel')return {ready:!!refuelStatus()?.ready,duration:0,progress:0,text:'Aerial refuelling · '+Math.floor(m.received||0)+'/25% received. '+(p.refuel?'Fly steadily; the tanker will match formation.':'Use U to summon the tanker.'),action:p.refuel?(p.refuel.phase==='connected'?'Disconnect (T)':p.refuel.armed?'Disarm connection (T)':'Arm / connect (T)'):'Call tanker (U)'};
 if(m.phase==='support')return {ready:supportReady(m),duration:0,progress:m.received||0,text:'Receiver '+(m.connected?(supportReady(m,true)?'TRANSFERRING':'CONNECTION PAUSED'):supportReady(m)?'READY — press T':m.armed?'CONNECTION ARMED':'joining formation')+' · '+Math.floor(m.received||0)+'/30% transferred. '+fuelFlightAdvice(),action:m.connected?'Disconnect receiver (T)':m.armed?'Disarm connection (T)':'Arm / connect receiver (T)'};
 const q=m.contact;if(!q)return {ready:false,duration:0,progress:0,text:'Waiting for command contact.',action:'Fly'};
 const t=militaryTarget(),steer=t?holdTurn(t):null;const info=(steer?steer.action+' '+steer.bearing+'° · ':'')+Math.round(dist(p,q))+' m · '+Math.round(q.speed*1.94384)+' kt · '+Math.round(q.y*3.28084)+' ft · heading '+((Math.round(q.hdg/rad)+360)%360)+'°';
 if(m.phase==='engage')return {ready:contactReady(m),duration:0,progress:0,text:'Target code '+m.code+' VERIFIED · '+info+' · '+m.targetsLeft+' drones remaining · '+(m.threat>0?'FLARE ALERT — V!':'Q fires arcade pulse when in range.'),action:'Arcade pulse (Q)'};
 if(m.phase==='escort')return {ready:escortReady(m),duration:0,progress:m.progress,text:info+' · escort formation '+Math.floor(m.progress)+'/16 s. Remain nearby and match heading.',action:'Maintain formation'};
 return {ready:contactReady(m),duration:3,progress:m.progress||0,text:info+' · '+(m.militaryType==='escort'?'friendly transport':'hostile contact')+' · code '+m.code+' · '+(contactReady(m)?'Hold E to verify code.':'Match altitude, speed and heading, approach marker.'),action:'Verify radio code'};
}
let contactVisual=null,contactVisualType=null,flareFx=[],pulseFx=[];
function hideContact(){if(contactVisual)contactVisual.visible=false;}
function renderContact(m){const q=m.contact;if(!q){hideContact();return;}const type=m.militaryType;if(!contactVisual||contactVisualType!==type){if(contactVisual)scene.remove(contactVisual);const base=spec(type==='escort'?'globemaster':type==='tanker'?'hornet':'hornet');contactVisual=makePlane({...base,color:type==='escort'?0x9ebbc4:type==='tanker'?0x69a2a7:0xa74c57},true);contactVisualType=type;scene.add(contactVisual);}contactVisual.visible=true;contactVisual.position.set(q.x,q.y,q.z);contactVisual.rotation.set(0,-q.hdg,0);contactVisual.userData.wheels.visible=false;}
function failSpecial(m,reason){m.phase='failed';m.failure=reason;m.contact=null;m.connected=false;hideContact();toast('Mission failed: '+reason);save(true);}
function tickSpecialMilitary(m,dt){
 if(p.crashed){hideContact();return;}if(['return','failed','deck','refuel'].includes(m.phase)){hideContact();return;}
 if(m.phase==='launch'){if(!p.ground&&agl()>100){m.contact=makeContact(m);m.phase=m.militaryType==='tanker'?'support':'intercept';m.progress=0;radio('Falcon: contact active. Radio code '+m.code+'.');}else return;}
 const q=m.contact;if(!q)return;q.age+=dt;
 if(m.phase==='support'){
  const safe=-forwardGap(q,p)>85&&dist(p,q)>90&&Math.abs(wrap(q.hdg-p.hdg))<.92;
  const t=servicePosition(p,-FUEL_JOIN_GAP,safe?-10:-85);followFuelPosition(q,t,dt,205);
  if(p.ground||p.emergency){m.connected=false;m.armed=false;m.drift=0;}
  if(!m.connected&&m.armed&&supportReady(m))setFuelConnection(m,true);
  if(m.connected&&!supportReady(m,true)){m.drift=(m.drift||0)+dt;if(dist(p,q)<45||-forwardGap(q,p)<20||m.drift>=FUEL_GRACE){m.connected=false;m.armed=true;m.drift=0;toast('Receiver regrouping — automatic reconnection armed.');}}
  else if(m.connected){m.drift=0;const a=Math.min(dt*FUEL_RATE,30-(m.received||0),Math.max(0,p.fuel-10));p.fuel-=a;m.received=(m.received||0)+a;if(m.received>=29.999){m.connected=false;m.armed=false;m.phase='return';m.contact=null;hideContact();radio('Receiver: fuel transfer complete. Returning to base.');save(true);return;}if(p.fuel<=10){m.connected=false;m.armed=false;toast('Transfer paused — tanker fuel reserve reached.');}}

 }else{
  if(m.phase==='escort'){const dest=m.militaryType==='escort'?{x:8900,z:-5000}:{x:10200,z:1000};const desired=Math.atan2(dest.x-q.x,-(dest.z-q.z));q.hdg=wrap(q.hdg+clamp(wrap(desired-q.hdg),-dt*.26,dt*.26));q.x+=Math.sin(q.hdg)*q.speed*dt;q.z-=Math.cos(q.hdg)*q.speed*dt;if(escortReady(m))m.progress+=dt;else m.progress=Math.max(0,m.progress-dt*.25);if(m.progress>=16){m.phase='return';m.contact=null;hideContact();radio('Falcon: escort complete. Return to base to report.');save(true);return;}if(dist(q,dest)<150){failSpecial(m,'contact exited before escort completed');return;}
  }else{const rx=1900,rz=1400;q.angle+=q.speed*dt/Math.hypot(rx*Math.sin(q.angle),rz*Math.cos(q.angle));const oldx=q.x,oldz=q.z;q.x=1100+rx*Math.cos(q.angle);q.z=2800+rz*Math.sin(q.angle);q.hdg=Math.atan2(q.x-oldx,-(q.z-oldz));if(q.age>240){failSpecial(m,'contact escaped the sector');return;}
   if(m.phase==='intercept'){if(contactReady(m)&&(keys.has('KeyE')||p.rescueHold)){m.progress+=dt;if(m.progress>=3){m.progress=0;p.rescueHold=false;keys.delete('KeyE');q.identified=true;m.phase=m.militaryType==='drone'?'engage':'escort';radio('Falcon: code '+m.code+' verified. '+(m.phase==='engage'?'Arcade target authorized.':'Escort contact.'));}}else m.progress=Math.max(0,m.progress-dt*.5);}
   if(m.phase==='engage'){m.threatTimer=(m.threatTimer||0)+dt;if(m.threatTimer>12&&dist(p,q)<1000&&!m.threat){m.threat=5;m.threatTimer=0;toast('Simulation threat warning — release flares (V).');}if(m.threat>0){m.threat-=dt;if(m.threat<=0){m.threat=0;p.fuel=Math.max(0,p.fuel-5);toast('Simulated hit — fuel penalty. Use V on the next warning.');}}}
  }
 }
 if(!p.ground&&dist(p,q)<(spec(p.aircraft).scale+1.5)*4&&Math.abs(p.y-q.y)<8){failSpecial(m,'aircraft collided');crash('Collision with mission aircraft');return;}
}
function arcadePulse(){
 const m=p.mission;if(p.ground||p.crashed||!spec(p.aircraft).fighter||m?.militaryType!=='drone'||m.phase!=='engage'){toast('Arcade pulses are available in the drone target mission after code verification.');return;}
 if(!contactReady(m)||p.arcadeCharges<1){toast('Target out of arcade range or no charges remaining.');return;}
 p.arcadeCharges--;const q=m.contact;for(let k=0;k<7;k++){const burst=new T.Mesh(new T.SphereGeometry(2.2+k*.35,9,6),new T.MeshBasicMaterial({color:k%2?0xff9d3b:0xffe3a1}));scene.add(burst);burst.position.set(q.x,q.y,q.z);flareFx.push({mesh:burst,life:1.2+k*.07,vx:Math.sin(k*2.4)*22,vz:Math.cos(k*2.4)*22,vy:7+k*2});}const beam=new T.Mesh(new T.CylinderGeometry(.6,.6,1,6),new T.MeshBasicMaterial({color:0xffc765}));scene.add(beam);setBeam(beam,p,q);pulseFx.push({mesh:beam,life:.35});m.targetsLeft--;m.threat=0;m.threatTimer=0;toast('Arcade drone disabled · '+m.targetsLeft+' remaining.');
 if(m.targetsLeft<=0){m.phase='return';m.contact=null;hideContact();radio('Falcon: all unmanned targets disabled. Return for debrief.');}else{m.contact=makeContact(m);m.contact.angle=q.angle-.6;m.contact.x=1100+1900*Math.cos(m.contact.angle);m.contact.z=2800+1400*Math.sin(m.contact.angle);m.phase='intercept';m.progress=0;m.code='QG-'+(100+Math.floor(Math.random()*900));}save(true);
}
function useFlare(){
 if(!spec(p.aircraft).military||p.ground||p.crashed||p.flareCount<=0){toast('Flares require an airborne military aircraft and available charges.');return;}p.flareCount--;const m=p.mission;if(m?.threat>0){m.threat=0;toast('Simulated threat diverted.');}else toast('Flare released · '+p.flareCount+' remaining.');
 for(let i=0;i<4;i++){const o=new T.Mesh(new T.SphereGeometry(1.5,8,6),new T.MeshBasicMaterial({color:0xffb955}));scene.add(o);o.position.set(p.x,p.y,p.z);flareFx.push({mesh:o,life:2.5,vx:Math.sin(p.hdg)*p.speed*.42+(i-1.5)*8,vz:-Math.cos(p.hdg)*p.speed*.42,vy:-5-i*3});}
}
function setBeam(mesh,a,b){const delta=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);mesh.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);mesh.scale.y=Math.max(.01,delta.length());mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());}
const fuelBoom=new T.Mesh(new T.CylinderGeometry(.32,.32,1,8),new T.MeshBasicMaterial({color:0x59edcf}));scene.add(fuelBoom);fuelBoom.visible=false;
const fuelRing=new T.Mesh(new T.TorusGeometry(62,1.1,7,48),new T.MeshBasicMaterial({color:0x57ffd4,transparent:true,opacity:.78}));scene.add(fuelRing);fuelRing.visible=false;
function tickMilitaryEffects(dt){for(const effect of flareFx){effect.life-=dt;effect.mesh.position.x+=effect.vx*dt;effect.mesh.position.y+=effect.vy*dt;effect.mesh.position.z+=effect.vz*dt;}for(const e of pulseFx)e.life-=dt;for(const list of [flareFx,pulseFx])for(let i=list.length-1;i>=0;i--)if(list[i].life<=0){scene.remove(list[i].mesh);list[i].mesh.geometry.dispose();list[i].mesh.material.dispose();list.splice(i,1);}}
function updateMilitaryExtras(){
 updateFuelHoldUI();
 const s=spec(p.aircraft),m=p.mission,r=refuelStatus(),support=m?.militaryType==='tanker'&&m.phase==='support',show=!p.crashed&&!p.ground&&(receiverCompatible(s)||s.refuelTanker);
 if(m?.contact&&['intercept','escort','engage','support'].includes(m.phase)&&!p.crashed)renderContact(m);else hideContact();
 $('refuelPanel').hidden=!show;$('refuelCall').hidden=!!s.refuelTanker;$('refuelCall').textContent=p.refuel?'Cancel rendezvous (U)':'Call AI tanker (U)';
 const state=support?m:p.refuel,connected=support?!!m.connected:state?.phase==='connected',ready=support?supportReady(m):!!r?.ready,holding=support?supportReady(m,true):!!r?.holding,armed=!!state?.armed;
 $('refuelConnect').hidden=!r&&!support;$('refuelConnect').textContent=connected?'Disconnect (T)':ready?'CONNECT NOW (T)':armed?'Disarm auto-connect (T)':'Arm connection (T)';$('refuelConnect').classList.toggle('refuel-ready',ready&&!connected);
 $('refuelInfo').textContent=support?specialMilitaryStatus(m).text:r?r.text:s.refuelTanker?'Accept Aerial tanker support at Falcon.':'Call a tanker to your aircraft. Fly steadily; press T early to arm.';
 const details=$('refuelDetails');details.hidden=!r&&!support;
 if(r||support){
  const t=r?r.t:behind(p),receiver=r?p:m.contact,tanker=r?r.q:p,deltaAlt=Math.round((receiver.y-t.y)*3.28084),deltaSpeed=Math.round((receiver.speed-tanker.speed)*1.94384),deltaHeading=Math.round(Math.abs(wrap(receiver.hdg-tanker.hdg))/rad);
  $('refuelRange').textContent=Math.round(dist(receiver,t))+' m';$('refuelAlt').textContent=(deltaAlt>0?'+':'')+deltaAlt+' ft';$('refuelSpeed').textContent=(deltaSpeed>0?'+':'')+deltaSpeed+' kt';$('refuelHeading').textContent=deltaHeading+'°';
  $('refuelState').textContent=connected?(holding?'FUEL FLOWING':'PAUSED · REJOIN '+Math.max(0,FUEL_GRACE-(state.drift||0)).toFixed(1)+' s'):ready?'READY · PRESS T':armed?'ARMED · AI JOINING':'RENDEZVOUS';
  $('refuelState').classList.toggle('ready',ready||connected&&holding);$('refuelMeter').style.width=(support?clamp((m.received||0)/30*100,0,100):p.fuel)+'%';$('refuelAmount').textContent=support?Math.floor(m.received||0)+' / 30% transferred':Math.round(p.fuel)+'% fuel · +'+Math.floor(state.added||0)+'% received';
 }

 $('militaryTools').hidden=!s.military||p.ground||p.crashed;$('flareButton').textContent='Flares (V) · '+p.flareCount;$('pulseButton').hidden=m?.militaryType!=='drone';$('pulseButton').textContent='Arcade pulse (Q) · '+p.arcadeCharges;
 fuelRing.visible=!!r&&(!connected||!holding);if(r){fuelRing.position.set(r.t.x,r.t.y,r.t.z);fuelRing.rotation.y=-r.q.hdg;fuelRing.material.color.setHex(ready?0x57ffd4:0xf6d48c);}
 fuelBoom.visible=!!((r||support)&&connected&&holding);if(fuelBoom.visible){const tanker=support?p:r.q,receiver=support?m.contact:p,tail=behind(tanker,15);setBeam(fuelBoom,tail,receiver);}
}
$('shipyardRequest').onclick=()=>requestShipDock(carrierForPlayer());$('shipyardDock').onclick=()=>startShipDock(carrierForPlayer());$('shipyardCancel').onclick=()=>cancelShipDock(carrierForPlayer());$('shipyardDepart').onclick=()=>departShipyard(carrierForPlayer());$('shipyardFuel').onclick=()=>serviceShip(carrierForPlayer(),'fuel');$('shipyardRepair').onclick=()=>serviceShip(carrierForPlayer(),'hull');$('shipyardAir').onclick=()=>serviceShip(carrierForPlayer(),'aircraft');$('shipyardStop').onclick=()=>stopShipService(carrierForPlayer());
$('carrierExit').onclick=exitCarrierAircraft;$('carrierHelm').onclick=takeCarrierHelm;$('carrierBoard').onclick=boardCarrierAircraft;$('carrierLeaveHelm').onclick=leaveCarrierHelm;$('carrierServices').onclick=openServices;$('carrierMayday').onclick=()=>{const c=carrierLandingDeck()||portById(p.carrierRequest)||carriers.slice().sort((a,b)=>dist(p,a)-dist(p,b))[0];declareMayday(c);};$('carrierPark').onclick=()=>{const c=carrierForPlayer();if(c)carrierParkingRequest(c);};$('carrierInterior').onclick=toggleCarrierInterior;$('carrierTransfer').onclick=()=>transferAircraft(p.carrierAircraftLevel==='hangar'?'deck':'hangar');$('carrierLights').onclick=()=>carrierToggleLights(false);$('carrierSearch').onclick=()=>carrierToggleLights(true);
$('waitInspect').onclick=beginWaitingInspection;$('waitAlternate').onclick=changeQueuedRunway;
$('fuelHoldToggle').onclick=()=>{if(!fuelHoldEnabled())applyFuelHoldInputs();toggleFuelHold();};
$('fuelHoldApply').onclick=applyFuelHoldInputs;$('fuelHoldCurrent').onclick=()=>{const cfg=useCurrentFuelTargets();if(cfg){$('fuelHoldSpeed').value=String(cfg.kt);$('fuelHoldAltitude').value=String(cfg.ft);}};
for(const id of ['fuelHoldSpeed','fuelHoldAltitude']){$(id).addEventListener('change',applyFuelHoldInputs);$(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();applyFuelHoldInputs();$(id).blur();}});}
$('refuelCall').onclick=requestRefuel;$('refuelConnect').onclick=connectRefuel;$('flareButton').onclick=useFlare;$('pulseButton').onclick=arcadePulse;
let prev=performance.now();camera.position.set(p.x,p.y+18,p.z+45);aiUpdate(0);incidentUpdate(0);drawPlayer(1);updateLighting();updateGates(1);updateRescueFx();$('camera').textContent='Camera · '+['Chase','Cockpit','Overview'][cameraMode];ui();if(firstSpawnPending)showAirportPicker('new');else if(p.crashed&&!p.airCrash)showRecovery();else toast('Saved flight restored.');function frame(now){requestAnimationFrame(frame);let dt=Math.min(.6,(now-prev)/1000);prev=now;if(!paused){clock+=dt;p.time+=dt;advanceWorldTime(dt);autosave+=dt;toastTime-=dt;for(let remain=dt;remain>0;){let step=Math.min(.035,remain);updateFlight(step);tickFlightEmergency(step);aiUpdate(step);tickRescue(step);tickRefuel(step);tickMilitary(step);tickWaitingOps(step);remain-=step;}incidentUpdate(dt);tickMilitaryEffects(dt);updateRescueFx();updateGates(dt);clouds.position.x=Math.sin(clock*.012)*70;oceanRipples.position.z=Math.sin(clock*.12)*8;drawPlayer(dt);if(autosave>15){save(true);autosave=0;}}else drawPlayer(dt);updateLighting();uiTimer+=dt;if(uiTimer>.12){uiTimer=0;ui();}renderer.render(scene,camera);}
requestAnimationFrame(frame);

function softwareRenderer(){
  const old=$('world'),canvas=document.createElement('canvas');canvas.id='world';canvas.setAttribute('aria-label','3D flight world');old.replaceWith(canvas);const ctx=canvas.getContext('2d',{alpha:false});let width=0,height=0,ratio=1;
  const boxV=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
  const boxF=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7],[4,5,1,0]];
  const sphereV=[[0,1,0],[0,-1,0],...Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4)])],sphereF=[];for(let i=0;i<8;i++){sphereF.push([0,2+i,2+(i+1)%8],[1,2+(i+1)%8,2+i]);}
  const cylV=[],coneV=[[0,.5,0]],cylF=[],coneF=[];for(let i=0;i<8;i++){let x=Math.cos(i*Math.PI/4),z=Math.sin(i*Math.PI/4);cylV.push([x,-.5,z],[x,.5,z]);coneV.push([x,-.5,z]);}for(let i=0;i<8;i++){let j=(i+1)%8;cylF.push([i*2,j*2,j*2+1,i*2+1]);coneF.push([0,1+i,1+j]);}cylF.push([1,3,5,7,9,11,13,15],[14,12,10,8,6,4,2,0]);coneF.push([8,7,6,5,4,3,2,1]);
  const planeV=[[-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0]],planeF=[[0,1,2,3]],colors=new Map();let last=0;
  function col(mat,shade){let ambient=Math.round((.23+.77*daylight)*16)/16,em=mat.isMeshBasicMaterial?1:clamp((mat.emissiveIntensity||0)*.55,0,1),lit=Math.max(ambient,Math.round(em*8)/8);let k=mat.uuid+'-'+shade+'-'+lit+'-'+(mat.color?.getHex()||0);if(!colors.has(k)){if(colors.size>18000)colors.clear();let c=mat.color||new T.Color(0xffffff),rgb=c.clone().multiplyScalar(shade*lit).convertLinearToSRGB();colors.set(k,'rgb('+Math.round(clamp(rgb.r,0,1)*255)+','+Math.round(clamp(rgb.g,0,1)*255)+','+Math.round(clamp(rgb.b,0,1)*255)+')');}return colors.get(k);}
  const api={setPixelRatio(r){ratio=Math.min(r,1.1)},setSize(w,h){width=w;height=h;canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);ctx.setTransform(ratio,0,0,ratio,0,0)},render(sc,cam){let now=performance.now();if(now-last<30)return;last=now;sc.updateMatrixWorld(true);cam.updateMatrixWorld(true);const inv=cam.matrixWorldInverse,mat=new T.Matrix4(),focal=height/(2*Math.tan(cam.fov*rad/2));let e=cam.matrixWorld.elements,hy=height/2-focal*(e[9]/Math.max(.05,Math.hypot(e[8],e[10])));hy=clamp(hy,-height,2*height);
  let grad=ctx.createLinearGradient(0,0,0,Math.max(1,height));grad.addColorStop(0,'#'+sc.background.clone().multiplyScalar(.62).getHexString());grad.addColorStop(.7,'#'+sc.background.getHexString());ctx.fillStyle=grad;ctx.fillRect(0,0,width,height);
 const skyProject=(x,y,z)=>new T.Vector3(x+cam.position.x,y+cam.position.y,z+cam.position.z).project(cam);
 if(stars.visible){ctx.fillStyle='rgba(211,228,255,'+stars.material.opacity*.85+')';for(let n=0;n<starPositions.length;n+=3){const v=skyProject(starPositions[n],starPositions[n+1],starPositions[n+2]);if(v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1)ctx.fillRect((v.x+1)*width/2,(1-v.y)*height/2,1.4,1.4);}}
 for(const orb of [sunDisc,moonDisc])if(orb.visible){const v=skyProject(orb.position.x,orb.position.y,orb.position.z);if(v.z<1&&Math.abs(v.x)<1.06&&Math.abs(v.y)<1.06){ctx.fillStyle='#'+orb.material.color.getHexString();ctx.beginPath();ctx.arc((v.x+1)*width/2,(1-v.y)*height/2,orb===sunDisc?8:5,0,Math.PI*2);ctx.fill();}}
 if(hy<height){ctx.fillStyle='#'+new T.Color(isOcean(cam.position.x,cam.position.z)?0x246a99:0x7b9c66).multiplyScalar(.18+.82*daylight).getHexString();ctx.fillRect(0,Math.max(0,hy),width,height-Math.max(0,hy));}
  let faces=[];const transform=(v,m)=>{let a=m.elements,x=v[0],y=v[1],z=v[2];return [a[0]*x+a[4]*y+a[8]*z+a[12],a[1]*x+a[5]*y+a[9]*z+a[13],-(a[2]*x+a[6]*y+a[10]*z+a[14])];};
  function clip(poly){let out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ia=a[2]>=.7,ib=b[2]>=.7;if(ia)out.push(a);if(ia!==ib){let t=(.7-a[2])/(b[2]-a[2]);out.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t),.7]);}}return out;}
  function renderMesh(m,worldMatrix){if(m.parent===skyObjects||m.geometry.type==='RingGeometry'||(m.material?.transparent&&!m.userData.carrierBeam)||!m.material||Array.isArray(m.material))return;let geometry=m.geometry,typ=geometry.type,v=boxV,fs=boxF;if(geometry.userData.airfoil){v=geometry.userData.airfoil.points;fs=geometry.userData.airfoil.faces;}else if(typ==='SphereGeometry'){v=sphereV;fs=sphereF;}else if(typ==='CylinderGeometry'){v=cylV;fs=cylF;}else if(typ==='ConeGeometry'){v=coneV;fs=coneF;}else if(typ==='PlaneGeometry'){v=planeV.map(a=>[a[0]*geometry.parameters.width,a[1]*geometry.parameters.height,0]);fs=planeF;}mat.multiplyMatrices(inv,worldMatrix);let me=mat.elements,center=[me[12],me[13],-me[14]],size=Math.max(Math.hypot(me[0],me[1],me[2]),Math.hypot(me[4],me[5],me[6]),Math.hypot(me[8],me[9],me[10]))*(geometry.userData.airfoil?9:1);if(center[2]+size*1.2<.7||center[2]-size>8500||Math.abs(center[0])>center[2]*width/focal/2+size*2||Math.abs(center[1])>center[2]*height/focal/2+size*2)return;
   if(size*focal/Math.max(center[2],1)<.6)return;let vv=v.map(a=>transform(a,mat));for(let i=0;i<fs.length;i++){let poly=clip(fs[i].map(j=>vv[j]));if(poly.length<3)continue;let pts=poly.map(a=>[width/2+a[0]*focal/a[2],height/2-a[1]*focal/a[2]]);let area=0;for(let j=0;j<pts.length;j++){let a=pts[j],b=pts[(j+1)%pts.length];area+=a[0]*b[1]-b[0]*a[1];}if(typ!=='PlaneGeometry'&&!geometry.userData.airfoil&&area>0)continue;let depth=poly.reduce((sum,a)=>sum+a[2],0)/poly.length;faces.push({pts,depth,layer:m===terrain?.01:m.userData.runwayTile?worldMatrix.elements[13]+1:m.parent===sc&&typ==='BoxGeometry'&&m.scale.y<=.2?m.position.y+1:0,color:m.userData.carrierLabel?'#16313e':col(m.material,typ==='BoxGeometry'?[.78,.87,.69,.82,1.1,.68][i]:1.02),label:m.userData.carrierLabel,alpha:m.userData.carrierBeam?.10:1,fog:m.userData.carrierBeam?0:clamp((depth-2300)/10000,0,.55)});}
  }
  sc.traverseVisible(m=>{if(m.isInstancedMesh){if(m!==trees&&!m.userData.airportLamp&&!m.userData.runwayTile)return;let temp=new T.Matrix4(),world=new T.Matrix4();for(let i=0;i<m.count;i+=(m.userData.airportLamp||m.userData.runwayTile)?1:2){m.getMatrixAt(i,temp);world.multiplyMatrices(m.matrixWorld,temp);let d=Math.hypot(world.elements[12]-cam.position.x,world.elements[14]-cam.position.z);if(d<(m.userData.runwayTile?8000:m.userData.airportLamp?4500:2100))renderMesh(m,world);}return;}if(m.isMesh)renderMesh(m,m.matrixWorld);});
  const fogRGB=sc.fog.color.clone().convertLinearToSRGB(),fogCSS='rgba('+Math.round(fogRGB.r*255)+','+Math.round(fogRGB.g*255)+','+Math.round(fogRGB.b*255)+',';faces.sort((a,b)=>a.layer&&b.layer?a.layer-b.layer||b.depth-a.depth:a.layer?-1:b.layer?1:b.depth-a.depth);for(let f of faces){ctx.beginPath();ctx.moveTo(...f.pts[0]);for(let i=1;i<f.pts.length;i++)ctx.lineTo(...f.pts[i]);ctx.closePath();ctx.globalAlpha=f.alpha??1;ctx.fillStyle=f.color;ctx.fill();ctx.globalAlpha=1;if(f.label){const xs=f.pts.map(v=>v[0]),ys=f.pts.map(v=>v[1]),wide=Math.max(...xs)-Math.min(...xs),tall=Math.max(...ys)-Math.min(...ys);if(wide>14&&tall>4){ctx.save();ctx.clip();ctx.fillStyle='#fff4c5';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+clamp(tall*.7,5,32)+'px system-ui';ctx.fillText(f.label,(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2,wide*.94);ctx.restore();}}if(f.fog>.04){ctx.fillStyle=fogCSS+f.fog+')';ctx.fill();}}
  }};return api;
}

// Карта в клетках 32×32. Предметы и мебель находятся в разных слоях.
const FLOOR_CHARS='.,gfkozm';
const SOLID_MAP='dKLTtpabqvj';
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function newFloor(w,h){return {w,h,f:Array.from({length:h},()=>Array(w).fill('#')),o:Array.from({length:h},()=>Array(w).fill(' ')),items:[],labels:[]};}
const area=(g,x1,y1,x2,y2,ch)=>{for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)g.f[y][x]=ch;};
const put=(g,x,y,ch)=>{g.o[y][x]=ch;};
const putAll=(g,ch,list)=>list.forEach(([x,y])=>put(g,x,y,ch));
const putRow=(g,ch,x1,x2,y)=>{for(let x=x1;x<=x2;x++)put(g,x,y,ch);};
const putCol=(g,ch,x,y1,y2)=>{for(let y=y1;y<=y2;y++)put(g,x,y,ch);};
const door=(g,x,y,ch)=>{g.f[y][x]='.';g.o[y][x]=ch;};
function scatter(g,ch,n,x1,y1,x2,y2){
 const cells=[];
 for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)if(FLOOR_CHARS.includes(g.f[y][x])&&g.o[y][x]===' '&&!g.items.some(i=>i.x===x&&i.y===y))cells.push([x,y]);
 for(let i=0;i<n&&cells.length;i++){const [x,y]=cells.splice(rnd(0,cells.length-1),1)[0];put(g,x,y,ch);}
}
function placeDeskItem(g,box,key){
 const [x1,y1,x2,y2]=box,cells=[];
 for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++)if(g.o[y][x]==='d'&&!g.items.some(i=>i.x===x&&i.y===y))cells.push([x,y]);
 if(cells.length){const [x,y]=cells[rnd(0,cells.length-1)];g.items.push({x,y,key,surface:'desk',dx:0,dy:-4});}
}
function classroom(g,x1,y1,x2,y2,top=true){
 area(g,x1,y1,x2,y2,',');
 const mid=Math.floor((x1+x2)/2),by=top?y1:y2;
 putRow(g,'K',mid-1,mid+1,by);
 put(g,x1,by,'v');put(g,x2,by,'v');put(g,x1+1,by,'j');
 const first=top?y1+3:y1+2;
 for(let r=0;r<4;r++){const y=first+r*3;if(y>y2-2)break;
  for(let x=x1+1;x<=x2-2;x+=4){put(g,x,y,'d');if(x+1<=x2-2)put(g,x+1,y,'d');}
 }
 for(let y=y1+1;y<=y1+3;y++)if(g.o[y][x2]===' ')put(g,x2,y,'L');
 put(g,x1+2,by,'q');
}
function addExtinguishers(g,ranges){
 for(const [x1,x2] of ranges){
  const cells=[];
  for(let x=x1;x<=x2;x++)for(let y=18;y<=23;y++){
   if(g.f[y][x]!=='.'||g.o[y][x]!==' ')continue;
   for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]])if(g.f[y+dy]?.[x+dx]==='#'){
    cells.push({x,y,key:'extinguisher',surface:'wall',dx:dx*9,dy:dy*9});break;
   }
  }
  g.items.push(cells[rnd(0,cells.length-1)]);
 }
}
const finish=g=>({w:g.w,h:g.h,f:g.f.map(r=>r.join('')),o:g.o.map(r=>r.join('')),items:g.items,labels:g.labels,keyLocker:g.keyLocker,switches:g.switches});
const columns=[[2,10],[12,20],[22,30],[32,40],[42,50],[52,60],[62,73]];
function room(g,b,type,top){
 const [x1,y1,x2,y2]=b;
 if(type==='class')classroom(g,...b,top);
 else {
  const ch={hall:'k',gym:'g',cafe:'f',occult:'o',music:'m',tea:'z',library:',',art:',',medical:'k'}[type];
  area(g,...b,ch);
  if(type==='hall'){putCol(g,'L',x1,y1+1,y2-1);putRow(g,'L',x1+2,x2-1,y1);put(g,x2,y1,'v');}
  else if(type==='gym'){put(g,Math.floor((x1+x2)/2),Math.floor((y1+y2)/2),'C');putRow(g,'b',x1+1,x2-1,y2);}
  else if(type==='cafe'){for(let y=y1+3;y<y2-1;y+=4)putRow(g,'T',x1+2,x2-2,y);}
  else if(type==='occult'){
   const cx=Math.floor((x1+x2)/2),cy=Math.floor((y1+y2)/2);
   put(g,cx,cy,'O');putRow(g,'a',cx-2,cx+2,y1);
   putAll(g,'i',[[cx-3,cy-3],[cx+3,cy-3],[cx-3,cy+3],[cx+3,cy+3],[cx,cy-4],[cx,cy+4]]);
  }else if(type==='music'){putRow(g,'p',x1+2,x2-2,y1+1);for(let y=y1+4;y<y2;y+=3)put(g,x1+2,y,'d');}
  else if(type==='tea'){for(let y=y1+3;y<y2-1;y+=4)put(g,x1+2,y,'t');put(g,x2-1,y2-1,'v');}
  else if(type==='library'){putRow(g,'L',x1+1,x2-1,y1);for(let y=y1+3;y<y2-1;y+=3){put(g,x1+1,y,'L');put(g,x2-2,y,'d');}put(g,x1+1,y2,'v');}
  else if(type==='art'){for(let y=y1+3;y<y2-1;y+=3)putRow(g,'d',x1+2,x1+3,y);put(g,x2,y1,'v');}
  else if(type==='medical'){putRow(g,'b',x1+2,x2-2,y1+2);put(g,x1+2,y1+5,'d');put(g,x2,y1,'v');}
 }
 const names={hall:'Гардероб',gym:'Спортзал',cafe:'Столовая',music:'Музыка',tea:'Чайный клуб',library:'Библиотека',art:'Рисование',medical:'Медпункт'};
 g.labels.push({x:Math.floor((x1+x2)/2),y:top?y2-1:y1+1,text:names[type]||(type==='class'?'Каб. '+(top?'С':'Ю')+(columns.findIndex(c=>c[0]===x1)+1):'Клуб')});
}
function addObjectives(g,floor){
 const isWalk=(x,y)=>x>=0&&y>=0&&x<g.w&&y<g.h&&g.f[y][x]!=='#'&&!SOLID_MAP.includes(g.o[y][x]);
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]],lockers=[],panels=[];
 let start;for(let y=0;y<g.h;y++)for(let x=0;x<g.w;x++)if(g.o[y][x]==='P')start={x,y};
 const q=[start],seen=new Set([start.x+','+start.y]);
 for(let i=0;i<q.length;i++)for(const [dx,dy] of dirs){const x=q[i].x+dx,y=q[i].y+dy,k=x+','+y;if(isWalk(x,y)&&!seen.has(k)){seen.add(k);q.push({x,y});}}
 for(let y=1;y<g.h-1;y++)for(let x=1;x<g.w-1;x++){
  if(g.o[y][x]==='L'&&dirs.some(([dx,dy])=>seen.has((x+dx)+','+(y+dy)))&&Math.abs(x-start.x)+Math.abs(y-start.y)>12)lockers.push({x,y});
  if(g.f[y][x]==='.'&&g.o[y][x]===' '&&seen.has(x+','+y)&&dirs.some(([dx,dy])=>g.f[y+dy][x+dx]==='#'))panels.push({x,y});
 }
 g.keyLocker=lockers[rnd(0,lockers.length-1)];
 g.switches=[];
 for(const [a,b] of [[2,25],[27,49],[51,73]]){const list=panels.filter(p=>p.x>=a&&p.x<=b&&!g.items.some(i=>i.x===p.x&&i.y===p.y));if(list.length)g.switches.push(list[rnd(0,list.length-1)]);}
}
function makeFloor(floor){
 const g=newFloor(76,44);
 area(g,2,18,73,23,'.');
 const blocks=[[21,51],[11,41,61],[21,31,51]][floor-1];
 blocks.forEach(x=>area(g,x,18,x+1,23,'#'));
 const tops=[['hall','class','class','class','library','class','cafe'],['occult','class','library','class','art','class','music'],['class','class','medical','class','class','art','class']][floor-1];
 const bottoms=[['medical','class','gym','gym','class','class','art'],['tea','class','class','class','class','library','class'],['class','class','class','library','class','class','music']][floor-1];
 columns.forEach(([a,b],i)=>{
  const north=[a,2,b,16],south=[a,25,b,41],mid=Math.floor((a+b)/2);
  room(g,north,tops[i],true);room(g,south,bottoms[i],false);
  door(g,mid,17,'-');door(g,mid,24,'-');
  if(i<columns.length-1){
   if((i+floor)%3!==0||blocks.includes(b+1))door(g,b+1,8,'|');
   if((i+floor)%3!==1||blocks.includes(b+1))door(g,b+1,34,'|');
  }
  scatter(g,'G',floor===1?1:2,...north);scatter(g,'G',floor===3?3:2,...south);
  placeDeskItem(g,north,i%2?'pen':'book');placeDeskItem(g,south,i%2?'book':'pen');
 });
 if(floor===1){area(g,31,30,31,36,'g');for(let y=30;y<=36;y++)put(g,31,y,' ');}
 putCol(g,floor===2?'U':'V',2,19,21);
 putCol(g,floor===2?'V':floor===3?'R':'U',73,19,21);
 if(floor===1)put(g,6,12,'P');else put(g,floor===2?70:5,20,'P');
 scatter(g,'G',floor===1?7:floor===2?9:13,4,18,71,23);
 addExtinguishers(g,[[3,35],[39,71]]);
 addObjectives(g,floor);
 return finish(g);
}
const FLOORS=[makeFloor(1),makeFloor(2),makeFloor(3)];

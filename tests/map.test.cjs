const fs=require('fs'),vm=require('vm'),path=require('path');
for(let i=0;i<100;i++){
 const maps=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','map.js'),'utf8')+';FLOORS');
 for(let fi=0;fi<maps.length;fi++){
  const m=maps[fi],pass=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&m.f[y][x]!=='#'&&!'dKLTtpabqvj'.includes(m.o[y][x]);
  let start,targets=[];
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
   if(m.o[y][x]==='P')start=[x,y];
   if('UGRO'.includes(m.o[y][x]))targets.push([x,y,m.o[y][x]]);
  }
  let q=[start],seen=new Set([start.join()]);
  const neighbors=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let h=0;h<q.length;h++)for(let [dx,dy] of neighbors){let x=q[h][0]+dx,y=q[h][1]+dy,k=x+','+y;if(pass(x,y)&&!seen.has(k)){seen.add(k);q.push([x,y]);}}
  const unreachable=targets.filter(t=>!seen.has(t.slice(0,2).join()));
  if(unreachable.length)throw Error('floor '+fi+' '+JSON.stringify(unreachable));
  if(!m.keyLocker||m.o[m.keyLocker.y][m.keyLocker.x]!=='L'||!neighbors.some(([dx,dy])=>seen.has([m.keyLocker.x+dx,m.keyLocker.y+dy].join())))throw Error('key inaccessible');
  if(!m.switches.length||m.switches.some(p=>!seen.has([p.x,p.y].join())))throw Error('panel inaccessible');
  if(m.items.filter(i=>i.key==='extinguisher').length!==2)throw Error('extinguishers');
  for(const item of m.items){
   if(item.surface==='desk'){
    if(m.o[item.y][item.x]!=='d'||!neighbors.some(([dx,dy])=>seen.has([item.x+dx,item.y+dy].join())))throw Error('desk inaccessible');
   }else if(!seen.has([item.x,item.y].join())||m.f[item.y][item.x]!=='.'||!neighbors.some(([dx,dy])=>m.f[item.y+dy]?.[item.x+dx]==='#'))throw Error('wall item');
  }
  if(i===0)console.log('Floor',fi+1,m.w,m.h,'F',m.items.filter(t=>t.key==='extinguisher').length,'reachable',targets.length,'items',m.items.length);
 }
}
console.log('100 random map sets passed');

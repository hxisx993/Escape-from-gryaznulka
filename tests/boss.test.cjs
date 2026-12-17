const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const context=vm.createContext({
    localStorage:{getItem(){return null;},setItem(){}},
    Phaser:{Scene:class{constructor(){}},Math:{
        Angle:{Between:(x1,y1,x2,y2)=>Math.atan2(y2-y1,x2-x1),Wrap:a=>Math.atan2(Math.sin(a),Math.cos(a))},
        Clamp:(x,min,max)=>Math.max(min,Math.min(max,x))
    }},
    distSeg:(px,py,x1,y1,x2,y2)=>{
        const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1)));
        return Math.hypot(px-x1-t*dx,py-y1-t*dy);
    },
    console
});
for(const f of ['systems.js','boss.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),context);
const result=vm.runInContext(`
(()=>{
    const profiles=[];
    function sprite(x=0,y=0){
        return {x,y,vx:0,vy:0,active:true,visible:true,setVelocity(vx,vy){this.vx=vx;this.vy=vy;return this;},
          setDepth(){return this;},setOrigin(){return this;},setRotation(){return this;},setVisible(v){this.visible=v;return this;},
          setPosition(x,y){this.x=x;this.y=y;return this;},setTint(){return this;},clearTint(){return this;},destroy(){this.active=false;}};
    }
    function make(difficulty){
        Config.difficulty=difficulty;RunStats.current={damage:0};const s=new BossScene();s.init({hp:100,score:1,stamina:100});
        Object.assign(s,{attackInfo:BOSS_ATTACKS,attackKinds:Object.keys(BOSS_ATTACKS),player:sprite(540,300),boss:sprite(500,300),weapon:sprite(),kickLeg:sprite(),
            time:{now:5000,delayedCall(){}},cameras:{main:{shake(){}}},telegraph:{clear(){}},drawTelegraph(){},
            attackLabel:{setText(){}},mode:'chase',over:false,lastHit:-1e9,bossAngle:0,add:{image(){return sprite();}}});
        return s;
    }
    for(const difficulty of Object.keys(DIFFICULTIES)){
        const s=make(difficulty),hp=s.bossHp,damages={},windups={},strikes={},scaled=s.profile.bossTempo;
        for(const [kind,info] of Object.entries(BOSS_ATTACKS)){
            const x=make(difficulty);x.beginAttack(kind,5000);windups[kind]=x.modeUntil-5000;
            x.execute(x.modeUntil);
            if(kind==='lunge'){
                const lungeVelocity=Math.hypot(x.boss.vx,x.boss.vy);
                x.player.x=x.boss.x+20;x.updateBoss(x.modeUntil-1,16);damages[kind]=100-x.hp;
                strikes[kind]=x.modeUntil-x.modeStart;
                if(lungeVelocity!==680*scaled)throw Error('Wrong lunge velocity');
            }else if(kind==='throw'){
                x.player.x=x.boss.x+65;x.player.y=x.boss.y;x.updateBoss(x.modeStart+48,48);
                damages[kind]=100-x.hp;strikes[kind]=x.modeUntil-x.modeStart;
            }else{
                damages[kind]=100-x.hp;strikes[kind]=x.modeUntil-x.modeStart;
            }
        }
        // Восстановление и перемещение, защита рывком и сохранение ввода во время кат-сцены.
        const chase=make(difficulty);chase.mode='chase';chase.kind='throw';chase.attackIndex=0;
        chase.player.x=105;chase.nextAttack=Infinity;chase.updateBoss(5000,16);
        const speed=Math.hypot(chase.boss.vx,chase.boss.vy);
        chase.recover(5000);const recovery=chase.modeUntil-5000;
        const dodger=make(difficulty);dodger.mobility.dashUntil=6000;const avoided=dodger.damage(16)===false&&dodger.hp===100;
        dodger.mobility.dashUntil=0;dodger.mode='intro';const protectedIntro=dodger.damage(16)===false&&dodger.hp===100;
        profiles.push({difficulty,hp,damages,windups,strikes,speed,recovery,avoided,protectedIntro});
    }
    return profiles;
})()`,context);
for (let i=0;i<result.length;i++) {
 const r=result[i];assert.ok(r.avoided&&r.protectedIntro);
 assert.ok(r.recovery>250);
 for(const d of Object.values(r.damages))assert.ok(d>0&&d<=25);
 if(i){
  const prev=result[i-1];assert.ok(r.hp>prev.hp);assert.ok(r.speed>prev.speed);assert.ok(r.recovery<prev.recovery);
  for(const k in r.windups){assert.ok(r.windups[k]<prev.windups[k],k);assert.ok(r.strikes[k]<prev.strikes[k],k);assert.ok(r.damages[k]>prev.damages[k],k);}
 }
 console.log(r.difficulty, 'HP',r.hp,'speed',r.speed.toFixed(1),'damage',r.damages,'windups',Object.values(r.windups).map(Math.round),'recover',Math.round(r.recovery));
}
console.log('All 5 attack paths scale correctly on all 4 difficulties. Dash and intro protection intact.');

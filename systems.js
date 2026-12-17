// Настройки, игровой забег, выносливость и общий прицел.
const DIFFICULTIES={
    easy:{label:'Лёгкий',population:.72,speed:.86,wave:5800,burst:1,reserve:2,bossHp:300,bossSpeed:.85,bossDamage:.80,bossTempo:.85},
    normal:{label:'Нормальный',population:1,speed:1,wave:4400,burst:1,reserve:3,bossHp:500,bossSpeed:1,bossDamage:1,bossTempo:1},
    hard:{label:'Сложный',population:1.13,speed:1.10,wave:3500,burst:2,reserve:4,bossHp:700,bossSpeed:1.20,bossDamage:1.25,bossTempo:1.22},
    nightmare:{label:'Кошмар',population:1.25,speed:1.30,wave:2800,burst:2,reserve:5,bossHp:1200,bossSpeed:1.40,bossDamage:1.50,bossTempo:1.44,outageMin:8500,outageMax:14000}
};
const Config={
    difficulty:'normal',music:.75,effects:.8,voice:.9,cursor:1,
    load(){
        try{
            const raw=JSON.parse(localStorage.getItem('otvali.settings.v5')||'{}');
            if(DIFFICULTIES[raw.difficulty])this.difficulty=raw.difficulty;
            for(const k of ['music','effects','voice','cursor'])if(Number.isFinite(raw[k]))this[k]=Math.max(k==='cursor'?.5:0,Math.min(k==='cursor'?2:1,raw[k]));
        }catch{}
    },
    save(){try{localStorage.setItem('otvali.settings.v5',JSON.stringify({difficulty:this.difficulty,music:this.music,effects:this.effects,voice:this.voice,cursor:this.cursor}));}catch{}},
    profile(){return DIFFICULTIES[this.difficulty]||DIFFICULTIES.normal;}
};
Config.load();
const RunStats={
    current:null,
    start(){FLOORS.splice(0,FLOORS.length,makeFloor(1),makeFloor(2),makeFloor(3));this.current={difficulty:Config.difficulty,ms:0,score:0,damage:0,keys:0,deflections:0,dashes:0,events:0,items:0,floors:0};return this.current;},
    ensure(){return this.current||this.start();},
    tick(delta){this.ensure().ms+=Math.max(0,Math.min(delta||0,100));},
    add(field,n=1){const r=this.ensure();r[field]=(r[field]||0)+n;},
    time(){const s=Math.floor(this.ensure().ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');},
    rate(won){
        if(!won)return '—';
        const s=this.ensure(),value=s.damage+s.ms/18000;
        return value<25?'S':value<60?'A':value<105?'B':'C';
    }
};
class Mobility{
    constructor(energy=100){this.energy=energy;this.dashUntil=0;this.nextDash=0;this.lastUse=-1e9;this.dx=0;this.dy=0;this.exhausted=false;}
    dashing(time){return time<this.dashUntil;}
    step(keys,aim,time,delta,base=160){
        let x=(keys.D.isDown?1:0)-(keys.A.isDown?1:0),y=(keys.S.isDown?1:0)-(keys.W.isDown?1:0);
        const mag=Math.hypot(x,y);if(mag){x/=mag;y/=mag;}
        const dash=Phaser.Input.Keyboard.JustDown(keys.CTRL)||Phaser.Input.Keyboard.JustDown(keys.SPACE);
        if(dash&&this.energy>=100/3&&time>=this.nextDash&&!this.dashing(time)){
            this.energy-=100/3;this.dashUntil=time+180;this.nextDash=time+520;this.lastUse=time;
            this.dx=mag?x:Math.cos(aim);this.dy=mag?y:Math.sin(aim);RunStats.add('dashes');
        }
        if(this.dashing(time))return {x:this.dx*440,y:this.dy*440,dash:true,sprint:false};
        const dt=Math.max(0,Math.min(delta||0,100))/1000;
        if(!keys.SHIFT.isDown)this.exhausted=false;
        if(this.energy<1)this.exhausted=true;
        const sprint=!!mag&&keys.SHIFT.isDown&&!this.exhausted&&this.energy>0;
        if(sprint){this.energy=Math.max(0,this.energy-28*dt);this.lastUse=time;}
        else if(time-this.lastUse>550)this.energy=Math.min(100,this.energy+26*dt);
        const speed=sprint?base*1.48:base;
        return {x:x*speed,y:y*speed,dash:false,sprint};
    }
}
class AimController{
    constructor(scene){this.scene=scene;this.x=null;this.y=null;this.lx=null;this.ly=null;this.g=scene.add.graphics().setDepth(230);}
    update(pointer){
        const scene=this.scene,w=scene.scale.gameSize.width,h=scene.scale.gameSize.height;
        if(this.x===null||Config.cursor===1){this.x=pointer.x;this.y=pointer.y;}
        else{this.x+=(pointer.x-this.lx)*Config.cursor;this.y+=(pointer.y-this.ly)*Config.cursor;}
        this.lx=pointer.x;this.ly=pointer.y;this.x=Phaser.Math.Clamp(this.x,12,w-12);this.y=Phaser.Math.Clamp(this.y,12,h-12);
        const p=scene.cameras.main.getWorldPoint(this.x,this.y);
        this.g.clear();
        for(const [color,width] of [[0x161b29,2.4],[0xf0e3c9,1]]){
            this.g.lineStyle(width,color,.92).strokeCircle(p.x,p.y,5);
            this.g.lineBetween(p.x-9,p.y,p.x-6,p.y);this.g.lineBetween(p.x+6,p.y,p.x+9,p.y);
            this.g.lineBetween(p.x,p.y-9,p.x,p.y-6);this.g.lineBetween(p.x,p.y+6,p.x,p.y+9);
        }
        return p;
    }
}
function drawRunResult(scene,title,won,score){
    const r=RunStats.ensure(),label=DIFFICULTIES[r.difficulty]?.label||Config.profile().label;
    scene.add.rectangle(480,270,960,540,0x10151e);
    scene.add.text(480,68,title,{fontFamily:'Georgia, serif',fontSize:'55px',color:'#fff1d7',fontStyle:'bold'}).setOrigin(.5);
    scene.add.rectangle(480,266,720,282,0x1e2b3c).setStrokeStyle(1,0x52647a);
    const style={fontFamily:'Arial',fontSize:'19px',color:'#e4e6ed'};
    const items=[['Сложность',label],['Время',RunStats.time()],['Отбито',String(score??r.score)],['Ключи',String(r.keys)],['Получено урона',String(Math.round(r.damage))],['Отбито сердечек',String(r.deflections)],['Рывки',String(r.dashes)],['События',String(r.events)],['Подобрано предметов',String(r.items)]];
    items.forEach(([k,v],i)=>{const x=i<5?150:540,y=155+(i<5?i:i-5)*39;scene.add.text(x,y,k,style);scene.add.text(x+270-(i<5?0:42),y,v,{...style,fontStyle:'bold',color:'#f9c5a4'}).setOrigin(1,0);});
    scene.add.text(795,326,'РЕЙТИНГ',{fontFamily:'Arial',fontSize:'12px',color:'#a5b2c7'}).setOrigin(.5);
    scene.add.text(795,355,RunStats.rate(won),{fontFamily:'Arial Black, Arial',fontSize:'40px',fontStyle:'bold',color:'#f5d894'}).setOrigin(.5);
    cinemaButton(scene,330,447,260,'Начать заново',()=>{RunStats.start();scene.scene.start('Game');});
    cinemaButton(scene,630,447,260,'В меню',()=>scene.scene.start('Menu'));
}
class ResultScene extends Phaser.Scene{
    constructor(){super('Result');}
    create(data){GameAudio.stop();DialogueVoice.stop();cinemaCamera(this);this.cameras.main.fadeIn(350);drawRunResult(this,data.title||'THE END',!!data.won,data.score);}
}

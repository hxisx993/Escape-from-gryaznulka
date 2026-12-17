// Альтернативная крыша. Оригинальные спрайты и фантазийное копьё.
function makeBossTextures(scene){
    if(scene.textures.exists('roof_boss'))return;
    makePixelSprite(scene,'roof_boss',[
        ell(15.5,16,10,9,0x263040),ell(15,16,9,6.6,0x344356),
        rect(7,9,11,3,0x152334),rect(7,20,11,3,0x152334),
        ell(18,16,8,7.8,0xecccb0),ell(16,16,8.5,9,0xe9eff5),
        rect(12,7,9,3,0xbcc9db),rect(12,22,9,3,0xbcc9db),
        rect(21,9,3,3,0xf7fbff),rect(23,12,2,9,0xf1d6be),
        rect(23,10,3,5,0x3e4b59),rect(23,18,3,5,0x3e4b59),
        rect(24,11,1,3,0x9fe5ee),rect(24,19,1,3,0x9fe5ee),
        rect(23,15,1,3,0x3e4b59),rect(25,15,2,2,0xd3a68e),
        ln(13,10,19,12,0xffffff,2),ln(12,15,20,14,0xffffff,2),ln(11,21,19,19,0xffffff,2)
    ],32);
    makePixelSprite(scene,'roof_spear',[
        rect(3,5,26,6,0x232e3b),rect(3,6,13,4,0x584c4c),rect(9,8,6,6,0x52444c),
        rect(18,5,12,5,0x536e87),rect(27,4,7,8,0x263e5a),
        ln(30,8,54,8,0x4ab7dc,8),ln(31,8,58,8,0x9eebef,3),ln(33,4,57,8,0x496a9a,2),
        ln(33,12,57,8,0x496a9a,2),rect(28,3,4,10,0x90d3e2),rect(18,6,5,2,0xb0c3d7)
    ],64,16);
}
// Базовые параметры атак, одинаковые для всех сложностей; профиль масштабирует темп и урон.
const BOSS_ATTACKS=Object.freeze({
            basic:{name:'Резкий удар',delay:320,range:90,cone:.8,damage:10},
            lunge:{name:'Выпад',delay:650,range:250,cone:.22,damage:14},
            spin:{name:'Круговой взмах',delay:670,range:116,cone:Math.PI,damage:16},
            throw:{name:'Бросок копья',delay:730,range:700,cone:.12,damage:13},
            kick:{name:'Удар ногой',delay:400,range:64,cone:.72,damage:9}
        });
class BossScene extends Phaser.Scene{
    constructor(){super('Boss');}
    init(data){
        this.hp=data.hp??100;this.score=data.score??RunStats.ensure().score;
        this.mobility=new Mobility(data.stamina??100);this.profile=Config.profile();this.bossMax=this.profile.bossHp;this.bossHp=this.bossMax;
    }
    create(){
        cinemaCamera(this);makeBossTextures(this);
        this.physics.world.setBounds(42,112,876,378);
        this.cameras.main.fadeIn(650,0,0,0);
        const g=this.add.graphics();
        g.fillGradientStyle(0x24364f,0x25354b,0x2d4559,0x3d4c55).fillRect(0,0,960,540);
        // Городские силуэты и парапет вокруг крыши.
        const rand=rng(90);
        for(let x=0;x<960;x+=31){const h=18+rand()*65;g.fillStyle(0x192638).fillRect(x,96-h,28,h);for(let y=100-h;y<92;y+=11)if(rand()>.36)g.fillStyle(0x69808a,.6).fillRect(x+5,y,4,5);}
        g.fillStyle(0x84949a).fillRect(32,99,896,404);
        g.fillStyle(0x63767f).fillRect(42,112,876,378);
        g.lineStyle(1,0x50636f,.75);
        for(let x=42;x<=918;x+=48)g.lineBetween(x,112,x,490);
        for(let y=112;y<490;y+=42)g.lineBetween(42,y,918,y);
        g.fillStyle(0x364b59).fillRect(31,95,898,16).fillRect(31,490,898,15).fillRect(31,110,11,380).fillRect(918,110,11,380);
        g.fillStyle(0xb7c4c6).fillRect(31,95,898,4).fillRect(31,490,898,4).fillRect(31,110,3,380).fillRect(918,110,3,380);
        g.fillStyle(0x52636c).fillRect(62,126,68,33);g.fillStyle(0x3d515d).fillRect(69,130,54,25);
        g.fillStyle(0xc0c6c2).fillRect(81,133,30,3).fillRect(81,141,30,3).fillRect(81,149,30,3);
        // Пыль, швы, сливные решётки и мягкие тени для детальной крыши.
        for(let i=0;i<1900;i++){const x=46+rand()*868,y=115+rand()*371;g.fillStyle(rand()>.5?0x9aaab0:0x41545d,.12+rand()*.16).fillRect(Math.floor(x),Math.floor(y),1+rand()*2,1);}
        for(const [x,y] of [[66,465],[895,465],[895,131]]){
            g.fillStyle(0x394b59).fillRect(x-9,y-7,18,14);g.lineStyle(1,0x6a8a99).strokeRect(x-9,y-7,18,14);
            for(let i=0;i<5;i++)g.lineBetween(x-6+i*3,y-5,x-6+i*3,y+5);
        }
        g.fillStyle(0x192a3b,.3).fillRect(42,112,876,10).fillRect(42,480,876,10).fillRect(42,112,8,378).fillRect(910,112,8,378);
        g.fillStyle(0x162938).fillRect(0,505,960,35);
        for(let x=0;x<960;x+=36){const ht=8+rand()*29;g.fillStyle(0x283c4c).fillRect(x,540-ht,32,ht);}
        for(let i=0;i<24;i++){const x=55+i*37;g.fillStyle(0xa6b2b1).fillRect(x,95,3,14).fillRect(x,490,3,14);}
        // Дверь выхода с лестницы: с неё начинается кат-сцена.
        g.fillStyle(0x152634).fillRect(40,255,36,94).fillStyle(0x4c6473).fillRect(40,255,6,94).fillRect(40,255,36,7).fillRect(40,342,36,7);
        g.fillStyle(0x203746).fillRect(52,263,23,78);g.lineStyle(2,0x82929a).lineBetween(74,263,74,341);
        this.player=this.physics.add.sprite(225,302,'hero_eclipse').setCircle(9,7,7).setCollideWorldBounds(true).setDepth(10);
        this.boss=this.physics.add.sprite(725,302,'roof_boss').setCircle(10,6,6).setCollideWorldBounds(true).setDepth(10).setRotation(Math.PI);
        this.weapon=this.add.image(725,302,'roof_spear').setDepth(12).setOrigin(.30,.5).setRotation(Math.PI);
        this.telegraph=this.add.graphics().setDepth(2);this.attackFX=this.add.graphics().setDepth(13);
        this.appendages=this.add.graphics().setDepth(9);
        this.kickLeg=this.add.image(0,0,'px').setOrigin(0,.5).setTint(0x202c3c).setDisplaySize(27,7).setVisible(false).setDepth(11);
        this.bossFeet=[-1,1].map(()=>this.add.image(0,0,'foot').setDepth(8));
        this.playerFeet=[-1,1].map(()=>this.add.image(0,0,'foot').setDepth(8));
        this.keys=this.input.keyboard.addKeys('W,A,S,D,SHIFT,CTRL,SPACE,R,M,F');
        this.input.keyboard.on('keydown-F',this.toggleFullscreen,this);this.input.setDefaultCursor('none');
        this.input.mouse.disableContextMenu();this.aimController=new AimController(this);
        this.aim=0;this.formAim=0;this.formAttackT=0;this.lastAttack=-1e9;this.lastHit=-1e9;this.lastGhost=0;this.knockUntil=0;
        this.mode='intro';this.bossAngle=-Math.PI/2;this.nextAttack=0;this.attackIndex=0;
        this.attackKinds=Object.keys(BOSS_ATTACKS);
        this.attackInfo=BOSS_ATTACKS;
        const hudStart=this.children.list.length;
        this.add.rectangle(0,0,960,82,0x111a26,.95).setOrigin(0).setDepth(40);
        this.add.text(35,12,'КАНЕКИ',{fontFamily:'Arial',fontSize:'14px',color:'#f9e3da',fontStyle:'bold'}).setDepth(41);
        this.add.rectangle(35,35,270,13,0x344253).setOrigin(0).setDepth(41);
        this.hpBar=this.add.rectangle(35,35,270*this.hp/100,13,0xe45a75).setOrigin(0).setDepth(42);
        this.add.rectangle(35,56,270,9,0x344253).setOrigin(0).setDepth(41);
        this.staminaBar=this.add.rectangle(35,56,270*this.mobility.energy/100,9,0x81d8bf).setOrigin(0).setDepth(42);
        this.add.text(35,70,'SHIFT — бег · CTRL — рывок',{fontFamily:'Arial',fontSize:'11px',color:'#b8ccd2'}).setDepth(41);
        this.add.text(925,12,'АРИМА КИШО',{fontFamily:'Arial',fontSize:'14px',color:'#e4ebf9',fontStyle:'bold'}).setOrigin(1,0).setDepth(41);
        this.add.rectangle(655,35,270,13,0x344253).setOrigin(0).setDepth(41);
        this.bossBar=this.add.rectangle(655,35,270,13,0x89b8e4).setOrigin(0).setDepth(42);
        this.bossHPText=this.add.text(925,56,'',{fontFamily:'monospace',fontSize:'12px',color:'#bdd1e1'}).setOrigin(1,0).setDepth(42);
        this.attackLabel=this.add.text(480,41,'',{fontFamily:'Arial',fontSize:'19px',fontStyle:'bold',color:'#eac9a7',align:'center'}).setOrigin(.5).setDepth(42);
        this.timerText=this.add.text(480,67,'',{fontFamily:'monospace',fontSize:'13px',color:'#9ab3c3'}).setOrigin(.5).setDepth(42);
        this.hudElements=this.children.list.slice(hudStart);
        this.over=false;this.cinematic=new RooftopIntro(this);
        this.events.once('shutdown',()=>{this.input.keyboard.off('keydown-F',this.toggleFullscreen,this);this.input.setDefaultCursor('default');DialogueVoice.stop();GameAudio.stop();});
    }
    toggleFullscreen(){if(this.scale.isFullscreen)this.scale.stopFullscreen();else this.scale.startFullscreen();}
    lineClear(){return true;}
    attack(time){
        if(this.mode==='intro'||this.over)return;
        this.lastAttack=time;this.formAim=this.aim;this.formAttackT=0;
        this.tweens.add({targets:this,formAttackT:1,duration:105,yoyo:true,ease:'Quad.easeOut'});
        this.time.delayedCall(70,()=>{
            if(this.over)return;
            const d=Math.hypot(this.boss.x-this.player.x,this.boss.y-this.player.y),a=Phaser.Math.Angle.Between(this.player.x,this.player.y,this.boss.x,this.boss.y);
            if(d<=150&&Math.abs(Phaser.Math.Angle.Wrap(a-this.formAim))<1.17){
                this.bossHp=Math.max(0,this.bossHp-12);this.boss.setTintFill(0xc2ecf4);
                this.time.delayedCall(100,()=>{if(this.boss.active)this.boss.clearTint();});
                this.cameras.main.shake(90,.0025);
                if(this.bossHp===0)this.finish(true);
            }
        });
    }
    attackDuration(ms){return ms/this.profile.bossTempo;}
    damage(amount,knock=0,angle=this.bossAngle){
        if(this.mode==='intro')return false;
        amount=Math.max(1,Math.round(amount*this.profile.bossDamage));
        const t=this.time.now;
        if(this.mobility.dashing(t)||this.over||t-this.lastHit<420)return false;
        this.lastHit=t;RunStats.add('damage',Math.min(this.hp,amount));this.hp=Math.max(0,this.hp-amount);
        this.player.setTint(0xff8a91);this.time.delayedCall(110,()=>{if(this.player.active)this.player.clearTint();});
        this.cameras.main.shake(100,.007);
        if(knock){this.knockUntil=t+180;this.knockX=Math.cos(angle)*knock;this.knockY=Math.sin(angle)*knock;}
        if(!this.hp)this.finish(false);return true;
    }
    beginAttack(kind,time){
        this.kind=kind;this.mode='windup';this.modeStart=time;
        this.modeUntil=time+this.attackDuration(this.attackInfo[kind].delay);
        this.bossAngle=Phaser.Math.Angle.Between(this.boss.x,this.boss.y,this.player.x,this.player.y);
        this.boss.setVelocity(0,0);this.attackLabel.setText(this.attackInfo[kind].name);this.drawTelegraph(time);
    }
    inAttack(range,cone){
        const dist=Math.hypot(this.player.x-this.boss.x,this.player.y-this.boss.y);
        const angle=Phaser.Math.Angle.Between(this.boss.x,this.boss.y,this.player.x,this.player.y);
        return dist<range&&Math.abs(Phaser.Math.Angle.Wrap(angle-this.bossAngle))<=cone;
    }
    execute(time){
        const info=this.attackInfo[this.kind];this.telegraph.clear();this.modeStart=time;
        if(this.kind==='lunge'){
            this.mode='lunge';this.modeUntil=time+this.attackDuration(310);this.hitDuring=false;
            this.boss.setVelocity(Math.cos(this.bossAngle)*680*this.profile.bossTempo,Math.sin(this.bossAngle)*680*this.profile.bossTempo);
        }else if(this.kind==='throw'){
            this.weapon.setVisible(false);
            const a=this.bossAngle,x=this.boss.x+Math.cos(a)*25,y=this.boss.y+Math.sin(a)*25;
            this.spearFlight={sprite:this.add.image(x,y,'roof_spear').setOrigin(.3,.5).setDepth(16).setRotation(a),angle:a,x,y,hit:false,end:time+this.attackDuration(850)};
            this.mode='throw';this.modeUntil=time+this.attackDuration(850);
        }else{
            this.mode='strike';this.modeUntil=time+this.attackDuration(this.kind==='spin'?370:250);
            if(this.inAttack(info.range,info.cone))this.damage(info.damage,this.kind==='kick'?510:135);
        }
    }
    recover(time){this.mode='recover';this.modeUntil=time+this.attackDuration(480);this.boss.setVelocity(0,0);this.kickLeg.setVisible(false);this.attackLabel.setText('');}
    drawTelegraph(time){
        const g=this.telegraph;g.clear();const {x,y}=this.boss,a=this.bossAngle,o=this.attackInfo[this.kind];
        const alpha=.18+.17*(1-(this.modeUntil-time)/(this.modeUntil-this.modeStart));
        if(this.kind==='spin'){
            g.fillStyle(0xffa26b,alpha).fillCircle(x,y,o.range);
            g.lineStyle(2,0xffd0a1,.95).strokeCircle(x,y,o.range);
        }else if(this.kind==='lunge'||this.kind==='throw'){
            const l=this.kind==='throw'?950:250,nx=-Math.sin(a)*15,ny=Math.cos(a)*15,ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l;
            g.fillStyle(0xff9f77,alpha);g.fillTriangle(x+nx,y+ny,x-nx,y-ny,ex+nx,ey+ny);g.fillTriangle(ex+nx,ey+ny,ex-nx,ey-ny,x-nx,y-ny);
            g.lineStyle(2,0xffd0a1,.8).lineBetween(x,y,ex,ey);
        }else{
            const r=o.range,parts=16;g.fillStyle(0xfca474,alpha);
            for(let i=0;i<parts;i++){const p=a-o.cone+2*o.cone*i/parts,q=a-o.cone+2*o.cone*(i+1)/parts;g.fillTriangle(x,y,x+Math.cos(p)*r,y+Math.sin(p)*r,x+Math.cos(q)*r,y+Math.sin(q)*r);}
            g.lineStyle(2,0xffd0a1,.9).lineBetween(x,y,x+Math.cos(a-o.cone)*r,y+Math.sin(a-o.cone)*r).lineBetween(x,y,x+Math.cos(a+o.cone)*r,y+Math.sin(a+o.cone)*r);
        }
    }
    updateBoss(time,delta){
        const b=this.boss,p=this.player,d=Math.hypot(b.x-p.x,b.y-p.y);
        const target=Phaser.Math.Angle.Between(b.x,b.y,p.x,p.y);
        if(this.mode==='chase'){
            let kind=this.attackKinds[this.attackIndex%this.attackKinds.length];
            // Дальняя атака против убегающего игрока, но ближние атаки остаются разнообразными.
            if(d>290&&this.kind!=='throw')kind='throw';
            else if(d>125&&d<=265&&this.kind!=='lunge')kind='lunge';
            const reach={basic:85,lunge:265,spin:100,throw:670,kick:60}[kind];
            this.bossAngle=target;
            if(d<=reach&&time>=this.nextAttack){this.attackIndex++;this.beginAttack(kind,time);}
            else b.setVelocity(Math.cos(target)*115*this.profile.bossSpeed,Math.sin(target)*115*this.profile.bossSpeed);
        }else if(this.mode==='windup'){
            this.drawTelegraph(time);if(time>=this.modeUntil)this.execute(time);
        }else if(this.mode==='lunge'){
            if(!this.hitDuring&&d<39){this.hitDuring=true;this.damage(this.attackInfo.lunge.damage,190);}
            if(time>=this.modeUntil)this.recover(time);
        }else if(this.mode==='strike'){
            if(time>=this.modeUntil)this.recover(time);
        }else if(this.mode==='throw'){
            const f=this.spearFlight,dt=Math.min(delta,50)/1000,ox=f.x,oy=f.y;
            f.x=Phaser.Math.Clamp(f.x+Math.cos(f.angle)*770*this.profile.bossTempo*dt,55,905);f.y=Phaser.Math.Clamp(f.y+Math.sin(f.angle)*770*this.profile.bossTempo*dt,123,479);
            f.sprite.setPosition(f.x,f.y);
            if(!f.hit&&distSeg(p.x,p.y,ox,oy,f.x,f.y)<24){f.hit=true;this.damage(this.attackInfo.throw.damage,175,f.angle);}
            if(time>=f.end||f.x<=55||f.x>=905||f.y<=123||f.y>=479){
                this.mode='retrieve';this.attackLabel.setText('Рывок за копьём');this.modeUntil=time+this.attackDuration(2400);
            }
        }else if(this.mode==='retrieve'){
            const f=this.spearFlight,a=Phaser.Math.Angle.Between(b.x,b.y,f.x,f.y);this.bossAngle=a;
            b.setVelocity(Math.cos(a)*490*this.profile.bossTempo,Math.sin(a)*490*this.profile.bossTempo);
            if(Math.hypot(b.x-f.x,b.y-f.y)<27||time>=this.modeUntil){
                f.sprite.destroy();this.spearFlight=null;this.weapon.setVisible(true);this.recover(time);
            }
        }else if(this.mode==='recover'&&time>=this.modeUntil){this.mode='chase';this.nextAttack=time+this.attackDuration(120);}
    }
    drawActors(time){
        const b=this.boss,p=this.player;let angle=this.bossAngle;
        b.setRotation(angle);p.setRotation(this.aim);
        const g=this.attackFX;g.clear();
        let armAngle=angle;
        if(this.mode==='windup')armAngle=angle-.38;
        if(this.mode==='strike'){
            const progress=Phaser.Math.Clamp((time-this.modeStart)/(this.modeUntil-this.modeStart),0,1);
            if(this.kind==='spin')armAngle=angle+progress*2*Math.PI;
            else if(this.kind==='basic')armAngle=angle-.9+progress*1.8;
            else if(this.kind==='kick'){
                const l=15+Math.sin(progress*Math.PI)*29;
                this.kickLeg.setVisible(true).setPosition(b.x,b.y).setRotation(angle).setDisplaySize(l,7);armAngle=angle-1;
            }
            if(this.kind!=='kick'){
                const r=this.kind==='spin'?108:80;
                g.lineStyle(5,0x9ce3ec,.45*(1-progress));
                g.beginPath();g.arc(b.x,b.y,r,armAngle-.63,armAngle+.1);g.strokePath();
            }
        }
        if(this.mode==='lunge'||this.mode==='retrieve'){
            g.lineStyle(3,0xb7e1f4,.5).lineBetween(b.x,b.y,b.x-Math.cos(angle)*45,b.y-Math.sin(angle)*45);
        }
        if(this.weapon.visible)this.weapon.setPosition(b.x+Math.cos(angle+.8)*10,b.y+Math.sin(angle+.8)*10).setRotation(armAngle);
        [[b,this.bossFeet,angle],[p,this.playerFeet,this.aim]].forEach(([actor,feet,a])=>{
            const moving=actor.body.velocity.lengthSq()>300||(actor===p&&this.mode==='intro'&&this.cinematic?.walking);
            feet.forEach((f,i)=>{const s=i===0?-1:1,step=moving?Math.sin(time*.018)*s*5:0;f.setPosition(actor.x-Math.cos(a)*(9+step)-Math.sin(a)*s*5,actor.y-Math.sin(a)*(9+step)+Math.cos(a)*s*5).setRotation(a);});
        });
        GameScene.prototype.drawAppendages.call(this,time,1,this.formAttackT);
    }
    finish(won){
        if(this.over)return;
        this.over=true;this.player.setVelocity(0,0);this.boss.setVelocity(0,0);this.telegraph.clear();this.attackLabel.setText(won?'ПОБЕДА':'ПОРАЖЕНИЕ');
        if(won){this.boss.setTint(0x65727e);this.tweens.add({targets:[this.boss,this.weapon,...this.bossFeet],alpha:0,duration:700});}
        else this.player.setAlpha(.45);
        GameAudio.stop();DialogueVoice.stop();this.time.delayedCall(1050,()=>this.scene.start('Result',{title:won?'АЛЬТЕРНАТИВНЫЙ ФИНАЛ':'ПОРАЖЕНИЕ',won,score:this.score}));
    }
    update(time,delta){
        if(Phaser.Input.Keyboard.JustDown(this.keys.M)){this.scene.start('Menu');return;}
        if(Phaser.Input.Keyboard.JustDown(this.keys.R)){RunStats.start();this.scene.start('Game');return;}
        this.hpBar.width=270*this.hp/100;this.bossBar.width=270*this.bossHp/this.bossMax;
        this.bossHPText.setText(this.bossHp+' / '+this.bossMax);this.timerText.setText(Config.profile().label+' · '+RunStats.time());
        if(this.over)return;
        if(this.mode==='intro'){
            this.cinematic.update(time,delta);return;
        }
        const pointer=this.input.activePointer,aimPoint=this.aimController.update(pointer);
        this.aim=Phaser.Math.Angle.Between(this.player.x,this.player.y,aimPoint.x,aimPoint.y);
        RunStats.tick(delta);
        const move=this.mobility.step(this.keys,this.aim,time,delta,160);
        if(time<this.knockUntil&&!move.dash)this.player.setVelocity(this.knockX,this.knockY);else this.player.setVelocity(move.x,move.y);
        this.staminaBar.width=270*this.mobility.energy/100;
        GameScene.prototype.drawDash.call(this,time,move);
        if(pointer.leftButtonDown()&&time-this.lastAttack>370)this.attack(time);
        this.updateBoss(time,delta);this.drawActors(time);
    }
}

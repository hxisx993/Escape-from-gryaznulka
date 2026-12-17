// Меню и сюжетное вступление. Координаты постановки 960×540,
// рендер в Full HD с двукратным масштабом камеры.
function cinemaCamera(scene) {
    scene.cameras.main.setZoom(2).centerOn(480,270);
    scene.input.setDefaultCursor('default');
    if(!scene.textures.exists('hero'))makeSpriteTextures(scene);
}
function schoolyard(scene) {
    const g=scene.add.graphics();
    g.fillStyle(0x536d61).fillRect(0,0,960,540);
    g.fillStyle(0x8eaa88).fillRect(0,0,960,376);
    // Здание и вход
    g.fillStyle(0x33394c).fillRect(548,26,412,230);
    g.fillStyle(0xb9a997).fillRect(560,35,400,202);
    g.fillStyle(0x65677d).fillRect(560,35,400,18);
    g.fillStyle(0x897d72).fillRect(560,219,400,18);
    for(let x=578;x<950;x+=58) {
        g.fillStyle(0x514f5d).fillRect(x,64,43,59);
        g.fillStyle(0x9dc2c3).fillRect(x+4,68,35,49);
        g.lineStyle(2,0x596c78).lineBetween(x+22,68,x+22,117);
    }
    g.fillStyle(0x4b5565).fillRect(753,146,101,88);
    g.fillStyle(0x617c89).fillRect(760,156,40,78).fillRect(807,156,40,78);
    g.lineStyle(2,0xc9d1c9).lineBetween(804,156,804,231);
    g.fillStyle(0xd0c3ac).fillRect(730,234,147,12).fillRect(713,246,183,11);
    g.fillStyle(0xd7d0bc).fillRect(0,266,960,138);
    g.fillStyle(0xd7d0bc).fillRect(740,258,123,24);
    g.lineStyle(1,0xc1bba8);
    for(let x=0;x<960;x+=48)g.lineBetween(x,266,x,404);
    for(let y=266;y<404;y+=46)g.lineBetween(0,y,960,y);
    g.fillStyle(0x4a585c).fillRect(0,424,960,116);
    g.fillStyle(0xc7c8b7).fillRect(0,424,960,8);
    for(let x=12;x<960;x+=94)g.fillStyle(0xd8d1a7).fillRect(x,476,44,5);
    function tree(x,y,size) {
        g.fillStyle(0x3e554c,0.3).fillEllipse(x+12,y+15,size*2.15,size*1.35);
        g.fillStyle(0x776b52).fillRect(x-4,y,8,20);
        g.fillStyle(0x456750).fillCircle(x,y,size);
        g.fillStyle(0x638962).fillCircle(x-9,y-7,size*0.68);
        g.fillStyle(0x82a66c).fillCircle(x+9,y-12,size*0.47);
    }
    [[67,71,26],[174,90,35],[298,62,29],[416,103,34],[97,221,22],[474,210,27],[690,220,16],[920,235,20]].forEach(v=>tree(...v));
    scene.add.text(802,134,'ШКОЛА',{fontFamily:'monospace',fontSize:'14px',fontStyle:'bold',color:'#f7e7d2'}).setOrigin(.5);
}
function cinemaButton(scene,x,y,w,label,action) {
    const bg=scene.add.rectangle(x,y,w,42,0x263344).setStrokeStyle(1,0xc5cbbc).setInteractive({useHandCursor:true});
    const tx=scene.add.text(x,y,label,{fontFamily:'Arial',fontSize:'17px',fontStyle:'bold',color:'#ebebde'}).setOrigin(.5);
    bg.on('pointerover',()=>{bg.setFillStyle(0xe4ddca);tx.setColor('#253140');});
    bg.on('pointerout',()=>{bg.setFillStyle(0x263344);tx.setColor('#ebebde');});
    bg.on('pointerdown',action);
    return bg;
}
class MenuScene extends Phaser.Scene {
    constructor(){super('Menu');}
    create(){
        GameAudio.stop();DialogueVoice.stop();DialogueVoice.prepare();cinemaCamera(this);
        schoolyard(this);
        this.add.rectangle(0,0,960,540,0x131a26,.48).setOrigin(0);
        const hero=this.add.image(716,350,'hero').setScale(4).setRotation(-Math.PI/2);
        this.add.image(857,337,'girl_pink').setScale(3.3).setRotation(Math.PI);
        this.add.image(899,391,'girl_blue').setScale(3.3).setRotation(Math.PI);
        this.add.image(805,418,'girl_blonde').setScale(3.3).setRotation(Math.PI*1.2);
        this.tweens.add({targets:hero,y:346,yoyo:true,repeat:-1,duration:900,ease:'Sine.easeInOut'});
        this.add.rectangle(28,25,518,490,0x172334,.95).setOrigin(0);
        this.add.rectangle(48,42,4,104,0xe89b85).setOrigin(0);
        this.add.text(65,39,'Escape from the',{fontFamily:'Arial Black, Arial',fontSize:'39px',fontStyle:'bold',color:'#fff1d7',stroke:'#18222f',strokeThickness:3});
        this.add.text(65,83,'грязнулька',{fontFamily:'Arial Black, Arial',fontSize:'52px',fontStyle:'bold',color:'#f1bb9c',stroke:'#18222f',strokeThickness:4});
        this.add.text(64,163,'СЛОЖНОСТЬ',{fontFamily:'Arial',fontSize:'12px',fontStyle:'bold',color:'#b8c5cb'});
        const selectors=[];
        const refresh=()=>selectors.forEach(o=>{const selected=Config.difficulty===o.key;o.bg.setFillStyle(selected?0xd4a08c:0x263344);o.bg.setStrokeStyle(1,selected?0xf9d7bd:0x65768a);o.text.setColor(selected?'#1f2835':'#e5e9e9');});
        Object.entries(DIFFICULTIES).forEach(([key,p],i)=>{
            const x=118+i*112;
            const bg=this.add.rectangle(x,195,106,35,0x263344).setInteractive({useHandCursor:true});
            const text=this.add.text(x,195,p.label,{fontFamily:'Arial',fontSize:'14px',fontStyle:'bold',color:'#fff'}).setOrigin(.5);
            selectors.push({key,bg,text});bg.on('pointerdown',()=>{Config.difficulty=key;Config.save();refresh();});
        });refresh();
        const begin=()=>{RunStats.start();this.scene.start('Intro');};
        cinemaButton(this,287,249,440,'ИГРАТЬ',begin);
        cinemaButton(this,287,299,440,'Пропустить вступление',()=>{RunStats.start();this.scene.start('Game');});
        cinemaButton(this,173,349,212,'Настройки',()=>this.scene.start('Settings'));
        cinemaButton(this,400,349,212,'Полный экран  [F]',()=>this.toggleScreen());
        this.add.text(65,389,'WASD — движение · мышь — прицел · ЛКМ — действие\nПКМ — бросок · E — взаимодействие / взять\nSHIFT — спринт · CTRL / SPACE — рывок\nF — экран · M — меню · R — заново',{fontFamily:'Arial',fontSize:'13px',color:'#c6cfd1',lineSpacing:5});
        this.add.text(65,490,'ENTER — начать',{fontFamily:'monospace',fontSize:'12px',color:'#a9b5b9'});
        this.add.text(942,524,'created by d0wn_k0n4en1y',{fontFamily:'monospace',fontSize:'14px',color:'#ede3d2',stroke:'#101722',strokeThickness:3}).setOrigin(1,.5).setDepth(5);
        const full=()=>this.toggleScreen();
        this.input.keyboard.once('keydown-ENTER',begin);
        this.input.keyboard.on('keydown-F',full);
        this.events.once('shutdown',()=>{this.input.keyboard.off('keydown-F',full);this.input.keyboard.off('keydown-ENTER',begin);});
        this.cameras.main.fadeIn(350);
    }
    toggleScreen(){if(this.scale.isFullscreen)this.scale.stopFullscreen();else this.scale.startFullscreen();}
}
class SettingsScene extends Phaser.Scene {
    constructor(){super('Settings');}
    create(){
        cinemaCamera(this);
        schoolyard(this);this.add.rectangle(480,270,960,540,0x101923,.82);
        this.add.rectangle(480,268,708,490,0x182535).setStrokeStyle(1,0x7d8c99);
        this.add.text(480,55,'НАСТРОЙКИ',{fontFamily:'Arial Black, Arial',fontSize:'38px',fontStyle:'bold',color:'#fff1d7'}).setOrigin(.5);
        let dragging=null;
        const defs=[['music','Музыка',0,1,.05],['effects','Эффекты',0,1,.05],['voice','Озвучка',0,1,.05],['cursor','Скорость прицела',.5,2,.1]];
        const sliders=[];
        defs.forEach(([key,label,min,max,step],i)=>{
            const y=137+i*72;
            this.add.text(170,y,label,{fontFamily:'Arial',fontSize:'19px',color:'#e4e6ed'}).setOrigin(0,.5);
            const left=400,right=735,width=right-left;
            const track=this.add.rectangle((left+right)/2,y,width,10,0x394b60);
            const fill=this.add.rectangle(left,y,0,10,0xe4a78d).setOrigin(0,.5);
            const knob=this.add.circle(left,y,10,0xffe6c0).setStrokeStyle(2,0x45596b);
            const val=this.add.text(790,y,'',{fontFamily:'monospace',fontSize:'16px',color:'#f9c5a4'}).setOrigin(1,.5);
            const hit=this.add.rectangle((left+right)/2,y,width+26,37,0xffffff,0.001).setInteractive({useHandCursor:true});
            const render=()=>{const t=(Config[key]-min)/(max-min);fill.width=t*width;knob.x=left+t*width;val.setText(key==='cursor'?Config[key].toFixed(1)+'×':Math.round(Config[key]*100)+'%');};
            const update=p=>{const world=this.cameras.main.getWorldPoint(p.x,p.y);const v=min+(max-min)*Phaser.Math.Clamp((world.x-left)/width,0,1);Config[key]=Math.max(min,Math.min(max,Math.round(v/step)*step));Config.save();render();};
            hit.on('pointerdown',p=>{dragging=update;update(p);});sliders.push(render);render();
        });
        this.input.on('pointermove',p=>{if(dragging&&p.isDown)dragging(p);});
        this.input.on('pointerup',()=>{dragging=null;});
        cinemaButton(this,315,445,260,'По умолчанию',()=>{Object.assign(Config,{music:.75,effects:.8,voice:.9,cursor:1});Config.save();sliders.forEach(fn=>fn());});
        cinemaButton(this,645,445,260,'Сохранить и выйти',()=>this.scene.start('Menu'));
        this.input.keyboard.once('keydown-ESC',()=>this.scene.start('Menu'));
    }
}
class IntroScene extends Phaser.Scene {
    constructor(){super('Intro');}
    create(){
        cinemaCamera(this);schoolyard(this);
        this.hero=this.actor('hero',-25,330,0);
        this.one=this.actor('girl_pink',200,224,Math.PI/2);
        this.two=this.actor('girl_blue',420,202,Math.PI/2);
        this.three=this.actor('girl_blonde',492,409,-Math.PI/2);
        this.crowd=[];
        const keys=['girl_pink','girl_blue','girl_blonde'];
        for(let i=0;i<15;i++){
            const a=this.actor(keys[i%3],-90-Math.floor(i/3)*40,286+(i%3)*37,0);
            a.setVisible(false);this.crowd.push(a);
        }
        this.add.rectangle(0,0,960,36,0x11151c,.91).setOrigin(0).setDepth(30);
        this.add.rectangle(0,438,960,102,0x11151c,.94).setOrigin(0).setDepth(30);
        this.speaker=this.add.text(38,447,'',{fontFamily:'Arial',fontSize:'15px',fontStyle:'bold',color:'#f0b5ac'}).setDepth(31);
        this.line=this.add.text(38,471,'',{fontFamily:'Arial',fontSize:'24px',color:'#f5ece0',wordWrap:{width:880}}).setDepth(31);
        const skip=this.add.text(940,18,'Пропустить  [SPACE]',{fontFamily:'Arial',fontSize:'13px',color:'#e4e6d9'}).setOrigin(1,.5).setDepth(31).setInteractive({useHandCursor:true});
        const go=()=>this.finish();
        skip.on('pointerdown',go);this.input.keyboard.once('keydown-SPACE',go);
        this.events.once('shutdown',()=>{this.input.keyboard.off('keydown-SPACE',go);DialogueVoice.stop();});
        this.finished=false;this.cameras.main.fadeIn(500);
        this.move(this.hero,170,330,1800);
        this.at(900,()=>this.move(this.one,218,304,900));
        const first='Ты мне нравишься! Давай встречаться?', reply='Я сигма, отойди.',
            second='Я давно хотела сказать... Ты мне нравишься!', third='И мне! Давай встречаться!',
            rejection='Не по масти вы мне, отвалите.', chase='Да вы издеваетесь?!';
        // Субтитры и жесты синхронизированы с длительностью готовых записей.
        let t=1900;
        this.at(t,()=>this.say('грязнулька',first));t+=DialogueVoice.duration(first,1600)+140;
        this.at(t,()=>{this.face(this.hero,this.one);this.say('Герой',reply);});t+=DialogueVoice.duration(reply,1600)+140;
        this.at(t,()=>{this.say('','');this.move(this.hero,408,330,1800);});
        this.at(t+1000,()=>{this.move(this.two,444,294,750);this.move(this.three,450,365,750);});t+=1900;
        this.at(t,()=>{this.face(this.hero,this.two);this.say('грязнулька',second);});t+=DialogueVoice.duration(second,2000)+140;
        this.at(t,()=>{this.face(this.hero,this.three);this.say('грязнулька',third);});t+=DialogueVoice.duration(third,1800)+140;
        this.at(t,()=>this.say('Герой',rejection));t+=DialogueVoice.duration(rejection,1700)+140;
        this.at(t,()=>{this.say('','');this.move(this.hero,605,330,1500);});t+=1700;
        this.at(t,()=>{this.say('','Топ... топ... ТОП-ТОП-ТОП!');this.hero.setRotation(Math.PI);this.cameras.main.shake(850,.002);this.steps();});
        this.at(t+300,()=>{this.crowd.forEach((a,i)=>{a.setVisible(true);this.move(a,372+(i%3)*27,286+(i%3)*39,1650+Math.floor(i/3)*120);});});t+=2000;
        this.at(t,()=>{this.say('Герой',chase);this.move(this.hero,801,330,950);this.crowd.forEach((a,i)=>this.move(a,650-Math.floor(i/3)*23,288+(i%3)*35,1300));});
        this.at(t+1000,()=>this.move(this.hero,801,216,850));
        this.at(t+Math.max(2000,DialogueVoice.duration(chase)+150),()=>this.finish());
    }
    actor(key,x,y,rot){return this.add.image(x,y,key).setScale(2.4).setRotation(rot).setDepth(10);}
    face(a,b){a.setRotation(Math.atan2(b.y-a.y,b.x-a.x));}
    move(a,x,y,duration){
        a.setRotation(Math.atan2(y-a.y,x-a.x));
        this.tweens.add({targets:a,x,y,duration,ease:'Linear'});
        this.tweens.add({targets:a,scaleY:2.28,yoyo:true,repeat:Math.max(0,Math.floor(duration/160)-1),duration:80});
    }
    at(ms,fn){this.time.delayedCall(ms,()=>{if(!this.finished)fn();});}
    say(who,line){this.speaker.setText(who);this.line.setText(line);DialogueVoice.play(who,line);}
    steps(){
        const ctx=this.sound?.context;if(!ctx||ctx.state!=='running')return;
        for(let i=0;i<12;i++){
            const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+i*.14;
            osc.type='triangle';osc.frequency.setValueAtTime(82,t);osc.frequency.exponentialRampToValueAtTime(35,t+.09);
            gain.gain.setValueAtTime((.035+i*.002)*Config.effects,t);gain.gain.exponentialRampToValueAtTime(.001,t+.11);
            osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.12);
        }
    }
    finish(){if(this.finished)return;this.finished=true;DialogueVoice.stop();this.cameras.main.fadeOut(400);this.cameras.main.once('camerafadeoutcomplete',()=>this.scene.start('Game'));}
}

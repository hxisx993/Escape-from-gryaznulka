// Финальная сцена: школьный двор, низкая крыша, комедийная развязка.
class RoofScene extends Phaser.Scene {
    constructor(){super('Roof');}
    create(){
        cinemaCamera(this);
        const cam=this.cameras.main;
        cam.setBackgroundColor('#9bb7ad');
        this.events.once('shutdown',()=>{this.stopWind();DialogueVoice.stop();});
        // Внизу виден именно двор трёхэтажной школы: дорожка, вход,
        // кусты и деревья вместо далёкого города.
        const yard=this.add.graphics().setDepth(0);
        yard.fillStyle(0x84a47c).fillRect(0,0,960,230);
        yard.fillStyle(0xc9c5b6).fillRect(0,62,960,55);
        for(let x=0;x<960;x+=44)yard.lineStyle(1,0xb0ac9e).lineBetween(x,62,x,117);
        yard.fillStyle(0xd0c8b7).fillRect(391,112,178,78);
        yard.fillStyle(0x798c77).fillRect(391,120,178,8);
        for(let i=0;i<10;i++){
            const x=48+i*96,y=i%2?34:49;
            yard.fillStyle(0x4c7058,.43).fillEllipse(x+12,y+7,53,30);
            yard.fillStyle(0x6d6953).fillRect(x-3,y+3,6,16);
            yard.fillStyle(0x47724f).fillCircle(x,y,21);
            yard.fillStyle(0x689960).fillCircle(x-7,y-7,14);
        }
        // Фасад, окна и широкая маркиза над входом.
        yard.fillStyle(0xb7a28f).fillRect(0,144,960,69);
        for(let x=22;x<960;x+=70){
            if(x>370&&x<570)continue;
            yard.fillStyle(0x546a76).fillRect(x,155,47,38);
            yard.fillStyle(0x97bac1).fillRect(x+4,159,39,30);
            yard.lineStyle(2,0x697f86).lineBetween(x+23,159,x+23,189);
        }
        yard.fillStyle(0x435f70).fillRect(400,144,160,52);
        yard.fillStyle(0x83aeb1).fillRect(411,147,65,41).fillRect(484,147,65,41);
        yard.fillStyle(0x465b68).fillRect(382,139,196,10);
        yard.fillStyle(0x729396).fillRect(382,113,196,25);
        yard.lineStyle(1,0x9cb7b3);
        for(let x=390;x<578;x+=18)yard.lineBetween(x,115,x,136);
        this.awning=this.add.rectangle(480,127,194,24,0x73999c,.18).setDepth(4);
        const roof=this.add.graphics().setDepth(1);
        roof.fillStyle(0xc4c7cc).fillRect(0,203,960,337);
        roof.lineStyle(1,0xa9adb3);
        for(let x=0;x<=960;x+=80)roof.lineBetween(x,203,x,540);
        for(let y=203;y<540;y+=80)roof.lineBetween(0,y,960,y);
        roof.fillStyle(0xa6a9ab).fillRect(0,199,960,9);
        roof.fillStyle(0xd9dce0).fillRect(0,190,960,10);
        const fence=this.add.graphics().setDepth(3);
        fence.fillStyle(0x59636d);
        [[0,380],[580,380]].forEach(([x0,len])=>{
            fence.fillRect(x0,192,len,4);
            for(let x=x0;x<=x0+len;x+=48)fence.fillRect(x-3,184,6,17);
        });
        this.add.rectangle(480,535,140,24,0x59636d).setDepth(3);
        this.girl=this.add.image(480,229,'girl_pink').setScale(3).setRotation(-Math.PI/2).setDepth(10);
        const sp=this.add.image(0,0,'hero');
        const hl=this.add.image(11,-6,'hand'),hr=this.add.image(11,6,'hand');
        this.hero=this.add.container(480,570,[sp,hl,hr]).setScale(3).setRotation(-Math.PI/2).setDepth(11);
        this.streaks=[];
        for(let i=0;i<22;i++){
            const s=this.add.rectangle(Math.random()*960,Math.random()*540,Phaser.Math.Between(18,62),1,0xffffff,.26).setDepth(20);
            s.speed=Phaser.Math.Between(300,600);this.streaks.push(s);
        }
        this.add.rectangle(0,444,960,96,0x141c27,.92).setOrigin(0).setDepth(30);
        this.speaker=this.add.text(35,453,'',{fontFamily:'Arial',fontSize:'14px',fontStyle:'bold',color:'#f0b5ac'}).setDepth(31);
        this.dialog=this.add.text(35,477,'',{fontFamily:'Arial',fontSize:'24px',color:'#f5ece0'}).setDepth(31);
        this.black=this.add.rectangle(480,270,960,540,0x10151e).setDepth(100).setAlpha(0);
        this.startWind();cam.fadeIn(800,255,255,255);
        this.tweens.add({targets:this.hero,y:374,duration:2400,delay:650,ease:'Sine.easeOut'});
        this.at(3300,()=>this.tweens.add({targets:this.girl,rotation:Math.PI/2,duration:500}));
        const first='Ты козёл!',reply='У меня грандмастер на Tinker.';
        const heroAt=3950+DialogueVoice.duration(first,1650)+120;
        this.at(3950,()=>this.say('грязнулька',first));
        this.at(heroAt,()=>this.say('Герой',reply));
        this.at(heroAt+DialogueVoice.duration(reply,2050)+100,()=>this.cry());
    }
    at(ms,fn){this.time.delayedCall(ms,fn);}
    say(s,line){this.speaker.setText(s);this.dialog.setText(line);DialogueVoice.play(s,line);}
    cry(){
        this.say('','');
        DialogueVoice.play('грязнулька','[sob]');
        const originX=this.girl.x, state={t:0};
        const tears=this.add.graphics().setDepth(12);
        this.tweens.add({targets:state,t:1,duration:800,ease:'Linear',onUpdate:()=>{
            const elapsed=state.t*800;
            this.girl.x=originX+Math.sin(elapsed*.065)*2.1;
            this.girl.setRotation(Math.PI/2+Math.sin(elapsed*.04)*.085);
            tears.clear();
            // Крупные мультяшные капельки слёз видны сверху.
            for(let i=0;i<2;i++){
                for(let j=0;j<3;j++){
                    const q=(elapsed/270+j/3)%1;
                    const x=this.girl.x+(i?1:-1)*(10+q*12),y=this.girl.y+14+q*18;
                    tears.fillStyle(0x91d9ff,1-q*.7).fillEllipse(x,y,4.2,6.2);
                    tears.fillStyle(0xe4f8ff,1-q*.8).fillEllipse(x-1,y-1,1.8,2.4);
                }
            }
        },onComplete:()=>{
            this.girl.x=originX;tears.destroy();DialogueVoice.stop();this.fall();
        }});
    }
    fall(){
        this.say('','');
        // Комедийная потеря равновесия и затемнение до приземления.
        this.tweens.add({targets:this.girl,y:157,rotation:Math.PI*1.07,scale:2.1,duration:1000,ease:'Quad.easeIn',onComplete:()=>{
            this.black.setFillStyle(0x000000).setAlpha(1);
            this.girl.setVisible(false);
            this.stopWind();
            GameAudio.clap(this);
            this.at(350,()=>this.ending());
        }});
    }
    ending(){
        this.stopWind();this.black.setFillStyle(0x000000).setAlpha(1);
        this.scene.start('Result',{title:'THE END',won:true,score:RunStats.ensure().score});
    }
    startWind(){
        const ctx=this.sound?.context;if(!ctx||ctx.state!=='running')return;
        const len=ctx.sampleRate*2,buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
        for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
        const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
        src.buffer=buf;src.loop=true;filter.type='bandpass';filter.frequency.value=500;filter.Q.value=.6;
        gain.gain.value=0;src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);
        src.start();gain.gain.linearRampToValueAtTime(.085*Config.effects,ctx.currentTime+1);this.wind={src};
    }
    stopWind(){if(this.wind){try{this.wind.src.stop();}catch(e){}this.wind=null;}}
    update(time,delta){this.streaks.forEach(s=>{s.x+=s.speed*delta/1000;if(s.x>1040){s.x=-90;s.y=Math.random()*540;}});}
}

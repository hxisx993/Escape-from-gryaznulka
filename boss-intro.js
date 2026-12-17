// Оригинальные пиксельные портреты для сюжетного крупного плана.
// Они рисуются локально; никакие внешние изображения и игровые ассеты не нужны.
function createRooftopPortrait(scene,key,hero){
    if(scene.textures.exists(key))return;
    const tex=scene.textures.createCanvas(key,128,112),ctx=tex.getContext();
    ctx.imageSmoothingEnabled=false;
    const poly=(c,pts)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(...pts[0]);for(const p of pts.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fill();};
    const block=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const line=(c,x1,y1,x2,y2,w=1)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();};
    // Silhouette and collar/shoulders, in a three-quarter view looking right.
    poly('#101521',[[6,112],[13,99],[28,92],[43,86],[49,75],[69,74],[84,85],[107,94],[119,112]]);
    poly(hero?'#252734':'#283a4b',[[10,112],[24,96],[43,87],[53,92],[65,96],[77,86],[103,98],[116,112]]);
    poly(hero?'#363948':'#425766',[[14,112],[27,98],[44,91],[39,100],[27,112]]);
    poly(hero?'#1a1e2b':'#b8c2c7',[[53,80],[72,79],[78,88],[66,108],[51,90]]);
    if(!hero){poly('#52616e',[[62,97],[66,92],[70,97],[67,108],[62,112]]);line('#1a2c3c',63,98,63,111,2);}
    // Neck, skin and face silhouette.
    poly('#141b29',[[31,20],[42,10],[65,7],[82,12],[96,25],[99,43],[108,55],[102,60],[101,72],[92,79],[82,86],[67,89],[48,80],[39,65],[32,52]]);
    poly(hero?'#c5b5b2':'#dfc9b5',[[35,22],[44,13],[66,10],[83,15],[94,28],[95,43],[105,56],[99,59],[99,72],[89,80],[81,83],[68,85],[51,77],[41,65],[36,49]]);
    poly(hero?'#8f8790':'#b79e96',[[36,23],[43,22],[50,41],[49,58],[56,73],[69,80],[81,83],[68,85],[51,77],[41,65],[36,49]]);
    poly(hero?'#e1cfcc':'#f2dfca',[[66,25],[88,28],[92,42],[104,55],[95,56],[95,65],[83,68],[75,57],[68,42]]);
    poly(hero?'#a29aa2':'#c3ab9f',[[93,42],[104,55],[98,59],[89,55],[92,51]]);
    poly('#60545e',[[90,69],[98,68],[97,70],[91,71]]);
    line('#eee2d5',89,73,96,72);
    // Ear, extra shading and eye in profile. The gaze points across the split.
    poly(hero?'#b7a39f':'#e0c3ad',[[45,42],[39,40],[36,46],[38,54],[45,58],[49,51]]);
    poly(hero?'#7d6a77':'#a78982',[[41,44],[45,45],[44,51],[41,51]]);
    poly('#252533',[[72,40],[80,37],[94,39],[94,42],[87,43],[76,43]]);
    poly(hero?'#2a1929':'#f4f1e8',[[74,45],[82,43],[95,44],[94,49],[85,51],[77,49]]);
    block(hero?'#c52148':'#8097a0',88,44,5,6);
    block(hero?'#ff7b99':'#304a56',90,45,2,4);
    block('#f7f5eb',89,45,1,1);
    line('#313342',74,44,95,43,2);
    // Hair silhouette and angular strands. Both characters have white hair but distinct styling.
    poly('#182332',[[30,39],[26,25],[29,14],[45,5],[64,2],[84,7],[96,16],[101,28],[94,37],[87,30],[87,42],[75,33],[70,42],[59,29],[55,42],[47,34],[42,51],[34,46]]);
    poly(hero?'#c2c5d0':'#cbd7df',[[31,33],[29,24],[33,14],[48,7],[65,5],[83,10],[95,19],[97,28],[92,32],[85,23],[84,36],[75,28],[69,36],[59,24],[53,36],[47,29],[41,46],[35,43]]);
    poly(hero?'#faf0ee':'#f6fbfb',[[33,21],[48,9],[64,7],[75,11],[61,12],[51,18],[44,26],[40,36],[38,24]]);
    poly(hero?'#e6dfe3':'#eaf1f3',[[63,10],[83,12],[93,21],[91,26],[79,17],[72,17],[83,28],[82,33],[70,23],[64,27],[56,20]]);
    poly(hero?'#9297a7':'#9eacbc',[[32,24],[40,32],[43,43],[36,44],[32,38]]);
    poly(hero?'#aeb1bf':'#b5c2cf',[[47,18],[55,16],[51,27],[55,35],[47,28],[42,39],[43,28]]);
    if(hero){
        // Тёмная маска и красный отблеск в глазу, как у текущего превращённого спрайта.
        poly('#151722',[[44,56],[51,54],[65,58],[77,61],[91,58],[101,59],[100,72],[91,80],[81,84],[66,85],[53,77],[45,69]]);
        poly('#39313f',[[46,60],[57,63],[77,67],[96,63],[96,70],[81,77],[67,76],[54,72]]);
        poly('#24212c',[[55,65],[80,69],[96,64],[94,72],[80,78],[65,76]]);
        line('#6c6570',61,72,91,69,2);
        for(let x=64;x<=88;x+=4)block('#a89da4',x,70,2,3);
        block('#e07d9c',93,45,2,3);
    }else{
        // Очки — заметная отдельная деталь лица, с прозрачным бликом.
        poly('#263747',[[69,40],[98,39],[102,42],[100,52],[86,54],[74,52],[70,47],[66,45]]);
        poly('#bcd5dd',[[73,42],[97,41],[99,43],[97,50],[85,51],[75,49]]);
        poly('#829eaa',[[74,45],[92,42],[97,42],[84,49],[76,49]]);
        block('#344e5c',89,44,4,5);block('#e7fcfe',89,44,1,1);
        line('#283a4a',70,42,45,44,2);line('#e8f4f4',78,43,88,42,1);
        line('#f4fbfb',96,42,98,44,1);
    }
    // Редкие пиксели-детали на ткани и волосах.
    block(hero?'#a35870':'#819cac',28,102,2,6);block(hero?'#a35870':'#819cac',31,108,19,1);
    for(const [x,y,w] of [[48,11,4],[59,9,5],[63,16,2],[84,19,4],[37,17,2]])block('#ffffff',x,y,w,1);
    tex.refresh();
}

class RooftopIntro{
    constructor(scene){
        this.s=scene;this.elapsed=0;this.lastFrame=null;this.spoken=false;this.walking=true;this.finished=false;
        createRooftopPortrait(scene,'rooftop_hero_portrait',true);
        createRooftopPortrait(scene,'rooftop_boss_portrait',false);
        // В отличие от игрового HUD, постановка скрывает полосы здоровья и курсор.
        this.bars=scene.add.graphics().setDepth(90);
        const bg=scene.add.graphics();
        bg.fillGradientStyle(0x171621,0x263e50,0x2d1f2c,0x172b3b).fillRect(0,0,960,540);
        bg.fillStyle(0x552c3c,.3).fillTriangle(0,0,480,0,440,540).fillTriangle(0,0,440,540,0,540);
        bg.fillStyle(0x4c7a8a,.2).fillTriangle(480,0,960,0,960,540).fillTriangle(480,0,960,540,440,540);
        bg.lineStyle(2,0x839fa9,.65).lineBetween(480,0,440,540);
        for(let i=0;i<14;i++){const y=65+i*30;bg.lineStyle(1,0x88afba,.07).lineBetween(0,y,430,y);}
        this.hero=scene.add.image(228,279,'rooftop_hero_portrait').setScale(4.05);
        this.boss=scene.add.image(731,279,'rooftop_boss_portrait').setScale(4.05).setFlipX(true);
        this.glint=scene.add.graphics();
        this.portraits=scene.add.container(0,0,[bg,this.hero,this.boss,this.glint]).setDepth(70).setAlpha(0).setVisible(false);
        this.dialog=scene.add.container(0,0,[
            scene.add.rectangle(480,452,570,70,0x101821,.95).setStrokeStyle(1,0x8097a7,.8),
            scene.add.text(480,428,'АРИМА КИШО',{fontFamily:'monospace',fontSize:'11px',color:'#b8d5e0',fontStyle:'bold'}).setOrigin(.5),
            scene.add.text(480,455,'Я тебя ждал.',{fontFamily:'Georgia',fontSize:'30px',color:'#f9f2e7',fontStyle:'bold'}).setOrigin(.5)
        ]).setDepth(100).setVisible(false).setAlpha(0);
        this.flash=scene.add.rectangle(480,270,960,540,0xeaf0ee).setDepth(95).setAlpha(0);
        this.startX=145;this.endX=300;
        scene.bossAngle=-Math.PI/2;scene.aim=0;
        scene.player.body.reset(this.startX,302);scene.boss.body.reset(705,302);
        scene.hudElements.forEach(o=>o.setVisible(false));scene.aimController.g.setVisible(false);
        GameAudio.stop();
    }
    update(time,delta){
        const s=this.s;const elapsedFrame=this.lastFrame===null?delta:Math.max(delta,time-this.lastFrame);this.lastFrame=time;this.elapsed+=Math.min(elapsedFrame,500);const t=this.elapsed;
        const clamp=(n)=>Phaser.Math.Clamp(n,0,1),smooth=(n)=>{n=clamp(n);return n*n*(3-2*n);};
        // 1. Герой выходит из двери и останавливается. 2. Арима слышит шаги и разворачивается.
        const walk=smooth((t-250)/1650);
        this.walking=t>250&&t<1900;
        s.player.body.reset(this.startX+(this.endX-this.startX)*walk,302);
        s.boss.setVelocity(0,0);s.aim=0;
        s.bossAngle=-Math.PI/2-Math.PI/2*smooth((t-1250)/1000);
        s.drawActors(time);
        // Чёрная рамка, затем монтаж крупных планов двух встречных взглядов.
        const bar=48*(1-smooth((t-6650)/500));
        this.bars.clear().fillStyle(0x090d14,1).fillRect(0,0,960,bar).fillRect(0,540-bar,960,bar);
        if(t>=2400){
            this.portraits.setVisible(true);
            const enter=smooth((t-2400)/450),exit=smooth((t-6150)/550);
            this.portraits.setAlpha(enter*(1-exit));
            this.hero.x=208+enter*20;this.boss.x=751-enter*20;
            const zoom=4.05+clamp((t-2850)/3200)*.20;
            this.hero.setScale(zoom);this.boss.setScale(zoom);
            // Холодный блик на очках и едва заметное красное свечение глаза.
            this.glint.clear();
            const hx=this.hero.x+(90-64)*zoom,hy=this.hero.y+(46-56)*zoom;
            this.glint.fillStyle(0xf74167,.045+.045*Math.sin(t*.012)).fillCircle(hx,hy,18);
            if(t>3050&&t<3850){
                const k=clamp((t-3050)/800),bx=this.boss.x-(90-64)*zoom;
                this.glint.lineStyle(2,0xdafbff,.7*Math.sin(Math.PI*k)).lineBetween(bx-25+40*k,hy+11,bx-9+40*k,hy-8);
            }
        }
        // Реплика — только после встречи взглядов; пока идёт кат-сцена, ни одна атака не работает.
        if(t>=3900&&!this.spoken){this.spoken=true;this.dialog.setVisible(true);DialogueVoice.play('Арима Кишо','Я тебя ждал.');}
        if(this.spoken)this.dialog.setAlpha(smooth((t-3900)/180)*(1-smooth((t-5900)/300)));
        if(t>=6650)this.flash.setAlpha(Math.sin(Math.PI*clamp((t-6650)/500))*.5);
        if(t>=7200)this.finish();
    }
    finish(){
        if(this.finished)return;this.finished=true;
        const s=this.s;[this.bars,this.portraits,this.dialog,this.flash].forEach(o=>o.destroy());
        DialogueVoice.stop();s.hudElements.forEach(o=>o.setVisible(true));s.aimController.g.setVisible(true);
        s.player.body.reset(this.endX,302);s.boss.body.reset(705,302);s.mode='chase';s.nextAttack=s.time.now+500;
        GameAudio.start(s,'boss');
    }
}

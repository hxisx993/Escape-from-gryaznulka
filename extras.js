// Дополнительные механики версии 5.
Object.assign(GameScene.prototype,{
    chooseEnemyType(){
        const r=Math.random();return r<.46?'regular':r<.69?'swift':r<.88?'heart':'sturdy';
    },
    spawnInitial(){
        const spots=Phaser.Utils.Array.Shuffle(this.enemySpawns.slice());
        const n=Math.max(4,Math.round(spots.length*this.profile.population));
        this.maxAlive=n+this.profile.reserve;
        for(let i=0;i<Math.min(n,spots.length);i++)this.spawnEnemy(spots[i].x,spots[i].y);
        for(let i=spots.length;i<n;i++){
            const p=spots[(i-spots.length)%spots.length];
            const q=[[32,0],[-32,0],[0,32],[0,-32]].map(([dx,dy])=>({x:p.x+dx,y:p.y+dy})).find(t=>this.canOccupy(t.x,t.y,9)&&Math.hypot(t.x-this.player.x,t.y-this.player.y)>110&&!this.enemies.getChildren().some(e=>Math.hypot(e.x-t.x,e.y-t.y)<23));
            if(q)this.spawnEnemy(q.x,q.y);
        }
    },
    spawnWave(extra=0){
        if(this.over||this.ritual)return;
        let alive=this.enemies.getChildren().filter(e=>e.active&&!e.dead).length;
        const spots=Phaser.Utils.Array.Shuffle(this.enemySpawns.slice());
        for(let i=0;i<this.profile.burst+extra&&alive<this.maxAlive;i++){
            const spot=spots.find(p=>Math.hypot(p.x-this.player.x,p.y-this.player.y)>250&&!this.canSee(p.x,p.y)&&!this.enemies.getChildren().some(e=>e.active&&!e.dead&&Math.hypot(e.x-p.x,e.y-p.y)<35));
            if(!spot)break;
            this.spawnEnemy(spot.x,spot.y,true);alive++;
        }
    },
    setupHearts(){
        if(!this.textures.exists('heart_projectile'))makePixelSprite(this,'heart_projectile',[ell(5,5,3.8,3.8,0xff649d),ell(11,5,3.8,3.8,0xff649d),rect(4,5,8,4,0xff649d),rect(5,9,6,2,0xf44280),rect(6,11,4,2,0xf44280),rect(7,13,2,1,0xf44280),rect(3,3,2,2,0xffd5e6)],16);
        this.physics.add.collider(this.hearts,this.walls,h=>this.removeHeart(h));
        this.physics.add.overlap(this.player,this.hearts,(p,h)=>{if(h.active&&!h.reflected&&!this.over){this.hurtAmount(7);this.removeHeart(h);}});
        this.physics.add.overlap(this.hearts,this.enemies,(h,e)=>{if(h.active&&h.reflected&&!e.dead){this.damageEnemy(e,2,h.rotation,this.time.now,210,true);this.removeHeart(h);}});
    },
    removeHeart(h){if(!h?.active)return;h.disableBody(true,true);this.time.delayedCall(0,()=>{if(h.scene)h.destroy();});},
    fireHeart(e){
        const a=Phaser.Math.Angle.Between(e.x,e.y,this.player.x,this.player.y);
        const h=this.hearts.create(e.x+Math.cos(a)*14,e.y+Math.sin(a)*14,'heart_projectile').setDepth(11);
        h.setCircle(5,3,3).setVelocity(Math.cos(a)*175,Math.sin(a)*175).setRotation(a+Math.PI/2);h.reflected=false;
        this.time.delayedCall(4000,()=>{if(h.active)h.destroy();});
        return h;
    },
    deflectHearts(range,angle,cone){
        let n=0;
        for(const h of this.hearts.getChildren()){
            if(!h.active||h.reflected)continue;
            const d=Math.hypot(h.x-this.player.x,h.y-this.player.y),a=Phaser.Math.Angle.Between(this.player.x,this.player.y,h.x,h.y);
            if(d>range||Math.abs(Phaser.Math.Angle.Wrap(a-angle))>cone||!this.lineClear(this.player.x,this.player.y,h.x,h.y))continue;
            h.reflected=true;h.setTint(0x8be4dd).setRotation(angle).setVelocity(Math.cos(angle)*280,Math.sin(angle)*280);
            this.floatText(h.x,h.y-8,'Отбито!','#9ef1e3');RunStats.add('deflections');n++;
        }
        return n;
    },
    hurtAmount(amount){
        const now=this.time.now;
        if(this.over||this.ritual||this.mobility.dashing(now)||now-this.lastHit<700)return false;
        this.lastHit=now;RunStats.add('damage',Math.min(this.hp,amount));this.hp=Math.max(0,this.hp-amount);
        this.hpBar.width=200*this.hp/MAX_HP;
        this.cameras.main.shake(100,.005);this.player.setTint(0xff6666);
        this.time.delayedCall(120,()=>{if(this.player.active)this.player.clearTint();});
        if(this.hp<=0)this.gameOver();return true;
    },
    nearestInteraction(){
        let best=null,distance=44;
        for(const o of [...this.lockers.filter(l=>!l.opened),...this.panels]){
            const d=Math.hypot(o.x-this.player.x,o.y-this.player.y);
            if(d<distance&&this.lineClear(this.player.x,this.player.y,o.x,o.y)){
                distance=d;best=o;
            }
        }
        if(best&&this.panels.includes(best))best.isPanel=true;
        return best;
    },
    tryInteract(){
        const o=this.nearestInteraction();if(!o)return false;
        if(o.isPanel){
            if(this.powerOut){this.setPower(false);this.floatText(o.x,o.y-10,'Свет включён','#aaf0cf');}
            else this.floatText(o.x,o.y-10,'Питание в норме','#aaf0cf');
            return true;
        }
        o.opened=true;o.sprite.setTint(0x829eaa);
        if(o.isKey){this.hasKey=true;RunStats.add('keys');this.showBanner('Ключ найден!');this.floatText(o.x,o.y-12,'+ КЛЮЧ','#ffe091');this.updateHUD();}
        else if(o.cache){this.hp=Math.min(100,this.hp+25);this.hpBar.width=200*this.hp/100;this.cachePending=false;this.eventText.setText('');this.floatText(o.x,o.y-12,'+25 HP','#96efb8');}
        else this.floatText(o.x,o.y-12,'Пусто','#b4c6cf');
        return true;
    },
    checkExit(){
        if(this.hasKey&&this.phase!==1)return true;
        if(this.time.now-this.lastLocked>1200){
            this.lastLocked=this.time.now;this.floatText(this.player.x,this.player.y-24,!this.hasKey?'Заперто: нужен ключ':'Сначала отбей троих','#ffd49d');
        }
        return false;
    },
    setPower(out){
        this.powerOut=out;this.visionStamp=null;
        if(!out&&this.profile.outageMin)this.nextOutageAt=this.time.now+Phaser.Math.Between(this.profile.outageMin,this.profile.outageMax);
        this.panels.forEach(p=>p.lamp.setFillStyle(out?0xf27f67:0x82e0aa));
        this.updateHUD();
    },
    triggerOutage(time){
        this.outageUntil=time+18000;this.setPower(true);this.showBanner('Свет погас!');
        RunStats.add('events');
    },
    updateEvent(time){
        if(this.eventAt===null)this.eventAt=time+Phaser.Math.Between(16000,26000);
        if(this.nextOutageAt===null)this.nextOutageAt=time+Phaser.Math.Between(6500,9500);
        if(this.powerOut&&time>=this.outageUntil){this.setPower(false);this.showBanner('Свет восстановлен');}
        // На «Кошмаре» поломки повторяются даже на первом этапе.
        // Новый интервал начинается после восстановления, чтобы не было мгновенного повторного отключения.
        if(this.profile.outageMin&&!this.powerOut&&time>=this.nextOutageAt)this.triggerOutage(time);
        if(this.eventDone||time<this.eventAt||this.phase===1)return;
        this.eventDone=true;
        const type=Phaser.Utils.Array.GetRandom(this.profile.outageMin?['cache','rush']:['outage','cache','rush']);
        if(type==='outage'){
            if(!this.powerOut)this.triggerOutage(time);
        }else if(type==='cache'){
            RunStats.add('events');
            const l=Phaser.Utils.Array.GetRandom(this.lockers.filter(o=>!o.opened&&!o.isKey));
            if(l){l.cache=true;this.cachePending=true;this.showBanner('Найди аптечку');this.eventText.setText('Найди аптечку');}
            else{this.hp=Math.min(100,this.hp+15);this.hpBar.width=200*this.hp/100;this.showBanner('Передышка · +15 HP');}
        }else{RunStats.add('events');this.spawnWave(2);this.showBanner('Перемена! Новая волна');}
    },
    drawDash(time,move){
        this.player.setAlpha(move.dash?.77:1);
        if(move.dash&&time-this.lastGhost>36){
            this.lastGhost=time;const ghost=this.add.image(this.player.x,this.player.y,this.player.texture.key).setDepth(8.9).setRotation(this.aim).setTint(0x8ad8d7).setAlpha(.46);
            this.tweens.add({targets:ghost,alpha:0,duration:190,onComplete:()=>ghost.destroy()});
        }
    }
});

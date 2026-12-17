const TILE = 32;
const RETICLE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'%3E%3Cg fill='none' stroke='%23151b27' stroke-width='3' opacity='.85'%3E%3Ccircle cx='16' cy='16' r='7'/%3E%3Cpath d='M16 3v6M16 23v6M3 16h6M23 16h6'/%3E%3C/g%3E%3Cg fill='none' stroke='%23e6dfc9' stroke-width='1.4' opacity='.92'%3E%3Ccircle cx='16' cy='16' r='7'/%3E%3Cpath d='M16 3v6M16 23v6M3 16h6M23 16h6'/%3E%3C/g%3E%3Ccircle cx='16' cy='16' r='1.5' fill='%23e6dfc9'/%3E%3C/svg%3E") 16 16, crosshair`;

// ===== Настройки (можно крутить) =====
const START_FLOOR = 0;      // 0, 1 или 2: с какого этажа начинать (удобно для проверки)
const VIEW_RANGE = 1500;
const DARKNESS = 0.55;    // 1 = полная тьма
const PLAYER_SPEED = 160;
const ENEMY_SPEED = 85;
const ENEMY_DMG = 8;
const MAX_HP = 100;
const FLOOR_HEAL = 25;     // сколько здоровья возвращает лестница
const PHASE_KILLS = 3;      // после стольких отбитых слова перестают работать
const MAX_ALIVE = 10;     // лимит девочек для появления новых волн

const PHRASES = ['Отстань!', 'Отвали!', 'Не раздражай меня!', 'Хватит!', 'Дай пройти!'];
const FLOOR_NAMES = ['Этаж 1\nХолл, классы и спортзал', 'Этаж 2\nКружки и классы', 'Этаж 3\nПуть на крышу'];

const FISTS = { name: 'Кулаки', dmg: 1, range: 45, cd: 300 };
const ITEMS = {
    book: { name: 'Учебник', dmg: 2, range: 55, cd: 400, throwDmg: 2, throwSpeed: 520, throws: 1, uses: 2, color: 0x3a6ea5 },
    pen: { name: 'Ручка', dmg: 1, range: 70, cd: 220, throwDmg: 2, throwSpeed: 700, throws: 1, uses: 2, color: 0xe04060 },
    extinguisher: { name: 'Огнетушитель', dmg: 4, range: 60, cd: 700, throwDmg: 3, throwSpeed: 420, throws: 2, uses: 4, color: 0xd62828 }
};

const FLOOR_TEX = {
    '.': 'floor_corr', ',': 'floor_class', 'g': 'floor_gym', 'f': 'floor_cafe',
    'k': 'floor_genkan', 'o': 'floor_occult', 'z': 'floor_tatami', 'm': 'floor_music'
};
const PROP_TEX = { d: 'desk', K: 'board', L: 'locker', T: 'table', t: 'table_tea', p: 'piano', a: 'altar', b: 'bench', q:'chair', v:'plant', j:'bin' };
const SOLID_PROPS = SOLID_MAP;

class GameScene extends Phaser.Scene {
    constructor() { super('Game'); }

    init(data) {
        data = data || {};
        this.floorIdx = data.floor !== undefined ? data.floor : START_FLOOR;
        this.hp = data.hp !== undefined ? data.hp : MAX_HP;
        this.score = data.score || 0;
        this.phase = data.phase || 1;
        this.held = data.held || null;
        this.heldThrows = data.heldThrows || 0;
        this.heldUses = this.held ? (data.heldUses ?? ITEMS[this.held].uses) : 0;
        this.formActive=!!data.formActive;
        this.profile=Config.profile();RunStats.ensure();this.mobility=new Mobility(data.stamina??100);
    }

    create() {
        this.over = false;
        this.time.paused=false;this.tweens.resumeAll();
        this.pickups = [];
        this.lockers=[];this.panels=[];this.hasKey=false;this.eventDone=false;this.cachePending=false;this.powerOut=false;this.nextOutageAt=this.profile.outageMin?null:Infinity;this.eventAt=null;this.lastLocked=-1e9;this.lastGhost=0;
        this.lastHit = -700;
        this.lastAttack = 0;
        this.punchT = 0;this.punchTween=null;
        this.punchSide = 1;
        this.aim = 0;
        this.visionStamp = null;
        this.doorVersion = 0;
        this.advanceFloor=false;
        this.ritual=null;
        this.ritualPos=null;
        this.kickT=0;this.kickAim=0;this.formAttackT=0;this.formAim=0;

        this.makeTextures();
        this.fl = FLOORS[this.floorIdx];
        this.cols = this.fl.w;
        this.rows = this.fl.h;
        this.buildMap();

        const w = this.cols * TILE, h = this.rows * TILE;
        this.physics.world.setBounds(0, 0, w, h);

        if (this.floorIdx > 0 && this.phase === 1) this.phase = 2;

        // Игрок
        this.player = this.physics.add.sprite(this.startPos.x, this.startPos.y, this.formActive?'hero_eclipse':'hero');
        this.player.setCircle(9, 7, 7);
        this.player.setCollideWorldBounds(true);
        this.player.setDepth(10);
        this.player.safePos = { x: this.player.x, y: this.player.y };
        this.feet=[-1,1].map(side=>this.add.image(this.player.x,this.player.y,'foot').setDepth(9.2));
        this.appendages=this.add.graphics().setDepth(9.6);
        this.attackFX=this.add.graphics().setDepth(11.5);

        // Руки героя (рукав + кулак) и предмет в руках
        const mkArm = () => ({
            edge: this.add.image(0, 0, 'px').setOrigin(0, 0.5).setTint(0x1a1a2e).setDepth(10.4),
            sleeve: this.add.image(0, 0, 'px').setOrigin(0, 0.5).setTint(0x2d3a6b).setDepth(10.5),
            hand: this.add.image(0, 0, 'hand').setDepth(10.6)
        });
        this.armL = mkArm();
        this.armR = mkArm();
        this.heldSprite = this.add.image(0, 0, 'item_book').setDepth(10.55).setVisible(false);

        // Враги и летящие предметы
        this.enemies = this.physics.add.group();
        this.projectiles = this.physics.add.group();
        this.hearts=this.physics.add.group();this.spawnInitial();this.setupHearts();

        // Столкновения
        this.physics.add.collider(this.player, this.walls);
        this.physics.add.collider(this.enemies, this.walls);
        // Персонажи не раздвигают друг друга физическим движком: стену
        // нельзя продавить толпой. Мягкое разделение работает только для стоящих.
        this.physics.add.overlap(this.player, this.enemies, (p, e) => this.hurtPlayer(e));
        const physicsWorld = this.physics.world;
        physicsWorld.on('worldstep', this.guardBodies, this);
        this.events.once('shutdown', () => physicsWorld.off('worldstep', this.guardBodies, this));
        this.physics.add.collider(this.projectiles, this.walls, (p) => this.landProjectile(p));
        this.physics.add.overlap(this.projectiles, this.enemies, (p, e) => this.projectileHit(p, e));
        this.physics.add.overlap(this.player, this.stairsGroup, () => this.nextFloor());
        this.physics.add.overlap(this.player, this.roofDoors, () => this.startRoof());

        // Камера
        this.cameras.main.setZoom(2);
        this.cameras.main.setBounds(0, 0, w, h);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
        this.cameras.main.fadeIn(450, 0, 0, 0);

        // Затемнение
        this.darkRT = this.add.renderTexture(0, 0, w, h).setOrigin(0, 0).setDepth(50);
        this.visionGfx = this.make.graphics({ x: 0, y: 0, add: false });

        this.aimController=new AimController(this);
        this.createHUD();
        this.showBanner(FLOOR_NAMES[this.floorIdx]);
        if (this.phase === 2) this.setupPhase2();

        this.keys = this.input.keyboard.addKeys('W,A,S,D,R,E,F,M,X,SHIFT,CTRL,SPACE');
        this.input.keyboard.on('keydown-F', this.toggleFullscreen, this);
        this.events.once('shutdown', () => {
            this.input.keyboard.off('keydown-F', this.toggleFullscreen, this);
            this.input.setDefaultCursor('default');
            DialogueVoice.stop();if(!this.advanceFloor)GameAudio.stop();
        });
        GameAudio.start(this,this.formActive?'altered':'normal');
        this.input.keyboard.once('keydown',()=>{if(!this.over&&!this.ritual&&GameAudio.mode===null)GameAudio.start(this,this.formActive?'altered':'normal');});
        this.input.setDefaultCursor('none');
        this.input.mouse.disableContextMenu();
        this.input.on('pointerdown', (p) => { if (p.rightButtonDown()) this.throwItem(); });
    }

    makeTextures() {
        if (this.textures.exists('wall')) return;
        makeSpriteTextures(this);
    }

    // ---------- Карта ----------
    buildMap() {
        const fl = this.fl;
        this.walls = this.physics.add.staticGroup();
        this.stairsGroup = this.physics.add.staticGroup();
        this.doorMap = {};
        this.doorList = [];
        this.enemySpawns = [];
        this.itemSpawns = [];
        this.roofDoors = this.physics.add.staticGroup();
        const itemChars = { B: 'book', N: 'pen', F: 'extinguisher' };

        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {
                const f = fl.f[y][x], o = fl.o[y][x];
                const px = x * TILE + TILE / 2, py = y * TILE + TILE / 2;

                if (f === '#') {
                    if (this.nearFloor(x, y)) this.walls.create(px, py, 'wall').setDepth(2);
                    continue;
                }
                this.add.image(px, py, FLOOR_TEX[f]).setDepth(0);

                if (PROP_TEX[o]) {
                    const sprite=this.walls.create(px,py,PROP_TEX[o]).setDepth(3);
                    if(o==='L')this.lockers.push({x:px,y:py,tx:x,ty:y,sprite,opened:false,isKey:fl.keyLocker.x===x&&fl.keyLocker.y===y});
                }
                else if (o === '-' || o === '|') this.createDoor(x, y, px, py, o === '-');
                else if (o === 'O') {this.add.image(px, py, 'pentagram').setDepth(0.5);this.ritualPos={x:px,y:py};}
                else if (o === 'C') this.add.image(px, py, 'court').setDepth(0.5);
                else if (o === 'i') {
                    const c = this.add.image(px, py, 'candle').setDepth(3);
                    this.tweens.add({ targets: c, alpha: 0.7, yoyo: true, repeat: -1, duration: Phaser.Math.Between(180, 340) });
                }
                else if (o === 'U') this.stairsGroup.create(px, py, 'stairs_up').setFlipX(x < this.cols / 2).setDepth(0.5);
                else if (o === 'V') this.add.image(px, py, 'stairs_down').setFlipX(x >= this.cols / 2).setDepth(0.5);
                else if (o === 'R') this.roofDoors.create(px, py, 'roofdoor').setDepth(3);
                else if (o === 'P') this.startPos = { x: px, y: py };
                else if (o === 'G') this.enemySpawns.push({ x: px, y: py });
                else if (itemChars[o]) this.itemSpawns.push({ x: px, y: py, key: itemChars[o] });
                // Бордюр и рельеф вдоль коридоров.
                if(f==='.' && o!=='-' && o!=='|'){
                    if(fl.f[y-1]?.[x]==='#')this.add.rectangle(px,py-15,32,2,0x829b97,.8).setDepth(.2);
                    if(fl.f[y+1]?.[x]==='#')this.add.rectangle(px,py+15,32,2,0x829b97,.8).setDepth(.2);
                }
            }
        }
        for(const panel of fl.switches||[]){
            const x=panel.x*TILE+16,y=panel.y*TILE+16;
            const sprite=this.add.rectangle(x,y,11,15,0x354854).setStrokeStyle(1,0x97abb2).setDepth(3);
            const lamp=this.add.rectangle(x,y-3,5,4,0x82e0aa).setDepth(3.1);
            this.panels.push({x,y,sprite,lamp});
        }
        for(const item of fl.items||[]){
            const x=item.x*TILE+TILE/2+(item.dx||0),y=item.y*TILE+TILE/2+(item.dy||0);
            this.itemSpawns.push({x,y,key:item.key,surface:item.surface,angle:item.dx?Math.PI/2:0});
            if(item.surface==='wall')this.add.rectangle(x,y,20,20,0xa44b48,.25).setDepth(2.5);
        }
        for(const label of fl.labels||[]){
            this.add.text(label.x*TILE+16,label.y*TILE+16,label.text,{fontFamily:'Arial',fontSize:'11px',color:'#e4e6d9',backgroundColor:'#49615a',padding:{x:4,y:2}}).setOrigin(.5).setDepth(.6);
        }
    }

    nearFloor(tx, ty) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const nx = tx + dx, ny = ty + dy;
                if (nx >= 0 && ny >= 0 && nx < this.cols && ny < this.rows && this.fl.f[ny][nx] !== '#') return true;
            }
        }
        return false;
    }

    // ---------- Раздвижные двери ----------
    createDoor(x, y, px, py, horiz) {
        const sprite = this.add.image(px, py, horiz ? 'door_h' : 'door_v').setDepth(1);
        const block = this.walls.create(px, py, 'wall').setVisible(false);
        // створка уезжает в соседнюю стену
        let dx = 0, dy = 0;
        if (horiz) dx = this.fl.f[y][x + 1] === '#' ? 1 : -1;
        else dy = this.fl.f[y + 1][x] === '#' ? 1 : -1;
        const d = { x: px, y: py, sprite, block, dx, dy, open: false, openedAt: 0 };
        this.doorMap[y * this.cols + x] = d;
        this.doorList.push(d);
    }

    setDoor(d, open, time) {
        d.open = open;
        this.doorVersion++;
        d.openedAt = time;
        d.block.body.enable = !open;
        this.tweens.killTweensOf(d.sprite);
        const k = open ? TILE - 4 : 0;
        this.tweens.add({ targets: d.sprite, x: d.x + d.dx * k, y: d.y + d.dy * k, duration: 160, ease: 'Quad.easeOut' });
    }

    updateDoors(time) {
        const near = (d, r) =>
            Phaser.Math.Distance.Between(this.player.x, this.player.y, d.x, d.y) < r ||
            this.enemies.getChildren().some(e => e.active && e.body && e.body.enable &&
                Phaser.Math.Distance.Between(e.x, e.y, d.x, d.y) < r);
        this.doorList.forEach(d => {
            if (!d.open && near(d, 44)) this.setDoor(d, true, time);
            else if (d.open && time - d.openedAt > 500 && !near(d, 54)) this.setDoor(d, false, time);
        });
    }

    // ---------- Переходы между этажами ----------
    nextFloor() {
        if (this.over || this.ritual || this.floorIdx + 1 >= FLOORS.length) return;
        if(!this.checkExit())return;RunStats.add('floors');
        this.over = true;
        this.advanceFloor=true;
        this.physics.pause();
        const cam=this.cameras.main;
        cam.fadeEffect.reset();
        cam.once('camerafadeoutcomplete', () => {
            this.scene.restart({
                floor: this.floorIdx + 1, hp: Math.min(MAX_HP, this.hp + FLOOR_HEAL),
                score: this.score, phase: this.phase, held: this.held, heldThrows: this.heldThrows, heldUses: this.heldUses, formActive:this.formActive,stamina:this.mobility.energy
            });
        });
        cam.fadeOut(450, 0, 0, 0);
    }

    startRoof() {
        if (this.over||this.ritual) return;
        if(!this.checkExit())return;RunStats.add('floors');RunStats.ensure().score=this.score;this.advanceFloor=this.formActive;
        this.over = true;
        this.physics.pause();
        const cam=this.cameras.main;
        cam.fadeEffect.reset();
        cam.once('camerafadeoutcomplete', () => this.scene.start(this.formActive?'Boss':'Roof',{hp:this.hp,score:this.score,stamina:this.mobility.energy}));
        cam.fadeOut(700, 255, 255, 255);
    }

    // ---------- HUD ----------
    createHUD() {
        const font = { fontFamily: 'monospace', fontSize: '18px', color: '#ffffff',stroke:'#182432',strokeThickness:2 };

        this.add.rectangle(500, 290, 204, 20, 0x000000, 0.6).setOrigin(0, 0).setScrollFactor(0).setDepth(100);
        this.hpBar = this.add.rectangle(502, 292, 200 * this.hp / MAX_HP, 16, 0xe04060)
            .setOrigin(0, 0).setScrollFactor(0).setDepth(101);

        this.add.rectangle(500,316,204,16,0x000000,.65).setOrigin(0,0).setScrollFactor(0).setDepth(100);
        this.staminaBar=this.add.rectangle(502,318,200*this.mobility.energy/100,12,0x72d2be).setOrigin(0,0).setScrollFactor(0).setDepth(101);
        this.add.text(710,316,'ВЫНОСЛ.',{...font,fontSize:'12px',color:'#b8eee2'}).setScrollFactor(0).setDepth(101);
        this.scoreText = this.add.text(500, 338, '', font).setScrollFactor(0).setDepth(100);
        this.weaponText = this.add.text(500, 361, '', font).setScrollFactor(0).setDepth(100);
        this.goalText = this.add.text(1420, 290, '', {...font,fontSize:'15px',align:'right',wordWrap:{width:450}}).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

        this.eventText=this.add.text(1420,353,'',{...font,fontSize:'13px',align:'right',color:'#f9ce87'}).setOrigin(1,0).setScrollFactor(0).setDepth(100);
        this.timerText=this.add.text(1420,378,'',{...font,fontSize:'13px',color:'#bce9e0'}).setOrigin(1,0).setScrollFactor(0).setDepth(100);
        this.hintText = this.add.text(0,0,'',
            {fontFamily:'Arial',fontSize:'13px',fontStyle:'bold',color:'#fff1d2',stroke:'#273440',strokeThickness:3})
            .setOrigin(.5,1).setDepth(64).setVisible(false);

        this.banner = this.add.text(960, 410, '', {
            fontFamily: 'Arial', fontSize: '30px', fontStyle: 'bold', color: '#ffffff',
            stroke: '#000000', strokeThickness: 6, align: 'center'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(150).setAlpha(0);

        this.updateHUD();
    }

    updateHUD() {
        this.scoreText.setText('Отбито: ' + this.score);

        let weapon = 'Слова';
        if (this.phase === 2) {
            weapon = this.held ? ITEMS[this.held].name : 'Кулаки';
            if (this.held) weapon += ` (удары: ${this.heldUses} | броски: ${this.heldThrows})`;
        }
        this.weaponText.setText('Оружие: ' + (this.formActive?'kagune':weapon));

        let goal;
        if (this.phase === 1) goal = `Отбей словами: ${this.score}/${PHASE_KILLS}`;
        else if (this.floorIdx === FLOORS.length - 1) goal = 'Найди выход на крышу';
        else goal = `Этаж ${this.floorIdx + 1}/${FLOORS.length}: найди лестницу`;
        if(!this.hasKey)goal='Найди ключ'+(this.phase===1?'\n'+goal:'');
        if(this.powerOut)goal='Включи свет\n'+goal;
        this.goalText.setText(goal);


    }

    showBanner(text) {
        this.tweens.killTweensOf(this.banner);
        this.banner.setText(text).setAlpha(1);
        this.tweens.add({ targets: this.banner, alpha: 0, delay: 2500, duration: 800 });
    }

    floatText(x, y, text, color = '#ffffff') {
        const t = this.add.text(x, y, text, {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color, stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(60);
        this.tweens.add({ targets: t, y: y - 24, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    }

    // ---------- Фазы ----------
    startPhase2() {
        this.phase = 2;
        this.held = null;
        this.heldUses = 0;
        this.showBanner('Слова больше не действуют!\nВ ход идут кулаки... и всё, что найдёшь в классах');
        this.setupPhase2();
        this.spawnWave();
        this.updateHUD();
    }

    setupPhase2() {
        this.itemSpawns.forEach(s => this.spawnPickup(s.x, s.y, s.key,undefined,undefined,s.surface,s.angle));
        this.time.addEvent({ delay: this.profile.wave, loop: true, callback: () => this.spawnWave() });
    }

    spawnWave() {
        if (this.over||this.ritual) return;
        const alive = this.enemies.getChildren().filter(e => e.active && !e.dead).length;
        if (alive >= MAX_ALIVE) return;

        const spots = Phaser.Utils.Array.Shuffle(this.enemySpawns.slice());
        const spot = spots.find(p =>
            Phaser.Math.Distance.Between(p.x, p.y, this.player.x, this.player.y) > 250 && !this.canSee(p.x, p.y));
        if (spot) this.spawnEnemy(spot.x + Phaser.Math.Between(-6, 6), spot.y + Phaser.Math.Between(-6, 6), true);
    }

    toggleFullscreen() {
        if (this.scale.isFullscreen) this.scale.stopFullscreen();
        else this.scale.startFullscreen();
    }

    // Геометрическая проверка окружности персонажа после каждого физического шага.
    // Мебель и закрытые двери тоже учитываются.
    canOccupy(x, y, radius) {
        const r = Math.max(1, radius - 0.5);
        for (let ty = Math.floor((y-r)/TILE); ty <= Math.floor((y+r)/TILE); ty++) {
            for (let tx = Math.floor((x-r)/TILE); tx <= Math.floor((x+r)/TILE); tx++) {
                if (!this.isSolidTile(tx,ty) && !this.isWallTile(tx,ty)) continue;
                const nx = Math.max(tx*TILE,Math.min(x,(tx+1)*TILE));
                const ny = Math.max(ty*TILE,Math.min(y,(ty+1)*TILE));
                if ((x-nx)**2+(y-ny)**2 < r*r) return false;
            }
        }
        return true;
    }

    guardBodies() {
        if (!this.player?.body) return;
        for (const e of [this.player,...this.enemies.getChildren()]) {
            if (!e.active || !e.body?.enable) continue;
            const x=e.body.center.x, y=e.body.center.y, r=e.body.radius || 8;
            if (this.canOccupy(x,y,r)) e.safePos={x,y};
            else if (e.safePos) {
                const prev=e.safePos;
                e.body.reset(prev.x,prev.y);
            }
        }
    }

    // ---------- Поиск пути для врагов ----------
    isSolidTile(tx, ty) {
        if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
        if (this.fl.f[ty][tx] === '#') return true;
        return SOLID_PROPS.includes(this.fl.o[ty][tx]);   // стены и мебель мешают ходить, двери нет
    }

    solidAt(px, py) {
        return this.isSolidTile(Math.floor(px / TILE), Math.floor(py / TILE));
    }

    moveClear(x1, y1, x2, y2) {
        const d = Phaser.Math.Distance.Between(x1, y1, x2, y2);
        if (d === 0) return true;
        const a = Phaser.Math.Angle.Between(x1, y1, x2, y2);
        const nx = -Math.sin(a) * 7, ny = Math.cos(a) * 7;
        for (let i = 0; i <= d; i += 8) {
            const cx = x1 + Math.cos(a) * i, cy = y1 + Math.sin(a) * i;
            if (this.solidAt(cx, cy) || this.solidAt(cx + nx, cy + ny) || this.solidAt(cx - nx, cy - ny)) return false;
        }
        return !this.solidAt(x2, y2);
    }

    findPath(sx, sy, gx, gy) {
        const cols = this.cols;
        const key = (x, y) => y * cols + x;
        const s = { x: Math.floor(sx / TILE), y: Math.floor(sy / TILE) };
        const g = { x: Math.floor(gx / TILE), y: Math.floor(gy / TILE) };
        const startKey = key(s.x, s.y);

        const prev = new Map([[startKey, -1]]);
        const queue = [s];
        let head = 0, found = false;

        while (head < queue.length) {
            const c = queue[head++];
            if (c.x === g.x && c.y === g.y) { found = true; break; }
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nx = c.x + dx, ny = c.y + dy;
                if (this.isSolidTile(nx, ny)) continue;
                const k = key(nx, ny);
                if (prev.has(k)) continue;
                prev.set(k, key(c.x, c.y));
                queue.push({ x: nx, y: ny });
            }
        }
        if (!found) return [];

        const path = [];
        let k = key(g.x, g.y);
        while (k !== startKey) {
            path.push({ x: (k % cols) * TILE + TILE / 2, y: Math.floor(k / cols) * TILE + TILE / 2 });
            k = prev.get(k);
        }
        return path.reverse();
    }

    moveEnemyTo(e, tx, ty, speed, time) {
        let gx = tx, gy = ty;
        if (this.moveClear(e.x, e.y, tx, ty)) {
            e.path = [];
        } else {
            if (!e.path.length || time > e.repathAt) {
                e.path = this.findPath(e.x, e.y, tx, ty);
                e.repathAt = time + 300;
            }
            while (e.path.length > 1 && this.moveClear(e.x, e.y, e.path[1].x, e.path[1].y)) e.path.shift();
            if (e.path.length && Phaser.Math.Distance.Between(e.x, e.y, e.path[0].x, e.path[0].y) < 6) e.path.shift();
            if (e.path.length) { gx = e.path[0].x; gy = e.path[0].y; }
            else { e.setVelocity(0,0); return; }
        }
        const a = Phaser.Math.Angle.Between(e.x, e.y, gx, gy);
        let vx=Math.cos(a)*speed, vy=Math.sin(a)*speed;
        // Небольшая боковая составляющая помогает обойти стоящих в проходе.
        for (const other of this.enemies.getChildren()) {
            if (other===e || !other.active || other.dead || other.isDown) continue;
            const dx=e.x-other.x,dy=e.y-other.y,d=Math.hypot(dx,dy);
            if (d>=20) continue;
            const side=d>0.1?Math.sign(Math.cos(a)*dy-Math.sin(a)*dx)||1:(e.crowdSide||1);
            const push=(20-d)*3.2;
            vx-=Math.sin(a)*side*push; vy+=Math.cos(a)*side*push;
        }
        // Если боковой манёвр у стены невозможен, остаёмся на прямом маршруте.
        if (!this.canOccupy(e.x+vx*0.09,e.y+vy*0.09,8)) {
            vx=Math.cos(a)*speed;vy=Math.sin(a)*speed;
        }
        e.setVelocity(vx,vy);
        e.setRotation(a);
    }

    alertNearby(range) {
        this.enemies.getChildren().forEach(e => {
            if (!e.active || e.dead) return;
            const d = Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y);
            if (d < range) e.lastSeen = { x: this.player.x, y: this.player.y };
        });
    }

    // ---------- Враги ----------
    spawnEnemy(x, y, alerted = false) {
        const type=this.chooseEnemyType();
        const key=Phaser.Utils.Array.GetRandom({regular:['girl_pink','girl_blonde'],swift:['girl_mint','girl_silver'],heart:['girl_blue','girl_violet'],sturdy:['girl_brown','girl_ink']}[type]);
        const e = this.enemies.create(x, y, key);
        e.baseKey = key;
        e.isDown = false;
        e.setCircle(8, 8, 8);
        e.setCollideWorldBounds(true);
        e.safePos = {x,y};
        e.crowdSide = Phaser.Math.Between(0,1)?1:-1;
        e.setDepth(10);
        e.type=type;e.fireAt=this.time.now+Phaser.Math.Between(1200,2400);e.hp=(this.phase===1?2:3)+(type==='sturdy'?1:0);
        e.stunUntil = 0;
        e.dead = false;
        e.path = [];
        e.repathAt = 0;
        e.lastSeen = alerted ? { x: this.player.x, y: this.player.y } : null;
        e.setVisible(false);return e;
    }

    updateEnemies(time) {
        const sight = this.phase === 1 ? 300 : 600;
        const baseSpeed = (this.phase === 1 ? ENEMY_SPEED : ENEMY_SPEED * 1.2)*this.profile.speed;

        this.enemies.getChildren().forEach(e => {
            if (!e.active || e.dead) return;
            const dist = Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y);
            const sees = dist < sight && this.lineClear(e.x, e.y, this.player.x, this.player.y);
            if (sees) e.lastSeen = { x: this.player.x, y: this.player.y };

            const speed=baseSpeed*({regular:1,swift:1.16,heart:.91,sturdy:.76}[e.type]||1);
            if(time>=e.stunUntil&&e.type==='heart'&&sees&&dist>50&&dist<235&&time>=e.fireAt){
                this.fireHeart(e);e.fireAt=time+Phaser.Math.Between(2100,3000);
            }
            if (time >= e.stunUntil) {
                if(sees&&e.type==='heart'&&dist>86&&dist<205){e.setVelocity(0,0);e.setRotation(Phaser.Math.Angle.Between(e.x,e.y,this.player.x,this.player.y));}
                else if (sees && dist < 13.5) {
                    e.setVelocity(0,0);
                    e.setRotation(Phaser.Math.Angle.Between(e.x,e.y,this.player.x,this.player.y));
                } else if (e.lastSeen) {
                    const dt = Phaser.Math.Distance.Between(e.x, e.y, e.lastSeen.x, e.lastSeen.y);
                    if (!sees && dt < 16) {
                        e.lastSeen = null;
                        e.path = [];
                        e.setVelocity(0, 0);
                    } else {
                        this.moveEnemyTo(e, e.lastSeen.x, e.lastSeen.y, speed, time);
                    }
                } else {
                    e.setVelocity(0, 0);
                }
            }
            if(!e.isDown){
                const moving=e.body.velocity.lengthSq()>100;
                const frame=moving?e.baseKey+'_walk'+Math.floor((time+(e.x%53))/105)%2:e.baseKey;
                if(e.texture.key!==frame)e.setTexture(frame);
            }
            e.setVisible(this.canSee(e.x, e.y));
        });
    }

    damageEnemy(e, dmg, ang, time, knock, fall = false) {
        e.hp -= dmg;
        e.setTintFill(0xffffff);
        this.time.delayedCall(100, () => { if (e.active) e.clearTint(); });

        if (!e.isDown) {
            if (fall) this.knockDown(e, ang, knock, time);
            else {
                e.stunUntil = time + 350;
                e.setVelocity(Math.cos(ang) * knock, Math.sin(ang) * knock);
            }
        }
        if (e.hp <= 0) this.defeat(e);
    }

    // Отлетает, падает на спину, лежит, садится, встаёт
    knockDown(e, ang, knock, time) {
        // Скользим через толпу. Если сразу за персонажем кто-то есть,
        // он встаёт быстрее, не блокируя остальных.
        const inCrowd = this.enemies.getChildren().some(o => {
            if(o===e || !o.active || o.dead) return false;
            const dx=o.x-e.x,dy=o.y-e.y;
            const forward=dx*Math.cos(ang)+dy*Math.sin(ang);
            const lateral=Math.abs(-dx*Math.sin(ang)+dy*Math.cos(ang));
            return forward>0 && forward<44 && lateral<19;
        });
        const LIE = inCrowd ? 380 : 900, SIT = inCrowd ? 150 : 280;
        e.isDown = true;
        e.stunUntil = time + LIE + SIT;
        e.path = [];

        e.setTexture(e.baseKey + '_down');
        e.setRotation(ang - 0.8);
        this.tweens.add({ targets: e, rotation: ang, duration: 250, ease: 'Quad.easeOut' });

        e.body.setDrag(700, 700);
        e.setVelocity(Math.cos(ang) * knock * 1.4, Math.sin(ang) * knock * 1.4);

        this.time.delayedCall(LIE, () => {
            if (!e.active || e.dead) return;
            e.setTexture(e.baseKey + '_sit');
        });
        this.time.delayedCall(LIE + SIT, () => {
            if (!e.active || e.dead) return;
            e.setTexture(e.baseKey);
            e.isDown = false;
            e.body.setDrag(0, 0);
            e.setVelocity(0, 0);
            e.lastSeen = { x: this.player.x, y: this.player.y };
        });
    }

    defeat(e) {
        if (e.dead) return;
        e.dead = true;
        if (!e.isDown) e.body.enable = false;
        this.score += 1;RunStats.ensure().score=this.score;

        this.floatText(e.x, e.y - 14, Phaser.Utils.Array.GetRandom(['>_<', 'Ой!', 'Хмпф!']), '#ff9ecb');
        this.tweens.add({
            targets: e, alpha: 0, scale: 0.5, duration: 400, delay: e.isDown ? 500 : 0,
            onComplete: () => e.destroy()
        });

        if (this.phase === 1 && this.score >= PHASE_KILLS) this.startPhase2();
        this.updateHUD();
    }

    hurtPlayer(e) {
        if (e.dead || e.isDown || this.over || this.ritual) return;
        this.hurtAmount(e.type==='sturdy'?12:ENEMY_DMG);
    }

    // ---------- Атаки ----------
    shout(time) {
        this.lastAttack = time;
        const dx = Math.cos(this.aim), dy = Math.sin(this.aim);

        const phrase=Phaser.Utils.Array.GetRandom(PHRASES);
        DialogueVoice.play('Герой',phrase,false);
        const t = this.add.text(this.player.x + dx * 50, this.player.y + dy * 50,
            phrase, {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#ffe066', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(60);
        this.tweens.add({
            targets: t, x: t.x + dx * 50, y: t.y + dy * 50, alpha: 0,
            duration: 600, onComplete: () => t.destroy()
        });

        this.alertNearby(350);
        this.hitInCone(130, 1, time, 260);
    }

    melee(time) {
        const w = this.held ? ITEMS[this.held] : FISTS;
        this.lastAttack = time;
        if(!this.held && Math.random()<.25 && !this.kickT) {
            this.kickAim=this.aim;this.kickT=.001;
            this.tweens.add({targets:this,kickT:1,duration:260,ease:'Sine.easeInOut',onComplete:()=>{this.kickT=0;}});
            this.time.delayedCall(110,()=>{if(!this.over&&!this.ritual)this.hitInCone(78,2,this.time.now,380,true,this.kickAim,1.2);});
            this.alertNearby(350);return;
        }

        this.punchSide = -this.punchSide;
        if(this.punchTween)this.punchTween.stop();
        this.punchT = 0;
        this.punchTween=this.tweens.add({ targets: this, punchT: 1, duration: 70, yoyo: true });

        this.alertNearby(350);
        const hits = this.hitInCone(w.range + 10, w.dmg, time, 320, true);
        if (hits && this.held) {
            --this.heldUses;
            if (this.heldUses <= 0) {
                this.breakEffect(this.player.x + Math.cos(this.aim)*24,
                    this.player.y + Math.sin(this.aim)*24, this.held);
                this.held = null; this.heldThrows = 0; this.heldUses = 0;
            }
            this.updateHUD();
        }
    }

    hitInCone(range, dmg, time, knock, fall = false, direction=this.aim, cone=.9) {
        let hits = this.deflectHearts(range,direction,cone);
        this.enemies.getChildren().forEach(e => {
            if (!e.active || e.dead) return;
            const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y);
            if (dist > range) return;
            const ang = Phaser.Math.Angle.Between(this.player.x, this.player.y, e.x, e.y);
            if (Math.abs(Phaser.Math.Angle.Wrap(ang - direction)) > cone) return;
            if (!this.lineClear(this.player.x, this.player.y, e.x, e.y)) return;
            this.damageEnemy(e, dmg, ang, time, knock, fall);
            hits++;
        });
        return hits;
    }

    // ---------- Предметы ----------
    spawnPickup(x, y, key, throwsLeft = ITEMS[key].throws, usesLeft = ITEMS[key].uses, surface='floor', angle=0) {
        const s = this.add.image(x, y, 'item_' + key).setDepth(5);
        s.itemKey = key;
        s.throwsLeft = throwsLeft;
        s.usesLeft = usesLeft;
        s.surface=surface;
        s.setScale(surface==='desk'?.66:surface==='wall'?.82:1);
        s.setRotation(surface==='wall'?angle:Phaser.Math.FloatBetween(-0.4, 0.4));
        s.setVisible(false);
        const base=s.scale;
        s.breathe=this.tweens.add({ targets: s, scale: base*1.08, yoyo: true, repeat: -1, duration: 650 });
        this.pickups.push(s);
    }

    nearestPickup() {
        let best = null, bestDist = 44;
        this.pickups.forEach(p => {
            if (!p.visible||!this.lineClear(this.player.x,this.player.y,p.x,p.y)) return;
            const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
            if (d < bestDist) { best = p; bestDist = d; }
        });
        return best;
    }

    tryPickup() {
        const p = this.nearestPickup();
        if (!p) return;
        RunStats.add('items');
        const key = p.itemKey, left = p.throwsLeft, uses = p.usesLeft;
        const px = p.x, py = p.y;

        this.pickups = this.pickups.filter(q => q !== p);
        p.breathe?.stop();p.destroy();

        if (this.held) this.spawnPickup(this.player.x,this.player.y,this.held,this.heldThrows,this.heldUses);
        this.held = key;
        this.heldThrows = left;
        this.heldUses = uses;
        this.updateHUD();
    }

    throwItem() {
        if (this.over || this.ritual || this.formActive || this.phase < 2 || !this.held) return;
        const key = this.held;
        const it = ITEMS[key];
        const left = this.heldThrows - 1;
        const uses = this.heldUses;
        this.held = null;
        this.heldThrows = 0;
        this.heldUses = 0;
        this.updateHUD();

        let sx = this.player.x + Math.cos(this.aim) * 18;
        let sy = this.player.y + Math.sin(this.aim) * 18;
        if (this.isWall(sx, sy)) { sx = this.player.x; sy = this.player.y; }

        const p = this.projectiles.create(sx, sy, 'item_' + key);
        p.itemKey = key;
        p.throwsLeft = left;
        p.usesLeft = uses;
        p.dmg = it.throwDmg;
        p.landed = false;
        p.setDepth(12);
        p.setCircle(6, p.width / 2 - 6, p.height / 2 - 6);
        p.setVelocity(Math.cos(this.aim) * it.throwSpeed, Math.sin(this.aim) * it.throwSpeed);
        p.setAngularVelocity(720);

        this.time.delayedCall(900, () => this.landProjectile(p));
    }

    projectileHit(p, e) {
        if (p.landed || e.dead) return;
        const ang = Math.atan2(p.body.velocity.y, p.body.velocity.x);
        this.damageEnemy(e, p.dmg, ang, this.time.now, 320, true);
        this.landProjectile(p);
    }

    landProjectile(p) {
        if (!p.active || p.landed) return;
        p.landed = true;
        let x = p.x, y = p.y;
        if (!this.canOccupy(x,y,6)) { x = this.player.x; y = this.player.y; }

        if (p.throwsLeft > 0) this.spawnPickup(x, y, p.itemKey, p.throwsLeft, p.usesLeft);
        else this.breakEffect(x, y, p.itemKey);
        p.destroy();
    }

    breakEffect(x, y, key) {
        if (!this.canSee(x, y)) return;
        const color = ITEMS[key].color;
        for (let i = 0; i < 8; i++) {
            const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
            const d = Phaser.Math.Between(14, 34);
            const bit = this.add.rectangle(x, y, 4, 3, color).setDepth(60).setRotation(a);
            this.tweens.add({
                targets: bit, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d,
                rotation: a + 3, alpha: 0, duration: 450, onComplete: () => bit.destroy()
            });
        }
        this.floatText(x, y - 10, 'Хрясь!', '#ffb347');
    }

    updatePickups() {
        this.pickups.forEach(p => p.setVisible(this.canSee(p.x, p.y)));
        const interaction=this.nearestInteraction();
        if(interaction){this.hintText.setVisible(true).setText('E · '+(interaction.isPanel?'Щиток':interaction.opened?'Осмотрен':'Осмотреть шкафчик')).setPosition(interaction.x,interaction.y-14);return;}
        const near = this.phase >= 2&&!this.formActive ? this.nearestPickup() : null;
        this.hintText.setVisible(!!near);
        if(near)this.hintText.setText('E · '+ITEMS[near.itemKey].name).setPosition(near.x,near.y-14);
    }

    // Руки у груди, удар то левой, то правой
    updateHeld() {
        const phase1 = this.phase === 1;
        const t = this.punchT;
        const visualAim=this.kickT?this.kickAim+this.kickT*Math.PI*2:this.aim;
        const cos = Math.cos(visualAim), sin = Math.sin(visualAim);
        const px = this.player.x, py = this.player.y;
        const at = (f, s) => ({ x: px + cos * f - sin * s, y: py + sin * f + cos * s });

        const place = (arm, side) => {
            let f, s;
            if (phase1) { f = 3; s = 11 * side; }
            else if (this.held) { f = 13 + 14 * t; s = 4 * side; }
            else {
                f = 11; s = 6 * side;
                if (this.punchSide === side) { f += 20 * t; s -= side * 4.5 * t; }
            }
            const sh = at(0, 9 * side), hd = at(f, s);
            const len = Phaser.Math.Distance.Between(sh.x, sh.y, hd.x, hd.y);
            const ang = Phaser.Math.Angle.Between(sh.x, sh.y, hd.x, hd.y);
            arm.edge.setPosition(sh.x, sh.y).setRotation(ang).setDisplaySize(len + 2, 6);
            arm.sleeve.setPosition(sh.x, sh.y).setRotation(ang).setDisplaySize(len, 4);
            arm.hand.setPosition(hd.x, hd.y).setRotation(visualAim);
        };
        place(this.armL, -1);
        place(this.armR, 1);

        for(const arm of [this.armL,this.armR])for(const part of Object.values(arm))part.setVisible(!this.formActive);
        const hs = this.heldSprite;
        hs.setVisible(!!this.held&&!this.formActive);
        if (this.held) {
            const q = at(16 + 14 * t, 0);
            hs.setTexture('item_' + this.held).setPosition(q.x, q.y).setRotation(this.aim);
        }
    }

    animateHero(time){
        const p=this.player,angle=this.kickT?this.kickAim+Math.PI*2*this.kickT:this.aim;
        p.setRotation(angle);
        const moving=p.body.velocity.lengthSq()>100;
        this.attackFX.clear();
        this.feet.forEach((foot,i)=>{
            const side=i?1:-1;let f=-7+(moving?Math.sin(time/84+i*Math.PI)*6:0),s=side*5;
            if(this.kickT && i===1){f=5+32*Math.sin(this.kickT*Math.PI);s=side*5;}
            foot.setPosition(p.x+Math.cos(angle)*f-Math.sin(angle)*s,p.y+Math.sin(angle)*f+Math.cos(angle)*s).setRotation(angle).setVisible(!this.formActive);
        });
        if(this.kickT){
            this.attackFX.lineStyle(3,0xffe6be,.7*Math.sin(this.kickT*Math.PI));
            this.attackFX.beginPath();for(let i=0;i<12;i++){
                const a=angle-i*.09,x=p.x+Math.cos(a)*39,y=p.y+Math.sin(a)*39;
                if(i===0)this.attackFX.moveTo(x,y);else this.attackFX.lineTo(x,y);
            }this.attackFX.strokePath();
        }
        if(this.formActive)this.drawAppendages(time,1,this.formAttackT);
    }

    beginShift(time){
        if(this.formActive||this.ritual||!this.ritualPos)return;
        this.ritual={started:time,elapsed:0,roared:false};
        this.player.setVelocity(0,0);this.physics.pause();
        this.time.paused=true;this.tweens.pauseAll();GameAudio.stop();
        this.kickT=0;this.punchT=0;this.attackFX.clear();
        this.player.setTexture('hero_kneel').setRotation(this.aim);
        this.feet.forEach(f=>f.setVisible(false));
        for(const arm of [this.armL,this.armR])for(const part of Object.values(arm))part.setVisible(false);
        this.heldSprite.setVisible(false);this.hintText.setVisible(false);
        this.shiftOverlay=this.add.rectangle(960,540,1920,1080,0x120e20,.48).setScrollFactor(0).setDepth(90);
        this.shiftFX=this.add.graphics().setDepth(89);
    }

    updateShift(time,delta){
        const r=this.ritual;r.elapsed+=Math.min(delta,70);
        const elapsed=r.elapsed,p=this.player;
        if(elapsed>420&&!r.roared){r.roared=true;GameAudio.pulse(this);this.cameras.main.shake(850,.004);}
        const grow=Phaser.Math.Clamp((elapsed-550)/1150,0,1);
        this.drawAppendages(time,grow,0);
        const g=this.shiftFX;g.clear();
        const radius=26+Math.min(elapsed/15,82);
        g.lineStyle(3,0x9c263c,.55*(1-Math.min(elapsed/2600,1))).strokeCircle(p.x,p.y,radius);
        g.fillStyle(0x6f1426,.75);
        for(let i=0;i<22;i++){
            const a=i*Math.PI*2/22+elapsed*.002;
            const dist=radius+Math.sin(i*3+elapsed/120)*14;
            g.fillRect(p.x+Math.cos(a)*dist,p.y+Math.sin(a)*dist,3,3);
        }
        if(elapsed>1450)p.setTexture('hero_eclipse');
        this.shiftOverlay.setAlpha(.48*(1-Phaser.Math.Clamp((elapsed-1750)/650,0,1)));
        if(elapsed<2600)return;
        this.shiftOverlay.destroy();this.shiftFX.destroy();
        const paused=time-r.started;
        for(const e of this.enemies.getChildren()){
            if(e.stunUntil>r.started)e.stunUntil+=paused;
            if(e.repathAt>r.started)e.repathAt+=paused;
        }
        this.doorList.forEach(d=>d.openedAt+=paused);
        this.lastHit+=paused;this.lastAttack=time;if(Number.isFinite(this.eventAt))this.eventAt+=paused;if(Number.isFinite(this.nextOutageAt))this.nextOutageAt+=paused;if(this.powerOut)this.outageUntil+=paused;this.mobility.lastUse+=paused;this.mobility.dashUntil=0;
        if(this.held)this.spawnPickup(p.x,p.y,this.held,this.heldThrows,this.heldUses);
        this.held=null;this.heldThrows=0;this.heldUses=0;this.formActive=true;this.ritual=null;
        this.time.paused=false;this.tweens.resumeAll();this.physics.resume();
        p.setTexture('hero_eclipse');this.updateHUD();GameAudio.start(this,'altered');
    }

    drawAppendages(time,grow,attack){
        const g=this.appendages,p=this.player;g.clear();if(grow<=0)return;
        // Четыре отростка: по одной передней и задней диагонали с каждой стороны.
        // В спокойном состоянии образуют X; во время взмаха ненадолго выпрямляются.
        const aim=this.aim,a=attack?this.formAim:aim;
        for(let i=0;i<4;i++){
            const side=i<2?-1:1, rear=i%2===1;
            const idle=aim+side*(rear?2.36:.79);
            const strike=a+side*(rear?.67:.25);
            const angle=idle+Phaser.Math.Angle.Wrap(strike-idle)*attack;
            const reach=grow*((rear?45:49)+attack*(rear?82:96));
            const rootX=p.x-Math.cos(aim)*4-Math.sin(aim)*side*5;
            const rootY=p.y-Math.sin(aim)*4+Math.cos(aim)*side*5;
            const pts=[];
            for(let k=0;k<=16;k++){
                const q=k/16;
                const wave=(side*(rear?-1:1)*5+Math.sin(time*.005+i*1.3+q*3)*3.1)
                    *Math.sin(q*Math.PI)*grow*(1+attack*.4);
                const x=rootX+Math.cos(angle)*reach*q-Math.sin(angle)*wave;
                const y=rootY+Math.sin(angle)*reach*q+Math.cos(angle)*wave;
                if(k>0&&!this.lineClear(p.x,p.y,x,y))break;
                pts.push({x,y,q});
            }
            for(let k=1;k<pts.length;k++){
                const from=pts[k-1],to=pts[k],q=to.q;
                const width=Math.max(1.5,(13.5*(1-q)**.64+2.5*Math.sin(Math.PI*q))*Math.max(.4,grow));
                g.lineStyle(width+2.8,0x170b11,1).lineBetween(from.x,from.y,to.x,to.y);
                g.lineStyle(width, rear?0x74152a:0x9a1d35,1).lineBetween(from.x,from.y,to.x,to.y);
                const nx=-Math.sin(angle),ny=Math.cos(angle);
                if(k%3!==0){
                    const off=(k%3===1?-.22:.26)*width;
                    g.lineStyle(Math.max(1,width*.28),0x24101a,.98)
                        .lineBetween(from.x+nx*off,from.y+ny*off,to.x+nx*off*.5,to.y+ny*off*.5);
                }
                if(k%3===0)g.fillStyle(0x1b1017,.95).fillEllipse(to.x+nx*width*.2,to.y+ny*width*.2,width*.48,Math.max(1.4,width*.27));
                if(k%2===0)g.lineStyle(Math.max(.8,width*.12),0xbe3845,.78)
                    .lineBetween(from.x-nx*width*.25,from.y-ny*width*.25,to.x-nx*width*.25,to.y-ny*width*.25);
            }
        }
    }

    formAttack(time){
        this.lastAttack=time;this.formAim=this.aim;this.formAttackT=0;
        this.tweens.add({targets:this,formAttackT:1,duration:100,yoyo:true,ease:'Quad.easeOut'});
        this.time.delayedCall(65,()=>{if(!this.over)this.hitInCone(150,999,this.time.now,400,true,this.formAim,1.2);});
        this.alertNearby(400);
    }

    // ---------- Зрение (закрытые двери загораживают обзор) ----------
    isWallTile(tx, ty) {
        if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
        if (this.fl.f[ty][tx] === '#') return true;
        const d = this.doorMap[ty * this.cols + tx];
        return !!d && !d.open;
    }

    isWall(px, py) {
        return this.isWallTile(Math.floor(px / TILE), Math.floor(py / TILE));
    }

    castRay(px, py, angle, maxDist) {
        const dx = Math.cos(angle), dy = Math.sin(angle);
        let mapX = Math.floor(px / TILE), mapY = Math.floor(py / TILE);
        const deltaX = dx === 0 ? Infinity : Math.abs(TILE / dx);
        const deltaY = dy === 0 ? Infinity : Math.abs(TILE / dy);
        let stepX, stepY, sideX, sideY;

        if (dx < 0) { stepX = -1; sideX = (px - mapX * TILE) / -dx; }
        else { stepX = 1; sideX = ((mapX + 1) * TILE - px) / dx; }
        if (dy < 0) { stepY = -1; sideY = (py - mapY * TILE) / -dy; }
        else { stepY = 1; sideY = ((mapY + 1) * TILE - py) / dy; }

        let dist = 0;
        while (dist < maxDist) {
            if (sideX < sideY) { dist = sideX; sideX += deltaX; mapX += stepX; }
            else { dist = sideY; sideY += deltaY; mapY += stepY; }
            if (this.isWallTile(mapX, mapY)) return Math.min(dist + 1, maxDist);
        }
        return maxDist;
    }

    lineClear(x1, y1, x2, y2) {
        const d = Phaser.Math.Distance.Between(x1, y1, x2, y2);
        const a = Phaser.Math.Angle.Between(x1, y1, x2, y2);
        return this.castRay(x1, y1, a, d) >= d;
    }

    canSee(x, y) {
        const dist = Math.hypot(x - this.player.x, y - this.player.y);
        if (dist > (this.powerOut?235:VIEW_RANGE)) return false;
        return this.lineClear(this.player.x, this.player.y, x, y);
    }

    updateVision(time) {
        const px = this.player.x, py = this.player.y;
        const old=this.visionStamp;
        if(old && old.doors===this.doorVersion) {
            if(Math.hypot(px-old.x,py-old.y)<0.6 || time-old.at<30) return;
        }
        this.visionStamp={x:px,y:py,doors:this.doorVersion,at:time};
        const g = this.visionGfx;
        const RAYS = 480;
        g.clear();
        g.fillStyle(0xffffff, 1);

        let prevX = 0, prevY = 0, firstX = 0, firstY = 0;
        for (let i = 0; i <= RAYS; i++) {
            const a = (Math.PI * 2 * i) / RAYS;
            const d = this.castRay(px, py, a, this.powerOut?235:VIEW_RANGE);
            const hx = px + Math.cos(a) * d;
            const hy = py + Math.sin(a) * d;
            if (i === 0) { firstX = hx; firstY = hy; }
            else g.fillTriangle(px, py, prevX, prevY, hx, hy);
            prevX = hx; prevY = hy;
        }
        g.fillTriangle(px, py, prevX, prevY, firstX, firstY);

        this.darkRT.clear();
        this.darkRT.fill(0x000000, this.powerOut?.82:DARKNESS);
        this.darkRT.erase(g);
    }

    // ---------- Конец игры ----------
    gameOver() {
        this.over = true;GameAudio.stop();DialogueVoice.stop();
        this.physics.pause();
        this.showMessage('Тебя окружили...');RunStats.ensure().score=this.score;this.time.delayedCall(650,()=>this.scene.start('Result',{title:'ПОРАЖЕНИЕ',won:false,score:this.score}));
    }

    showMessage(text) {
        this.add.text(960, 540, text, {
            fontSize: '36px', color: '#ffffff', backgroundColor: '#000000', align: 'center'
        }).setOrigin(0.5).setScrollFactor(0).setDepth(200);
    }

    // ---------- Главный цикл ----------
    update(time,delta) {
        if (Phaser.Input.Keyboard.JustDown(this.keys.M)) { this.advanceFloor=false;this.scene.start('Menu'); return; }
        if (Phaser.Input.Keyboard.JustDown(this.keys.R)) { this.advanceFloor=false;RunStats.start();this.scene.restart({ floor: START_FLOOR, hp: MAX_HP, score: 0, phase: 1 }); return; }
        if (this.over) return;
        if(this.ritual){this.updateShift(time,delta);return;}
        if(!this.formActive&&this.ritualPos&&Math.hypot(this.player.x-this.ritualPos.x,this.player.y-this.ritualPos.y)<13
            &&['A','W','D','X'].every(k=>this.keys[k].isDown)){this.beginShift(time);return;}

        RunStats.tick(delta);
        const pointer = this.input.activePointer,aimPoint=this.aimController.update(pointer);
        this.aim = Phaser.Math.Angle.Between(this.player.x,this.player.y,aimPoint.x,aimPoint.y);
        this.player.setRotation(this.aim);

        const move=this.mobility.step(this.keys,this.aim,time,delta,PLAYER_SPEED);
        let vx=move.x,vy=move.y;
        this.staminaBar.width=200*this.mobility.energy/100;
        this.timerText.setText(Config.profile().label+'  ·  '+RunStats.time());
        this.drawDash(time,move);
        if(!move.dash)        for(const e of this.enemies.getChildren()){
            if(!e.active || e.dead || e.isDown)continue;
            const dx=e.x-this.player.x,dy=e.y-this.player.y,d=Math.hypot(dx,dy);
            if(d<.1||d>20)continue;
            const nx=dx/d,ny=dy/d,approach=vx*nx+vy*ny;
            if(approach>0 && d<15.5){vx-=approach*nx;vy-=approach*ny;}
        }
        this.player.setVelocity(vx,vy);

        if(this.formActive){
            if(pointer.leftButtonDown()&&time-this.lastAttack>370)this.formAttack(time);
        } else if (this.phase === 1) {
            if (pointer.leftButtonDown() && time - this.lastAttack > 500) this.shout(time);
        } else {
            const w = this.held ? ITEMS[this.held] : FISTS;
            if (pointer.leftButtonDown() && time - this.lastAttack > w.cd) this.melee(time);

        }

        if(Phaser.Input.Keyboard.JustDown(this.keys.E)&&!this.tryInteract()&&this.phase===2&&!this.formActive)this.tryPickup();
        this.updateEvent(time);
        this.hearts.getChildren().forEach(h=>h.setVisible(this.canSee(h.x,h.y)));
        this.updateDoors(time);
        this.updateHeld();
        this.animateHero(time);
        this.updateEnemies(time);
        this.updatePickups();
        this.updateVision(time);
    }
}
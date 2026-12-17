const SPR = 32;
const OUT = 0x1a1a2e;
const SKIN = 0xf2c9a0, SKIN_D = 0xd9a77e, WHITE = 0xf4f4f8, SHADE = 0xd0d0de;
const NAVY = 0x2d3a6b, NAVY_D = 0x232d55, NAVY_L = 0x3d4d8a;
const RED = 0xe04060, SHOE = 0x3a2a2a;

const ell = (x, y, rx, ry, c, clip = false) => ({ s: 'e', x, y, rx, ry, c, clip });
const rect = (x, y, w, h, c, clip = false) => ({ s: 'r', x, y, w, h, c, clip });
const ln = (x1, y1, x2, y2, c, t = 1) => ({ s: 'l', x1, y1, x2, y2, c, t, clip: false });
// Скошенный прямоугольник (угловатая форма в духе Hotline Miami)
const box = (x, y, w, h, c, cut = 1, clip = false) => {
    const L = [rect(x + cut, y, w - 2 * cut, h, c, clip), rect(x, y + cut, w, h - 2 * cut, c, clip)];
    if (cut > 1) L.push(rect(x + 1, y + 1, w - 2, h - 2, c, clip));
    return L;
};

function rng(seed) {
    let s = seed;
    return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}
function specks(seed, n, colors, w = 32, h = 32) {
    const r = rng(seed), L = [];
    for (let i = 0; i < n; i++) {
        L.push(rect(Math.floor(r() * w), Math.floor(r() * h), 1, 1, colors[Math.floor(r() * colors.length)], true));
    }
    return L;
}
function distSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - x1) * dx + (py - y1) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// Растеризатор: слои фигур -> сетка пикселей -> автообводка.
// clip = true: слой красит только уже закрашенные пиксели; c = null: стирает
function makePixelSprite(scene, key, layers, w = SPR, h = w, outline = true) {
    const px = new Array(w * h).fill(null);
    for (const L of layers) {
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = y * w + x;
                if (L.clip && px[i] === null) continue;
                const fx = x + 0.5, fy = y + 0.5;
                let hit;
                if (L.s === 'e') { const dx = (fx - L.x) / L.rx, dy = (fy - L.y) / L.ry; hit = dx * dx + dy * dy <= 1; }
                else if (L.s === 'l') hit = distSeg(fx, fy, L.x1, L.y1, L.x2, L.y2) <= L.t / 2;
                else hit = fx >= L.x && fx < L.x + L.w && fy >= L.y && fy < L.y + L.h;
                if (hit) px[i] = L.c;
            }
        }
    }
    let out = px;
    if (outline) {
        out = px.slice();
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = y * w + x;
                if (px[i] !== null) continue;
                if ((x > 0 && px[i - 1] !== null) || (x < w - 1 && px[i + 1] !== null) ||
                    (y > 0 && px[i - w] !== null) || (y < h - 1 && px[i + w] !== null)) out[i] = OUT;
            }
        }
    }
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    out.forEach((c, i) => {
        if (c === null) return;
        ctx.fillStyle = '#' + c.toString(16).padStart(6, '0');
        ctx.fillRect(i % w, Math.floor(i / w), 1, 1);
    });
    tex.refresh();
}

// ---------- Персонажи (вид сверху, смотрят ВПРАВО) ----------
function heroLayers() {
    const H = 0x2b2b45, Hd = 0x1d1d33, Hl = 0x4d4d78;
    return [
        ...box(10, 5, 11, 22, NAVY, 2),                                   // плечи (гакуран)
        rect(10, 5, 3, 22, NAVY_D, true), rect(17, 7, 2, 18, NAVY_L, true),
        rect(15, 6, 1, 2, NAVY_D), rect(15, 24, 1, 2, NAVY_D),
        rect(9, 14, 3, 4, H), rect(7, 15, 3, 2, H),                       // колючие волосы сзади
        rect(15, 8, 3, 2, SKIN), rect(15, 22, 3, 2, SKIN),                // уши
        ...box(20, 10, 6, 12, SKIN, 1), rect(26, 15, 1, 2, SKIN),         // лицо и нос
        ...box(11, 9, 11, 14, H, 2),                                      // волосы
        rect(11, 9, 4, 14, Hd, true), rect(15, 11, 5, 2, Hl, true), rect(14, 19, 4, 1, Hd, true),
        rect(22, 10, 3, 2, H), rect(22, 20, 3, 2, H)                      // чёлка
    ];
}

function girlLayers(g) {
    let back;
    if (g.style === 'twin') {
        back = [...box(3, 3, 9, 6, g.hair, 1), ...box(3, 23, 9, 6, g.hair, 1),
        rect(3, 3, 3, 6, g.dark, true), rect(3, 23, 3, 6, g.dark, true)];
    } else if (g.style === 'long') {
        back = [...box(3, 7, 11, 18, g.hair, 2), rect(3, 7, 4, 18, g.dark, true)];
    } else if (g.style === 'bob') {
        back=[...box(6,7,9,18,g.hair,2),rect(6,8,2,16,g.dark,true)];
    } else if (g.style === 'bun') {
        back=[ell(6,16,5,5,g.hair),ell(5,14,2,2,g.light),rect(8,13,5,6,g.dark)];
    } else if (g.style === 'braid') {
        back=[ell(7,8,4,4,g.hair),ell(4,6,3,3,g.dark),ell(3,3,2,3,g.hair),rect(7,8,2,3,g.light)];
    } else if (g.style === 'side') {
        back=[...box(3,17,12,10,g.hair,2),rect(3,18,4,8,g.dark,true),rect(9,24,4,2,g.light,true)];
    } else {
        back = [...box(2, 13, 10, 6, g.hair, 1), rect(2, 13, 3, 6, g.dark, true), rect(10, 13, 2, 6, RED)];
    }
    return [
        ...box(10, 6, 11, 20, WHITE, 2), rect(10, 6, 3, 20, SHADE, true),
        rect(11, 8, 6, 16, NAVY, true), rect(13, 8, 1, 16, WHITE, true),   // матроска
        ...back,
        rect(15, 8, 3, 2, SKIN), rect(15, 22, 3, 2, SKIN),
        ...box(20, 10, 6, 12, SKIN, 1), rect(26, 15, 1, 2, SKIN),
        ...box(11, 9, 11, 14, g.hair, 2),
        rect(11, 9, 4, 14, g.dark, true), rect(15, 11, 5, 2, g.light, true),
        rect(22, 10, 3, 2, g.hair), rect(22, 20, 3, 2, g.hair),
        ...box(13, 6, 4, 4, g.ribbon||RED), rect(14, 7, 2, 2, g.ribbonLight||0xff8aa5)             // бант
    ];
}

// Лежит на спине (голова справа)
function girlDown(g) {
    return [
        ...box(1, 9, 11, 5, SKIN, 1), ...box(1, 18, 11, 5, SKIN, 1), rect(1, 9, 3, 5, SHOE), rect(1, 18, 3, 5, SHOE),
        ...box(10, 8, 8, 16, NAVY, 2), rect(10, 8, 2, 16, NAVY_D, true),
        ...box(15, 5, 9, 4, WHITE, 1), ...box(15, 23, 9, 4, WHITE, 1), rect(13, 5, 2, 4, SKIN), rect(13, 23, 2, 4, SKIN),
        ...box(16, 9, 8, 14, WHITE, 2), rect(16, 9, 2, 14, SHADE, true),
        rect(20, 11, 4, 10, NAVY, true), rect(22, 11, 1, 10, WHITE, true), rect(21, 15, 3, 2, RED),
        ...box(24, 7, 8, 18, g.hair, 2), rect(28, 7, 4, 18, g.dark, true),
        ...box(22, 10, 8, 12, SKIN, 1),
        rect(25, 12, 3, 2, 0x3a2a2a), rect(25, 18, 3, 2, 0x3a2a2a),        // глаза >_<
        rect(23, 11, 2, 1, 0xff9ecb), rect(23, 20, 2, 1, 0xff9ecb), rect(24, 15, 2, 2, 0xc0506a)
    ];
}

// Приподнялась и сидит
function girlSit(g) {
    return [
        ...box(1, 9, 11, 5, SKIN, 1), ...box(1, 18, 11, 5, SKIN, 1), rect(1, 9, 3, 5, SHOE), rect(1, 18, 3, 5, SHOE),
        ...box(9, 8, 9, 16, NAVY, 2),
        ...box(13, 4, 9, 4, WHITE, 1), ...box(13, 24, 9, 4, WHITE, 1), rect(22, 4, 3, 4, SKIN), rect(22, 24, 3, 4, SKIN),
        ...box(14, 8, 9, 16, WHITE, 2), rect(14, 8, 3, 16, SHADE, true), rect(18, 10, 5, 12, NAVY, true),
        ...box(20, 6, 11, 20, g.hair, 2), rect(20, 6, 4, 20, g.dark, true), rect(25, 8, 4, 2, g.light, true),
        ...box(26, 10, 6, 12, SKIN, 1), rect(26, 10, 3, 2, g.hair), rect(26, 20, 3, 2, g.hair)
    ];
}

const planks = (base, dark, light, jA, jB) => {
    const L = [rect(0, 0, 32, 32, base)];
    for (let i = 0; i < 4; i++) {
        const y = i * 8, jx = i % 2 ? jA : jB;
        L.push(rect(0, y, 32, 1, dark), rect(0, y + 1, 32, 1, light), rect(jx, y, 1, 8, dark));
    }
    return L;
};

// ---------- Все текстуры ----------
function makeSpriteTextures(scene) {
    const mk = (key, layers, w = SPR, h = w, outline = true) => makePixelSprite(scene, key, layers, w, h, outline);

    mk('px', [rect(0, 0, 2, 2, 0xffffff)], 2, 2, false);
    mk('hero', heroLayers());
    mk('hand', [...box(1, 1, 6, 6, SKIN, 1), rect(5, 2, 1, 4, SKIN_D, true), rect(1, 1, 5, 1, 0xffe0c0, true)], 8, 8);

    mk('foot', [...box(0,1,11,6,0x263344,2),rect(7,2,3,4,0x647080)],12,8);
    mk('hero_kneel',[...box(3,8,15,7,0x26334a,2),...box(3,18,15,7,0x26334a,2),...box(12,6,12,20,0x26334a,2),
        ...box(20,10,9,12,0x2b2b45,2),rect(23,11,2,10,0x4d4d78),rect(28,14,2,4,SKIN)]);
    mk('hero_eclipse',[...box(8,4,14,24,0x232234,2),rect(10,6,3,20,0x393e51,true),rect(19,5,2,22,0xc45c76,true),
        ...box(18,9,10,14,SKIN,2),...box(10,7,14,18,0xd8d6dd,2),rect(10,10,5,12,0x858897,true),rect(15,9,7,3,0xf5f2ee,true),
        rect(23,12,4,8,0x2c3041),rect(26,12,2,2,0xf283a5),rect(26,18,2,2,0xe7d0de),rect(27,15,2,2,0x2c3041)]);
    const girls = {
        girl_pink: { hair: 0xff7eb6, dark: 0xd9568f, light: 0xffb3d4, style: 'twin' },
        girl_blue: { hair: 0x6ec6ff, dark: 0x4a9ad6, light: 0xa8e0ff, style: 'long' },
        girl_blonde: { hair: 0xffe066, dark: 0xd9b83a, light: 0xfff0a0, style: 'pony' },
        girl_mint: {hair:0x79c6ab,dark:0x459483,light:0xb7e6cc,style:'bob',ribbon:0x397d91},
        girl_violet: {hair:0xa28bd5,dark:0x7360ac,light:0xd9c8ff,style:'bun',ribbon:0x9a4f79},
        girl_brown: {hair:0x8e584c,dark:0x603c34,light:0xc58b72,style:'braid',ribbon:0xd6ac60},
        girl_ink: {hair:0x35435b,dark:0x222c42,light:0x7288a3,style:'side',ribbon:0x6bb59e},
        girl_silver: {hair:0xc4cbd3,dark:0x8a98ad,light:0xe9f0f3,style:'long',ribbon:0x9667bd}
    };
    for (const [key, g] of Object.entries(girls)) {
        mk(key, girlLayers(g)); mk(key + '_down', girlDown(g)); mk(key + '_sit', girlSit(g));
        for(let i=0;i<2;i++){
            const l=i?3:0,r=i?0:3;
            mk(key+'_walk'+i,[...box(5+l,7,11,6,NAVY_D,1),...box(5+r,19,11,6,NAVY_D,1),
                rect(5+l,8,3,4,SHOE),rect(5+r,20,3,4,SHOE),...girlLayers(g),
                rect(17+l,5,5,3,WHITE),rect(17+r,24,5,3,WHITE),rect(21+l,5,3,3,SKIN),rect(21+r,24,3,3,SKIN)]);
        }
    }

    // ----- Предметы -----
    mk('item_book', [rect(2, 2, 18, 14, 0x3a6ea5), rect(2, 2, 3, 14, 0x2a4f7a), rect(20, 3, 2, 12, WHITE),
    rect(8, 5, 9, 3, WHITE), rect(8, 10, 6, 1, WHITE)], 24, 18);
    mk('item_pen', [rect(3, 2, 14, 4, RED), rect(3, 2, 5, 4, 0xb02848), rect(4, 2.5, 11, 1, 0xff8aa5, true),
    rect(17, 2.5, 3, 3, 0xcccccc), rect(20, 3.5, 2, 1, 0x333333)], 24, 8);
    mk('item_extinguisher', [...box(2, 2, 16, 10, 0xd62828, 2), rect(4, 4, 13, 1, 0xff6a5a, true),
    rect(7, 6, 6, 3, WHITE, true), rect(18, 4, 4, 5, 0x666666), rect(14, 1, 6, 1, 0x888888),
    rect(22, 6, 3, 2, 0x333333)], 26, 14);

    // ----- Стены и полы (32x32, без прозрачности) -----
    const brick = [];
    for (let i = 0; i < 4; i++) {
        const y = i * 8, jx = i % 2 ? 8 : 0;
        brick.push(rect(0, y, 32, 1, 0x645b7c), rect(0, y + 7, 32, 1, 0x3a3350),
            rect(jx, y, 1, 8, 0x3a3350), rect(jx + 16, y, 1, 8, 0x3a3350));
    }
    mk('wall', [rect(0, 0, 32, 32, 0x53636b), ...brick.map(p=>({...p,c:p.c===0x645b7c?0x70818a:0x384950})), rect(0,0,32,2,0x8e9da0), ...specks(3, 24, [0x465c62, 0x667780])]);

    mk('floor_corr', [
        rect(0, 0, 32, 32, 0xcfd5c6), rect(0, 0, 16, 16, 0xc5cbbc), rect(16, 16, 16, 16, 0xc5cbbc),
        rect(0, 15, 32, 1, 0xb3baa8), rect(15, 0, 1, 32, 0xb3baa8), rect(0, 31, 32, 1, 0xb3baa8), rect(31, 0, 1, 32, 0xb3baa8),
        rect(0, 0, 32, 1, 0xe2e7da), rect(0, 16, 32, 1, 0xe2e7da), ...specks(5, 34, [0xbac1b1, 0xd8ddd0])]);
    mk('floor_class', [...planks(0xc29a68, 0xa5794e, 0xd7b485, 9, 22), ...specks(7, 40, [0xa97b48, 0xc4965e])]);
    mk('floor_gym', [...planks(0xd8a75f, 0xa87a3a, 0xe9bd78, 5, 18), rect(0, 12, 32, 2, 0xf0cf94, true), ...specks(8, 30, [0xc99650, 0xe2b46c])]);
    mk('floor_cafe', [
        rect(0, 0, 32, 32, 0xf1e6d1), rect(0, 0, 16, 16, 0xd8b79c), rect(16, 16, 16, 16, 0xd8b79c),
        rect(0, 15, 32, 1, 0xc9ab90), rect(15, 0, 1, 32, 0xc9ab90), ...specks(9, 26, [0xe4d4b8, 0xcfae94])]);
    mk('floor_genkan', [
        rect(0, 0, 32, 32, 0xa9a398), rect(0, 15, 32, 2, 0x8a8478), rect(15, 0, 2, 32, 0x8a8478),
        rect(0, 0, 32, 1, 0xbdb7ac), rect(0, 17, 32, 1, 0xbdb7ac), ...specks(10, 60, [0x9a9488, 0xb8b2a6])]);
    mk('floor_occult', [...planks(0x2b1b30, 0x1a1020, 0x3a2542, 12, 26),
    ...specks(11, 6, [0x7a1c30]), ...specks(12, 20, [0x3f2a48])]);
    const tat = [rect(0, 0, 32, 32, 0xa8b878)];
    for (let y = 0; y < 32; y += 2) tat.push(rect(0, y, 32, 1, 0x98a968));
    tat.push(rect(0, 0, 32, 1, 0x2f3a21), rect(0, 0, 1, 32, 0x2f3a21), rect(0, 1, 32, 1, 0xbccb8a), ...specks(13, 20, [0xb4c484]));
    mk('floor_tatami', tat);
    const car = [rect(0, 0, 32, 32, 0x7a2f3c)];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) car.push(rect(i * 8 + 2, j * 8 + 2, 4, 4, 0x8f404e), rect(i * 8 + 3, j * 8 + 3, 2, 2, 0x6a2833));
    car.push(rect(0, 0, 32, 1, 0x5e222d), rect(0, 0, 1, 32, 0x5e222d));
    mk('floor_music', car);

    // ----- Мебель и декор -----
    mk('desk', [
        // Тень, ножки стола, сиденье и спинка отдельного стула.
        rect(2,5,29,25,0x765d46), ...box(10,20,13,10,0x4b6570,2),
        rect(11,28,11,2,0x334a54),rect(5,5,3,18,0x727d7b),rect(25,5,3,18,0x727d7b),
        ...box(3,3,26,18,0xd1a66f,1),rect(4,3,24,2,0xead0a0),rect(4,19,24,2,0x9c7044),
        rect(5,8,22,1,0xc19a6c),rect(6,15,21,1,0xc19a6c)]);
    mk('chair',[...box(7,8,18,17,0x587681,2),rect(7,8,18,4,0x324d5a),rect(9,12,14,11,0x8faab0),rect(9,23,14,2,0x3e5962)]);
    mk('plant',[ell(16,19,10,10,0x9b6946),ell(16,17,8,8,0x634b36),ell(10,14,7,5,0x416f52),
        ell(21,12,6,7,0x4f9465),ell(16,8,5,7,0x6bb77c),ell(16,19,6,6,0x66965a),rect(15,12,2,7,0x2e674b)]);
    mk('bin',[...box(7,5,18,22,0x7d9196,3),rect(8,7,16,3,0xb6c4c8),...box(10,10,12,11,0x444e53,2),rect(11,13,6,3,0xe3d7c2),rect(17,17,4,3,0xbfcbd0)]);

    const lk = [rect(0, 0, 32, 32, 0x6f8398), rect(0, 0, 32, 1, 0x9ab0c4), rect(0, 31, 32, 1, 0x3d4a5a), rect(15, 0, 2, 32, 0x3d4a5a)];
    for (const cx of [1, 17]) for (const cy of [2, 12, 22]) {
        lk.push(rect(cx, cy, 14, 8, 0x8aa0b5), rect(cx, cy + 7, 14, 1, 0x56697d),
            rect(cx + 2, cy + 2, 10, 1, 0x56697d), rect(cx + 2, cy + 4, 10, 1, 0x56697d), rect(cx + 10, cy + 5, 2, 2, 0xe0e0c8));
    }
    mk('locker', lk);

    mk('table', [
        rect(0, 5, 32, 22, 0xc99f66), rect(0, 5, 32, 2, 0xe0b97f), rect(0, 25, 32, 2, 0x9a7342),
        rect(3, 10, 10, 7, 0xeef1f4), rect(5, 12, 3, 3, 0xe07a5f), rect(9, 12, 3, 3, 0x7fb069),
        rect(19, 10, 10, 7, 0xeef1f4), rect(21, 12, 3, 3, 0xf2c14e), rect(25, 12, 3, 3, 0xe07a5f),
        ...specks(21, 16, [0xb58b55, 0xd8ad74])]);
    mk('bench', [rect(0, 11, 32, 10, 0x9a6b3a), rect(0, 11, 32, 2, 0xb98450), rect(0, 19, 32, 2, 0x6e4a26)]);
    mk('table_tea', [
        ...box(4, 4, 24, 24, 0x6b4528, 2), rect(4, 4, 24, 2, 0x84583a), rect(13, 12, 6, 6, 0xf2efe6), rect(19, 14, 2, 2, 0xf2efe6),
        rect(7, 8, 3, 3, 0xf2efe6), rect(22, 8, 3, 3, 0xf2efe6), rect(7, 21, 3, 3, 0xf2efe6), rect(22, 21, 3, 3, 0xf2efe6)]);

    const pk = [rect(0, 2, 32, 28, 0x1c1c26), rect(0, 2, 32, 2, 0x3a3a52), rect(4, 7, 24, 2, 0x2e2e44),
    rect(0, 22, 32, 8, 0xf2f2f2), rect(0, 22, 32, 1, 0x888888)];
    for (let x = 0; x < 32; x += 4) pk.push(rect(x + 3, 22, 1, 8, 0xb0b0b0), rect(x + 1, 22, 2, 5, 0x15151c));
    mk('piano', pk);

    mk('altar', [
        rect(0, 6, 32, 20, 0x3a1f3f), rect(0, 6, 32, 2, 0x59305f), rect(0, 24, 32, 2, 0x240f28),
        rect(0, 12, 32, 8, 0x8c1230), rect(0, 12, 32, 1, 0xd4a73a), rect(0, 19, 32, 1, 0xd4a73a),
        rect(15, 13, 2, 6, 0xd4a73a), rect(13, 15, 6, 2, 0xd4a73a)]);
    mk('candle', [rect(13, 15, 6, 9, 0xf1e8d2), rect(13, 15, 6, 1, 0xfff6e0), rect(11, 24, 10, 2, 0x8a7a50),
    rect(15, 12, 2, 3, 0xffc247), rect(15, 10, 2, 2, 0xff7a30)]);
    mk('board', [
        rect(0, 0, 32, 32, 0x2f5a45), rect(0, 0, 32, 3, 0x8a5a2b), rect(0, 3, 32, 1, 0xb07a42), rect(0, 26, 32, 6, 0x8a5a2b),
        rect(0, 26, 32, 1, 0xb07a42), rect(3, 9, 11, 1, 0xe9efe9), rect(3, 13, 16, 1, 0xe9efe9), rect(3, 17, 9, 1, 0xe9efe9),
        rect(21, 9, 8, 1, 0xe9efe9), rect(22, 14, 6, 1, 0xe9efe9), rect(4, 23, 6, 2, 0xdfe6df)]);

    // Пентаграмма и круг спортзала (декали 96x96, без обводки)
    const BL = 0xc0183a, pent = [ell(48, 48, 45, 45, BL), ell(48, 48, 43, 43, null), ell(48, 48, 40, 40, BL), ell(48, 48, 39, 39, null)];
    const P = [];
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * 2 * Math.PI / 5; P.push([48 + Math.cos(a) * 38, 48 + Math.sin(a) * 38]); }
    [[0, 2], [2, 4], [4, 1], [1, 3], [3, 0]].forEach(([a, b]) => pent.push(ln(P[a][0], P[a][1], P[b][0], P[b][1], BL, 2)));
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; pent.push(rect(48 + Math.cos(a) * 41.5 - 1, 48 + Math.sin(a) * 41.5 - 1, 2, 2, BL)); }
    mk('pentagram', pent, 96, 96, false);
    mk('court', [ell(48, 48, 45, 45, 0xf4f0e6), ell(48, 48, 43, 43, null), ell(48, 48, 4, 4, 0xf4f0e6)], 96, 96, false);

    // ----- Двери (раздвижные, японские) -----
    mk('door_h', [...box(0, 11, 32, 10, 0x8a5a2b, 1), rect(0, 11, 32, 1, 0xb07a42), rect(2, 13, 28, 6, 0xbfe3f2),
    rect(2, 13, 28, 1, 0xe8f6fb), rect(15, 13, 2, 6, 0x8a5a2b), rect(25, 14, 3, 4, 0x3a2a2a)]);
    mk('door_v', [...box(11, 0, 10, 32, 0x8a5a2b, 1), rect(11, 0, 1, 32, 0xb07a42), rect(13, 2, 6, 28, 0xbfe3f2),
    rect(13, 2, 1, 28, 0xe8f6fb), rect(13, 15, 6, 2, 0x8a5a2b), rect(14, 25, 4, 3, 0x3a2a2a)]);

    // ----- Лестницы и выход на крышу -----
    const su = [], sd = [], up = [0xa89f91, 0xb5ad9f, 0xc2baac, 0xcfc8ba];
    for (let i = 0; i < 4; i++) {
        su.push(rect(i * 8, 0, 8, 32, up[i]), rect(i * 8, 0, 1, 32, 0xe2dcd0), rect(i * 8 + 7, 0, 1, 32, 0x6e675c));
        sd.push(rect(i * 8, 0, 8, 32, up[3 - i]), rect(i * 8, 0, 1, 32, 0xe2dcd0), rect(i * 8 + 7, 0, 1, 32, 0x6e675c));
    }
    const rails = [rect(0, 0, 32, 2, 0x6b4528), rect(0, 30, 32, 2, 0x6b4528)];
    mk('stairs_up', [...su, ...rails, rect(6, 14, 17, 4, 0x2e9e4f), rect(21, 11, 2, 10, 0x2e9e4f), rect(23, 13, 2, 6, 0x2e9e4f), rect(25, 15, 2, 2, 0x2e9e4f)]);
    mk('stairs_down', [...sd, ...rails, rect(9, 14, 17, 4, 0xc04040), rect(9, 11, 2, 10, 0xc04040), rect(7, 13, 2, 6, 0xc04040), rect(5, 15, 2, 2, 0xc04040)]);
    mk('roofdoor', [
        rect(0, 0, 32, 32, 0x7e8892), rect(0, 0, 32, 2, 0x5a636c), rect(0, 30, 32, 2, 0x5a636c),
        rect(0, 0, 2, 32, 0x5a636c), rect(30, 0, 2, 32, 0x5a636c),
        rect(6, 5, 20, 12, 0xfff3b0), rect(6, 5, 20, 2, 0xffffff), rect(14, 5, 4, 12, 0xffe58a),
        rect(4, 21, 24, 3, 0x4a525a), rect(8, 26, 3, 3, 0xd4a73a)]);
}
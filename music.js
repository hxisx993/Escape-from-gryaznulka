// Музыкальное сопровождение. Укажите здесь путь к разрешённым к использованию аудиофайлам.
// Пустой путь = встроенная оригинальная музыка. Все пути относительно index.html.
const MUSIC_TRACKS = {
    normal:  {file:'assets/music/background.mp3', start:0, loop:true},
    altered: { file:'assets/music/unravel.mp3', start:30,loop:true},
    boss: { file:'assets/music/boss.mp3', start:165, loop:true}
};
const GameMusic = {
    mode:null, timer:null, bus:null, ctx:null, external:null, step:0, next:0,
    start(scene,mode='normal'){
        const ctx=scene.sound?.context;
        if(!ctx)return;
        if(this.mode===mode&&this.ctx===ctx)return;
        this.stop();this.ctx=ctx;this.mode=mode;ctx.resume().catch(()=>{});
        const track=MUSIC_TRACKS[mode]?.file?MUSIC_TRACKS[mode]:(mode==='boss'&&MUSIC_TRACKS.altered.file?MUSIC_TRACKS.altered:null);
        if(track){
            const audio=new Audio(track.file);audio.volume=.45*Config.music;audio.preload='auto';audio.loop=!!track.loop;this.external=audio;
            const fail=()=>{if(this.external!==audio)return;this.external=null;audio.pause();this.synth(mode);};
            audio.addEventListener('loadedmetadata',()=>{if(this.external!==audio)return;audio.currentTime=Math.min(track.start??0,Math.max(0,audio.duration-.1));audio.play().catch(fail);},{once:true});
            audio.addEventListener('error',fail,{once:true});return;
        }
        this.synth(mode);
    },
    synth(mode){
        const ctx=this.ctx;if(!ctx)return;
        this.bus=ctx.createGain();this.bus.gain.value=.18*Config.music;this.bus.connect(ctx.destination);
        const length=Math.floor(ctx.sampleRate*.19);this.noise=ctx.createBuffer(1,length,ctx.sampleRate);
        const data=this.noise.getChannelData(0);for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
        this.step=0;this.next=ctx.currentTime+.04;this.timer=setInterval(()=>this.schedule(mode),45);this.schedule(mode);
    },
    stop(){
        if(this.timer!==null)clearInterval(this.timer);this.timer=null;
        if(this.bus){try{this.bus.disconnect();}catch{}this.bus=null;}
        if(this.external){this.external.pause();this.external=null;}
        this.mode=null;this.ctx=null;
    },
    schedule(mode){
        const ctx=this.ctx;if(!ctx||ctx.state!=='running'||!this.bus)return;
        if(this.next<ctx.currentTime-.05)this.next=ctx.currentTime+.03;
        const altered=mode!=='normal',beat=60/(altered?166:124)/4;
        const roots=altered?[45,41,48,43]:[45,48,43,41];
        const melody=altered?[0,7,12,10,7,3,7,15,12,7,3,7,10,7,5,3]:[0,7,12,7,3,7,10,7,0,7,12,7,5,7,10,5];
        while(this.next<ctx.currentTime+.14){
            const n=this.step++,i=n%16,root=roots[Math.floor(n/16)%4],t=this.next;
            if(i%4===0)this.kick(t);
            if(i===4||i===12||altered&&i===14)this.drum(t,1100,.23,.12);
            if(i%2===0)this.drum(t,6600,i%4===0?.12:.07,.045);
            if(i%2===0)this.note(root+(i===14?7:0),t,beat*1.6,altered?'sawtooth':'triangle',.29,altered?450:900);
            if(altered||i%2===0)this.note(root+24+melody[i],t,beat*.85,altered?'square':'sine',altered?.085:.13,altered?2000:3200);
            if(i===0){for(const offset of [12,15,19])this.note(root+offset,t,beat*13,'triangle',.045,1500);}
            this.next+=beat;
        }
    },
    note(midi,t,duration,type,volume,cutoff){
        const ctx=this.ctx,osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
        osc.type=type;osc.frequency.value=440*2**((midi-69)/12);filter.type='lowpass';filter.frequency.value=cutoff;
        gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(volume,t+.012);gain.gain.exponentialRampToValueAtTime(.001,t+duration+.01);
        osc.connect(filter);filter.connect(gain);gain.connect(this.bus);osc.start(t);osc.stop(t+duration+.02);
    },
    kick(t){
        const ctx=this.ctx,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';
        osc.frequency.setValueAtTime(113,t);osc.frequency.exponentialRampToValueAtTime(41,t+.12);
        gain.gain.setValueAtTime(.48,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);
        osc.connect(gain);gain.connect(this.bus);osc.start(t);osc.stop(t+.19);
    },
    drum(t,cutoff,volume,duration){
        const ctx=this.ctx,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
        src.buffer=this.noise;filter.type='highpass';filter.frequency.value=cutoff;
        gain.gain.setValueAtTime(volume,t);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
        src.connect(filter);filter.connect(gain);gain.connect(this.bus);src.start(t);src.stop(t+duration);
    }
};

// Общий звук: эффекты и голос. Музыка полностью вынесена в music.js.
const GameAudio = {
    get mode(){return GameMusic.mode;},
    start(scene,mode='normal'){GameMusic.start(scene,mode);},
    stop(){GameMusic.stop();},
    clap(scene){
        const ctx=scene.sound?.context;if(!ctx||ctx.state!=='running')return;
        const len=Math.floor(ctx.sampleRate*.16),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
        for(let i=0;i<len;i++){const t=i/ctx.sampleRate;d[i]=(Math.random()*2-1)*(Math.exp(-t*48)+.45*Math.exp(-Math.abs(t-.026)*100));}
        const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
        src.buffer=buf;filter.type='bandpass';filter.frequency.value=1700;filter.Q.value=.7;gain.gain.value=.7*Config.effects;
        src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start();
    },
    pulse(scene){
        if(Config.effects===0)return;
        const ctx=scene.sound?.context;if(!ctx||ctx.state!=='running')return;
        const t=ctx.currentTime,osc=ctx.createOscillator(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
        osc.type='sawtooth';osc.frequency.setValueAtTime(75,t);osc.frequency.exponentialRampToValueAtTime(210,t+.7);osc.frequency.exponentialRampToValueAtTime(55,t+1.5);
        filter.type='bandpass';filter.frequency.setValueAtTime(450,t);filter.frequency.linearRampToValueAtTime(1100,t+.65);filter.Q.value=2;
        gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(Math.max(.001,.26*Config.effects),t+.45);gain.gain.exponentialRampToValueAtTime(.001,t+1.7);
        osc.connect(filter);filter.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+1.72);
    }
};

// Реплики записаны заранее; обычное локальное воспроизведение без сети.
// При повреждённом файле остаются субтитры и, если доступно, системный голос.
const DialogueVoice={
    clips:new Map(),current:null,utterance:null,token:0,
    prepare(){
        for(const entry of Object.values(VOICE_LINES)){
            if(this.clips.has(entry.file))continue;
            const audio=new Audio('assets/voices/'+entry.file);
            audio.preload='auto';audio.volume=.85*Config.voice;
            this.clips.set(entry.file,audio);
        }
    },
    duration(text,min=0){return Math.max(min,VOICE_LINES[text]?.ms||0);},
    stop(){
        this.token++;
        if(this.current){this.current.pause();try{this.current.currentTime=0;}catch{}this.current=null;}
        if(this.utterance&&window.speechSynthesis){window.speechSynthesis.cancel();this.utterance=null;}
    },
    play(who,text,interrupt=true){
        if(!who||!text){if(interrupt)this.stop();return;}
        if(!interrupt&&(this.current||this.utterance))return;
        this.stop();const token=this.token;
        const entry=VOICE_LINES[text];
        if(!entry){this.fallback(who,text,token);return;}
        this.prepare();const audio=this.clips.get(entry.file);
        try{audio.currentTime=0;}catch{}
        audio.volume=.85*Config.voice;this.current=audio;
        const clear=()=>{if(token===this.token&&this.current===audio)this.current=null;};
        audio.onended=clear;
        let failed=false;const fail=()=>{if(failed||token!==this.token)return;failed=true;clear();this.fallback(who,text,token);};
        audio.onerror=fail;
        const attempt=audio.play();if(attempt?.catch)attempt.catch(fail);
    },
    fallback(who,text,token){
        if(token!==this.token||text==='[sob]'||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
        const voices=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('ru'));
        if(!voices.length)return;
        const hero=who==='Герой'||who==='Инспектор'||who==='Арима Кишо',u=new SpeechSynthesisUtterance(text.replace('Tinker','Тинкере'));
        u.lang='ru-RU';u.pitch=hero?.68:1.2;u.rate=hero?.95:1.03;u.volume=.8*Config.voice;
        u.voice=voices.find(v=>hero?/pavel|dmitri|\bmale\b|павел/i.test(v.name):/irina|female|ирина/i.test(v.name))||voices[0];
        u.onend=u.onerror=()=>{if(this.utterance===u)this.utterance=null;};
        this.utterance=u;speechSynthesis.speak(u);
    }
};

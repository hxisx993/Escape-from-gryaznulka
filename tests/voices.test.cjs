const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
const lines=vm.runInNewContext(fs.readFileSync(path.join(root,'voices.js'),'utf8')+';VOICE_LINES');
for(const [text,entry] of Object.entries(lines)){
  const file=path.join(root,'assets','voices',entry.file);
  if(!fs.existsSync(file)||fs.statSync(file).size<1000||entry.ms<=0)throw Error('Missing/invalid voice '+text);
}
if(Object.keys(lines).length!==15)throw Error('Unexpected voices');
console.log('15 voice clips present; timings positive');

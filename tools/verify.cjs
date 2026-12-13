const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const wx=path.resolve(process.argv[2] || path.join(__dirname,'../wechatgame'));
const web=process.argv[3] ? path.resolve(process.argv[3]) : null;
const files=(root)=>fs.readdirSync(root,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>path.relative(root,path.join(f.parentPath,f.name)).replaceAll('\\','/'));
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const json=f=>JSON.parse(fs.readFileSync(path.join(wx,f),'utf8').replace(/^\uFEFF/,''));
const config=json('game.json'), settings=json('project.config.json');
assert.equal(settings.compileType,'game');assert.equal(config.deviceOrientation,'portrait');
assert.equal(config.subpackages[0].root,'subpackages/resources');
const entry=fs.readFileSync(path.join(wx,'game.js'),'utf8');
assert(entry.includes('_maxPixelRatio = 2;'));
let main=0,resource=0,native=0,modules=0,verified=0;
const manifest=json('subpackages/resources/config.json');
assert(Object.keys(manifest.scenes).some(n=>n.includes('HallScene.fire')));
const paths=new Set(Object.values(manifest.paths).map(v=>v[0]));
for(const [folder,count,start] of [['voyage/chief',4,0],['voyage/beast',6,0],['ui/heroIcon/',12,1],['ui/heroIcon/x',12,1],['spine/hero/',12,1]])for(let n=start;n<count+start;n++)assert(paths.has(folder+n),folder+n);
for(const name of ['voyage/harbor','prefabs/hall/UIEndless','prefabs/battle/UIBattle','prefabs/hall/UIHall'])assert(paths.has(name),name);
for(const f of files(wx)){
 let src=path.join(wx,f),len=fs.statSync(src).size;assert(len>0,f);
 if(f.endsWith('.js')){new vm.Script(fs.readFileSync(src,'utf8'),{filename:f});modules++}
 if(f.endsWith('.json'))json(f);
 if(f.startsWith('subpackages/resources/')){
   resource+=len;let mirror=web && path.join(web,f.replace('subpackages/resources/','assets/resources/').replace('/game.js','/index.js'));
   if(f.includes('/native/'))native++;
   if(web){assert.equal(hash(src),hash(mirror),'resource mismatch: '+f);verified++}
 }else main+=len;
}
assert(native>0 && resource>0 && main>0);
const bundle=hash(path.join(wx,'assets/main/index.js'));
if(web)assert.equal(bundle,hash(path.join(web,'assets/main/index.js')));
const summary={files:files(wx).length,main,resource,total:main+resource,modules,native,matchedResourceFiles:web ? verified : undefined,bundle};
console.log(summary);


// Native pixel drawings for the in-game menus. No external files are sampled.
const fs=require('node:fs'),crypto=require('node:crypto'),sharp=require('sharp')
process.chdir(__dirname);
const dest='../../assets/resources/wharf/';
fs.mkdirSync(dest,{recursive:true});
const tasks=[];
let W,H,buf,seed=33;const rnd=(a,b)=>a+Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*(b-a+1));
function start(w,h,bg){W=w;H=h;buf=Buffer.alloc(w*h*4);if(bg)rect(0,0,W,H,bg)}
const colors={};
const rgb=k=>(colors[k]||(colors[k]=k.match(/../g).map(n=>parseInt(n,16))));
function dot(x,y,c) {
 x=Math.round(x);y=Math.round(y);
 if(x<0||y<0||x>=W||y>=H)return;
 const i=(x+y*W)*4;
 if(!c){buf[i+3]=0;return}
 const col=rgb(c);buf[i]=col[0];buf[i+1]=col[1];buf[i+2]=col[2];buf[i+3]=col[3]??255;
}
function rect(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,c)}
function box(x,y,w,h,n,c){for(let i=0;i<h;i++){let k=Math.max(0,n-Math.min(i,h-1-i));rect(x+k,y+i,w-k*2,1,c)}}
function line(x,y,u,v,c,r=1){let d=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));for(let t=0;t<=d;t++)rect(x+(u-x)*t/d,y+(v-y)*t/d,r,r,c)}
function oval(x,y,w,h,c){for(let j=-h;j<=h;j++){let k=Math.round(w*Math.sqrt(Math.abs(1-(j*j)/(h*h))));rect(x-k,y+j,k*2+1,1,c)}}
function poly(c,...p){let lo=H,hi=0;for(let i=1;i<p.length;i+=2){lo=Math.min(p[i],lo);hi=Math.max(p[i],hi)}
 for(let y=lo;y<=hi;y++){
 let hit=[];for(let j=0;j<p.length;j+=2){let n=(j+2)%p.length;if((y>=p[j+1])!==(y>=p[n+1]))hit.push(p[j]+(p[n]-p[j])*(y-p[j+1])/(p[n+1]-p[j+1]))}
 hit.sort((a,b)=>a-b);for(let i=0;i+1<hit.length;i+=2)rect(Math.ceil(hit[i]),y,Math.floor(hit[i+1])-Math.ceil(hit[i])+1,1,c)}}
function grad(a,b,stops,levels=32){for(let y=a;y<b;y++){let t=Math.round((y-a)/(b-a)*levels)/levels*(stops.length-1);let n=Math.min(stops.length-2,Math.floor(t)),cc=rgb(stops[n]).map((v,k)=>Math.round(v+(rgb(stops[n+1])[k]-v)*(t-n)).toString(16).padStart(2,'0')).join('');rect(0,y,W,1,cc)}}
function fleck(num,cols,max=4,x=0,y=0,w=W,h=H){for(let i=0;i<num;i++)rect(rnd(x,x+w-1),rnd(y,y+h-1),rnd(1,max),1,cols[rnd(0,cols.length-1)])}
function cross(x,y,n,c,t='fff6dc'){line(x-n,y,x+n,y,c);line(x,y-n-1,x,y+n+1,c);rect(x-1,y-1,3,3,c);dot(x,y,t)}
function pin(x,y){oval(x,y+1,3,3,'3a1c24');oval(x,y,2,2,'bf642a');oval(x,y-1,2,1,'ffcb56');rect(x-1,y-2,2,1,'fff2af')}
function save(key,k=2,b=0){
 const png=dest+key+'.png',w=W*k,h=H*k;
 const meta=JSON.parse(fs.readFileSync('../../assets/resources/voyage/chief0.png.meta','utf8'))
 const prior=fs.existsSync(png+'.meta')?JSON.parse(fs.readFileSync(png+'.meta','utf8')):null;
 meta.uuid=prior?.uuid||crypto.randomUUID();meta.width=w;meta.height=h;meta.packable=!(b||w>700||h>700);
 const s=meta.subMetas.chief0; s.uuid=prior?.subMetas[key]?.uuid||crypto.randomUUID();s.rawTextureUuid=meta.uuid;
 s.rawWidth=s.width=w;s.rawHeight=s.height=h;s.trimType='none';s.trimX=s.trimY=s.offsetX=s.offsetY=0;
 s.borderTop=s.borderBottom=s.borderLeft=s.borderRight=b*k;meta.subMetas={[key]:s};
 fs.writeFileSync(png+'.meta',JSON.stringify(meta,null,2))
 tasks.push(sharp(buf,{raw:{width:W,height:H,channels:4}}).resize(w,h,{kernel:'nearest'}).png({palette:true,colours:256,dither:0,effort:6}).toFile(png))
}
// Silhouettes and lights on the far shore.
function bird(x,y,c){line(x-4,y-1,x-2,y-1,c);line(x-2,y-1,x,y+1,c);line(x,y+1,x+3,y-2,c);dot(x+4,y-2,c)}
function rock(x,y,w,h,c,light){let z=0;for(let i=0;i<w;i++){
 z=z*.88+rnd(-2,2);let n=Math.floor(h*Math.pow(Math.sin(Math.PI*i/w),.5)+z);rect(x+i,y-n,1,n,c);rect(x+i,y-n,1,Math.min(n,2),light)
}}
function spire(x,y,n){
 const ink='171533';rect(x-n,y-6*n,2*n,6*n,ink);
 poly(ink,x-n-2,y-6*n,x+n+2,y-6*n,x,y-9*n);line(x-n-1,y-6*n,x+n+1,y-6*n,'976188');
 rect(x-n+1,y-5*n,2*n-2,3,'ffeab0');line(x,y-9*n,x,y-10*n,ink);rect(x+2,y-10*n,4,2,'cc5a65')
}
function ship(x,y){
 const a='180f30',c='49375e',m='82629a',l='f9ae6e';
 poly(a,x-35,y-16,x+32,y-12,x+41,y-19,x+29,y-3,x+21,y,x-22,y,x-31,y-6);
 for(let i=0;i<2;i++)line(x-30,y-12+i*5,x+29,y-9+i*4,i?c:m);
 for(let i=-25;i<26;i+=6)rect(x+i,y-9,3,2,l);
 line(x+15,y-10,x+49,y-27,a,2);line(x-34,y-16,x-39,y-25,a);
 for(const [xx,h,w] of [[x-19,45,9],[x+16,52,11],[x-1,69,14]]){
  line(xx,y-6,xx,y-h,a,2);line(xx,y-h+7,xx-w-11,y-13,c);line(xx,y-h+4,xx+w+9,y-11,c)
  poly('da4663',xx+1,y-h,xx-w-5,y-h-4,xx-w,y-h,xx-w-8,y-h+2,xx+1,y-h+5);
  for(let f=0;f<2;f++){let yp=y-h+8+f*Math.floor((h-20)/2),ww=w-3+f*3,hh=Math.floor((h-24)/2)
   rect(xx-ww-2,yp,ww*2+5,2,a);
   for(let k=0;k<hh;k++){let z=Math.round(Math.sin(k/hh*3)*4);rect(xx-ww-z,yp+k+2,2*ww+z,1,c);rect(xx+ww+z-4,yp+2+k,4,1,m);dot(xx+ww+z-1,yp+k+2,'f9bf91')}
   rect(xx-1,yp,2,hh+1,a)
  }
 }
 line(x-25,y,x+29,y,'e4a4ce');rect(x+26,y-3,6,2,'fff3dd')
}
start(270,400)
grad(0,191,['10122d','262349','46336e','ac578b','f6a085'],42);
for(let i=0;i<145;i++){let x=rnd(0,269),y=rnd(0,161);if(i%15===0)cross(x,y,rnd(1,3),'eeacda');else dot(x,y,['fff1bc','c5baff','7559a0'][i%3])}
for(const [r,c] of [[77,'834381'],[70,'ad548b'],[62,'d77695'],[56,'ffad98'],[53,'ffe0a7'],[50,'fff2cd']]) oval(138,119,r,r,c)
for(let i=0;i<25;i++){let x=rnd(-41,41),y=rnd(-42,42);if(x*x+y*y<1880)oval(138+x,119+y,rnd(1,5),rnd(1,3),'ffebbb')}
for(let i=0;i<23;i++){
 let x=i%2?rnd(-35,86):rnd(152,282),y=rnd(96,172),s=rnd(15,52),a=i%3===0?'8e447a':'b95c87';rect(x-16,y,s+27,2,a)
 for(let k=0;k<6;k++){let h=rnd(0,9);oval(x+rnd(0,s),y-h/2,rnd(3,12),1+Math.ceil(h/2),a)}
 rect(x-6,y+2,s,1,'ffc29a')
}
for(let i=0;i<3;i++)rock(-10+i*101,191,rnd(96,150),rnd(14,26),'673772','ac578b')
rock(-20,191,123,34,'38255c','98497c');rock(176,191,120,26,'38255c','98497c')
rock(-20,191,105,24,'211b40','654085');rock(207,191,89,17,'211b40','654085')
spire(51,174,5);spire(33,171,3)
for(let i=0;i<52;i++) {let x=i%2?rnd(0,54):rnd(224,269),y=rnd(171,185);rect(x,y,rnd(2,6),192-y,'1a1638');rect(x+1,y+1,1,2,'ffb96f')}
for(let [x,y] of [[104,100],[93,112],[84,102],[117,106],[201,116]])bird(x,y,'38224c')
grad(191,400,['653974','302153','161a3c','11142f','100d25'],30)
for(let i=0;i<1300;i++){let x=rnd(0,269),y=rnd(191,287);if(y>237&&rnd(0,2))continue;rect(x,y,rnd(1,12),1,['98528e','38255b','5a4080','272249'][i%4])}
for(let i=0;i<245;i++){let y=rnd(191,248),d=10+(y-191)*.55;rect(rnd(126-d,127+d),y,rnd(1,22),1,y<222&&i%2?'ffca99':'c56c94')}
ship(144,211)
// Two coils of the kraken curling into the painted scene.
for(const side of [1,-1]){
 const tx=(x)=>side>0?x:269-x,ty=side>0?0:43;
 for(let i=0;i<=82;i++){
  const t=i/82,theta=4.82*t,r=(1-t)*57+6,x=tx(Math.round(214+r*Math.cos(theta))),y=Math.round(160+ty-r*Math.sin(theta)+65*(1-t)**5);
  const w=Math.ceil((1-t)*10)+1; oval(x,y,w+2,w+2,'281639');oval(x,y,w,w,'743665');oval(x,y,w-1||1,w-1||1,'452152');dot(x-side*(w-1),y,'db6790')
  if(i%4===0&&i<38)oval(x-side*(w+1),y,2,2,'ffac98')
 }
}
for(let i=0;i<7;i++) {let x=rnd(3,268),y=rnd(210,251);cross(x,y,rnd(1,2),'f8c6df')}
save('eclipse',2)

// Planks, page edges, brass corners and an old route chart.
const dark='241723',gold='efa448',hot='ffe29a',ink='412234';
function planks(amt,h){
 for(let j=0;j<amt;j++){
 const y=h*j;rect(0,y,W,h,dark);rect(0,y+1,W,h-3,j%3===0?'6c342f':'814232');rect(0,y+1,W,2,'a55a36');
 fleck(34,['874430','65302c','994e30','76382f'],25,0,y+3,W,h-6);
 for(let i=0;i<3;i++){let x=rnd(0,W),u=rnd(y+6,y+h-6);oval(x,u,8,2,'61312c');oval(x,u,7,1,'894632');dot(x,u,'562b29')}
 let x=rnd(60,W-60);rect(x,y,2,h,dark);for(let a of [x-4,x+5]){rect(a,y+5,2,2,'352030');rect(a,y+h-6,2,2,'352030')}
 }
}
function compass(x,y,r){
 let a='b78154',b='daa568',c='a76643';
 for(let i=0;i<=359;i+=2){let t=i*Math.PI/180;for(let w of [.75,.86])dot(x+Math.cos(t)*r*w,y+Math.sin(t)*r*w,a)}
 for(let j=0;j<8;j++){
 let q=Math.PI*j/4,dx=Math.cos(q),dy=Math.sin(q),s=r*(j%2?.53:1);
 let X=Math.round(x+s*dx),Y=Math.round(y+s*dy);
 for(let k of [-1,1])poly(k>0?c:b,x,y,Math.round(x+k*dy*r/6),Math.round(y-k*dx*r/6),X,Y)
 }
 oval(x,y,4,4,c);oval(x,y,2,2,'ffe2a0')
}
function page(w,h,kind=0){
 start(w,h);box(0,0,w,h,4,'2e1922');box(1,1,w-2,h-3,4,'8f4630');box(2,2,w-4,h-5,3,'d58c4b');
 box(2,2,w-5,h-6,3,'ffdc84');box(4,4,w-8,h-10,2,'b97a43');box(5,5,w-10,h-12,1,'ebbd73');
 box(6,6,w-12,h-14,1,'f1cd86');rect(9,9,w-18,h-20,'f6da9d')
 fleck(w*h/120,['f1ce8c','ffe6a8','f3d192','edcc8a'],3,8,8,w-18,h-18)
 for(let x=10;x<w-9;x+=rnd(7,19)){let d=rnd(0,3);poly('e6b276',x-1,5,x+2,5,x+1,8+d);line(x,h-8,x-1,h-7-d,'d8a263')}
 if(kind===1){
  const x=16;
  rect(1,4,14,h-10,'842e28');rect(3,4,2,h-10,'bc5d37');rect(7,4,3,h-10,'a3452f');rect(13,4,2,h-10,'5a2930');rect(15,6,4,h-13,'c89354')
  for(let y=17;y<h-16;y+=21){oval(x+4,y,3,3,'8f5738');rect(4,y-2,17,5,dark);rect(5,y-1,15,3,'bd7437');rect(6,y-1,13,1,'ffe195')}
  rect(w-16,8,1,h-18,'cc9656');
 }
}
start(250,460);planks(20,23);save('timber',2)
page(244,352,1);save('ledger',2);
page(228,324);save('paper',2);
page(236,330)
for(let i=15;i<225;i+=25)rect(i,9,1,310,'e9c78a')
for(let j=20;j<316;j+=25)rect(9,j,218,1,'e9c78a')
compass(188,65,32);compass(41,104,21)
for(let t=0;t<292;t+=2){let x=119+Math.round(89*Math.sin(t/26));if(t%8===0)oval(x,t+22,1,1,'be7853')}
save('chart',2)
start(250,460,'201c2d');for(let y=0;y<460;y+=11){for(let x=0;x<250;x+=11){line(x,y,x+5,y+5,'292239');line(x+6,y+5,x+10,y,'292239')}}
for(let x of [0,230]){rect(x,0,20,H,'512931');rect(x+1,0,17,H,'935135');rect(x+2,0,3,H,'c67c49');rect(x+16,0,3,H,'6c3b33');fleck(220,['7e452e','b3633b'],3,x+3,0,10,H)}
save('market',2)
start(250,88)
for(let x=0;x<250;x+=25){
 const r=x%50!==0;rect(x,0,25,69,r?'973033':'b77147');
 box(x+1,50,23,29,6,'36182a');box(x+1,47,23,29,6,r?'751d39':'cd7852');box(x+1,47,23,26,6,r?'ce373c':'ffcc87');
 rect(x+1,0,23,65,r?'ea4c36':'ffe29c');rect(x+2,0,4,63,r?'f36b42':'ffedba');rect(x+20,0,4,65,r?'c93435':'f6b870');
 rect(x,55,25,3,r?'fa9950':'ffffc9')
}
for(let x of [10,229]){rect(x-1,36,3,31,'4c2029');pin(x,43);box(x-10,56,21,26,6,ink);box(x-8,58,17,22,6,'da462c');box(x-6,59,13,20,5,'ff9232');box(x-3,61,7,16,2,'ffe094');rect(x-6,55,13,3,dark);rect(x-5,80,11,2,dark);rect(x-2,82,5,6,'bb2e2d')}
save('awning',2)
start(214,110,'255a70');grad(0,68,['2079a0','70c5bf','ffe29e'],15);
for(let i=0;i<14;i++){let x=rnd(0,195),y=rnd(12,59);rect(x-3,y,rnd(12,33),2,'ffebbb');for(let j=0;j<3;j++)oval(x+rnd(1,20),y-1,rnd(3,9),rnd(1,4),'ffebbb')}
for(let x of [-31,55,120])rock(x,73,rnd(76,105),rnd(11,25),'497791','7eb1ad')
grad(72,110,['64d4cb','237fa0','0c506f'],14);fleck(175,['b1efe0','fff6bf','98ded4','438faf'],7,0,73,W,35)
for(let [x,y] of [[124,14],[135,23],[147,14],[197,31]])bird(x,y,'364364');
save('bay',2)
start(80,40);for(let p of [[0,ink],[1,'975432'],[2,'c17a3a'],[3,'79412d'],[4,'47263a']])box(p[0],p[0],80-p[0]*2,40-p[0]*2,4,p[1])
rect(6,2,68,1,'ffc963');for(let x of [4,75])for(let y of [4,34])pin(x,y);save('cabin',3,9)
const styles={
 ruby:['702137','ad3030','d7402c','ec5938','ff9450','ffd56f'],
 gold:['85362a','df6c28','ffa530','ffbf43','ffe074','fff3ae'],
 mint:['124251','177077','23948a','3bb29c','79deb4','cff5b8'],
 sea:['0a293e','154157','1c5064','265d72','43878a','68afab'],
 night:['23163c','46214c','653264','85437c','cd6599','f3a483'],
 slate:['21182c','312136','47324b','503852','72455c','ab725b'],
 jade:['142737','183843','1c424b','214950','2f6965','62a592'],
 brass:['201729','56342f','875039','975939','cf8050','ffcd70'],
 chalk:['76402b','bc804a','eec889','f4d598','ffeab4','fff0c7'],
 stone:['242232','383445','524a58','64566a','7e7081','9a8999']
}
for(let [key,c] of Object.entries(styles)){
 start(58,33);
 box(0,0,58,33,4,'1d1627');box(1,1,56,30,4,c[0]);box(2,1,54,28,3,c[1]);box(2,1,54,26,3,c[4]);box(3,3,52,23,2,c[2]);
 box(3,3,52,13,2,c[3]);rect(5,2,48,1,c[5]);rect(4,25,50,1,c[1]);rect(4,4,3,2,c[4]);rect(7,3,6,1,c[4]);rect(50,23,3,2,c[3]);dot(3,3,c[5]);dot(54,3,c[5]);
 save(key,2,7)
}
function ribbon(c){
 start(190,33)
 for(let i of [0,1]){
 const x=t=>i?189-t:t;poly(dark,x(0),7,x(24),7,x(24),32,x(0),32,x(6),20);poly(c[1],x(2),9,x(22),9,x(22),30,x(3),30,x(8),19);
 poly(c[0],x(11),25,x(24),25,x(24),32)
 }
 box(11,0,168,27,2,dark);box(12,1,166,24,1,c[1]);rect(13,2,164,21,c[2]);rect(13,2,164,1,c[4]);rect(13,22,164,1,c[3])
 for(let x of [20,169]){cross(x,12,4,hot);dot(x-4,10,c[5]);dot(x+4,14,c[5])}
}
ribbon(styles.ruby);save('flag',2)
ribbon(styles.mint);save('guild',2)
start(120,54);
for(let i=0;i<4;i++){const x=i*2;box(x,x,120-2*x,54-2*x,7-i,[dark,'9a5134','f4bb63','ffe599'][i])}
for(let x of [7,112])for(let y of [7,46])pin(x,y)
save('ticket',2,11)
start(48,44);box(1,1,46,41,5,dark);box(2,2,44,39,4,'78372b');box(3,3,42,36,3,'bf7737');box(4,4,40,34,3,'fcbb5f');box(5,5,38,32,2,'422135');box(6,6,36,30,2,'16313c')
for(let x of [4,43])for(let y of [4,37])pin(x,y)
save('iron',2,9)
start(68,86);poly(dark,0,0,68,0,68,75,34,86,0,75);poly('7b2830',2,2,66,2,66,73,34,84,2,73);
poly('bd3635',5,3,63,3,63,70,34,79,5,70);rect(6,5,56,3,'f65b39');line(2,4,2,71,hot);line(65,5,65,71,hot);line(2,72,34,82,hot);line(34,82,65,72,hot);
rect(0,2,68,3,'f8aa42');rect(0,1,68,1,hot);pin(5,5);pin(62,5);save('pendant',2)
start(230,34);planks(2,17);rect(0,0,W,2,'2c1930');rect(0,2,W,2,'eda251');rect(0,4,W,1,'fed789');rect(0,5,W,1,'703635');
for(let x=4;x<230;x+=23)pin(x,8);save('rail',2)
start(96,34);planks(2,17);for(let x of [4,91])for(let y of [5,28])pin(x,y);rect(0,0,W,1,'d88b40');save('plaque',2,9)
start(220,36);for(let x=0;x<220;x+=3){rect(x,12,3,3,'39202f');rect(x,11,2,3,'d98238');dot(x,11,hot)}
save('cord',2)
start(14,14);cross(6,6,5,'ffdf93','ffffff');save('star',2)
start(30,15);bird(6,5,'475476');bird(6,4,'fff9df');bird(22,10,'384767');bird(22,9,'fff4cb');save('gulls',2)

// Individual salvaged objects, drawn on a 32 by 32 pixel grid.
let red='cf3d36',cyan='46d8ce',white='fff6d8',blue='3563a3';
function emblem(id,draw){start(32,32);draw();let src=Buffer.from(buf);
 for(let y=1;y<31;y++)for(let x=1;x<31;x++){
 const a=(x+y*32)*4;if(src[a+3])continue;
 if([1,-1,32,-32].some(d=>src[a+d*4+3]))dot(x,y,'25152e')
 else if(src[a-256+3])dot(x,y,'331938')
 }
 save('relic'+id,3)}
emblem(0,()=>{line(8,6,5,27,'854326',3);line(8,4,5,27,hot);
 poly(red,10,5,19,5,23,9,29,8,26,14,28,18,22,19,17,16,8,17);line(10,5,19,5,hot);line(11,16,18,15,'ff8336');poly(hot,16,7,21,11,16,14,13,11);pin(9,4)})
function clockFace(){for(let [r,c] of [[12,'944434'],[11,gold],[10,hot],[9,'3e2843'],[8,blue]])oval(16,17,r,r,c);for(let i=0;i<4;i++)rect(15+Math.round(Math.cos(i*Math.PI/2)*7),16+Math.round(Math.sin(i*Math.PI/2)*7),2,2,cyan)}
emblem(1,()=>{oval(16,5,4,3,gold);oval(16,5,2,1,dark);clockFace();poly('ec5551',23,10,18,19,14,15);poly(white,9,24,18,19,14,15);dot(16,17,ink)})
emblem(2,()=>{for(let s of [0,1]){for(let j=0;j<9;j++){let y=s?25-j:6+j;rect(7+j,y,18-j*2,1,'76d6fd');rect(9+j,y,14-j*2,1,'7057aa');if(s||j>4)rect(10+j,y,12-j*2,1,'fcaa4d');}
 let y=s?25:4;rect(5,y,22,3,'d27333');rect(6,y,20,1,hot);}
 line(16,9,16,22,hot);cross(22,9,3,white)})
emblem(3,()=>{for(let j=0;j<4;j++){
 let x=3+j*6;rect(x,10-j,5,16,'874534');rect(x,11-j,4,12,'db823f');rect(x,10-j,5,1,hot);rect(x,11-j,1,13,gold)}
 rect(2,19,27,3,'9b4931');rect(3,19,26,1,hot);box(12,3,15,14,3,'498a60');rect(17,4,4,11,white);rect(14,8,10,4,white);line(3,26,28,26,cyan,2)})
emblem(4,()=>{poly('be7744',9,6,25,3,28,22,8,27,4,21);poly('ffde91',8,7,24,4,25,21,9,25,6,20);line(10,10,19,8,ink);line(10,14,17,12,ink);line(5,6,23,3,hot,2);line(7,24,21,21,'ffe69b',3);rect(19,19,3,10,red);rect(24,17,3,10,red);oval(22,19,5,5,'b62d3b');oval(22,18,4,4,'fd6844');cross(22,18,2,hot)})
emblem(5,()=>{for(let [n,c] of [[0,'375179'],[1,'a7bac5'],[3,'4279a4']])poly(c,4+n,6+n,16,3+n,28-n,6+n,26-n,20,16,29-n,6+n,20);
 poly('68bed0',16,7,16,24,9,19,8,10);line(16,9,16,22,white,2);line(11,14,22,14,white,2);cross(11,8,2,white)})
emblem(6,()=>{oval(16,14,11,10,'e8c198');box(10,16,12,10,2,'e8c198');oval(15,12,10,8,white);for(let x of [11,21]){oval(x,14,3,3,ink);rect(x-1,13,2,2,'e54137')}for(let x of [13,16,19])rect(x,23,1,4,ink);line(6,6,25,6,red,3);cross(22,6,3,hot)})
emblem(7,()=>{box(5,7,22,20,2,'b56334');rect(7,9,18,5,'fdb25e');rect(4,14,24,3,'7b392a');for(let x of [7,23])rect(x,7,2,20,hot);box(10,10,12,13,2,red);rect(15,12,3,9,white);rect(12,15,9,3,white)})
emblem(8,()=>{for(let [x,y,k] of [[8,10,5],[24,9,5],[16,3,6]]){poly('53579f',x,y,x+k,y+7,x+2,27,x-2,25,x-k,y+8);poly(cyan,x,y,x+1,25,x-k,y+8);line(x,y,x-k,y+8,white);line(x-k,y+8,x+3,y+10,'a7f2fe')}cross(20,10,3,white)})
emblem(9,()=>{poly(gold,5,18,18,13,23,5,28,21,17,19,8,22);line(5,18,18,13,hot,2);line(22,5,28,21,hot,2);line(23,5,29,20,'a45232',2);rect(8,21,5,5,red);line(4,16,6,22,'c78969',2);cross(11,9,3,hot);cross(17,25,1,white)})
emblem(10,()=>{oval(16,19,10,9,'c4faff');rect(12,5,9,9,'92d1d1');oval(16,20,8,7,'3558b6');oval(16,18,8,5,'349ecb');rect(10,7,13,3,white);rect(12,3,9,4,'e08738');rect(12,3,8,2,hot);rect(9,17,2,4,white);cross(20,16,3,white)})
start(36,36)
poly('24152c',1,21,12,22,12,3,14,2,16,3,16,6,30,9,35,9,31,15,35,20,28,20,28,22,35,21,30,30,24,32,10,32,6,27)
rect(13,4,2,21,gold);poly('ffeac6',11,7,3,20,11,20);poly('55bece',11,11,7,19,11,19)
poly('ac2e37',16,7,26,10,32,10,29,15,32,19,22,19,16,17);poly('fc6445',16,7,26,10,31,10,28,12,29,16,16,15);cross(21,12,2,'ffdc6d')
poly('9e432e',4,23,14,23,31,23,28,29,23,30,10,29);line(5,23,31,23,'ffca61',2)
for(let i=0;i<3;i++)rect(11+6*i,26,3,2,hot)
for(let i=0;i<4;i++){rect(i*8+2,31,6,2,'65bce0');rect(i*8+5,33,5,1,'bcffff')}
save("sail",3)
start(36,36)
for(let r of [16,14,13,10,8,6,4])oval(18,18,r,r,({16:dark,14:'7c4383',13:'de75cf',10:'773678',8:'e958af',6:'411b56',4:dark})[r])
for(let k=0;k<3;k++)for(let t=0;t<34;t++){
 let a=k*2.09+t*.11,r=12-t*.23;dot(18+Math.cos(a)*r,18+Math.sin(a)*r,'ffd7ab')
}
cross(7,6,3,hot);cross(29,28,2,hot);save('whirl',3)
// Portrait foil. A medallion, concentric star chart and flecked rays on a different ink for each class.
const dyes=[['114867','326692','52b6bf','82dad8'],['6c303d','b44947','ff8a42','ffcf72'],['3e285f','603a83','b867b6','fcadc9'],['472547','8b3759','d96482','fea78a'],['185358','16766a','5ebb8f','c1e286']];
dyes.forEach(([a,b,c,f],i)=>{
  start(192,158)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const angle=Math.atan2(y-81,x-96),d=Math.round(Math.sqrt((y-81)**2+(x-96)**2));
    const ray=Math.floor((angle+Math.PI)*9)%2===0;
    const col=d<77?(ray?f:c):d<84?a:d<107?(ray?b:c):(ray?a:b);
    dot(x,y,[78,81].includes(d)?hot:col)
  }
  for(let n=0;n<120;n++){let x=rnd(0,W-1),y=rnd(0,H-1);if(n%9)dot(x,y,hot);else cross(x,y,rnd(2,4),hot)}
  for(let x of [4,187]){
    rect(x,5,1,147,hot)
    for(let y of [4,153]){let xx=x===4?15:176,yy=y===4?15:142;line(xx,y,x,yy,hot);cross(xx,yy,4,white)}
  }
  rect(4,4,184,1,hot);rect(4,153,184,1,hot);save("foil"+i,2)
})
start(228,278);planks(12,24);for(let x of [6,221]){rect(x-3,0,8,H,'552730');rect(x-2,0,5,H,'b86933');rect(x-1,0,1,H,'e89741');for(let y of [10,69,132,198,267])pin(x,y)}
for(let x=14;x<218;x+=16)rect(x,4,11,1,gold)
save('contracts',2)
Promise.all(tasks).then(x=>console.log(x.length,'sprites',x.reduce((s,i)=>s+i.size,0),'bytes'))


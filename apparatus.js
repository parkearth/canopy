// Dimensions in metres. One indexed, vertex-coloured mesh per type and LOD.
import * as T from './vendor/three.module.min.js';
const V=(...a)=>new T.Vector3(...a),Y=V(0,1,0),pi=Math.PI,tw=pi*2;
export function apparatus(n,hi=true){
 let part=0;const groups=[[],[],[]];
 const P=[],N=[],C=[],F=[],I=[],S=hi?14:6,shapes=new Map(),colors=new Map();
 const sea=0x087975,ink=0x243e4b,steel=0xc0cdd0,rubber=0x28333b,red=0xe05632,
 gold=0xffb638,blue=0x2062bd,milk=0xfff5d8,leaf=0x79ae48,wood=0xb97843;
 function add(g,p,s,color,q=new T.Quaternion()){
   let c=colors.get(color);if(!c){c=new T.Color(color);colors.set(color,c)}
   let base=P.length/3,v=V(),{position:a,normal:b}=g.attributes;
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).multiply(s).applyQuaternion(q).add(p);P.push(v.x,v.y,v.z);
    const shade=.77+.23*Math.min(1,Math.max(0,v.y)*1.5);
    v.fromBufferAttribute(b,i).divide(s).normalize().applyQuaternion(q);N.push(v.x,v.y,v.z);
    C.push(c.r*shade,c.g*shade,c.b*shade);
    F.push(color===steel?1:color===rubber?2:color===wood||color===0xd7a361?3:color===0xe3ccb0||color===0xe8c88a?4:0)
   }
   for(let i=0;i<g.index.count;i++)groups[part].push(base+g.index.array[i])
 }
 function shape(k,f){if(!shapes.has(k))shapes.set(k,f());return shapes.get(k)}
 function box(x,y,z,w,h,d,c=sea,rx=0,ry=0){add(shape(1,()=>new T.BoxGeometry()),V(x,y,z),V(w,h,d),c,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,0,'YXZ')))}
 function oval(x,y,z,w,h,d,c){add(shape(2,()=>new T.SphereGeometry(1,S,hi?9:4)),V(x,y,z),V(w,h,d),c)}
 function rod(a,b,r=.038,c=steel){
   const u=V(...a),v=V(...b),dir=v.clone().sub(u),l=dir.length();if(l<.0001)return;
   add(shape(3,()=>new T.CylinderGeometry(1,1,1,S)),u.lerp(v,.5),V(r,l,r),c,new T.Quaternion().setFromUnitVectors(Y,dir.normalize()))
 }
 const tube=(pts,r,c)=>{for(let j=1;j<pts.length;j++){rod(pts[j-1],pts[j],r,c);if(hi&&j<pts.length-1)oval(...pts[j],r,r,r,c)}};
 const cyl=(x,y,z,h,r,c)=>rod([x,y,z],[x,y+h,z],r,c);
 function post(x,z,h,c=sea,r=.068){
   cyl(x,-.17,z,h+.17,r,c);cyl(x,0,z,.085,r*1.95,ink);cyl(x,h-.06,z,.078,r*1.1,gold);
   if(hi){oval(x,h+.01,z,r,.032,r,ink);for(const u of [-1,1])for(const v of [-1,1])cyl(x+u*r,.084,z+v*r,.017,.014,steel)}
 }
 function rim(x,y,z,r,t,c,horizontal=false){
  add(shape(10+r/t,()=>new T.TorusGeometry(1,t/r,hi?(r<.08?5:9):4,hi?(r<.08?10:36):14)),V(x,y,z),V(r,r,r),c,new T.Quaternion().setFromAxisAngle(V(1,0,0),horizontal?pi/2:0))
 }
 const both=[-1,1],loop=(m,f)=>{for(let i=0;i<m;i++)f(i)};
 function seat(x,y,z,c=gold){
  box(x,y,z,.44,.085,.38,c);for(let d of both)rod([x-.22,y,z+d*.19],[x+.22,y,z+d*.19],.042,c);
  if(hi)for(let d of both)cyl(x+d*.15,y+.042,z,.005,.012,steel)
 }
 function grips(x,y,z){rod([x-.36,y,z],[x+.36,y,z],.026,steel);for(let d of both)rod([x+.19*d,y,z],[x+.37*d,y,z],.034,rubber)}
 function wheel(x,y,z,r,c=gold){
  rim(x,y,z,r,.028,c);loop(5,i=>{let a=i*tw/5;rod([x,y,z],[x+Math.sin(a)*r,y+Math.cos(a)*r,z],.014,steel)});
  rod([x,y,z-.14],[x,y,z+.05],.07,ink);rod([x+r,y,z],[x+r,y,z+.12],.026,rubber)
 }
 function slide(x,y,z,c){
  const count=hi?16:5,pts=[];
  loop(count+1,i=>{let f=i/count;pts.push([x,.24+(y-.24)*(.5+.5*Math.cos(pi*f)),z+2.45*f])});
  for(let i=1;i<pts.length;i++){
   const [,a,b]=pts[i-1],[,u,v]=pts[i],l=Math.hypot(u-a,v-b),rx=Math.atan2(a-u,v-b);
   box(x,(a+u)/2,(b+v)/2,.85,.075,l+.035,c,rx);
   for(let d of both)box(x+d*.43,(a+u)/2+.084,(b+v)/2,.095,.235,l+.045,c,rx)
  }
  for(let d of both)tube(pts.map(([x,y,z])=>[x+d*.43,y+.2,z]),.046,c);
  box(x,.12,z+2.27,.74,.27,.24,ink)
 }
 function stairs(x,y,z,num){
  loop(num,i=>{let h=y*(i+1)/num;box(x,h-.052,z+.25*i,.8,.1,.26,i%2?wood:gold)});
  for(let d of both){
   let a=x+.4*d,b=z+.25*(num-1);
   rod([a,.055,z],[a,y-.08,b],.06,sea);
   tube([[a,0,z],[a,.93,z],[a,y+.77,b],[a,y,b]],.035,steel)
  }
 }
 function ladder(x,z,h,w=.85){
  for(let d of both)post(x+w*.5*d,z,h);
  loop(Math.floor(h/.28),i=>rod([x-w*.5,.25+i*.28,z],[x+w*.5,.25+i*.28,z],.027,gold))
 }
 function sign(access){
  post(0,0,1.94,steel,.05);
  box(0,1.76,0,.85,.91,.09,ink);
  for(const d of both){
   box(0,1.76,d*.051,.826,.886,.019,0xffffff);
   box(0,1.76,d*.066,.773,.834,.018,access?blue:sea);
   const Z=d*.082;
   if(access){
    oval(-.055*d,2.032,Z,.066,.066,.017,milk);
    tube([[-.065*d,1.93,Z],[-.04*d,1.72,Z],[.118*d,1.72,Z],[.202*d,1.54,Z],[.26*d,1.563,Z]],.024,milk);
    rod([-.04*d,1.82,Z],[.105*d,1.82,Z],.021,milk);
    const pts=[];loop(19,i=>{let a=.86+i*4.62/18;pts.push([d*(-.093+Math.cos(a)*.168),1.619-Math.sin(a)*.168,Z])});tube(pts,.019,milk)
   }else{oval(0,1.98,Z,.056,.056,.013,milk);cyl(0,1.51,Z,.32,.039,milk)}
  }
  box(0,2.221,0,.87,.04,.16,gold)
 }
 switch(n){
 case '無障礙入口':sign(true);break;
 case '其他':sign(false);break;
 case '組合遊具':{
  for(let x of both)for(let z of both)post(x*.65,z*.64,3.04,sea,.081);
  box(0,1.36,0,1.48,.16,1.47,wood);
  for(let x of both){box(x*.65,1.91,0,.09,.81,1.23,x===1?gold:leaf);for(let j=-2;j<=2;j++)rod([x*.7,2.18,j*.21],[x*.7,2.46,j*.21],.026,ink);rod([x*.65,2.46,-.64],[x*.65,2.46,.64],.05,sea)}
  add(new T.CylinderGeometry(.12,1.31,.82,4),V(0,3.38,0),V(1,1,1),red,new T.Quaternion().setFromAxisAngle(Y,pi/4));
  oval(0,3.83,0,.14,.14,.14,gold);box(0,2.96,0,1.86,.11,1.86,gold);
  slide(0,1.45,.47,gold);stairs(0,1.42,-2.04,6);break
 }
 case '磨石滑梯':slide(0,1.32,-.53,0xe3ccb0);box(0,.65,-.72,1,1.3,.66,0xc7946a);stairs(0,1.31,-2,5);break;
 case '鞦韆':
  for(let d of both){for(let u of both)rod([1.46*d,-.11,u*1.06],[1.46*d,2.56,0],.077,sea);rod([1.46*d,1,-.65],[1.46*d,1,.65],.046,gold)}
  rod([-1.61,2.55,0],[1.61,2.55,0],.085,red);
  for(let d of both){let x=.65*d;part=d<0?1:0;box(x,.49,0,.55,.085,.39,rubber);
   for(let u of both){let b=x+u*.272;rod([b,.49,0],[b,2.51,0],.015,steel);rim(b,2.48,0,.062,.018,ink);
    if(hi)loop(21,i=>rim(b,.55+.09*i,0,.039,.008,steel,i%2===0))}
  }break;
 case '搖搖樂':{
  cyl(0,0,0,.094,.23,ink);let prev=[.12,.08,0];
  loop(hi?84:20,i=>{let f=(i+1)/(hi?84:20),a=f*tw*5,b=[Math.cos(a)*.12,.08+f*.45,Math.sin(a)*.12];rod(prev,b,.025,red);prev=b});
  oval(0,.63,0,.48,.22,.19,gold);seat(-.05,.8,0,sea);oval(.36,.95,0,.23,.29,.16,gold);oval(.52,.91,0,.17,.13,.16,milk);
  rod([.19,.95,-.29],[.19,.95,.29],.037,rubber);rod([.12,.43,-.3],[.12,.43,.3],.032,steel);
  for(let d of both){oval(.42,1.05,.146*d,.039,.039,.021,ink);oval(.29,1.21,.08*d,.057,.096,.04,red)}
  break}
 case '戲沙坑':
  cyl(0,-.05,0,.168,1.77,0xe8c88a);
  loop(16,i=>{let a=i*tw/16;box(1.71*Math.sin(a),.142,1.71*Math.cos(a),.705,.29,.25,[sea,wood,wood,wood][i%4],0,a)});
  if(hi)loop(46,i=>oval(1.48*Math.sin(i*13.4)*Math.sqrt(i/46),.114,1.48*Math.cos(i*13.4)*Math.sqrt(i/46),.038,.015,.028,i%2?wood:milk));
  break;
 case '攀爬組':case '翻山越嶺':case '攀爬架':{
  let R=n==='攀爬架'?1.28:n==='翻山越嶺'?1.55:1.72;
  const pt=(i,j)=>{let a=(i+j*.5)*tw/10,b=j*pi/8;return [R*Math.cos(b)*Math.cos(a),R*Math.sin(b),R*Math.cos(b)*Math.sin(a)]};
  loop(4,j=>loop(10,i=>{let a=pt(i,j);for(let b of [pt(i+1,j),pt(i,j+1),pt(i-1,j+1)])rod(a,b,.027,j%2?gold:sea);if(hi)oval(...a,.065,.065,.065,red)}));break}
 case '大轉輪':case '肩關節康復器':case '手部訓練器':case '雙人手部訓練器':case '推拉康復器':
  post(0,0,1.7);for(const d of n==='大轉輪'?[0]:both){
   let x=d*.385;rod([0,1.36,0],[x,1.36,.18],.051,sea);part=d>0?2:1;wheel(x,1.36,.25,d===0?.53:n.includes('手部')?.218:.312);part=0}
  if(n==='雙人手部訓練器')for(let d of both)wheel(d*.38,1.36,-.25,.218);
  if(n==='推拉康復器')for(let d of both)rod([.38*d,.52,.22],[.38*d,1.3,.22],.026,steel);
  break;
 case '扭腰器':
  post(0,0,1.22);rim(0,1.05,0,.41,.039,sea,true);loop(3,i=>{let x=Math.sin(tw*i/3),z=Math.cos(tw*i/3);rod([0,1,0],[x*.4,1.05,z*.4],.037,sea);rod([0,.075,0],[x*.83,.075,z*.83],.06,ink);part=i===0?1:0;cyl(x*.83,.076,z*.83,.127,.27,gold);cyl(x*.83,.2,z*.83,.02,.245,rubber);box(x*.83,.228,z*.83+.182,.038,.009,.07,gold);if(hi)for(let r of [.1,.18,.22])rim(x*.83,.224,z*.83,r,.006,steel,true);part=0});break;
 case '滑雪器':case '漫步機':case '浪板器':case '下肢康復器':
  for(let d of both){
   post(d*.61,0,1.33);rod([d*.61,1.14,0],[d*.21,1.14,0],.058,steel);
   const walker=n==='漫步機'||n==='滑雪器',z=0,x=n==='浪板器'?.45*d:walker?.158*d:.23*d;
   part=walker?(d<0?1:2):0;
   if(walker){rod([d*.435,1.14,0],[d*.31,.17,0],.043,gold);rod([d*.31,.17,0],[x,.17,0],.035,steel)}
   else rod([d*.47,1.14,0],[x,.195,z],.043,gold);
   box(x,.18,z,.24,.075,.44,rubber);
   if(hi)loop(7,j=>box(x,.22,z-.15+.05*j,.21,.01,.012,steel));
   if(n==='下肢康復器')rim(d*.35,.42,0,.225,.025,red);
   if(n==='滑雪器')tube([[d*.435,1.14,0],[d*.43,1.5,-.12],[d*.32,1.56,-.12]],.032,ink);
   part=0;
   tube([[d*.61,1,0],[d*.61,1.33,-.39],[0,1.33,-.39]],.039,sea)
  }if(n==='浪板器')box(0,.16,0,1.02,.075,.43,sea);break;
 case '健騎器':case '划船器':case '雙人坐蹬':case '雙人坐推':case '坐推拉訓練器':case '坐拉坐推器':case '坐蹬訓練器':case '雙人坐拉':{
  const low=n==='划船器'||n==='健騎器',press=n.includes('蹬'),pull=n.includes('坐拉');
  post(0,0,low?.86:1.85);
  for(let d of n.includes('雙')||n==='坐拉坐推器'?both:[1]){
   let h=n==='健騎器'?.83:low?.48:.59,b=.78*d;
   rod([0,.11,0],[0,.11,b],.09,sea);post(0,b,h-.04);seat(0,h,b);
   if(!low)box(0,1,1.01*d,.405,.61,.097,sea,d*.13);
   for(let u of both){
    box(u*.2,.34,.18*d,.19,.285,.058,rubber,-.32*d);
    let x=.31*u;
    tube([[0,low?.52:1.71,0],[x,low?.52:1.71,.08*d],[x,low?.94:pull?1.47:1.09,(low?.43:.59)*d]],.041,gold);
    if(hi)oval(x,low?.52:1.71,.08*d,.066,.066,.066,steel)
   }
   grips(0,low?.94:pull?1.47:1.09,(low?.43:.59)*d);
   if(press)rod([0,1.67,0],[0,.52,b],.061,steel)
  }break}
 case '上肢牽引器':case '單人手臂拉力器':case '接力環':case '吊槓':case '滑軌吊桿':{
  for(let d of both)post(.85*d,0,2.38);
  rod([-.86,2.27,0],[.86,2.27,0],.05,sea);
  for(let d of both){
   let x=d*.32,y=1.68+.12*d;
   wheel(x,2.19,.085,.096);rod([x,2.22,.1],[x,y,.1],.016,ink);rim(x,y-.092,.1,.106,.02,gold)
  }if(n.includes('槓')||n.includes('桿'))grips(0,1.56,.1);
  if(n==='滑軌吊桿')box(0,2.37,0,1.81,.1,.19,ink);
  if(n==='單人手臂拉力器')post(0,-.12,2.24);
  if(n==='接力環')for(let x of [-.61,0,.61]){cyl(x,1.84,0,.43,.013,steel);rim(x,1.72,0,.12,.024,sea)}
  break}
 case '腹肌板':case '仰臥起坐':case '仰臥舉腿':case '曲膝運動':case '俯前坐':case '健康椅':case '運動椅':case '伸腰伸背器':{
  const chair=n.includes('椅'),curve=n==='伸腰伸背器',m=chair?5:14;
  const y=f=>curve?.64-.22*f*f:chair?.49:.52+f*.135;
  loop(m,i=>{let f=(i-(m-1)/2)*.123;box(0,y(f),f,.54,.058,.111,i%3?wood:0xd7a361,curve?.44*f:chair?0:-.135);
   if(hi)for(let d of both)cyl(d*.195,y(f)+.029,f,.008,.014,steel)});
  for(let d of both){
   post(0,d*m*.05,y(d*m*.05)-.04);
   let a=.19*d;
   loop(m-1,i=>{let f=(i-(m-1)/2)*.123;rod([a,y(f)-.061,f],[a,y(f+.123)-.061,f+.123],.038,sea)});
   if(chair)rod([a,.38,-.22],[a,1.09,-.32],.033,sea)
  }
  if(n==='運動椅')for(let x of [-.33,.33])tube([[x,.12,.23],[x,.72,.23],[x,.72,-.23],[x,.12,-.23]],.031,steel);
  if(n==='俯前坐')box(0,.92,.83,.62,.05,.36,gold);
  if(n==='仰臥起坐')grips(0,.36,-.9);
  if(n==='曲膝運動')cyl(0,.56,.21,.21,.155,ink);
  if(n==='仰臥舉腿')for(let x of [-.31,.31])post(x,-.75,.62);
  if(chair)loop(4,i=>box(0,.67+.12*i,-.23-.021*i,.54,.102,.055,wood,-.16));
  else{post(0,.91,.89);grips(0,.77,.91);grips(0,.52,.91)}break}
 case '整脊壓背':case '腿部按摩器':case '抬腿訓練器':
  for(let d of both)post(d*.46,0,1.56);
  loop(n==='整脊壓背'?6:n==='抬腿訓練器'?3:2,i=>{let y=.62+.15*i;rod([-.45,y,0],[.45,y,0],.022,steel);loop(8,j=>rod([-.32+j*.08,y,0],[-.25+j*.08,y,0],.068,j%2?gold:sea))});break;
 case '水平吊梯':case '平行梯':case '金屬體健架':
  for(let d of both){ladder(0,d*1.18,2.18);rod([d*.43,2.11,-1.18],[d*.43,2.11,1.18],.045,sea)}
  if(n==='金屬體健架')for(let d of both)rim(.42*d,1.95,0,.15,.02,gold);
  if(n==='平行梯')for(let d of both)rod([d*.43,1.1,-1.18],[d*.43,1.1,1.18],.035,steel);
  loop(8,i=>rod([-.43,2.09,-1+.29*i],[.43,2.09,-1+.29*i],.026,steel));break;
 case '垂直吊梯':case '伸展運動':case '腿部伸展':ladder(0,0,n==='腿部伸展'?1.23:n==='伸展運動'?1.78:2.18,1.42);break;
 case '撐體向上':case '雙槓':case '直臂曲腿':case '舉腿運動':case '迂迴運動':
  for(let d of both){
   for(let u of both)post(.33*d,u*.63,1.17);
   rod([.33*d,1.18,-.96],[.33*d,1.18,.96],.041,steel);
   if(n==='撐體向上')grips(0,1.22,-.69);
   if(n==='迂迴運動')post(d*.6,d*.78,1.08);
   if(n==='直臂曲腿')rod([.33*d,1.2,.38],[.33*d,1.71,.38],.03,steel);
   if(n.includes('腿')){box(.33*d,1.21,-.4,.143,.065,.48,rubber);rod([.33*d,1.2,0],[.33*d,1.49,0],.031,ink)}
  }break;
 case '上下階梯':stairs(0,1,-1.07,5);box(0,.91,.29,.94,.14,.49,sea);ladder(0,.54,1);break;
 case '健康步道':box(0,.036,0,1.18,.08,2.65,0xaca6a0);loop(hi?120:30,i=>oval(-.49+.14*(i%8),.076,-1.18+.17*Math.floor(i/8),.064,.057,.076,i%3?steel:ink));break;
 case '水泥圓柱體':case '平衡木':case '接力桿':
  for(let d of both)post(0,d*.93,.32);
  if(n==='接力桿')for(let z of both)post(0,z*.94,1.3);
  if(n==='水泥圓柱體')rod([0,.36,-1.2],[0,.36,1.2],.165,0xb4aba1);else box(0,.34,0,.185,.14,2.37,wood);break;
 case '單槓':case '壓腿機':case '原地支撐跳欄':{
  let h=n==='單槓'?2.23:n==='壓腿機'?.98:.56;
  for(let d of both)post(d*.86,0,h);
  rod([-.86,h-.09,0],[.86,h-.09,0],.031,steel);break}
 default:throw Error('No equipment '+n)
 }
 const g=new T.BufferGeometry();
 for(let [k,data] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new T.Float32BufferAttribute(data,3));
 g.setAttribute('finish',new T.Float32BufferAttribute(F,1));g.userData.spans=groups.map(l=>l.length);g.setIndex(groups.flat());g.computeBoundingBox();g.computeBoundingSphere();return g
}

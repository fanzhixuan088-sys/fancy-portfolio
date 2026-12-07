import * as T from './vendor/three.module.js';
import {brands} from './brand-manifest.js?v=17';

const PAPER='#eeeee7',INK='#717569';
export function createBrandRoom({root,clickable,onOpen,onSelect,loadImage,paused=()=>false}){
 const monitors=[],decor=[],textures=[];let active=0,target=0,lastWheel=0,wheelCarry=0;
 const lineMaterial=new T.LineBasicMaterial({color:INK,transparent:true,opacity:.75});
 function texture(draw,w=1024,h=640){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');draw(x,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;textures.push(t);return t;}
 const shell=texture((x,w,h)=>{x.fillStyle=PAPER;x.fillRect(0,0,w,h);x.strokeStyle='#a1a395';x.lineWidth=1;for(let i=0;i<90;i++){const a=(i*137)%w,b=(i*79)%h;x.beginPath();x.moveTo(a,b);x.lineTo(a+8+(i%17),b+(i%3-1)*2);x.stroke();}});
 const vents=texture((x,w,h)=>{x.fillStyle='#e5e6de';x.fillRect(0,0,w,h);x.strokeStyle='#a2a697';for(let y=25;y<h-25;y+=10){x.beginPath();x.moveTo(25,y);x.lineTo(w-25,y+1);x.stroke();}},256,512);
 function box(parent,w,h,d,x,y,z,map=shell){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({map,color:0xffffff}));m.position.set(x,y,z);parent.add(m);m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry),lineMaterial));return m;}
 function plane(parent,w,h,map,x,y,z){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}));m.position.set(x,y,z);parent.add(m);return m;}
 function label(text,w=1024,h=180){return texture((x,W,H)=>{x.clearRect(0,0,W,H);x.fillStyle='#63695c';x.textAlign='center';x.textBaseline='middle';x.font=`${Math.min(60,H*.5)}px Arial,sans-serif`;x.fillText(text,W/2,H/2,W*.92);},w,h);}
 function fallback(brand){return texture((x,w,h)=>{x.fillStyle='#e9eae3';x.fillRect(0,0,w,h);x.strokeStyle='#949b87';x.lineWidth=2;x.strokeRect(35,35,w-70,h-70);x.textAlign='center';x.fillStyle='#62695b';x.font='54px Arial,sans-serif';x.fillText(brand.title,w/2,h*.45,w*.85);x.font='23px system-ui,sans-serif';x.fillText('正在准备品牌画面…',w/2,h*.6);},960,540);}
 brands.forEach((brand,i)=>{
  const node=new T.Group();node.name='brand-monitor-'+brand.id;root.add(node);
  const outer=box(node,4.9,3.16,.34,0,0,0);
  const rear=box(node,4.42,2.74,.72,0,.02,-.49);rear.name='monitor-deep-back';box(node,.65,2.46,.75,1.9,0,-.52,vents);box(node,3.8,.16,.7,0,1.43,-.4,vents);
  // Physical bezel with an inset screen; never a flat background scaled to fake depth.
  box(node,4.58,.13,.13,0,1.35,.23);box(node,4.58,.13,.13,0,-1.17,.23);box(node,.13,2.55,.13,-2.25,.09,.23);box(node,.13,2.55,.13,2.25,.09,.23);
  const map=fallback(brand),screen=plane(node,4.28,2.4075,map,0,.09,.205);
  screen.name='brand-screen-'+brand.id;
  screen.material=new T.ShaderMaterial({side:T.FrontSide,uniforms:{source:{value:map},reveal:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D source;uniform float reveal;varying vec2 vUv;void main(){vec4 c=texture2D(source,vUv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));vec3 pencil=mix(vec3(.96,.96,.93),vec3(l),.78);gl_FragColor=vec4(mix(pencil,c.rgb,reveal),1.);\n#include <colorspace_fragment>\n}'});
  for(const m of [outer,screen]){clickable(m,'studio',()=>{if(i===active)onOpen(brand);else select(i);});m.userData.brandIndex=i;}
  plane(node,1.05,.16,label('fancy',640,100),0,-1.4,.181);
  const led=new T.Mesh(new T.SphereGeometry(.025,8,8),new T.MeshBasicMaterial({color:'#a5af91'}));led.position.set(2.05,-1.37,.2);node.add(led);
  box(node,.46,.58,.28,0,-1.79,-.22);box(node,1.7,.1,.83,0,-2.1,-.12);
  // Back panels and connector ports remain visible as the monitor turns.
  for(let p=0;p<4;p++)box(node,.22,.08,.03,-.5+p*.31,-.7,-.87,null).material.color.set('#999f90');
  const sticky=plane(node,.66,.62,label(String(i+1).padStart(2,'0'),160,150),-1.8,-1.98,.25);sticky.rotation.z=-.09;
  monitors.push({node,screen,brand,index:i,reveal:0});
 });
 // Scattered, real three-dimensional screens echo the floating workshop reference.
 const positions=[[-7.8,8.6,-9,.8,-.12],[6.8,7.8,-10,-.75,.1],[-8.8,-2,-12,.65,.12],[7.5,-3,-9,-.65,-.08],[0,10.4,-13,.15,.04]];
 positions.forEach(([x,y,z,ry,rz],i)=>{const n=new T.Group();n.position.set(x,y,z);n.rotation.set(.08,ry,rz);root.add(n);box(n,3.4,2.2,.42,0,0,0);box(n,2.65,1.7,.45,0,0,-.42,vents);if(i%2===0)plane(n,2.95,1.65,shell,0,.06,.22);decor.push({node:n,y,phase:i*1.7});});
 // Sparse screws and paper marks, not additional large image downloads.
 for(let i=0;i<12;i++){const m=new T.Mesh(new T.TorusGeometry(.06,.014,4,12),new T.MeshBasicMaterial({color:'#a4aa9a'}));m.position.set(Math.sin(i*2.4)*9,Math.cos(i*1.7)*6+3,-4-i%4);m.rotation.set(i*.3,i*.7,0);root.add(m);}
 function select(index){target=Math.max(0,Math.min(brands.length-1,index));active=target;onSelect(brands[active],active);return active;}
 function stepBy(delta){return select(active+delta);}
 function scroll(delta){const now=performance.now();wheelCarry+=delta;if(Math.abs(wheelCarry)<65||now-lastWheel<240)return;stepBy(Math.sign(wheelCarry));wheelCarry=0;lastWheel=now;}
 function update(now,dt,hover){const still=paused();for(const m of monitors){const offset=m.index-target,abs=Math.abs(offset);const pos=new T.Vector3(offset*5.3,3.35+(abs?Math.sin(m.index*2.1)*1.5:0),-Math.min(abs,3)*2.2);if(!still)pos.y+=Math.sin(now*.0006+m.index*1.7)*.085;const rot=new T.Euler(abs?.07:0,-Math.sign(offset)*Math.min(.95,abs*.4),abs?Math.sin(m.index)*.07:0);const k=still?1:1-Math.exp(-dt*6);m.node.position.lerp(pos,k);m.node.rotation.x=T.MathUtils.lerp(m.node.rotation.x,rot.x,k);m.node.rotation.y=T.MathUtils.lerp(m.node.rotation.y,rot.y,k);m.node.rotation.z=T.MathUtils.lerp(m.node.rotation.z,rot.z,k);const highlighted=hover?.userData.brandIndex===m.index;const reveal=highlighted?1:m.index===active? .7 : 0;m.screen.material.uniforms.reveal.value=T.MathUtils.damp(m.screen.material.uniforms.reveal.value,reveal,6,dt);}for(const d of decor)d.node.position.y=d.y+(still?0:Math.sin(now*.00035+d.phase)*.14);}
 async function loadCovers(){// Small covers only. Full pages stay in the on-demand reader.
  await Promise.allSettled(monitors.map(async m=>{const im=await loadImage(m.brand.cover);const c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d');x.fillStyle='#f3f3ed';x.fillRect(0,0,960,540);const scale=Math.min(960/im.width,540/im.height);x.drawImage(im,(960-im.width*scale)/2,(540-im.height*scale)/2,im.width*scale,im.height*scale);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;textures.push(map);m.screen.material.uniforms.source.value.dispose();m.screen.material.uniforms.source.value=map;}));
 }
 select(0);update(0,1,null);
 return {root,monitors,brands,select,stepBy,scroll,update,loadCovers,get index(){return active;}};
}

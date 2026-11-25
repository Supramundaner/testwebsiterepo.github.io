import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export class MotionViewer {
  constructor(host,onTime) {
    this.host=host;this.onTime=onTime;this.playing=true;this.duration=0;this.startTime=1/12;this.wireframe=false;
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(0,0);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.45;
    host.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(34,1,.001,100);
    this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.enableDamping=true;this.controls.dampingFactor=.08;this.controls.enablePan=true;this.controls.minDistance=.25;this.controls.maxDistance=12;
    this.scene.add(new THREE.HemisphereLight(0xffffff,0xa2aa92,3));
    for(const [x,y,z,power] of [[3,5,5,3],[-4,2,1,2],[0,3,-4,2]]){const l=new THREE.DirectionalLight(0xffffff,power);l.position.set(x,y,z);this.scene.add(l)}
    const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.555,80),new THREE.MeshBasicMaterial({color:0xaeb9a3,transparent:true,opacity:.35,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=-.51;this.scene.add(ring);
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(host);this.resize();this.clock=new THREE.Clock();this.visible=true;
    this.intersection=new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting},{rootMargin:'100px'});this.intersection.observe(host);
    this.loop=()=>{this.raf=requestAnimationFrame(this.loop);const dt=Math.min(this.clock.getDelta(),.08);if(!this.visible||document.hidden)return;
      if(this.mixer&&this.playing){this.elapsed=(this.elapsed+dt)%this.duration;this.mixer.setTime(this.elapsed+this.startTime);this.onTime(this.elapsed,this.duration)}
      this.controls.update();this.renderer.render(this.scene,this.camera);
    };this.loop();
  }
  resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.framePoints){const atHome=this.camera.position.distanceTo(this.home)<.001;this.fitHome();if(atHome)this.reset()}}
  clear(){if(this.mixer){this.mixer.stopAllAction();this.mixer.uncacheRoot(this.object);this.mixer=null}if(this.object){this.scene.remove(this.object);const textures=new Set();this.object.traverse(n=>{if(n.geometry)n.geometry.dispose();for(const m of (Array.isArray(n.material)?n.material:[n.material]))if(m){Object.values(m).forEach(v=>{if(v?.isTexture)textures.add(v)});m.dispose()}});textures.forEach(t=>{t.source?.data?.close?.();t.dispose()});this.object=null}this.framePoints=null;this.motionPoints=null;this.duration=0;this.renderer.render(this.scene,this.camera)}
  async load(url,{signal,onProgress,fps=12}){
    this.clear();const response=await fetch(url,{signal});if(!response.ok)throw new Error('Model download failed. Please try again.');
    const total=Number(response.headers.get('content-length'))||0;const reader=response.body.getReader();const chunks=[];let received=0;
    for(;;){const {value,done}=await reader.read();if(done)break;chunks.push(value);received+=value.length;onProgress(total?Math.min(.85,received/total*.85):.2)}
    if(signal.aborted)throw new DOMException('Aborted','AbortError');
    const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());let buffer;
    if(bytes[0]===0x1f&&bytes[1]===0x8b){if(!globalThis.DecompressionStream)throw new Error('Please use a current browser to open this model.');buffer=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}else buffer=bytes.buffer;
    onProgress(.9);const gltf=await new GLTFLoader().parseAsync(buffer,'');
    if(signal.aborted){gltf.scene.traverse(n=>{n.geometry?.dispose();const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>m?.dispose())});throw new DOMException('Aborted','AbortError')}
    if(!gltf.animations.length)throw new Error('This asset does not contain an animation.');
    this.object=gltf.scene;this.object.traverse(n=>{if(n.isMesh){n.frustumCulled=false;for(const m of (Array.isArray(n.material)?n.material:[n.material])){m.side=THREE.DoubleSide;m.wireframe=this.wireframe;if(m.metalness!==undefined)m.metalness=Math.min(m.metalness,.15);if(m.roughness!==undefined)m.roughness=Math.max(m.roughness,.65)}}});
    this.scene.add(this.object);this.mixer=new THREE.AnimationMixer(this.object);this.clip=gltf.animations[0];this.mixer.clipAction(this.clip).play();this.startTime=1/fps;this.duration=Math.max(this.clip.duration-this.startTime,1/fps);this.elapsed=0;this.mixer.setTime(this.startTime);
    // Fit the actual first predicted pose in the current viewport, including morphs.
    this.framePoints=[];this.object.updateMatrixWorld(true);
    const point=new THREE.Vector3(),bounds=new THREE.Box3();
    this.object.traverse(n=>{if(n.isMesh){for(let i=0;i<n.geometry.attributes.position.count;i++){
      n.getVertexPosition(i,point).applyMatrix4(n.matrixWorld);bounds.expandByPoint(point);this.framePoints.push(point.clone());
    }}});
    this.center=bounds.getCenter(new THREE.Vector3());this.radius=bounds.getSize(new THREE.Vector3()).length()/2;
    // Keep moving extremities within the default view without shrinking every subject equally.
    this.motionPoints=[];const action=this.mixer.clipAction(this.clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;
    for(const time of this.clip.tracks[0].times){action.paused=false;this.mixer.setTime(time);this.object.updateMatrixWorld(true);
      this.object.traverse(n=>{if(n.isMesh)for(let i=0;i<n.geometry.attributes.position.count;i+=16){n.getVertexPosition(i,point).applyMatrix4(n.matrixWorld);this.motionPoints.push(point.clone())}});
    }
    action.paused=false;this.mixer.setTime(this.startTime);
    this.fitHome();this.reset();this.playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.renderer.render(this.scene,this.camera);onProgress(1);this.onTime(0,this.duration);return {duration:this.duration,meshes:this.object.children.length};
  }
  fitHome(){
    const direction=new THREE.Vector3(.7,.3,3.5).normalize();
    const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();
    const up=new THREE.Vector3().crossVectors(direction,right);
    const tan=Math.tan(THREE.MathUtils.degToRad(this.camera.fov/2));
    // Occupy up to 82% of the limiting dimension, leaving room for movement.
    let distance=0;const offset=new THREE.Vector3();
    for(const p of this.framePoints){offset.copy(p).sub(this.center);const z=offset.dot(direction);
      distance=Math.max(distance,z+Math.abs(offset.dot(right))/(tan*this.camera.aspect*.82),z+Math.abs(offset.dot(up))/(tan*.82));
    }
    for(const p of this.motionPoints){offset.copy(p).sub(this.center);const z=offset.dot(direction);
      distance=Math.max(distance,z+Math.abs(offset.dot(right))/(tan*this.camera.aspect*.94),z+Math.abs(offset.dot(up))/(tan*.94));
    }
    this.home=this.center.clone().addScaledVector(direction,distance);
  }
  seekFrame(frame){
    if(!this.mixer)return;
    const times=this.clip.tracks[0].times;
    const key=Math.min(frame+1,times.length-1);
    this.elapsed=frame*this.startTime;
    // Exact GLB sample times avoid both interpolation drift and looping the final key.
    const action=this.mixer.clipAction(this.clip);action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.paused=false;
    this.mixer.setTime(times[key]);
    this.frame=frame;this.renderer.render(this.scene,this.camera);
  }
  reset(){if(!this.center)return;this.controls.enableDamping=false;this.controls.update();this.controls.target.copy(this.center);this.camera.position.copy(this.home);this.controls.minDistance=this.radius*.4;this.controls.maxDistance=this.radius*12;this.controls.update();this.controls.enableDamping=true;}
  seek(t){if(!this.mixer)return;this.elapsed=Math.min(this.duration-.0001,Math.max(0,t));this.mixer.setTime(this.elapsed+this.startTime);this.onTime(this.elapsed,this.duration);this.renderer.render(this.scene,this.camera)}
  setWireframe(value){this.wireframe=value;this.object?.traverse(n=>{if(n.isMesh)(Array.isArray(n.material)?n.material:[n.material]).forEach(m=>{m.wireframe=value})})}
  orbit(dx,dy){const offset=this.camera.position.clone().sub(this.controls.target);const s=new THREE.Spherical().setFromVector3(offset);s.theta+=dx;s.phi=THREE.MathUtils.clamp(s.phi+dy,.05,Math.PI-.05);this.camera.position.copy(this.controls.target).add(new THREE.Vector3().setFromSpherical(s));this.controls.update()}
  zoom(factor){this.camera.position.sub(this.controls.target).multiplyScalar(factor).add(this.controls.target);this.controls.update()}
}

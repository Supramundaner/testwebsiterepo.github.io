import {MotionViewer} from '../src/viewer.js';
import * as THREE from 'three';
const v=new MotionViewer(document.getElementById('render'),()=>{});cancelAnimationFrame(v.raf);
await v.load('assets/cat.glb.gz',{signal:new AbortController().signal,onProgress:()=>{}});
v.playing=false;v.renderer.setPixelRatio(1);v.renderer.setClearColor(0x10151e,1);v.renderer.setSize(900,900);v.camera.aspect=1;v.camera.updateProjectionMatrix();
v.scene.children.filter(n=>n.isMesh).forEach(n=>n.visible=false);
const meshes=[];v.object.traverse(n=>{if(n.isMesh)meshes.push(n)});
const edges=meshes.map(m=>{const e=new THREE.Mesh(m.geometry,new THREE.MeshBasicMaterial({color:0x91b8d1,wireframe:true,transparent:true,opacity:.36,depthWrite:false}));e.morphTargetInfluences=m.morphTargetInfluences;e.matrixAutoUpdate=false;e.matrix.copy(m.matrixWorld);e.renderOrder=2;v.scene.add(e);return e});
const points=[];const originals=meshes.map(n=>n.material);
for(const m of meshes){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count*3),3));const p=new THREE.Points(g,new THREE.PointsMaterial({color:0xe8b99b,size:.006,sizeAttenuation:true}));p.matrixAutoUpdate=false;p.matrix.copy(m.matrixWorld);v.scene.add(p);points.push(p)}
// Fixed Gaussian samples keep each point's path temporally coherent.
let seed=542000;function uniform(){seed=(1664525*seed+1013904223)>>>0;return (seed+.5)/4294967296}
function gaussian(){return Math.sqrt(-2*Math.log(uniform()))*Math.cos(2*Math.PI*uniform())}
const noise=meshes.map(m=>Float32Array.from({length:m.geometry.attributes.position.count*3},gaussian));
window.renderFrame=(mode,t,flow=1)=>{v.mixer.setTime(t+v.startTime);v.object.updateMatrixWorld(true);const vec=new THREE.Vector3();for(let j=0;j<meshes.length;j++){const m=meshes[j],p=points[j];edges[j].visible=mode==='mesh';m.visible=mode==='texture';m.material=originals[j];p.visible=mode!=='texture';if(p.visible){const a=p.geometry.attributes.position;for(let i=0;i<a.count;i++){m.getVertexPosition(i,vec);a.setXYZ(i,vec.x+(1-flow)*.07*noise[j][i*3],vec.y+(1-flow)*.07*noise[j][i*3+1],vec.z+(1-flow)*.07*noise[j][i*3+2])}a.needsUpdate=true;p.geometry.computeBoundingSphere()}}
v.renderer.render(v.scene,v.camera);return v.renderer.domElement.toDataURL('image/png').split(',')[1]};
window.renderReady=true;

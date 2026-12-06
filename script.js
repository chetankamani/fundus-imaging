const canvas=document.getElementById('imageCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
const empty=document.getElementById('canvasEmpty'),upload=document.getElementById('imageUpload');
const stageButtons=[...document.querySelectorAll('.stage')];
const descriptions=[
'The original color fundus photograph is the input to the processing pipeline.',
'The green channel often provides useful contrast for retinal blood vessel analysis.',
'Local contrast enhancement can make vessels and surrounding structures easier to inspect.',
'A sharpening filter emphasizes local intensity transitions and fine image details.'
];
let sourceImage=null,currentStage=0,originalPixels=null;
function drawImage(img){const maxW=1100,maxH=720,scale=Math.min(maxW/img.width,maxH/img.height,1);canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);ctx.drawImage(img,0,0,canvas.width,canvas.height);originalPixels=ctx.getImageData(0,0,canvas.width,canvas.height);empty.style.display='none';canvas.style.display='block';document.getElementById('imageStatus').textContent='USER IMAGE · LOCAL';document.getElementById('dimensions').textContent=`${img.width} × ${img.height}px`;applyStage(0);}
function processPixels(stage){if(!originalPixels)return;const w=canvas.width,h=canvas.height,src=originalPixels.data,out=ctx.createImageData(w,h),dst=out.data;
 if(stage===0){ctx.putImageData(originalPixels,0,0);return;}
 if(stage===1){for(let i=0;i<src.length;i+=4){const g=src[i+1];dst[i]=g;dst[i+1]=g;dst[i+2]=g;dst[i+3]=255;}ctx.putImageData(out,0,0);return;}
 if(stage===2){ // tile-based histogram equalization approximation (CLAHE-like, for demonstration)
  const tile=64,clip=2.0;
  for(let ty=0;ty<h;ty+=tile)for(let tx=0;tx<w;tx+=tile){
   const hist=new Uint32Array(256);let count=0;
   for(let y=ty;y<Math.min(ty+tile,h);y++)for(let x=tx;x<Math.min(tx+tile,w);x++){const k=(y*w+x)*4;hist[Math.round(.299*src[k]+.587*src[k+1]+.114*src[k+2])]++;count++;}
   let limit=Math.max(1,Math.floor(clip*count/256)),excess=0;for(let j=0;j<256;j++)if(hist[j]>limit){excess+=hist[j]-limit;hist[j]=limit;}
   const add=Math.floor(excess/256);for(let j=0;j<256;j++)hist[j]+=add;
   const lut=new Uint8Array(256);let c=0;for(let j=0;j<256;j++){c+=hist[j];lut[j]=Math.min(255,Math.round(c*255/count));}
   for(let y=ty;y<Math.min(ty+tile,h);y++)for(let x=tx;x<Math.min(tx+tile,w);x++){const k=(y*w+x)*4;const lum=Math.round(.299*src[k]+.587*src[k+1]+.114*src[k+2]);const enhanced=lut[lum],ratio=lum>0?enhanced/lum:1;dst[k]=Math.min(255,src[k]*ratio);dst[k+1]=Math.min(255,src[k+1]*ratio);dst[k+2]=Math.min(255,src[k+2]*ratio);dst[k+3]=255;}
  }ctx.putImageData(out,0,0);return;
 }
 if(stage===3){const lum=new Float32Array(w*h);for(let i=0;i<w*h;i++){const k=i*4;lum[i]=.299*src[k]+.587*src[k+1]+.114*src[k+2];}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,k=i*4;let avg=0,n=0;for(let yy=Math.max(0,y-1);yy<=Math.min(h-1,y+1);yy++)for(let xx=Math.max(0,x-1);xx<=Math.min(w-1,x+1);xx++){avg+=lum[yy*w+xx];n++;}avg/=n;for(let c=0;c<3;c++)dst[k+c]=Math.max(0,Math.min(255,src[k+c]+.8*(src[k+c]-avg)));dst[k+3]=255;}ctx.putImageData(out,0,0);
 }
}
function applyStage(n){if(!originalPixels)return;currentStage=n;processPixels(n);stageButtons.forEach((b,i)=>b.classList.toggle('active',i===n));const names=['Original image','Green channel','Contrast enhancement','Sharpening'];document.getElementById('stageTitle').textContent=names[n];document.getElementById('stageDescription').textContent=descriptions[n];document.getElementById('nextStage').textContent=n===3?'Start again ↻':'Next stage →';}
upload.addEventListener('change',e=>{const file=e.target.files[0];if(!file)return;if(!file.type.startsWith('image/')){alert('Please select an image file.');return;}const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{sourceImage=img;drawImage(img);URL.revokeObjectURL(url);};img.onerror=()=>alert('The selected image could not be opened.');img.src=url;});
stageButtons.forEach(b=>b.addEventListener('click',()=>applyStage(Number(b.dataset.stage))));
document.getElementById('nextStage').addEventListener('click',()=>{if(!originalPixels){upload.click();return;}applyStage((currentStage+1)%4);});
document.getElementById('resetImage').addEventListener('click',()=>{if(originalPixels)applyStage(0);});
document.getElementById('year').textContent=new Date().getFullYear();
document.getElementById('menuToggle').addEventListener('click',()=>document.getElementById('nav').classList.toggle('open'));
document.querySelectorAll('#nav a').forEach(a=>a.addEventListener('click',()=>document.getElementById('nav').classList.remove('open')));

// Step-by-step fundus camera optical pathway explainer
const cameraShell=document.querySelector('.camera-demo-shell');
if(cameraShell){
 const cameraSteps=[
  {kicker:'STEP 01 / ILLUMINATION',title:'Light is generated inside the camera.',text:"A controlled flash or illumination source produces light. The camera's illumination optics shape and direct this light toward the eye."},
  {kicker:'STEP 02 / PUPIL ENTRY',title:'Illumination light enters through the pupil.',text:'The illumination beam is directed through the pupil. Fundus cameras are designed to manage reflections from the cornea and other optical surfaces so the retinal view remains clear.'},
  {kicker:'STEP 03 / RETINAL ILLUMINATION',title:'The light illuminates the retina.',text:'Light reaches the back of the eye and illuminates the retinal surface. The optic disc, macula and retinal vascular network contribute to the reflected image.'},
  {kicker:'STEP 04 / REFLECTED LIGHT',title:'Light reflected from the retina returns to the camera.',text:'A portion of the light reflected by the retina exits through the pupil. The camera uses an imaging path that is optically separated, as far as practical, from the illumination path to reduce unwanted reflections.'},
  {kicker:'STEP 05 / IMAGE FORMATION',title:'The imaging optics focus the retinal image.',text:'The objective and internal imaging lenses collect and focus the returning light. A beam-splitting or mirror arrangement directs the image toward the camera sensor.'},
  {kicker:'STEP 06 / DIGITAL CAPTURE',title:'The sensor converts light into a digital photograph.',text:'A CCD or CMOS sensor converts the focused optical image into electrical signals. The camera electronics process these signals to produce a digital color fundus photograph for display and analysis.'}
 ];
 let cameraStep=0;
 const renderCameraStep=()=>{
  const s=cameraSteps[cameraStep];cameraShell.dataset.step=String(cameraStep);
  document.getElementById('cameraStepKicker').textContent=s.kicker;
  document.getElementById('cameraStepTitle').textContent=s.title;
  document.getElementById('cameraStepText').textContent=s.text;
  document.getElementById('cameraStepNumber').textContent=String(cameraStep+1).padStart(2,'0');
  document.getElementById('cameraProgress').style.width=((cameraStep+1)/cameraSteps.length*100)+'%';
  document.getElementById('cameraPrev').disabled=cameraStep===0;
  document.getElementById('cameraNext').textContent=cameraStep===cameraSteps.length-1?'Start again ↻':'Next step →';
 };
 document.getElementById('cameraPrev').addEventListener('click',()=>{cameraStep=Math.max(0,cameraStep-1);renderCameraStep();});
 document.getElementById('cameraNext').addEventListener('click',()=>{cameraStep=(cameraStep+1)%cameraSteps.length;renderCameraStep();});
 renderCameraStep();
}

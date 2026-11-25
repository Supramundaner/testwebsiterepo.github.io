"""Extract the same fps=12 frames used by input preprocessing into WebP atlases."""
import json,subprocess,tempfile,math
from pathlib import Path
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[1]; assets=root/'dist/assets'
examples=json.loads((assets/'examples.json').read_text())
for e in examples:
 with tempfile.TemporaryDirectory(prefix='fomo-frames-') as tmp:
  subprocess.run(['ffmpeg','-y','-v','error','-i',str(root/'dist'/e['video']),'-vf',f"fps={e['fps']}",'-frames:v',str(e['frames']),f'{tmp}/%04d.png'],check=True)
  files=sorted(Path(tmp).glob('*.png'));assert len(files)==e['frames'],(e['id'],len(files),e['frames'])
  size=320;columns=8;atlas=Image.new('RGB',(columns*size,math.ceil(len(files)/columns)*size),'#141c27')
  for i,path in enumerate(files):
   frame=ImageOps.contain(Image.open(path).convert('RGB'),(size,size),Image.Resampling.LANCZOS)
   atlas.paste(frame,((i%columns)*size+(size-frame.width)//2,(i//columns)*size+(size-frame.height)//2))
  atlas.save(assets/f"{e['id']}-frames.webp",quality=90,method=6)
  e['frameAtlas']=f"assets/{e['id']}-frames.webp";e['frameSize']=size;e['frameColumns']=columns
  print(e['id'],len(files),flush=True)
(assets/'examples.json').write_text(json.dumps(examples,indent=2)+'\n')

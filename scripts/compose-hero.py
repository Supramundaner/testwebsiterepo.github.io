"""Encode the hero: noise → points → points and edges → texture."""
from pathlib import Path
import numpy as np
from PIL import Image
import subprocess
root=Path(__file__).resolve().parents[1]
frames=root/'qa/hero'; output=root/'dist/assets'; w=h=900
y,x=np.mgrid[:h,:w]; diagonal=x-.36*y
for old in frames.glob('composite-*.png'): old.unlink()
sequence=[]
# Flow time progresses from 0.5 to 1 at a fixed video pose.
for i in range(37): sequence.append(np.array(Image.open(frames/f'noise-{i:03}.png').convert('RGB')))
# Two motion cycles: points → edges, then edges → texture. No texture-only cycle.
modes=('vertices','mesh','texture')
for phase,mode in enumerate(modes[:2]):
 for frame in range(61):
    current=np.array(Image.open(frames/f'{mode}-{frame:03}.png').convert('RGB'))
    if phase<2 and frame>=43:
        upcoming=np.array(Image.open(frames/f'{modes[phase+1]}-{frame:03}.png').convert('RGB'))
        edge=-350+1280*(frame-43)/17
        result=np.where((diagonal<edge)[...,None],upcoming,current)
        line=np.abs(diagonal-edge)<1
        result[line]=(result[line]*.35+np.array([173,203,216])*.65).astype('uint8')
    else: result=current
    sequence.append(result)
# A short fade resets the completed presentation to its initial noisy state.
start=sequence[0]; end=sequence[-1]
for i in range(1,13): sequence.append((end*(1-i/12)+start*(i/12)).astype('uint8'))
# Keep noise convergence at 24 fps; hold subsequent 12 fps samples for two ticks.
sequence=sequence[:37]+[frame for frame in sequence[37:] for _ in range(2)]
for i,result in enumerate(sequence): Image.fromarray(result).save(frames/f'composite-{i:03}.png')
Image.open(frames/'vertices-010.png').save(output/'cat-hero.webp',quality=92)
subprocess.run(['ffmpeg','-y','-framerate','24','-i',str(frames/'composite-%03d.png'),'-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',str(output/'cat-hero.mp4')],check=True)
for name in ('cat','dragon','dancer','scorpion','snowboarder','horse'):
    Image.open(root/f'qa/{name}.png').save(output/f'{name}-poster.webp',quality=88)

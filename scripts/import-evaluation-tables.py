"""Import the two main evaluation tables from the FoMo manuscript."""
import re,sys
from pathlib import Path
source=Path(sys.argv[1]).read_text()
section=source[source.index('\\subsection{Quantitative Evaluation}'):source.index('\\paragraph{4D mesh tracking.}')]
blocks=re.findall(r'\\begin\{tabular\}.*?\\end\{tabular\}',section,re.S)
assert len(blocks)==3
names=['Mesh tracking · Motion-80 (full)','Mesh tracking · Motion-80 (16 frames)','Skeletal tracking · Motion-80 (16 frames)']
result='<div class="evaluation-tables"><p class="table-note">Lower is better. w/ PA: first-frame reference; w/o PA: rest-pose reference.</p>'
for index,block in enumerate(blocks):
 metrics=['L₁','L₂','VE','CD'] if index<2 else ['MPJPE','MPJVE']
 rows=[]
 for row in block.split('\\\\'):
  if not re.search(r'&\s*(?:\\textbf\{|\\underline\{)?0\.',row):continue
  row=re.sub(r'\\hline|\\cline\{[^}]*\}','',row)
  row=re.sub(r'~\\citep\{[^}]*\}','',row)
  row=re.sub(r'\\textbf\{([^}]+)\}',r'\1',row)
  row=re.sub(r'\\underline\{([^}]+)\}',r'\1',row)
  cells=[c.strip() for c in row.split('&')]
  assert len(cells)==1+2*len(metrics),cells
  rows.append(cells)
 assert len(rows)==(4 if index<2 else 6)
 result+=f'<h3 class="table-title" id="evaluation-title-{index+1}">{names[index]}</h3><div class="table-scroll" tabindex="0" role="region" aria-label="{names[index]}"><table aria-labelledby="evaluation-title-{index+1}"><thead><tr><th rowspan="2" scope="col">Method</th><th colspan="{len(metrics)}" scope="colgroup">w/ PA</th><th colspan="{len(metrics)}" scope="colgroup">w/o PA</th></tr><tr>'+''.join(f'<th scope="col">{m} ↓</th>' for m in metrics*2)+'</tr></thead><tbody>'
 for cells in rows:
  cls=' class="ours"' if cells[0]=='FoMo (Ours)' else ''
  result+=f'<tr{cls}><th scope="row">{cells[0]}</th>'+''.join(f'<td>{c}</td>' for c in cells[1:])+'</tr>'
 result+='</tbody></table></div>'
result+='</div>'
p=Path('dist/index.html');s=p.read_text();anchor='<section class="section wrap results" id="results"><h2>Results</h2>';assert anchor in s
s=s.replace(anchor,anchor+result)
needle='<figure class="paper-figure"><h3>Mesh tracking</h3>'
new='<figure class="paper-figure"><h3>Mesh tracking</h3><a href="assets/mesh_frame0.webp" target="_blank" rel="noopener" aria-label="Open full-size frame-0 mesh tracking figure"><img loading="lazy" src="assets/mesh_frame0.webp" alt="Mesh tracking comparisons using first-frame reference meshes."></a></figure><figure class="paper-figure">'
assert needle in s;s=s.replace(needle,new);p.write_text(s)

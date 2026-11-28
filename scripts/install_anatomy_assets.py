#!/usr/bin/env python3
"""Install pinned, licensed anatomy GLBs and a locally hosted viewer. No API keys."""
import hashlib, json, pathlib, subprocess, sys, tarfile, tempfile, urllib.request, struct
root=pathlib.Path(__file__).resolve().parents[1]
if not (root/'package.json').is_file():sys.exit('Run this script from the installed ĀCHĀRA project.')
out=root/'public/lab-assets';out.mkdir(parents=True,exist_ok=True)
models={
 'heart':('b80a727d022a4ab07ccfcf15caccc228eaccb6d69ec0e72923324946ac35a946',2524400),
 'eye':('1def428a2a2631662aab830908e45f44f6580034f76f74c6790ee8fbaed166b0',3947432),
 'brain':('1e8d62f8579c195a85cf81790cd74b7d1d158e182f418767668089e209f0c478',5865004),
}
def valid(data,hash_,size):
 return len(data)==size and hashlib.sha256(data).hexdigest()==hash_ and data[:4]==b'glTF' and struct.unpack_from('<II',data,4)==(2,size)
def write(p,data):
 temp=p.with_suffix(p.suffix+'.tmp');temp.write_bytes(data);temp.replace(p)
installed=[]
for name,(sha,size) in models.items():
 p=out/(name+'.glb')
 try:
  if p.exists() and valid(p.read_bytes(),sha,size):installed.append(name);print('Verified existing',name);continue
  url=f'https://raw.githubusercontent.com/organui/{name}-3d/main/public/models/{name}.glb'
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Achara-Lab-Asset-Installer/1.0'}),timeout=60) as response:data=response.read(size+1)
  if not valid(data,sha,size):raise ValueError('Size/hash/GLB mismatch; refusing changed asset')
  write(p,data);installed.append(name);print('Verified and installed',name,flush=True)
 except Exception as e:print('Skipped',name,':',e,flush=True)
if not installed:sys.exit('No verified assets available. Built-in lessons remain unchanged.')
try:
 with tempfile.TemporaryDirectory() as d:
  subprocess.run(['npm','pack','@google/model-viewer@4.1.0','--ignore-scripts','--pack-destination',d],check=True)
  archives=list(pathlib.Path(d).glob('*.tgz'))
  if len(archives)!=1:raise RuntimeError(f'Expected one viewer archive, found {len(archives)}')
  filename=archives[0]
  with tarfile.open(filename,'r:gz') as tar:
   js=tar.extractfile('package/dist/model-viewer.min.js').read()
   if len(js)<100000:raise ValueError('Unexpected viewer bundle')
   license_names=[m.name for m in tar.getmembers() if m.isfile() and m.name.startswith('package/') and m.name.split('/')[-1].upper() in ('LICENSE','LICENSE.TXT','NOTICE','NOTICE.TXT') and m.name.count('/')==1]
   if not license_names:raise ValueError('Viewer license missing')
   for n in license_names:write(out/('viewer-'+n.split('/')[-1]+'.txt'),tar.extractfile(n).read())
   write(out/'model-viewer.min.js',js)
except Exception as e:sys.exit('Viewer setup failed; built-in lessons remain available: '+str(e))
write(out/'installed.json',json.dumps({'models':installed,'viewer':'4.1.0'},indent=2).encode())
print('Detailed anatomy enabled:',', '.join(installed))

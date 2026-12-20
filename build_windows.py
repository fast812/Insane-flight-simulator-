from pathlib import Path
import importlib.metadata
import sys
import panda3d
import PyInstaller.__main__

panda = Path(panda3d.__file__).parent
args = ['--noconfirm','--onefile','--windowed','--noupx','--name=Skybound-v0.3.2-win64',
        '--add-data=sounds:sounds',f'--add-data={panda}/etc:panda3d/etc',
        f'--add-data={sys.base_prefix}/LICENSE.txt:licenses/python']
for entry in importlib.metadata.files('panda3d'):
    if entry.name=='LICENSE.txt':
        args.append(f'--add-data={entry.locate()}:licenses/panda3d')
for dll in ('libpandagl.dll','libp3openal_audio.dll'):
    args.append(f'--add-binary={panda/dll}:panda3d')
PyInstaller.__main__.run(args+['main.py'])

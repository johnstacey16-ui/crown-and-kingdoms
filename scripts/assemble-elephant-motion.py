"""Assemble the original supersampled Blender renders as native 4x4 sources.
Run with Python/Pillow: python scripts/assemble-elephant-motion.py /tmp/elephant-poses
"""
from pathlib import Path
import sys
from PIL import Image

directory=Path(sys.argv[1])
for kind in ['rorElephant','sannahya']:
    sheet=Image.new('RGBA',(1536,1024))
    for i in range(16):
        pose=Image.open(directory/f'{kind}-{i:02}.png').convert('RGBA')
        if pose.size != (768,512):
            raise ValueError(f'{kind}/{i}: expected source 2x render, found {pose.size}')
        pose=pose.resize((384,256),Image.Resampling.LANCZOS)
        x1,y1,x2,y2=pose.getchannel('A').getbbox()
        if min(x1,y1,384-x2,256-y2)<4:
            raise ValueError(f'Clipped pose {kind}/{i}: {(x1,y1,x2,y2)}')
        sheet.paste(pose,((i%4)*384,(i//4)*256))
    sheet.save(directory/f'{kind}-source.png')

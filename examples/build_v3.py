"""Build only the fictional, self-contained dashboard. Never read workspace projects."""
import sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
import board
if __name__=='__main__':
    data=board.read(root/'examples/studio-demo.json',{})
    if data.get('demo') is not True or data['projects'][0]['id']!='menu':raise ValueError('Demo data only')
    data['projects'][0]['studio']=board.read(root/'examples/production-demo.json',{})
    more=board.read(root/'examples/hub-demo.json',{})
    data['hub'],data['projects'][0]['hub']=more['hub'],more['project']
    board.write(root/'examples/Studio-V3.html',board.html(data))

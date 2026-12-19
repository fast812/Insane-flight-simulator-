from main import Game,pg
from time import perf_counter
g=Game()
print(g.win.getGsg().getDriverRenderer())
for _ in range(15): g.taskMgr.step()
g.action('k')
g.action('g')
print('audio channels',len(g.engine.voices))
start=perf_counter()
for _ in range(80): g.taskMgr.step()
print('FPS',80/(perf_counter()-start))
g.win.saveScreenshot('preview.png')
g.action('c')
g.action('f')
g.action('h')
for _ in range(8): g.taskMgr.step()
assert g.flaps.getP()>0 and g.angle!=0
if g.engine.voices:
    assert g.p.gear>0 and g.engine.playing()
    g.action('m')
    g.taskMgr.step()
    assert not g.engine.playing()
g.destroy()
pg.image.save(pg.transform.scale(pg.image.load('preview.png'),(640,400)),'small.png')

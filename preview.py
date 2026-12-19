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
for _ in range(8): g.taskMgr.step()
assert g.flaps.getP()>0 and g.angle!=0
if g.engine.voices:
    assert any(ch.get_busy() and ch.get_volume()>0 for ch in g.engine.voices)
    g.action('m')
    g.taskMgr.step()
    assert not any(ch.get_volume() for ch in g.engine.voices)
g.destroy()
pg.image.save(pg.transform.scale(pg.image.load('preview.png'),(640,400)),'small.png')

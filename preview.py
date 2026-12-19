from main import Game,pg
from time import perf_counter
g=Game()
print(g.win.getGsg().getDriverRenderer())
for _ in range(15): g.taskMgr.step()
start=perf_counter()
for _ in range(80): g.taskMgr.step()
print('FPS',80/(perf_counter()-start))
g.win.saveScreenshot('preview.png')
g.destroy()
pg.image.save(pg.transform.scale(pg.image.load('preview.png'),(640,400)),'small.png')

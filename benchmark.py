from main import Game
from time import perf_counter
import statistics

game=Game()
game.action('k')
for mode,keys in [('Free',''),('Expert','g'),('Crazy cockpit','xc'),('Endless','e')]:
    for key in keys:game.action(key)
    frames=[]
    costs=[]
    original=game.hud
    def timed():
        t=perf_counter()
        original()
        costs.append((perf_counter()-t)*1000)
    game.hud=timed
    for i in range(115):
        t=perf_counter()
        game.taskMgr.step()
        if i>=15:frames.append((perf_counter()-t)*1000)
    game.hud=original
    print(mode,'fps %.1f p95 %.1fms worst %.1fms HUD %.1fms >=30 %d%%'%(1000/statistics.mean(frames),sorted(frames)[94],max(frames),statistics.mean(costs),sum(f<=1000/30 for f in frames)),flush=True)
game.destroy()

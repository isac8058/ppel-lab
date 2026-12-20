"""Run the local game at a fixed step for contact and animation measurements."""
import os,sys,json,subprocess,time,urllib.request
from pathlib import Path
os.environ.setdefault('PPEL_TEST_PORT','8919')
from playtest import Game,port,url,sync_playwright,ROOT
from r8 import start

def measure(browser,mode):
    g=start(Game,browser)
    p=g.p
    result=p.evaluate("""async mode=>{
      const test=await import('./test/r9.js')
      return test.run(__game.inspect(),mode)
    }""",mode)
    path=Path('test/r9_'+mode+'.json')
    if mode=='before' and path.exists():raise ValueError('Baseline already exists')
    path.write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
    print({k:v for k,v in result.items() if k not in ('paths','route','trapped','knock','variants')})
    print('route checkpoints',[(s['t'],s['p'],s['h']) for s in result['route'][::120]])
    g.finish()

def main(mode):
    server=subprocess.Popen([sys.executable,'test/serve.py',str(port)],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                if urllib.request.urlopen(url,timeout=1).status==200:break
            except OSError:time.sleep(.1)
        assert server.poll() is None
        with sync_playwright() as api:
            browser=api.chromium.launch(args=['--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11','--enable-webgl'])
            if callable(mode):mode(browser)
            elif mode=='shots':
                from r9shots import capture
                capture(browser)
            elif mode=='load':
                from r9load import load
                load(browser)
            else:measure(browser,mode)
            browser.close()
    finally:
        server.terminate()
        server.wait(timeout=5)
if __name__=='__main__':main(sys.argv[1] if len(sys.argv)>1 else 'after')

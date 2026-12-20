"""Run the existing body tests without overwriting their reference logs."""
from pathlib import Path
from r9 import ROOT,main
from r9b import keyboard,baseline
import os,subprocess,sys,shutil
work=ROOT/'test/r10b_check'
(work/'test').mkdir(parents=True,exist_ok=True)
def body(browser):
    os.chdir(work)
    try:
        keyboard(browser)
        baseline(browser)
    finally:
        os.chdir(ROOT)
if __name__=='__main__':
    for case in ['r9b.mjs','r9b.mjs stress','r9bactors.mjs','wall.mjs']:
        name,*args=case.split()
        subprocess.run(['node','--no-warnings',str(ROOT/'test'/name),*args],cwd=work,check=True)
    main(body)
    shutil.copyfile('test/r9_original.json',work/'test/r9_original.json')
    subprocess.run([sys.executable,'-B',str(ROOT/'test/r9verify.py'),'--r9b'],cwd=work,check=True)

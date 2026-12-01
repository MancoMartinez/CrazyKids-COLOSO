import sys
from playwright.sync_api import sync_playwright
src,out=sys.argv[1],sys.argv[2]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']);p=b.new_page();p.goto('file://'+src);p.evaluate('document.fonts.ready')
    bad=p.locator('.page').evaluate_all("ps=>ps.flatMap((pg,i)=>{const n=pg.querySelector('.notice'),c=pg.querySelector('.cols');if(!n||!c)return [];const bottom=Math.max(...[...c.children].map(e=>e.getBoundingClientRect().bottom));return bottom>n.getBoundingClientRect().top-6?[i+1]:[]})")
    print('paginas con solape:',bad);p.pdf(path=out,print_background=True,prefer_css_page_size=True);b.close()

import {chromium} from '@playwright/test';
import {resolve} from 'node:path';
import {copyFile} from 'node:fs/promises';
const b=await chromium.launch({channel:'chrome'});
for(const [input,out] of [['Manual-usuario','Crazy-Kids-Manual-de-usuario'],['Guia-presentador','Guia-presentacion-Crazy-Kids']]){
 const p=await b.newPage();
 await p.goto('file://'+resolve('output/entrega/'+input+'.html'));
 await p.evaluate(()=>document.fonts.ready);
 const overflow=await p.locator('.page').evaluateAll(pages=>pages.flatMap((page,i)=>{
  const notice=page.querySelector('.notice'),body=page.querySelector('.cols,.index');
  return notice&&body&&body.getBoundingClientRect().bottom>notice.getBoundingClientRect().top-8?[i+1]:[];
 }));
 if(overflow.length)throw new Error(input+' content overlaps footer: '+overflow.join(','));
 await p.pdf({path:'output/pdf/'+out+'.pdf',printBackground:true,preferCSSPageSize:true});
 await copyFile('output/pdf/'+out+'.pdf','output/entrega/'+out+'.pdf');await p.close();
}
await b.close();console.log('Both PDF masters exported without content overlap.');

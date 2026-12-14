import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
test('release fonts are self-contained WOFF2 with original families weights and licenses',()=>{
 const css=readFileSync('src/fonts.css','utf8');
 for(const family of ['DM Sans','IBM Plex Mono','Instrument Serif'])assert(css.includes(`font-family: '${family}'`));
 for(const weight of ['100 1000','400','500'])assert(css.includes(`font-weight: ${weight};`));
 assert(css.includes('font-style: italic;'));
 const fonts=[...css.matchAll(/url\(data:font\/woff2;base64,([^)]+)\)/g)];assert(fonts.length>=5);
 for(const [,data] of fonts)assert.equal(Buffer.from(data,'base64').subarray(0,4).toString(),'wOF2');
 const scan=dir=>{for(const e of readdirSync(dir,{withFileTypes:true})){const p=`${dir}/${e.name}`;if(e.isDirectory())scan(p);else if(/\.(css|js|html)$/.test(p))assert.doesNotMatch(readFileSync(p,'utf8'),/https?:\/\/fonts\.(googleapis|gstatic)\.com/,p);}};
 scan('src');assert.doesNotMatch(readFileSync('index.html','utf8'),/fonts\.(googleapis|gstatic)\.com/);
 assert.match(readFileSync('src/FONT-LICENSES.txt','utf8'),/SIL OPEN FONT LICENSE/);
 assert.doesNotMatch(readFileSync('src/styles.css','utf8'),/@import/);
 assert(readFileSync('index.html','utf8').includes('href="./src/fonts.css"')); 
});

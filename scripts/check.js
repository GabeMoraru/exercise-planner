// Static check of the app as the artifact ships it. Run: npm run check
// index.html loads js/*.js as classic scripts that share one global scope, so they are joined in
// page order and syntax-checked as one script (this also catches a name declared twice).
// Mirrors the inline check in .github/workflows/auto-merge.yml, which must not run PR code.
const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const html=read('index.html'),problems=[];
const loaded=[...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m=>m[1]);
for(const f of loaded)if(!fs.existsSync(path.join(root,f)))problems.push(`index.html loads ${f}, which is missing`);
// a js/ or css/ file index.html never loads would silently not ship
for(const dir of ['js','css'])for(const f of fs.readdirSync(path.join(root,dir)))
 if(!loaded.includes(`${dir}/${f}`))problems.push(`${dir}/${f} is not loaded by index.html`);
if(loaded.filter(f=>f.startsWith('js/')).at(-1)!=='js/main.js')problems.push('js/main.js must be the last script');
if(!problems.length){
 const scripts=[...html.matchAll(/<script(?:\s+src="([^"]+)")?[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]?read(m[1]):m[2]);
 const joined=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'forma-')),'app.js');
 fs.writeFileSync(joined,scripts.join('\n;\n'));
 try{execFileSync(process.execPath,['--check',joined],{stdio:'pipe'})}
 catch(e){problems.push(String(e.stderr))}
}
if(problems.length){console.error(problems.join('\n'));process.exit(1)}
console.log(`ok   ${loaded.length} files, joined scripts parse`);

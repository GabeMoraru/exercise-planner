// Opens the app (index.html + its js/ files, which share one global scope) and exposes internals as window.T.
const path=require('path'),{pathToFileURL}=require('url');
const URL=pathToFileURL(path.join(__dirname,'..','..','index.html')).href;
module.exports=async(p,expose,wait=300)=>{await p.goto(URL);await p.evaluate('window.T={'+expose+'}');await p.waitForTimeout(wait)};

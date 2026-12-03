// 사용법: cd build && npm install && npm run build  →  ../index.html 생성
const path=require('path'), P=f=>path.join(__dirname,f);
const fs=require('fs'),babel=require('@babel/core');
const logo=fs.readFileSync(P('../src/assets/logo.png')).toString('base64');
const css=fs.readFileSync(P('../src/base.css'),'utf8')+fs.readFileSync(P('../src/extra.css'),'utf8');
let appSrc=fs.readFileSync(P('../src/app.jsx'),'utf8'); const mark='/* ================================================================ UI */'; if(!appSrc.includes(mark)) throw new Error('UI marker missing'); appSrc=appSrc.replace(mark, fs.readFileSync(P('../src/poster.jsx'),'utf8')+'\n'+mark);
const js=babel.transformSync(appSrc,{presets:[['@babel/preset-react',{runtime:'classic'}]]}).code.replace('__LOGO__',logo).replace('__LOGOW__',fs.readFileSync(P('../src/assets/logo_white.png')).toString('base64')).replace('__LOGOM__',fs.readFileSync(P('../src/assets/logo_mark.png')).toString('base64'));
const qrlib=fs.readFileSync(P('node_modules/qrcode-generator/qrcode.js'),'utf8');
const react=fs.readFileSync(P('node_modules/react/umd/react.production.min.js'),'utf8'), rdom=fs.readFileSync(P('node_modules/react-dom/umd/react-dom.production.min.js'),'utf8');
const html=`<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>바른세상병원 AX 스튜디오 베타 버전_v0.1 - 모션그래픽 & 사운드 자동 제작 프로그램</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<style>${css}</style></head><body><div id="root"></div>
<script>${qrlib}
if(window.qrcode&&qrcode.stringToBytesFuncs)qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];</script>
<script>${react}</script>
<script>${rdom}</script>
<script>
${js}
</script></body></html>`;
fs.writeFileSync(P('../index.html'),html); console.log('ok',html.length);

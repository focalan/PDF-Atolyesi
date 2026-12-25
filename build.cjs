const fs=require('fs'),read=p=>fs.readFileSync(p).toString('base64')
const fonts=Object.fromEntries(['Sans','Serif','Mono'].flatMap(f=>['Regular','Bold','Italic','BoldItalic'].map(k=>[f+k,read('fonts/Liberation'+f+'-'+k+'.ttf')])))
const js=require('esbuild').buildSync({entryPoints:['app.js'],bundle:true,format:'esm',external:['module','node:fs'],write:false}).outputFiles[0].text
const ocr='<script>'+fs.readFileSync('node_modules/tesseract.js/dist/tesseract.min.js','utf8')+'\n</script>'
const assets='const ocrAssets='+JSON.stringify(['tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract.js/dist/worker.min.js','@tesseract.js-data/tur/4.0.0_best_int/tur.traineddata.gz'].map(f=>read('node_modules/'+f)))+';'
const pre='const decode=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));globalThis.$libmupdf_wasm_Module={wasmBinary:decode("'+read('node_modules/mupdf/dist/mupdf-wasm.wasm')+'")};const fonts='+JSON.stringify(fonts)+';'
fs.writeFileSync('index.html',fs.readFileSync('layout.html','utf8')+ocr+'<script type="module">'+assets+pre+js.replace(/<\/script/gi,'<\\/script')+'</script>')

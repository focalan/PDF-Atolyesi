import bwipjs from 'bwip-js/browser'
import {zipSync} from 'fflate'
import * as m from 'mupdf'
const $=id=>document.getElementById(id)
let zoomFactor,timer,inputBox,active=0,frames=[],bar,motion
let bounds,drag,data,page=0,total,scale=1,lines,sel,back=[],forward=[],filename,limit
const variants={}
for(const [k,v] of Object.entries(fonts))variants[k]=new m.Font('Liberation'+k,decode(v))
function read(p,split=$('mode').value==='word'){
 const out=[],st=p.toStructuredText('preserve-whitespace')
 let l
 function finish(){
 if(!l.origin)return
 const xs=[],ys=[]
 for(const q of l.chars)for(let i=0;i<8;i+=2){xs.push(q[i]);ys.push(q[i+1])}
 l.box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]
 out.push(l);l={ok:l.ok,d:l.d,text:'',chars:[]}
 }
 st.walk({
 beginLine(box,w,d){l={box,d,ok:!w,text:'',chars:[]}},
 onChar(c,o,f,s,q,rgb){
 if(split&&!c.trim()){finish();return}
 if(!l.origin&&c.trim())Object.assign(l,{origin:o,name:f.getName(),family:f.isMono()?'Mono':f.isSerif()?'Serif':'Sans',size:s,bold:f.isBold(),italic:f.isItalic(),rgb})
 l.text+=c
 if(c.trim())l.chars.push(q)
 },
 endLine(){finish()}
 })
 st.destroy()
 return out
}
function render(bytes=data,n=page){
 const doc=new m.PDFDocument(bytes)
 try{
 if(doc.needsPassword())throw Error('Önce PDF’nin parolasız bir kopyasını açın.')
 const p=doc.loadPage(n),[x,y,r,b]=p.getBounds(),w=r-x,h=b-y
 const z=Math.min(2.5,Math.sqrt(10000000/(w*h)),8000/Math.max(w,h))
 zoomFactor=z
 const pix=p.toPixmap(m.Matrix.scale(z,z),m.ColorSpace.DeviceRGB,true)
 const cv=document.createElement('canvas')
 cv.width=pix.getWidth();cv.height=pix.getHeight();cv.style.background='white'
 cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pix.getPixels()),cv.width,cv.height),0,0)
 pix.destroy()
 tokens=[];picked=[];startWord=null;$('tools').hidden=$('mode').value!=='ocr';$('rescan').hidden=true;generation++;$('progress').textContent='';drag=null
 images=[]
 if($('mode').value==='ocr'){
 const st=p.toStructuredText('preserve-images')
 st.walk({onImageBlock(rect){if(rect[2]-rect[0]>10&&rect[3]-rect[1]>8)images.push(rect)}})
 st.destroy()
 }
 const all=read(p);bounds=[x,y,r,b]
 total=doc.countPages();data=bytes;page=n;lines=all
 $('mailMerge').disabled=$('office').disabled=$('mark').disabled=$('compress').disabled=$('printBtn').disabled=$('splitBtn').disabled=false;$('home').hidden=true;$('work').hidden=false
 $('sheet').replaceChildren(cv)
 $('sheet').style.width=Math.min(890,$('desk').clientWidth-48)*scale+'px'
 if($('mode').value==='ocr')for(const box of images)place('div','scan',box)
 for(const a of lines.filter(a=>a.ok&&$('mode').value!=='ocr')){
 const el=document.createElement('button'),[u,v,g,t]=a.box
 el.className=$('mode').value==='word'?'hit word':'hit';el.title=a.text;el.setAttribute('aria-label',a.text)
 Object.assign(el.style,{left:100*(u-x)/w+'%',top:100*(v-y)/h+'%',width:100*(g-u)/w+'%',height:100*(t-v)/h+'%'})
 const [dx,dy]=a.d
 const [ox,oy]=a.origin
 const end=a.chars.at(-1)
 const length=Math.abs((end[2]-ox)*dx+(end[3]-oy)*dy)
 if(Math.abs(dx*dy)>.001){
 const first=a.chars[0]
 el.style.clipPath='polygon('+[[first,0],[end,2],[end,6],[first,4]].map(([q,i])=>100*(q[i]-u)/(g-u)+'% '+100*(q[i+1]-v)/(t-v)+'%').join(',')+')'
 }
 el.onclick=()=>{
 reset();sel=a;el.classList.add('chosen')
 limit=$('mode').value==='word'||dx<.9999?length:Math.min(r,...lines.filter(j=>j!==a&&j.box[0]>=g-0.1&&j.box[1]<a.origin[1]&&j.box[3]>a.origin[1]-a.size*.6).map(j=>j.box[0]))-a.origin[0]-1
 $('cover').hidden=true;$('remove').hidden=false;$('remove').textContent=$('mode').value==='word'?'Etiketi sil':'Satırı sil'
 $('edit').hidden=false;$('hint').hidden=true
 $('before').textContent=a.text;$('txt').value=a.text.trim()
 $('size').value=+a.size.toFixed(2);$('bold').checked=a.bold;$('italic').checked=a.italic
 $('color').value='#'+a.rgb.map(c=>Math.round(255*c).toString(16).padStart(2,'0')).join('')
 startEdit()
 }
 $('sheet').append(el)
 }
 $('count').textContent=(page+1)+' / '+total;$('zoom').textContent=Math.round(scale*100)+'%'
 $('prev').disabled=!page;$('next').disabled=page+1===total;$('download').disabled=false
 reset();buttons();refreshPages();loadFonts(p)
 }finally{doc.destroy()}
}
function reset(){
 clearLive()
 sel=null;picked=[];document.querySelectorAll('.chosen').forEach(el=>el.classList.remove('chosen'));$('txt').rows=2
 $('edit').hidden=true;$('hint').hidden=false
 $('area')?.remove()
 const mode=$('mode').value
 $('sheet').classList.toggle('insert',mode==='insert')
 $('sheet').classList.toggle('drawing',mode==='area'||mode==='ocr')
 if(mode==='ocr'&&tokens.length){
 $('hint').textContent='Çift tıkla ve satırı seç. Ctrl ile kelime ekle veya çıkar. Sürükleyerek bir grup seç. Esc seçimi kaldırır.'
 return
 }
 $('hint').textContent=mode==='insert'?'Metnin başlayacağı yere tıkla veya bir kutu çiz.':mode==='ocr'?'Kesik çizgili görsele tıkla veya okumak istediğin alanı çiz. Yeşil kutulardan birini seçip metni kontrol et. OCR yalnızca cihazında çalışır.':mode==='area'?'Eski etiketin çevresine sürükleyerek bir kutu çiz. Kaplama kutu içindeki çizgileri de örter. Alttaki içerik dosyada kalır.':!lines.some(a=>a.ok)?'Seçilebilir yazı bulunamadı. Görsel üzerine yaz seçeneğini deneyebilirsin.':mode==='word'?'Mavi kutuyla gösterilen bir sayıya veya kelimeye tıkla. İşaretlenmeyen yazılar için Görsel üzerine yaz seçeneğini dene.':'Yatay, dikey veya eğik bir satıra tıkla. Tek bir sayı için Grafik etiketi / kelime seç.'
}
$('mode').onchange=()=>render()
const sheet=$('sheet')
function point(e){
 const b=sheet.getBoundingClientRect()
 return [Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))]
}
sheet.onpointerdown=e=>{
 if(e.target.closest('.bar,.knob'))return
 if(!sheet.matches('.drawing,.insert')||e.button!==0)return
 startWord=e.target.token
 if(!tokens.length)reset()
 drag=point(e);(startWord?e.target:sheet).setPointerCapture(e.pointerId)
 const rect=document.createElement('div');rect.id='area';sheet.append(rect)
}
sheet.onpointercancel=()=>{drag=null;reset()}
sheet.onpointermove=e=>{
 if(!drag)return
 const [x,y]=point(e),[a,b]=drag
 Object.assign($('area').style,{left:100*Math.min(x,a)+'%',top:100*Math.min(y,b)+'%',width:100*Math.abs(x-a)+'%',height:100*Math.abs(y-b)+'%'})
}
sheet.onpointerup=e=>{
 if(!drag)return
 sheet.onpointermove(e)
 const [x,y]=point(e),[a,b]=drag,[u,v,r,t]=bounds
 drag=null
 const box=[u+Math.min(x,a)*(r-u),v+Math.min(y,b)*(t-v),u+Math.max(x,a)*(r-u),v+Math.max(y,b)*(t-v)]
 if($('mode').value==='ocr'){
 $('area')?.remove()
 if(tokens.length){
 const additive=e.ctrlKey||e.metaKey
 if(Math.max(box[2]-box[0],box[3]-box[1])<2){
 if(startWord)clickWord(startWord,additive)
 else reset()
 }else{
 const inside=tokens.filter(w=>w.rect[0]<box[2]&&w.rect[2]>box[0]&&w.rect[1]<box[3]&&w.rect[3]>box[1]&&visible(w))
 choose(additive?[...new Set([...picked,...inside])]:inside)
 }
 return
 }
 const target=Math.min(box[2]-box[0],box[3]-box[1])<2?images.find(([l,t,r,b])=>box[0]>=l&&box[0]<=r&&box[1]>=t&&box[1]<=b):box
 if(target)scan(target)
 else $('progress').textContent='Okumak istediğin alanın çevresine bir kutu çiz.'
 return
 }
 if($('mode').value==='insert'){
 if(box[2]-box[0]<5||box[3]-box[1]<5){
 box[0]=Math.min(r-40,box[0]);box[1]=Math.min(t-22,box[1]);box[2]=Math.min(r,box[0]+185);box[3]=Math.min(t,box[1]+22)
 }
 manual(box);sel.fresh=true;$('cover').hidden=true;$('direction').value='0';$('size').value=14;$('before').textContent='Yeni metin · Şeffaf zemin';startEdit();$('color').value='#182440';return
 }
 if(Math.min(box[2]-box[0],box[3]-box[1])<3){reset();return}
 manual(box);startEdit()
}
function manual(box){
 sel={box,manual:true,size:1};$('direction').value=box[3]-box[1]>box[2]-box[0]?'-90':'0'
 $('size').value=Math.max(1,Math.floor(Math.min(box[3]-box[1],box[2]-box[0])*.78))
 $('before').textContent='Kaplama alttaki içeriği silmez. Gizli bilgi kapatmak için kullanma.'
 $('cover').hidden=$('edit').hidden=false;$('hint').hidden=$('remove').hidden=true
 $('txt').value='';$('warn').textContent='';$('txt').focus({preventScroll:true})
}
function plan(){
 const values=$('txt').value.trim().normalize('NFC').split(/\r?\n/)
 const parts=sel.parts||[sel]
 if(values.length!==parts.length||values.some(s=>!s.trim()))throw Error(parts.length+' dolu satır gir. Her satır kendi alanına yazılır.')
 const runs=parts.map((part,i)=>makeRun(part,values[i].trim()))
 return {runs,f:runs[0].f,size:Math.min(...runs.map(r=>r.size)),str:values.join(' ')}
}
function makeRun(sel,str){
 const f=extra.get($('family').value)||variants[$('family').value+(($('bold').checked?'Bold':'')+($('italic').checked?'Italic':'')||'Regular')]
 const original=sel
 if(sel.target)sel={...sel,box:sel.target}
 let maxWidth=limit

 if(!str)throw Error('Yeni metni gir.')
 const codes=Array.from(str,c=>f.encodeCharacter(c.codePointAt(0)))
 if(codes.includes(0))throw Error('Yazı tipinde bulunmayan bir karakter var.')
 const width=codes.reduce((s,c)=>s+f.advanceGlyph(c),0)
 if(sel.manual){
 const [u,v,g,t]=sel.box,angle=+$('direction').value
 maxWidth=(angle?t-v:g-u)-1
 const sz=Math.min(+$('size').value,maxWidth/width,(angle?g-u:t-v)*.8)
 sel.d=angle?[0,Math.sign(angle)]:[1,0]
 sel.origin=angle<0?[(u+g)/2+sz*.33,t-.5]:angle>0?[(u+g)/2-sz*.33,v+.5]:[u+.5,(v+t)/2+sz*.33]
 maxWidth=sz*width
 }else if(original.target){
 const [l,t,r,b]=sel.box,[x,y,X,Y]=original.box
 const [dx,dy]=sel.d
 const sx=(r-l)/(X-x),sy=(b-t)/(Y-y)

 maxWidth=original.resized?Math.abs(dx)*(r-l)+Math.abs(dy)*(b-t):dx>.9999?Math.min(limit,bounds[2]-l):limit
 sel.origin=[l+(original.origin[0]-x)*sx,t+(original.origin[1]-y)*sy]
 if(original.resized)maxWidth=Math.min(maxWidth,width*original.size*Math.hypot(dy*sx,dx*sy))
 }
 const size=Math.min(+$('size').value,maxWidth/width)
 if(size<1||size<sel.size*.30)throw Error('Metin bu alana sığmıyor. Lütfen kısalt.')
 const align=+$('align').value
 if(align){
 const [x,y,X,Y]=sel.box,[dx,dy]=sel.d
 const available=Math.abs(dx)*(X-x)+Math.abs(dy)*(Y-y)
 const shift=align*Math.max(0,available-size*width-(sel.manual?1:0))
 sel={...sel,origin:[sel.origin[0]+shift*dx,sel.origin[1]+shift*dy]}
 }
 const rgb=$('color').value.slice(1).match(/../g).map(n=>(parseInt(n,16)/255).toFixed(5))
 return {part:{...sel,coverBox:original.box},f,str,size,rgb,hex:codes.map(c=>c.toString(16).padStart(4,'0')).join('')}
}
function preview(){
 if(!sel)return
 clearTimeout(timer)
 if(!sel.logo&&inputBox&&document.activeElement!==inputBox)inputBox.value=$('txt').value.split('\n')[active]||''
 if($('family').value)fontNote();fontStyle()
 
 if(sel.logo){timer=setTimeout(()=>change(false,true),120);return}
 try{const a=plan();$('warn').textContent=a.size+.005<+$('size').value?'Sığdırılmış boyut '+a.size.toFixed(1)+' pt':''
 timer=setTimeout(()=>change(false,true),140)}
 catch(e){$('live')?.remove();$('warn').textContent=e.message}
}
function copy(doc,obj){
 const d=doc.newDictionary()
 if(obj.isDictionary())obj.forEach((v,k)=>d.put(k,v))
 return d
}
function change(del,live=false){
 clearTimeout(timer);if(!sel)return
 const doc=new m.PDFDocument(data)
 try{
 const a=del||sel.logo?null:plan(),p=doc.loadPage(page)
 if(sel.logo)putLogo(doc,p,sel);else writeChange(doc,p,sel,a)
 const buf=doc.saveToBuffer(sel.manual?'compress':'garbage=1,compress'),out=buf.asUint8Array().slice();buf.destroy()
 const check=new m.PDFDocument(out)
 const output=check.loadPage(page),actual=read(output)
 if(live){
 const pix=output.toPixmap(m.Matrix.scale(zoomFactor,zoomFactor),m.ColorSpace.DeviceRGB,true)
 const cv=document.createElement('canvas');cv.id='live';cv.width=pix.getWidth();cv.height=pix.getHeight()
 cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pix.getPixels()),cv.width,cv.height),0,0)
 pix.destroy();$('live')?.remove();sheet.querySelector('canvas').after(cv)
 }
 check.destroy()
 const key=s=>Array.from(s.replace(/\s/g,'')).sort().join('')
 if(key(actual.map(l=>l.text).join(''))!==key(lines.filter(l=>l!==sel).map(l=>l.text).join('')+(a?.str||'')))throw Error('Seçim güvenle ayrılamadı. Komşu metinleri korumak için işlem durduruldu.')
 if(live)return
 commit(out,page)
 }catch(e){$('live')?.remove();console.error(e);$('warn').textContent=e.message||'Düzenleme yapılamadı.'}finally{doc.destroy()}
}
function buttons(){$('undo').disabled=!back.length;$('redo').disabled=!forward.length}
function historyMove(from,to){
 if(!from.length)return
 const a=from.at(-1),b={data,page}
 render(a.data,a.page);from.pop();to.push(b);buttons()
}
async function imagePDF(file){
 const img=await createImageBitmap(file)
 const cv=document.createElement('canvas')
 cv.width=img.width;cv.height=img.height
 const ctx=cv.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,img.width,img.height);ctx.drawImage(img,0,0);img.close()
 const png=await new Promise(resolve=>cv.toBlob(resolve,'image/png'))
 const picture=new m.Image(new Uint8Array(await png.arrayBuffer()))
 const doc=new m.PDFDocument()
 try{
 const w=cv.width*.75,h=cv.height*.75
 const res=doc.newDictionary(),xo=doc.newDictionary()
 xo.put('Chart',doc.addImage(picture));res.put('XObject',xo)
 doc.insertPage(-1,doc.addPage([0,0,w,h],0,res,'q '+w+' 0 0 '+h+' 0 0 cm /Chart Do Q'))
 const buf=doc.saveToBuffer('compress'),bytes=buf.asUint8Array().slice();buf.destroy()
 return bytes
 }finally{doc.destroy();picture.destroy()}
}
async function openPDF(file,task=""){
 if(openingFile)return
 if(!file||data&&!confirm('Açık belgenin yerine yeni dosya açılsın mı? İndirilmeyen değişiklikler kaybolur.'))return
 try{
 openingFile=true
 const image=/\.(webp|png|jpe?g)$/i.test(file.name)
 const bytes=image?await imagePDF(file):new Uint8Array(await file.arrayBuffer())
 scale=1;$('mode').value=image?'ocr':'line';render(bytes,0)
 if(lastTemplate&&lastTemplate!==data){
 lastTemplate=null;book=null;slots=[];records=[];columns=[];chosen=null;resetSource()
 $('mailTab').replaceChildren();$('mailColumns').replaceChildren();$('mailPlaced').replaceChildren()
 }
 filename=file.name.replace(/\.(pdf|png|webp|jpe?g)$/i,'');$('name').textContent=file.name;back=[];forward=[];buttons();$('desk').scrollTop=0;window.scrollTo(0,0)
 if(task&&task!=='editText'&&!(image&&task==='scanBtn'))launchAction(task)}
 catch(e){console.error(e);alert('Dosya açılamadı. '+e.message)}
 finally{openingFile=false}
}
$('download').onclick=()=>{
 if(sel&&!confirm('Henüz uygulanmamış değişiklikler var. Önizlemeyi dahil etmeden indirmek istiyor musun?'))return
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type:'application/pdf'}))
 link.download=filename+'-duzenlendi.pdf';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('pick').disabled=$('openfile').disabled=false;$('pick').textContent='PDF veya görsel seç'
$('pick').onclick=$('openfile').onclick=()=>{requestedTask='';$('file').click()}
$('file').onchange=e=>{openPDF(e.target.files[0],requestedTask);requestedTask='';e.target.value=''}
document.ondragover=e=>e.preventDefault()
document.ondrop=e=>{
 e.preventDefault()
 const files=[...e.dataTransfer.files]
 if(!files.length)return
 if($('convertDlg').open)addConversionFiles(files)
 else if($('mergeDlg').open)addPDFs(files)
 else if(!document.querySelector('dialog[open]')){
 if(files.every(file=>/\.(png|jpe?g|webp)$/i.test(file.name))&&files.length>1){openConverter(true);addConversionFiles(files)}
 else if(files.length>1)openMerge(files)
 else openPDF(files[0])
 }
}
$('edit').oninput=preview;$('edit').onsubmit=e=>{e.preventDefault();change(false)}
$('remove').onclick=()=>change(true);$('cancel').onclick=reset
$('undo').onclick=()=>historyMove(back,forward);$('redo').onclick=()=>historyMove(forward,back)
for(const [id,d] of [['prev',-1],['next',1]])$(id).onclick=()=>{if(!leaveEdit())return;render(data,page+d);$('desk').scrollTop=0}
for(const [id,d] of [['minus',-.25],['plus',.25]])$(id).onclick=()=>{scale=Math.min(4,Math.max(.5,scale+d));$('sheet').style.width=Math.min(890,$('desk').clientWidth-48)*scale+'px';$('zoom').textContent=Math.round(scale*100)+'%';if(sel)positionTools()}
let tokens=[],picked=[],startWord,lastClick,rows=[],images=[],generation=0,worker,working=false
function place(tag,cls,box){
 const el=document.createElement(tag),[l,t,r,b]=box,[x,y,X,Y]=bounds
 el.className=cls
 Object.assign(el.style,{left:100*(l-x)/(X-x)+'%',top:100*(t-y)/(Y-y)+'%',width:100*(r-l)/(X-x)+'%',height:100*(b-t)/(Y-y)+'%'})
 sheet.append(el)
 return el
}
async function scan(box){
 if(working){$('progress').textContent='Önceki tarama sürüyor. Bitince tekrar dene.';return}
 working=true
 const id=++generation,[l,t,r,b]=box,[u,v,g,h]=bounds
 const status=s=>{if(id===generation)$('progress').textContent=s}
 sheet.querySelectorAll('.ocr').forEach(el=>el.remove())
 status('Türkçe metin tanıma hazırlanıyor…')
 try{
 const src=sheet.querySelector('canvas'),cv=document.createElement('canvas')
 const z=Math.min(12,2600/(r-l),2600/(b-t)),pad=18
 cv.width=Math.ceil((r-l)*z)+2*pad;cv.height=Math.ceil((b-t)*z)+2*pad
 const ctx=cv.getContext('2d'),sx=src.width/(g-u),sy=src.height/(h-v)
 ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height)
 ctx.drawImage(src,(l-u)*sx,(t-v)*sy,(r-l)*sx,(b-t)*sy,pad,pad,(r-l)*z,(b-t)*z)
 const pixels=ctx.getImageData(0,0,cv.width,cv.height),d=pixels.data
 for(let i=0;i<d.length;i+=4){
 const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2])
 if(hi-lo>55&&hi>100)d[i]=d[i+1]=d[i+2]=255
 }
 ctx.putImageData(pixels,0,0)
 await ensureOCR()
 status('Alan okunuyor…')
 const result=await worker.recognize(cv,{tessedit_pageseg_mode:(b-t<22||r-l>9*(b-t))?'7':'11'},{blocks:true})
 if(id!==generation)return
 const words=(result.data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words)))
 tokens=[]
 for(const w of words){
 const text=w.text.trim(),{x0,y0,x1,y1}=w.bbox
 if(!text||y1-y0<4||x1-x0<2)continue
 const px=Math.min(3,(y1-y0)*.12),py=(y1-y0)*.26
 const rect=[Math.max(u,l+(x0-pad-px)/z),Math.max(v,t+(y0-pad-py)/z),Math.min(g,l+(x1-pad+px)/z),Math.min(h,t+(y1-pad+py)/z)]
 tokens.push({rect,text,confidence:w.confidence,size:(y1-y0)*1.3/z})
 }
 if(tokens.length){groupWords();drawGroups()}
 else status('Metin bulunamadı. Daha küçük bir alan çiz veya Görsel üzerine yaz seçeneğini kullan.')
 }catch(e){console.error(e);status('OCR tamamlanamadı. Daha küçük bir alan seçip tekrar dene.')}
 finally{working=false}
}

const center=w=>(w.rect[1]+w.rect[3])/2
const span=words=>[0,1,2,3].map(i=>(i<2?Math.min:Math.max)(...words.map(w=>w.rect[i])))
function groupWords(){
 const bands=[]
 for(const w of tokens.sort((a,b)=>center(a)-center(b))){
 const band=bands.at(-1)
 if(band&&center(w)-center(band[0])<.54*Math.max(w.size,band[0].size))band.push(w)
 else bands.push([w])
 }
 rows=[]
 for(const band of bands){
 let row
 for(const w of band.sort((a,b)=>a.rect[0]-b.rect[0])){
 const prev=row?.at(-1)
 if(!prev||w.rect[0]-prev.rect[2]>1.45*Math.max(prev.size,w.size)){
 row=[];rows.push(row)
 }
 row.push(w);w.row=row
 }
 }
 for(const [i,row] of rows.entries()){
 const [l,t,r,b]=span(row),h=b-t
 const prev=rows.slice(0,i).reverse().find(other=>{
 const [x,y,z,q]=other.box
 return t>=q-.15*h&&t-q<.8*h&&Math.abs(x-l)<1.6*h&&Math.min(r,z)-Math.max(x,l)>.45*Math.min(z-x,r-l)&&Math.abs(q-y-h)<h*.45
 })
 row.box=[l,t,r,b];row.para=prev?.para||[];row.para.push(...row)
 }
}
function visible(w){return $('group').value!=='num'||/^[+−-]?%?\d+(?:[.,]\d+)*%?$/.test(w.text)}
function drawGroups(){
 reset();lastClick=null
 sheet.querySelectorAll('.ocr,.ocrGroup').forEach(el=>el.remove())
 $('rescan').hidden=false
 const mode=$('group').value,grouped=['row','para'].includes(mode)
 if(grouped)for(const row of rows){
 if(mode==='row'||row.para[0]===row[0])place('div','ocrGroup',mode==='row'?row.box:span(row.para))
 }
 for(const w of tokens.filter(visible)){
 const el=place('button',grouped?'ocr grouped':'ocr',w.rect)
 w.el=el;el.token=w;el.title=w.text;el.setAttribute('aria-label',w.text)
 el.ondblclick=e=>{e.preventDefault();choose(w.row)}
 el.onclick=e=>{if(e.detail===0&&!e.pointerType)clickWord(w,e.ctrlKey||e.metaKey)}
 }
 const n=tokens.filter(visible).length
 $('progress').textContent=n+' alan bulundu. '+(mode==='free'?'Kelimelere dokun veya sürükle.':mode==='num'?'Yalnızca bağımsız sayılar gösteriliyor.':'Mod değiştirirken yeniden tarama gerekmez.')
}
function clickWord(w,add){
 const mode=$('group').value,now=performance.now()
 const double=lastClick?.word===w&&now-lastClick.time<450&&!add
 lastClick=add||double?null:{word:w,time:now}
 if(double)return choose(w.row)
 if(add||mode==='free')return choose(picked.includes(w)?picked.filter(v=>v!==w):[...picked,w])
 choose(mode==='row'?w.row:mode==='para'?w.row.para:[w])
}
function choose(words){
 reset()
 if(!words.length)return
 picked=[...words]
 const set=new Set(picked),groups=[]
 for(const row of rows){
 let run
 for(const w of row){
 if(!set.has(w)){run=null;continue}
 if(!run){run=[];groups.push(run)}
 run.push(w);w.el?.classList.add('chosen')
 }
 }
 const parts=groups.map(g=>({box:span(g),manual:true,size:1}))
 manual(parts[0].box);sel.parts=parts
 const values=groups.map(g=>g.map(w=>w.text).join(' '))
 $('direction').value='0';$('txt').value=values.join('\n');$('txt').rows=Math.min(10,values.length+1)
 $('before').textContent=values.join('\n')+'\n'+(parts.length>1?parts.length+' alan seçildi. Her alan için bir satır kullan. ':'')+'En düşük OCR güven puanı '+Math.round(Math.min(...picked.map(w=>w.confidence)))+'/100. OCR sonucunu kontrol et. Kaplama eski görüntüyü silmez.'
 $('bold').checked=$('italic').checked=false;$('color').value='#171717';$('bg').value='#ffffff'
 $('size').value=Math.max(1,+picked.map(w=>w.size).sort((a,b)=>a-b)[Math.floor(picked.length/2)].toFixed(2))
 startEdit()
}
$('group').onchange=()=>{if(tokens.length)drawGroups()}
$('rescan').onclick=()=>render()
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&data&&!document.querySelector('dialog[open]')){drag=null;lastClick=null;reset();$('txt').blur()}
})

function clearLive(){
 clearTimeout(timer);$('live')?.remove();bar?.remove()
 for(const frame of frames)frame.remove()
 for(const part of sel?.parts||[sel])if(part){delete part.target;delete part.resized}
 frames=[];active=0;bar=inputBox=motion=null
}
function sample(box){
 const cv=sheet.querySelector('canvas'),[x,y,X,Y]=bounds
 const [l,t,r,b]=box.map((v,i)=>i%2?(v-y)*cv.height/(Y-y):(v-x)*cv.width/(X-x))
 const w=Math.max(1,Math.ceil(r)-Math.floor(l)),h=Math.max(1,Math.ceil(b)-Math.floor(t))
 const d=cv.getContext('2d').getImageData(Math.floor(l),Math.floor(t),w,h).data
 const groups=new Map(),step=Math.max(1,Math.ceil(w*h/50000))
 for(let i=0;i<w*h;i+=step){
 const a=d[4*i+3]/255
 const rgb=[0,1,2].map(c=>Math.round(d[4*i+c]*a+255*(1-a)))
 const id=rgb.map(c=>c>>4).join(',')
 const group=groups.get(id)||{rgb,count:0,edge:0}
 group.count++
 if(i%w<2||i%w>=w-2||i<2*w||i>=w*(h-2))group.edge++
 groups.set(id,group)
 }
 const colors=[...groups.values()]
 const bg=colors.sort((a,b)=>b.count+2*b.edge-a.count-2*a.edge)[0].rgb
 const distance=c=>Math.hypot(...c.rgb.map((v,i)=>v-bg[i]))
 const ink=colors.filter(c=>c.count>=Math.max(1,Math.min(8,w*h*.001))).sort((a,b)=>distance(b)-distance(a))[0]
 const hex=rgb=>'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('')
 $('bg').value=hex(bg)
 $('color').value=ink&&distance(ink)>55?hex(ink.rgb):bg.reduce((a,b)=>a+b)>380?'#161616':'#ffffff'
}
function fontNote(){
 if(!sel||sel.logo)return
 const label=sel.fresh?'Yeni metin':sel.manual?'Görselden tahmin':('Kaynak '+sel.name.replace(/^[A-Z]{6}\+/,''))
 $('fontInfo').textContent=label+' · '+$('family').selectedOptions[0].textContent
}
function startEdit(){
 $('align').value='0'
 const parts=sel.parts||[sel]
 $('family').value=sel.family||'Sans'
 if(sel.manual&&!sel.fresh&&!sel.logo){
 sample(parts[0].box)
 $('bold').checked=$('italic').checked=false
 if(picked.length){
 const scores=['Sans','Serif','Mono'].map(f=>{
 const font=variants[f+'Regular']
 const errors=picked.map(w=>{
 const expected=Array.from(w.text,c=>font.advanceGlyph(font.encodeCharacter(c.codePointAt(0)))).reduce((a,b)=>a+b,0)*w.size
 return Math.abs(expected/(w.rect[2]-w.rect[0])-1)
 })
 return {f,err:errors.reduce((a,b)=>a+b,0)/errors.length+(f==='Sans'?0:.055)}
 })
 $('family').value=scores.sort((a,b)=>a.err-b.err)[0].f
 }
 }
 frames=parts.map((part,i)=>{
 const frame=place('div','frame',part.box)
 for(const side of ['nw','ne','sw','se']){
 const button=document.createElement('button')
 button.className='knob '+side;button.title='Boyutlandır'
 Object.assign(button.style,{left:side.includes('e')?'100%':'0',top:side.includes('s')?'100%':'0',cursor:side+'-resize'})
 button.onpointerdown=e=>beginMotion(e,i,side)
 frame.append(button)
 }
 return frame
 })
 bar=document.createElement('div');bar.className='bar'
 bar.innerHTML='<button class="move" title="Taşı">✥</button><input id="inline" type="text" aria-label="Sayfada düzenle"><button class="accept" title="Uygula">✓</button><button class="dismiss" title="Vazgeç">×</button>'
 sheet.append(bar)
 inputBox=$('inline')
 if(parts.length>1){
 const next=document.createElement('button');next.textContent='↕';next.title='Sonraki satır'
 next.onclick=()=>activate((active+1)%parts.length)
 bar.prepend(next)
 }
 bar.querySelector('.move').onpointerdown=e=>beginMotion(e,active,'move')
 bar.querySelector('.accept').onclick=()=>change(false)
 bar.querySelector('.dismiss').onclick=reset
 inputBox.oninput=()=>{
 const values=$('txt').value.split('\n')
 values[active]=inputBox.value
 $('txt').value=values.join('\n');preview()
 }
 inputBox.onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing){e.preventDefault();change(false)}
 if(!e.altKey&&parts.length>1&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();activate((active+(e.key==='ArrowDown'?1:-1)+parts.length)%parts.length)}
 }
 $('area')?.remove()
 activate(0);fontNote();fontStyle();document.querySelector('aside').scrollTop=0
 if(sel.logo){$('edit').hidden=true;$('hint').hidden=false;$('hint').textContent='Görseli taşı veya köşelerinden ölçekle. ✓ ile yerleştir. Oran korunur.';inputBox.readOnly=true;inputBox.value='Görsel / logo';preview()}
 else if(inputBox.value)preview()
}
function activate(index){
 active=index;inputBox.value=$('txt').value.split('\n')[index]||''
 positionTools()
 inputBox.focus({preventScroll:true});inputBox.select()
}
function positionTools(){
 if(!sel||!bar)return
 const [x,y,X,Y]=bounds,sx=sheet.clientWidth/(X-x),sy=sheet.clientHeight/(Y-y)
 const parts=sel.parts||[sel]
 parts.forEach((p,i)=>{
 const [l,t,r,b]=p.target||p.box
 Object.assign(frames[i].style,{left:(l-x)*sx+'px',top:(t-y)*sy+'px',width:(r-l)*sx+'px',height:(b-t)*sy+'px',outlineColor:i===active?'#4554d4':'#939cf0'})
 })
 const f=frames[active],width=Math.min(sheet.clientWidth,Math.max(265,Math.min(520,f.offsetWidth+135)))
 bar.style.width=width+'px'
 bar.style.left=Math.max(0,Math.min(sheet.clientWidth-width,f.offsetLeft-4))+'px'
 bar.style.top=(f.getBoundingClientRect().top-$('desk').getBoundingClientRect().top<48?f.offsetTop+f.offsetHeight+9:f.offsetTop-46)+'px'
}
function beginMotion(e,index,side){
 e.preventDefault();e.stopPropagation()
 if(active!==index)activate(index)
 const part=(sel.parts||[sel])[index]
 motion={part,side,box:part.target||part.box,x:e.clientX,y:e.clientY}
 e.currentTarget.setPointerCapture(e.pointerId)
 e.currentTarget.onpointermove=moveBox
 e.currentTarget.onpointercancel=e.currentTarget.onpointerup=ev=>{ev.stopPropagation();motion=null}
}
function moveBox(e){
 if(!motion)return
 e.stopPropagation()
 const {part,side,box,x,y}=motion,[l,t,r,b]=box,[u,v,g,h]=bounds
 let dx=(e.clientX-x)*(g-u)/sheet.clientWidth,dy=(e.clientY-y)*(h-v)/sheet.clientHeight
 if(side==='move'){
 dx=Math.max(u-l,Math.min(dx,g-r));dy=Math.max(v-t,Math.min(dy,h-b))
 part.target=[l+dx,t+dy,r+dx,b+dy]
 }else{
 part.resized=true
 part.target=[side.includes('w')?Math.max(u,Math.min(r-2,l+dx)):l,side.includes('n')?Math.max(v,Math.min(b-2,t+dy)):t,side.includes('e')?Math.min(g,Math.max(l+2,r+dx)):r,side.includes('s')?Math.min(h,Math.max(t+2,b+dy)):b]
 }
 positionTools();preview()
}
$('restore').onclick=()=>{
 for(const p of sel.parts||[sel]){delete p.target;delete p.resized}
 positionTools();preview()
}
window.addEventListener('resize',positionTools)

function writeChange(doc,p,sel,a){
 if(!sel.manual){
 const mark=p.createAnnotation('Redact')
 const points=sel.chars.map(q=>{
 const cx=(q[0]+q[6])/2,cy=(q[1]+q[7])/2
 return [cx-.1,cy-.1,cx+.1,cy-.1,cx-.1,cy+.1,cx+.1,cy+.1]
 })
 mark.setRect(sel.box);mark.setQuadPoints(points)
 mark.applyRedaction(0,0,0,0)
 }
 if(a){
 const obj=p.getObject(),res=copy(doc,obj.getInheritable('Resources')),fs=copy(doc,res.get('Font'))
 let k=1
 while(!fs.get('Atolye'+k).isNull())k++
 fs.put('Atolye'+k,doc.addFont(a.f));res.put('Font',fs);obj.put('Resources',res)
 const inverse=m.Matrix.invert(p.getTransform()).map(v=>v.toFixed(7)).join(' ')
 const bg=$('bg').value.slice(1).match(/../g).map(n=>(parseInt(n,16)/255).toFixed(5))
 const ops=a.runs.map(run=>{
 const {origin:[x,y],d:[dx,dy],coverBox:[u,v,g,t],manual}=run.part
 const cover=manual&&!run.part.fresh?bg.join(' ')+' rg '+[u,v,g-u,t-v].map(n=>n.toFixed(4)).join(' ')+' re f ':''
 return '\nq '+inverse+' cm '+cover+'BT /Atolye'+k+' '+run.size.toFixed(5)+' Tf '+run.rgb.join(' ')+' rg '+[dx,dy,dy,-dx].map(n=>n.toFixed(7)).join(' ')+' '+x.toFixed(4)+' '+y.toFixed(4)+' Tm <'+run.hex+'> Tj ET Q\n'
 }).join('')
 const streams=doc.newArray(),old=obj.get('Contents')
 streams.push(doc.addStream('q\n',{}))
 if(old.isArray())old.forEach(s=>streams.push(s));else if(!old.isNull())streams.push(old)
 streams.push(doc.addStream('\nQ'+ops,{}));obj.put('Contents',streams)
 }
}

let thumbSource,thumbObserver
const main=document.querySelector('main'),extra=new Map()
function layout(){
 document.documentElement.style.setProperty('--top',main.offsetTop+'px')
 if(data){sheet.style.width=Math.max(100,Math.min(890,$('desk').clientWidth-48))*scale+'px';positionTools()}
}
window.addEventListener('resize',layout)
$('pages').onclick=()=>{main.classList.toggle('compact');layout()}
function refreshPages(){
 layout()
 const strip=$('strip')
 if(thumbSource!==data){
 thumbSource=data
 thumbObserver?.disconnect();strip.replaceChildren()
 thumbObserver=new IntersectionObserver(entries=>{
 if(!entries.some(e=>e.isIntersecting))return
 const doc=new m.PDFDocument(data)
 try{for(const {target:cv,isIntersecting} of entries){
 if(!isIntersecting||!cv.isConnected)continue
 thumbObserver.unobserve(cv)
 const p=doc.loadPage(+cv.dataset.page),[x,y,r,b]=p.getBounds(),s=Math.min(210/(r-x),295/(b-y))
 const pix=p.toPixmap(m.Matrix.scale(s,s),m.ColorSpace.DeviceRGB,true)
 cv.width=pix.getWidth();cv.height=pix.getHeight()
 cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pix.getPixels()),cv.width,cv.height),0,0)
 pix.destroy();p.destroy()
 }}finally{doc.destroy()}
 },{root:strip,rootMargin:'180px'})
 for(let i=0;i<total;i++){
 const btn=document.createElement('button'),cv=document.createElement('canvas')
 cv.dataset.page=i;cv.width=1;cv.height=1
 btn.append(cv,String(i+1));btn.title='Sayfa '+(i+1)
 wireThumb(btn,i)
 btn.onclick=()=>{if(i!==page&&leaveEdit()){render(data,i);$('desk').scrollTop=0}}
 strip.append(btn);thumbObserver.observe(cv)
 }
 }
 strip.querySelector('.current')?.classList.remove('current')
 const current=strip.children[page];current.classList.add('current')
 if(innerWidth>760)strip.scrollTop=current.offsetTop-strip.firstChild.offsetTop-(strip.clientHeight-current.offsetHeight)/2
 else strip.scrollLeft=current.offsetLeft-(strip.clientWidth-current.offsetWidth)/2
 $('pageBadge').textContent='Sayfa '+(page+1)+' / '+total
 $('earlier').disabled=page===0;$('later').disabled=page===total-1;$('moveTo').disabled=$('deletePage').disabled=total===1
 $('deletePage').title=total===1?'Belgede en az bir sayfa kalmalı':'Seçili sayfayı sil'
}
function fontStyle(){
 const locked=extra.has($('family').value)
 $('bold').disabled=$('italic').disabled=locked
}
function loadFonts(p){
 for(const [id,f] of extra)if(id.startsWith('pdf-')){f.destroy();extra.delete(id)}
 $('family').querySelectorAll('[value^="pdf-"]').forEach(el=>el.remove())
 const fs=p.getObject().getInheritable('Resources').get('Font')
 if(!fs.isDictionary())return
 const seen=new Set()
 fs.forEach((item,key)=>{
 try{
 const root=item.get('DescendantFonts',0),desc=(root.isNull()?item:root).get('FontDescriptor')
 let stream=desc.get('FontFile2')
 if(!stream.isStream())stream=desc.get('FontFile3')
 if(!stream.isStream()||seen.has(stream.asIndirect()))return
 const buf=stream.readStream(),bytes=buf.asUint8Array().slice();buf.destroy()
 const id='pdf-'+key,name=item.get('BaseFont').asName().replace(/^[A-Z]{6}\+/,'')
 const f=new m.Font(name,bytes)
 if(!f.encodeCharacter(65)&&!f.encodeCharacter(97)&&!f.encodeCharacter(48)){f.destroy();return}
 seen.add(stream.asIndirect());extra.set(id,f);$('family').add(new Option('PDF · '+name,id))
 }catch{}
 })
}
$('fontpick').onclick=()=>$('fontfile').click()
$('fontfile').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(!/\.(ttf|otf)$/i.test(file.name)||bytes.length<12)throw Error()
 const f=new m.Font('UserFont',bytes),id='local-'+Date.now()
 extra.set(id,f);$('family').add(new Option(file.name,id));$('family').value=id;preview()
 }catch{$('warn').textContent='Bu yazı tipi açılamadı.'}
}
for(const [id,mode] of [['add','insert'],['scanBtn','ocr']])$(id).onclick=()=>{$('mode').value=mode;render()}
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||!sel||!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key)||$('search').open)return
 if(!e.altKey&&e.target.matches('input:not([readonly]),textarea,select'))return
 e.preventDefault()
 const part=(sel.parts||[sel])[active],d=e.shiftKey?10:1
 motion={part,side:'move',box:part.target||part.box,x:0,y:0}
 moveBox({stopPropagation(){},clientX:(e.key==='ArrowRight'?d:e.key==='ArrowLeft'?-d:0)*sheet.clientWidth/(bounds[2]-bounds[0]),clientY:(e.key==='ArrowDown'?d:e.key==='ArrowUp'?-d:0)*sheet.clientHeight/(bounds[3]-bounds[1])})
 motion=null
})
$('logo').onclick=()=>$('picture').click()
$('picture').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
 const bitmap=await createImageBitmap(file),cv=document.createElement('canvas')
 cv.width=bitmap.width;cv.height=bitmap.height;cv.getContext('2d').drawImage(bitmap,0,0);bitmap.close()
 const png=await new Promise(done=>cv.toBlob(done,'image/png'))
 const bytes=new Uint8Array(await png.arrayBuffer())
 $('mode').value='line';render()
 const [l,t,r,b]=bounds,s=Math.min((r-l)*.32/cv.width,(b-t)*.25/cv.height),w=cv.width*s,h=cv.height*s
 const x=(l+r-w)/2,y=t+(b-t)*.14
 sel={manual:true,logo:bytes,ratio:w/h,box:[x,y,x+w,y+h]}
 $('txt').value='';startEdit()
 }catch(err){console.error(err);alert('Görsel açılamadı.')}
}
function putLogo(doc,p,part){
 const [l,t,r,b]=part.target||part.box,w=Math.min(r-l,(b-t)*part.ratio),h=w/part.ratio
 const obj=p.getObject(),res=copy(doc,obj.getInheritable('Resources')),xo=copy(doc,res.get('XObject'))
 const image=new m.Image(part.logo)
 let k=1;while(!xo.get('PAImage'+k).isNull())k++
 xo.put('PAImage'+k,doc.addImage(image));image.destroy();res.put('XObject',xo);obj.put('Resources',res)
 const matrix=m.Matrix.invert(p.getTransform()).map(x=>x.toFixed(7)).join(' ')
 const ops='\nQ q '+matrix+' cm '+[w,0,0,-h,l,t+h].map(x=>x.toFixed(6)).join(' ')+' cm /PAImage'+k+' Do Q\n'
 const streams=doc.newArray(),old=obj.get('Contents')
 streams.push(doc.addStream('q\n',{}))
 if(old.isArray())old.forEach(s=>streams.push(s));else if(!old.isNull())streams.push(old)
 streams.push(doc.addStream(ops,{}));obj.put('Contents',streams)
}

let matches=[]
function clearMatches(){
 matches=[];$('batch').disabled=true;$('matches').replaceChildren();$('summary').textContent=''
}
$('find').onclick=()=>{reset();clearMatches();$('search').showModal();$('query').focus()}
$('closeSearch').onclick=()=>$('search').close()
$('query').oninput=$('scope').onchange=clearMatches
$('query').onkeydown=e=>{if(e.key==='Enter')$('lookup').click()}
$('lookup').onclick=()=>{
 clearMatches()
 const query=$('query').value
 if(!query.trim())return
 const doc=new m.PDFDocument(data)
 try{
 for(let n=0;n<total;n++){
 if($('scope').value==='current'&&n!==page)continue
 const p=doc.loadPage(n),items=read(p,false)
 for(const line of items){
 if(!line.ok||!line.text.includes(query))continue
 const label=document.createElement('label'),box=document.createElement('input')
 box.type='checkbox';box.checked=true
 label.append(box,' '+(n+1)+'. sayfa · '+line.text);$('matches').append(label)
 matches.push({line,box,n,items})
 }
 p.destroy()
 }
 $('summary').textContent=matches.length+' satır bulundu. '+(matches.length?'Değiştirmek istemediğin satırların işaretini kaldır.':'Görsel metinleri için OCR kullan.')
 $('batch').disabled=!matches.length
 }finally{doc.destroy()}
}
$('batch').onclick=()=>{
 const query=$('query').value,value=$('replacement').value,selected=matches.filter(a=>a.box.checked)
 if(!selected.length||!value.trim()||query===value){$('summary').textContent='Satır seçip farklı bir yeni metin gir.';return}
 const doc=new m.PDFDocument(data),changed=new Map()
 try{
 for(const {n,line,items} of selected){
 const p=doc.loadPage(n),str=line.text.split(query).join(value).trim().normalize('NFC')
 const f=variants[line.family+((line.bold?'Bold':'')+(line.italic?'Italic':'')||'Regular')]
 const codes=Array.from(str,c=>f.encodeCharacter(c.codePointAt(0)))
 if(codes.includes(0))throw Error('Desteklenmeyen karakter var.')
 const len=codes.reduce((s,c)=>s+f.advanceGlyph(c),0)
 const [dx,dy]=line.d,end=line.chars.at(-1)
 const available=Math.abs((end[2]-line.origin[0])*dx+(end[3]-line.origin[1])*dy)
 const size=Math.min(line.size,available/len)
 if(size<line.size*.45)throw Error((n+1)+'. sayfada metin sığmıyor.')
 const run={part:{...line,coverBox:line.box},size,rgb:line.rgb.map(v=>v.toFixed(5)),hex:codes.map(v=>v.toString(16).padStart(4,'0')).join('')}
 writeChange(doc,p,line,{f,runs:[run]});p.destroy()
 if(!changed.has(n))changed.set(n,new Map(items.map(a=>[a,a.text])))
 changed.get(n).set(line,str)
 }
 const buf=doc.saveToBuffer('compress'),out=buf.asUint8Array().slice();buf.destroy()
 const check=new m.PDFDocument(out)
 try{
 const norm=s=>Array.from(s.replace(/\s/g,'')).sort().join('')
 for(const [n,expected] of changed){
 if(norm([...expected.values()].join(''))!==norm(read(check.loadPage(n),false).map(a=>a.text).join('')))throw Error((n+1)+'. sayfada komşu metin korunamadı.')
 }
 }finally{check.destroy()}
 $('mode').value='line';commit(out,selected[0].n);$('search').close();$('progress').textContent=changed.size+' sayfada '+selected.length+' satır değişti. Geri al ile tümünü geri çevirebilirsin.'
 }catch(e){$('summary').textContent='İşlem iptal edildi. '+e.message}
 finally{doc.destroy()}
}

function commit(out,index){
 const last={data,page}
 render(out,index)
 back.push(last);forward=[]
 while(back.length>1&&(back.length>12||back.reduce((sum,s)=>sum+s.data.length,0)>100000000))back.shift()
 buttons()
}
function leaveEdit(){
 return !sel||confirm('Uygulanmamış düzenlemeyi iptal edip devam etmek istiyor musun?')
}
function pageAction(op,from=page,to=page){
 if(from<0||from>=total||to<0||to>=total||op==='move'&&from===to)return
 if(op==='delete'&&(total===1||!confirm((from+1)+'. sayfa silinsin mi? Geri al ile geri getirebilirsin.')))return
 if(!leaveEdit())return
 const doc=new m.PDFDocument(data)
 let target=from,message='',expected=total
 try{
 if(op==='left'||op==='right'){
 const obj=doc.findPage(from),rot=obj.getInheritable('Rotate')
 const angle=rot.isNumber()?rot.asNumber():0
 obj.put('Rotate',((angle+(op==='left'?-90:90))%360+360)%360)
 message='Sayfa 90° '+(op==='left'?'sola':'sağa')+' döndürüldü.'
 }else if(op==='duplicate'){
 const source=new m.PDFDocument(data)
 try{
 const annots=source.findPage(from).get('Annots')
 if(annots.isArray()&&annots.length)source.bake(true,true)
 doc.graftPage(from+1,source,from)
 }finally{source.destroy()}
 target=from+1;expected++;message='Kopya '+(target+1)+'. sayfaya eklendi.'
 }else if(op==='blank'){
 const [x,y,r,b]=doc.loadPage(from).getBounds()
 doc.insertPage(from+1,doc.addPage([0,0,r-x,b-y],0,doc.newDictionary(),''))
 target=from+1;expected++;message='Aynı boyutta boş sayfa eklendi. Metin eklemek için ＋ Metin düğmesini kullan.'
 }else if(op==='delete'||op==='move'){
 const order=Array.from({length:total},(_,i)=>i)
 order.splice(from,1)
 if(op==='delete'){
 expected--;target=Math.min(from,expected-1);message=(from+1)+'. sayfa silindi.'
 }else{
 order.splice(to,0,from);target=to;message=(from+1)+'. sayfa '+(to+1)+'. sıraya taşındı.'
 }
 doc.rearrangePages(order)
 }else return
 const buf=doc.saveToBuffer(op==='delete'?'garbage=1,compress':'compress')
 const bytes=buf.asUint8Array().slice();buf.destroy()
 const verify=new m.PDFDocument(bytes)
 try{
 if(verify.countPages()!==expected)throw Error('Sayfa sayısı doğrulanamadı.')
 verify.loadPage(target).getBounds()
 }finally{verify.destroy()}
 commit(bytes,target)
 $('desk').scrollTop=0;$('desk').scrollLeft=0
 $('progress').textContent=message
 }catch(e){console.error(e);alert('Sayfa işlemi tamamlanamadı. '+e.message)}
 finally{doc.destroy()}
}
for(const [id,op] of Object.entries({turnLeft:'left',turnRight:'right',deletePage:'delete',duplicate:'duplicate',blank:'blank'}))$(id).onclick=()=>pageAction(op)
$('earlier').onclick=()=>pageAction('move',page,page-1)
$('later').onclick=()=>pageAction('move',page,page+1)
let dragged=-1
function finishDrag(){
 dragged=-1
 $('strip').querySelectorAll('.moving,.destination').forEach(el=>el.classList.remove('moving','destination'))
}
function wireThumb(btn,index){
 btn.draggable=true
 btn.title='Sayfa '+(index+1)+' · Yeni sırasına sürükle'
 btn.ondragstart=e=>{
 dragged=index;e.dataTransfer.effectAllowed='move'
 e.dataTransfer.setData('text/plain',String(index+1))
 btn.classList.add('moving')
 }
 btn.ondragover=e=>{
 if(dragged<0)return
 e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='move'
 if(index!==dragged)btn.classList.add('destination')
 }
 btn.ondragleave=()=>btn.classList.remove('destination')
 btn.ondrop=e=>{
 if(dragged<0)return
 e.preventDefault();e.stopPropagation()
 const from=dragged;finishDrag();pageAction('move',from,index)
 }
 btn.ondragend=finishDrag
 btn.onkeydown=e=>{
 if(!e.altKey||!['ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault()
 pageAction('move',index,index+(e.key==='ArrowUp'?-1:1))
 $('strip').children[page].focus()
 }
}

$('moveTo').onclick=()=>{
 $('moveLabel').textContent=(page+1)+'. sayfanın yeni sırası (1–'+total+')'
 $('destination').max=total;$('destination').value=page+1
 $('moveDialog').showModal();$('destination').select()
}
$('stay').onclick=()=>$('moveDialog').close()
$('moveForm').onsubmit=e=>{
 e.preventDefault()
 const index=$('destination').valueAsNumber-1
 if(!Number.isInteger(index)||index<0||index>=total)return
 $('moveDialog').close();pageAction('move',page,index)
}

async function ensureOCR(){
 if(!worker){
 const url=URL.createObjectURL(new Blob([decode(ocrAssets[0]),'\nconst nativeFetch=self.fetch.bind(self);self.fetch=async url=>String(url).startsWith("data:")?nativeFetch(url):new Response(Uint8Array.from(atob("'+ocrAssets[2]+'"),c=>c.charCodeAt(0)));\n',decode(ocrAssets[1])],{type:'application/javascript'}))
 try{worker=await Tesseract.createWorker('tur',1,{workerPath:url,workerBlobURL:false,cacheMethod:'none',errorHandler:console.error})}
 finally{URL.revokeObjectURL(url)}
 }
}

const tick=()=>new Promise(done=>setTimeout(done,0))
const pad=n=>String(n).padStart(3,'0')
function clean(value){
 let s=value.normalize('NFC').replace(/[\x00-\x1f<>:"/\\|?*]/g,' ').replace(/\s+/g,' ').trim().replace(/\.pdf$/i,'').slice(0,105).replace(/[ .]+$/,'')
 if(/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(s))s='_'+s
 return s
}
function downloadBytes(bytes,name,zip=false){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([bytes],{type:zip?'application/zip':({docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',jpg:'image/jpeg',png:'image/png',webp:'image/webp'}[name.split('.').pop()]||'application/pdf')}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function writePDF(doc,expected){
 const buf=doc.saveToBuffer('compress'),bytes=buf.asUint8Array().slice();buf.destroy()
 const verify=new m.PDFDocument(bytes)
 try{if(verify.countPages()!==expected)throw Error('Çıktıdaki sayfa sayısı doğrulanamadı.')}
 finally{verify.destroy()}
 return bytes
}
function appendPages(out,src,indices){
 const map=out.newGraftMap()
 try{for(const i of indices)map.graftPage(-1,src,i)}
 finally{map.destroy()}
}
function sourceDoc(bytes){
 const d=new m.PDFDocument(bytes)
 try{
 if(d.needsPassword()||!d.countPages())throw Error('Şifresiz ve en az bir sayfalı PDF seçin.')
 for(let i=0;i<d.countPages();i++){
 if(d.findPage(i).get('Annots').length){d.bake(true,true);break}
 }
 return d
 }catch(err){d.destroy();throw err}
}
let queue=[],queueIndex=-1,reading=false
function button(label,action,disabled=false){
 const el=document.createElement('button');el.textContent=label;el.onclick=action;el.disabled=disabled;return el
}
function queueDraw(){
 $('queue').replaceChildren()
 const move=(i,j)=>{
 if(j<0||j>=queue.length)return
 queue.splice(j,0,queue.splice(i,1)[0]);queueDraw()
 }
 queue.forEach((f,i)=>{
 const row=document.createElement('div'),label=document.createElement('span')
 row.className='fileItem';row.draggable=true
 label.textContent=(i+1)+'. '+f.name+' · '+f.count+' sayfa'
 row.append(label,button('↑',()=>move(i,i-1),i===0),button('↓',()=>move(i,i+1),i===queue.length-1),button('×',()=>{queue.splice(i,1);queueDraw()}))
 row.ondragstart=e=>{queueIndex=i;e.dataTransfer.setData('text/plain',String(i))}
 row.ondragover=e=>{if(queueIndex>=0){e.preventDefault();row.classList.add('over')}}
 row.ondragleave=()=>row.classList.remove('over')
 row.ondragend=()=>{queueIndex=-1}
 row.ondrop=e=>{if(queueIndex>=0){e.preventDefault();e.stopPropagation();move(queueIndex,i);queueIndex=-1}}
 $('queue').append(row)
 })
 $('mergeInfo').textContent=queue.length+' dosya · '+queue.reduce((n,x)=>n+x.count,0)+' sayfa'
 $('combine').disabled=reading||queue.length<2;$('addFiles').disabled=reading
}
async function addPDFs(files){
 if(reading)return
 reading=true;queueDraw();const errors=[]
 for(const file of files){
 try{
 const bytes=new Uint8Array(await file.arrayBuffer())
 if(!bytes.subarray(0,1024).some((v,i)=>v===37&&String.fromCharCode(...bytes.subarray(i,i+5))==='%PDF-'))throw Error()
 const doc=new m.PDFDocument(bytes)
 try{
 if(doc.needsPassword()||!doc.countPages())throw Error()
 queue.push({name:file.name,bytes,count:doc.countPages()})
 }finally{doc.destroy()}
 }catch{errors.push(file.name)}
 }
 $('mergeError').textContent=errors.length?'Eklenemedi. Bozuk veya şifreli dosyaları kontrol et. '+errors.join(', '):''
 reading=false;queueDraw()
}
function readyForExport(){
 if(working){alert('OCR taramasının bitmesini bekle.');return false}
 if(sel){alert('Önce açık düzenlemeyi onayla veya Esc ile iptal et.');return false}
 return true
}
function openMerge(files=[]){
 if(!readyForExport())return
 queue=data?[{name:filename+' (açık belge)',bytes:data,count:total}]:[]
 $('mergeError').textContent='';queueDraw();$('mergeDlg').showModal()
 if(files.length)addPDFs(files)
}
$('mergeBtn').onclick=()=>openMerge()
$('addFiles').onclick=()=>$('moreFiles').click()
$('moreFiles').onchange=e=>{addPDFs([...e.target.files]);e.target.value=''}
$('combine').onclick=()=>{
 const out=new m.PDFDocument()
 try{
 for(const file of queue){
 const src=sourceDoc(file.bytes)
 try{appendPages(out,src,Array.from({length:file.count},(_,i)=>i))}
 finally{src.destroy()}
 }
 const n=queue.reduce((s,f)=>s+f.count,0)
 downloadBytes(writePDF(out,n),(clean($('combinedName').value)||'Birleşik')+'.pdf')
 $('mergeInfo').textContent=n+' sayfalık PDF hazır. İndirme başlatıldı.'
 }catch(e){$('mergeError').textContent='Birleştirme tamamlanamadı. '+e.message}
 finally{out.destroy()}
}
$('mergeDlg').onclose=()=>{queue=[];$('queue').replaceChildren()}
let samplePage=0,rect=null,anchor=null,outputs=[],busy=false,stop=false
for(const el of document.querySelectorAll('[data-close]'))el.onclick=()=>{if(!busy&&!reading)el.closest('dialog').close()}
for(const id of ['mergeDlg','splitDlg'])$(id).oncancel=e=>{if(busy||reading)e.preventDefault()}
function info(message,error=false){
 $('splitInfo').textContent=message;$('splitInfo').classList.toggle('error',error)
}
function invalidate(){
 outputs=[];$('outputNames').replaceChildren();$('export').disabled=true;info('')
}
function ranges(value=$('range').value,total=splitTotal){
 const selected=new Set()
 for(const s of value.split(',')){
 const match=s.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/)
 if(!match)throw Error('Sayfa numarası veya aralık gir. Örnek 1-3, 5')
 const a=Number(match[1]),b=Number(match[2]||match[1])
 if(a<1||a>b||b>total)throw Error('1 ile '+total+' arasında geçerli bir aralık seç.')
 for(let n=a;n<=b;n++)selected.add(n-1)
 }
 return [...selected]
}
function syncChecks(){
 invalidate()
 let set
 try{set=new Set(ranges())}catch{set=new Set()}
 for(const box of $('checks').querySelectorAll('input'))box.checked=set.has(+box.value)
}
function choosePages(s){$('range').value=s;syncChecks()}
$('allPages').onclick=()=>choosePages(splitTotal===1?'1':'1-'+splitTotal)
$('currentPage').onclick=()=>choosePages(String(splitCurrent+1))
$('noPages').onclick=()=>choosePages('')
$('range').oninput=syncChecks
$('checks').onchange=()=>{
 $('range').value=[...$('checks').querySelectorAll(':checked')].map(b=>+b.value+1).join(', ');invalidate()
}
$('method').onchange=()=>{$('groupOptions').hidden=$('method').value!=='group';invalidate()}
for(const id of ['groupSize','prefix','fallbackOCR'])$(id).oninput=invalidate
let splitData,splitCurrent,splitTotal,splitBase
$('splitBtn').onclick=()=>{if(readyForExport())openSplit(data,page,total,filename,'pdf')}
function openSplit(bytes,current,count,base,format){
 splitData=bytes;splitCurrent=current;splitTotal=count;splitBase=base
 $('outputType').value=format;formatChanged()
 $('prefix').value=base;$('method').value='each';$('groupOptions').hidden=true
 $('smart').checked=false;$('naming').hidden=true;samplePage=splitCurrent;rect=null
 $('checks').replaceChildren()
 for(let i=0;i<splitTotal;i++){
 const label=document.createElement('label'),box=document.createElement('input')
 box.type='checkbox';box.value=i;label.append(box,String(i+1));$('checks').append(label)
 }
 $('allPages').click();$('splitDlg').showModal();$('splitDlg').scrollTop=0
}
$('splitDlg').onclose=()=>{splitData=null;invalidate();$('sample').width=1;anchor=null}
function pageCanvas(p,scale=1.7){
 const [x,y,r,b]=p.getBounds(),z=Math.min(scale,3300/Math.max(r-x,b-y))
 const pix=p.toPixmap(m.Matrix.scale(z,z),m.ColorSpace.DeviceRGB,true)
 const cv=document.createElement('canvas')
 cv.width=pix.getWidth();cv.height=pix.getHeight()
 cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(pix.getPixels()),cv.width,cv.height),0,0)
 pix.destroy();return cv
}
function drawSample(){
 const doc=new m.PDFDocument(splitData)
 try{
 const cv=pageCanvas(doc.loadPage(samplePage)),dest=$('sample')
 dest.width=cv.width;dest.height=cv.height
 dest.getContext('2d').drawImage(cv,0,0)
 $('sampleCount').textContent=(samplePage+1)+' / '+splitTotal
 $('samplePrev').disabled=!samplePage;$('sampleNext').disabled=samplePage===splitTotal-1
 paintRect()
 }finally{doc.destroy()}
}
$('smart').onchange=()=>{
 invalidate();$('naming').hidden=!$('smart').checked
 if($('smart').checked){
 try{samplePage=ranges()[0]}catch{}
 drawSample()
 }
}
$('samplePrev').onclick=()=>{samplePage--;drawSample()}
$('sampleNext').onclick=()=>{samplePage++;drawSample()}
$('clearRect').onclick=()=>{rect=null;invalidate();paintRect()}
function paintRect(){
 $('region').hidden=!rect
 if(rect)Object.assign($('region').style,{left:rect[0]*100+'%',top:rect[1]*100+'%',width:(rect[2]-rect[0])*100+'%',height:(rect[3]-rect[1])*100+'%'})
}
function samplePoint(e){
 const box=$('sample').getBoundingClientRect(),clamp=n=>Math.min(1,Math.max(0,n))
 return [clamp((e.clientX-box.left)/box.width),clamp((e.clientY-box.top)/box.height)]
}
$('sample').onpointerdown=e=>{
 if(busy)return
 invalidate();anchor=samplePoint(e);$('sample').setPointerCapture(e.pointerId)
}
$('sample').onpointermove=e=>{
 if(!anchor)return
 const [x,y]=samplePoint(e),[a,b]=anchor
 rect=[Math.min(a,x),Math.min(b,y),Math.max(a,x),Math.max(b,y)];paintRect()
}
$('sample').onpointerup=e=>{
 if(!anchor)return
 $('sample').onpointermove(e);anchor=null
 if(rect[2]-rect[0]<.004||rect[3]-rect[1]<.003)$('clearRect').click()
}
$('sample').onpointercancel=()=>{anchor=null}

async function readName(p){
 const [l,t,r,b]=p.getBounds()
 const [x,y,X,Y]=rect.map((v,i)=>i%2?t+v*(b-t):l+v*(r-l))
 const st=p.toStructuredText('preserve-whitespace')
 const rows=[]
 let text=''
 try{
 st.walk({beginLine(){text=''},onChar(c,o,f,s,q){
 const cx=(q[0]+q[6])/2,cy=(q[1]+q[7])/2
 if(cx>=x&&cx<=X&&cy>=y&&cy<=Y)text+=c
 },endLine(){if(text.trim())rows.push(text.trim())}})
 }finally{st.destroy()}
 if(clean(rows.join(' ')))return [clean(rows.join(' ')),'Metin']
 if(!$('fallbackOCR').checked)return ['','Boş alan']
 const src=pageCanvas(p,4),cv=document.createElement('canvas')
 const w=(rect[2]-rect[0])*src.width,h=(rect[3]-rect[1])*src.height,z=Math.min(3,2200/w,1300/h)
 cv.width=Math.ceil(w*z)+32;cv.height=Math.ceil(h*z)+32
 const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,cv.width,cv.height)
 ctx.drawImage(src,rect[0]*src.width,rect[1]*src.height,w,h,16,16,w*z,h*z)
 src.width=1
 await ensureOCR()
 const result=await worker.recognize(cv,{tessedit_pageseg_mode:'7'})
 return [clean(result.data.text),'OCR']
}
function groupList(){
 const indices=ranges(),mode=$('method').value
 const n=mode==='each'?1:mode==='one'?indices.length:+$('groupSize').value
 if(!Number.isSafeInteger(n)||n<1)throw Error('Grup boyutu pozitif tam sayı olmalı.')
 const groups=[]
 for(let i=0;i<indices.length;i+=n)groups.push(indices.slice(i,i+n))
 return groups
}
function names(){
 const used=new Set()
 for(const item of outputs){
 const base=clean(item.input.value)||item.fallback
 let value=base,n=2
 while(used.has(value.toLocaleLowerCase('tr-TR'))||used.has(value.toLowerCase()))value=base+' ('+(n++)+')'
 used.add(value.toLocaleLowerCase('tr-TR'));used.add(value.toLowerCase())
 item.final=value+'.'+$('outputType').value;item.input.value=value
 }
}
function lock(value){
 busy=value;stop=false
 $('options').disabled=value;$('prepare').disabled=value;$('stop').hidden=!value
 $('export').disabled=value||!outputs.length
 $('splitDlg').querySelector('[data-close]').disabled=value
 for(const item of outputs)item.input.disabled=value
}
$('stop').onclick=()=>{stop=true;info('İşlem durduruluyor…')}
function cancelled(){if(stop)throw Error('İşlem iptal edildi.')}
$('prepare').onclick=async()=>{
 invalidate();lock(true)
 const doc=new m.PDFDocument(splitData)
 try{
 const groups=groupList(),smart=$('smart').checked,prefix=clean($('prefix').value)||'Sayfa'
 if(smart&&!rect)throw Error('Önce örnek sayfada isim alanını çiz.')
 let review=0
 for(const [i,indices] of groups.entries()){
 info('Adlar hazırlanıyor · '+(i+1)+' / '+groups.length)
 if(i%15===0||smart)await tick()
 cancelled()
 const num=indices[0]+1
 const fallback=groups.length===1&&!smart?(prefix===clean(splitBase)?prefix.slice(0,94)+'-seçim':prefix):prefix.slice(0,93)+'-'+pad(num)
 let value='',source=''
 if(smart){
 const p=doc.loadPage(indices[0])
 try{[value,source]=await readName(p)}finally{p.destroy()}
 if(!value||source==='OCR')review++
 }
 cancelled()
 const label=document.createElement('label'),input=document.createElement('input')
 input.type='text';input.value=value||fallback;input.disabled=true
 label.classList.toggle('review',smart&&(!value||source==='OCR'))
 const list=indices.map(n=>n+1).join(', ')
 label.title='Sayfalar '+list
 label.append((indices.length>1?'Grup '+(i+1)+' · '+indices.length+' sf.':'Sayfa '+num)+(smart?' · '+(value?source:'Kontrol') :''),input,'.'+$('outputType').value)
 input.onchange=names
 outputs.push({indices,input,fallback});$('outputNames').append(label)
 }
 names()
 $('export').textContent=outputs.length===1?$('outputType').value.toUpperCase()+' indir':'ZIP indir'
 info(outputs.length+' dosya hazır. '+(review?review+' adı özellikle kontrol et. ':'')+'Adları düzenleyebilirsin. Aynı adlar numaralandırılır.')
 }catch(e){invalidate();info(e.message,true)}
 finally{doc.destroy();lock(false)}
}
$('export').onclick=async()=>{
 if(!outputs.length)return
 names();lock(true)
 let src
 try{
 const type=$('outputType').value
 src=type==='pdf'?sourceDoc(splitData):new m.PDFDocument(splitData)
 const entries=Object.create(null)
 for(const [i,item] of outputs.entries()){
 info(type.toUpperCase()+' hazırlanıyor · '+(i+1)+' / '+outputs.length)
 if(i%4===0)await tick()
 cancelled()
 if(type!=='pdf'){
 const p=src.loadPage(item.indices[0])
 try{entries[item.final]=await raster(p,+$('dpi').value,type,+$('quality').value)}finally{p.destroy()}
 continue
 }
 const out=new m.PDFDocument()
 try{appendPages(out,src,item.indices);entries[item.final]=writePDF(out,item.indices.length)}
 finally{out.destroy()}
 }
 cancelled()
 if(outputs.length===1)downloadBytes(entries[outputs[0].final],outputs[0].final)
 else downloadBytes(zipSync(entries,{level:0}),(clean($('prefix').value)||'Sayfalar')+'-ayrilan.zip',true)
 info(outputs.length+' dosya hazır. İndirme başlatıldı.')
 }catch(e){info(e.message,true)}
 finally{src?.destroy();lock(false)}
}

function formatChanged(){
 const type=$('outputType').value,image=type!=='pdf'
 $('imageSettings').hidden=!image;$('qualityWrap').hidden=type==='png'
 $('method').disabled=image
 if(image){$('method').value='each';$('groupOptions').hidden=true}
 invalidate()
}
$('outputType').onchange=formatChanged
$('quality').oninput=()=>$('qualityValue').textContent=$('quality').value
async function raster(p,dpi,type,quality){
 const [x,y,X,Y]=p.getBounds(),s=dpi/72
 if((X-x)*(Y-y)*s*s>80000000||Math.max(X-x,Y-y)*s>30000)throw Error('Sayfa bu çözünürlükte çok büyük. Daha düşük bir dpi seç.')
 const pix=p.toPixmap(m.Matrix.scale(s,s),m.ColorSpace.DeviceRGB,false,true)
 try{
 pix.setResolution(dpi,dpi)
 if(type==='png')return pix.asPNG().slice()
 if(type==='jpg')return pix.asJPEG(quality).slice()
 const cv=document.createElement('canvas')
 cv.width=pix.getWidth();cv.height=pix.getHeight()
 const ctx=cv.getContext('2d'),pixels=ctx.createImageData(cv.width,cv.height),raw=pix.getPixels()
 for(let i=0,j=0;i<raw.length;i+=3,j+=4){
 pixels.data[j]=raw[i];pixels.data[j+1]=raw[i+1];pixels.data[j+2]=raw[i+2];pixels.data[j+3]=255
 }
 ctx.putImageData(pixels,0,0)
 const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/webp',quality/100))
 cv.width=1
 if(blob?.type!=='image/webp')throw Error('Bu tarayıcı WebP çıktısı oluşturamadı.')
 return new Uint8Array(await blob.arrayBuffer())
 }finally{pix.destroy()}
}
let conversions=[],imageInput=false,dragIndex=-1
function clearConversions(){
 for(const entry of conversions)if(entry.url)URL.revokeObjectURL(entry.url)
 conversions=[];dragIndex=-1;$('conversionList').replaceChildren()
}
function conversionMode(images){
 clearConversions();imageInput=images
 $('toPDF').classList.toggle('main',images);$('toImages').classList.toggle('main',!images)
 $('paperSettings').hidden=!images;$('conversionFiles').accept=images?'.jpg,.jpeg,.png,.webp':'.pdf'
 $('convertHelp').textContent=images?'Her görsel bir sayfa olur. Sırayı sürükleyerek veya oklarla değiştir. Görseller kırpılmadan ortalanır.':'Bir veya daha fazla PDF ekle. Sayfalar listedeki sırada numaralandırılır. Sonraki adımda çıktı biçimi, çözünürlük ve dosya adlarını seç.'
 $('runConversion').textContent=images?'PDF indir':'Çıktı ayarlarına geç'
 if(data&&!images)conversions.push({name:filename,bytes:data,count:total,active:true})
 drawConversions()
}
function openConverter(images=false){
 if(!readyForExport())return
 conversionMode(images);$('convertDlg').showModal()
}
$('convert').onclick=()=>openConverter()
$('toImages').onclick=()=>{if(imageInput)conversionMode(false)}
$('toPDF').onclick=()=>{if(!imageInput)conversionMode(true)}
$('convertDlg').onclose=clearConversions
$('convertDlg').oncancel=e=>{if(busy||reading)e.preventDefault()}
$('addConversion').onclick=()=>$('conversionFiles').click()
$('conversionFiles').onchange=e=>{addConversionFiles([...e.target.files]);e.target.value=''}
function drawConversions(){
 const root=$('conversionList');root.replaceChildren()
 function move(i,j){
 if(busy||reading||j<0||j>=conversions.length)return
 conversions.splice(j,0,conversions.splice(i,1)[0]);drawConversions()
 }
 conversions.forEach((file,i)=>{
 const row=document.createElement('div'),title=document.createElement('span')
 row.className='fileItem';row.draggable=true
 if(file.url){const img=new Image();img.src=file.url;img.draggable=false;row.append(img)}
 title.textContent=(i+1)+'. '+file.name+(file.active?' (açık belge)':'')+(imageInput?' · '+file.w+' × '+file.h:' · '+file.count+' sayfa')
 row.append(title,button('↑',()=>move(i,i-1),i===0),button('↓',()=>move(i,i+1),i===conversions.length-1),button('×',()=>{
 if(busy||reading)return
 if(file.url)URL.revokeObjectURL(file.url)
 conversions.splice(i,1);drawConversions()
 }))
 row.ondragstart=e=>{dragIndex=i;e.dataTransfer.setData('text/plain',String(i))}
 row.ondragover=e=>{if(dragIndex>=0){e.preventDefault();row.classList.add('over')}}
 row.ondragleave=()=>row.classList.remove('over')
 row.ondragend=()=>{dragIndex=-1}
 row.ondrop=e=>{if(dragIndex>=0){e.preventDefault();e.stopPropagation();move(dragIndex,i);dragIndex=-1}}
 root.append(row)
 })
 $('runConversion').disabled=!conversions.length
 $('convertInfo').textContent=conversions.length+' dosya · '+conversions.reduce((n,f)=>n+f.count,0)+' sayfa'
}
function convertLock(value){
 for(const el of $('convertDlg').querySelectorAll('button:not(#cancelConversion),fieldset'))el.disabled=value
 if(!value)drawConversions()
}
async function addConversionFiles(files){
 if(reading||busy)return
 reading=true;convertLock(true);const errors=[]
 for(const f of files){
 try{
 if(imageInput){
 if(!/\.(png|jpe?g|webp)$/i.test(f.name))throw Error()
 const pic=await createImageBitmap(f)
 conversions.push({file:f,name:f.name,w:pic.width,h:pic.height,url:URL.createObjectURL(f),count:1});pic.close()
 }else{
 if(!/\.pdf$/i.test(f.name))throw Error()
 const bytes=new Uint8Array(await f.arrayBuffer()),doc=new m.PDFDocument(bytes)
 try{
 if(doc.needsPassword()||!doc.countPages())throw Error()
 conversions.push({name:f.name.replace(/\.pdf$/i,''),bytes,count:doc.countPages()})
 }finally{doc.destroy()}
 }
 }catch{errors.push(f.name)}
 }
 reading=false;convertLock(false)
 if(errors.length)$('convertInfo').textContent+=' · Eklenemedi — '+errors.join(', ')
}
async function addPicture(doc,item){
 const unit=72/25.4
 let [w,h]=({A4:[210*unit,297*unit],A3:[297*unit,420*unit],Letter:[612,792],original:[item.w*.75,item.h*.75]})[$('paper').value]
 const horizontal=$('orientation').value==='auto'?item.w>item.h:$('orientation').value==='landscape'
 if((w>h)!==horizontal)[w,h]=[h,w]
 const margin=+$('margin').value*unit
 if(!$('margin').checkValidity()||Math.min(w,h)<=2*margin)throw Error('Kenar boşluğu sayfa boyutuna uygun değil.')
 const scale=Math.min((w-2*margin)/item.w,(h-2*margin)/item.h),W=item.w*scale,H=item.h*scale
 const img=await createImageBitmap(item.file),cv=document.createElement('canvas')
 cv.width=item.w;cv.height=item.h
 const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,item.w,item.h);ctx.drawImage(img,0,0);img.close()
 const blob=await new Promise(done=>cv.toBlob(done,'image/png'));cv.width=1
 if(!blob)throw Error('Görsel boyutu tarayıcı sınırını aştı.')
 const pic=new m.Image(new Uint8Array(await blob.arrayBuffer()))
 try{
 const res=doc.newDictionary(),xo=doc.newDictionary()
 xo.put('Pic',doc.addImage(pic));res.put('XObject',xo)
 doc.insertPage(-1,doc.addPage([0,0,w,h],0,res,'q '+[W,0,0,H,(w-W)/2,(h-H)/2].map(x=>x.toFixed(5)).join(' ')+' cm /Pic Do Q'))
 }finally{pic.destroy()}
}
$('cancelConversion').onclick=()=>{stop=true}
$('runConversion').onclick=async()=>{
 if(!conversions.length||busy)return
 busy=true;stop=false;convertLock(true);$('cancelConversion').hidden=false
 const out=new m.PDFDocument()
 let error=''
 try{
 const count=conversions.reduce((n,f)=>n+f.count,0)
 let bytes
 if(!imageInput&&conversions.length===1)bytes=conversions[0].bytes
 else{
 for(const [i,item] of conversions.entries()){
 $('convertInfo').textContent='Hazırlanıyor · '+(i+1)+' / '+conversions.length
 await tick();cancelled()
 if(imageInput)await addPicture(out,item)
 else{
 const src=sourceDoc(item.bytes)
 try{appendPages(out,src,Array.from({length:item.count},(_,j)=>j))}finally{src.destroy()}
 }
 }
 cancelled();bytes=writePDF(out,count)
 }
 if(imageInput){
 downloadBytes(bytes,(clean($('pictureName').value)||'Görseller')+'.pdf')
 error=count+' sayfalık PDF hazır. İndirme başlatıldı.'
 }else{
 const base=conversions.length===1?conversions[0].name:'Görsel'
 const current=conversions.length===1&&conversions[0].active?page:0
 $('convertDlg').close();openSplit(bytes,current,count,base,'jpg')
 }
 }catch(e){error=e.message}
 finally{
 out.destroy();busy=false;stop=false;convertLock(false);$('cancelConversion').hidden=true
 if(error)$('convertInfo').textContent=error
 }
}

const printStyles=document.createElement('style')
document.head.append(printStyles)
let printUrls=[]
function clearPrint(){
 $('printRoot').replaceChildren();printStyles.textContent=''
 for(const url of printUrls)URL.revokeObjectURL(url)
 printUrls=[]
}
window.addEventListener('afterprint',clearPrint)
function openPrint(){
 if(!data||busy||document.querySelector('dialog[open]')||!readyForExport())return
 clearPrint()
 $('printTitle').textContent=filename+' · '+total+' sayfa'
 $('printScope').options[1].textContent='Geçerli sayfa ('+(page+1)+')'
 $('printScope').value='all';$('printRange').hidden=true;$('printRange').value=''
 $('printStatus').textContent='';$('printDlg').showModal()
}
$('printBtn').onclick=openPrint
$('printScope').onchange=()=>{
 $('printRange').hidden=$('printScope').value!=='custom'
 if(!$('printRange').hidden)$('printRange').focus()
}
$('printDlg').oncancel=e=>{if(busy)e.preventDefault()}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='p'&&data){
 e.preventDefault()
 if(!e.repeat)openPrint()
 }
})
function printSelection(){
 return $('printScope').value==='all'?Array.from({length:total},(_,i)=>i):$('printScope').value==='current'?[page]:ranges($('printRange').value,total)
}
$('nativePrint').onclick=()=>{
 try{
 const indices=printSelection()
 let bytes=data
 if($('printScope').value!=='all'){
 const out=new m.PDFDocument(),src=sourceDoc(data)
 try{appendPages(out,src,indices);bytes=writePDF(out,indices.length)}
 finally{out.destroy();src.destroy()}
 }
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
 const tab=window.open(url,'_blank')
 if(!tab){URL.revokeObjectURL(url);throw Error('PDF önizlemesi için yeni sekmelere izin ver.')}
 tab.opener=null;setTimeout(()=>URL.revokeObjectURL(url),300000)
 $('printStatus').textContent='PDF yeni sekmede açıldı. Görüntüleyicide Yazdır düğmesini kullan.'
 }catch(e){$('printStatus').textContent=e.message}
}
$('cancelPrint').onclick=()=>{stop=true}
$('doPrint').onclick=async()=>{
 if(busy)return
 clearPrint();busy=true;stop=false
 const controls=$('printDlg').querySelectorAll('select,input,button:not(#cancelPrint)')
 controls.forEach(el=>el.disabled=true);$('cancelPrint').hidden=false
 const doc=new m.PDFDocument(data)
 try{
 const indices=printSelection(),dpi=+$('printDpi').value,rules=[]
 for(const [i,index] of indices.entries()){
 $('printStatus').textContent='Baskı hazırlanıyor · '+(i+1)+' / '+indices.length
 await tick();cancelled()
 const p=doc.loadPage(index)
 try{
 const [x,y,r,b]=p.getBounds(),w=(r-x).toFixed(3),h=(b-y).toFixed(3)
 const png=await raster(p,dpi,'png',100)
 const url=URL.createObjectURL(new Blob([png],{type:'image/png'}));printUrls.push(url)
 const section=document.createElement('section'),img=new Image()
 img.src=url;img.alt='Sayfa '+(index+1)
 section.append(img);$('printRoot').append(section)
 const id='leaf'+i
 if(!i)rules.push('@page {size: '+w+'pt '+h+'pt; margin:0;}')
 rules.push('@page '+id+' {size: '+w+'pt '+h+'pt; margin:0;} #printRoot section:nth-child('+(i+1)+'){page:'+id+';width:99.5%;height:1pt;margin:auto;position:relative;overflow:visible;}')
 await img.decode()
 }finally{p.destroy()}
 }
 cancelled()
 printStyles.textContent='#printRoot img {position:absolute;top:0;left:0;height:auto;}'+rules.join('\n')
 $('printDlg').close()
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 window.print()
 }catch(e){clearPrint();$('printStatus').textContent=e.message;if(!$('printDlg').open)$('printDlg').showModal()}
 finally{doc.destroy();busy=false;stop=false;controls.forEach(el=>el.disabled=false);$('cancelPrint').hidden=true}
}

import * as Word from 'docx'
import ExcelJS from 'exceljs/dist/exceljs.min.js'
function openFeature(id){
 if(!readyForExport())return false
 $(id).showModal();$(id).scrollTop=0;return true
}
function allRange(){return total===1?'1':'1-'+total}
for(const id of ['officeDlg','markDlg','compressDlg'])$(id).oncancel=e=>{if(busy)e.preventDefault()}
$('office').onclick=()=>{
 if(!openFeature('officeDlg'))return
 $('officePages').value=allRange();officeMode()
}
function officeMode(){
 const excel=$('officeType').value==='xlsx'
 $('figuresLabel').hidden=excel;$('numLabel').hidden=!excel
 $('officeSave').textContent=excel?'Excel indir':'Word indir'
 $('officeHint').textContent=excel?'Her PDF sayfası ayrı bir çalışma sayfasına aktarılır. Görsel grafikler veri tablosuna çevrilmez.':'Metinler, tablolar ve görseller okuma sırasına göre aktarılır. Sayfa düzeni Word’de değişebilir.'
 $('officeStatus').textContent='';$('gridPreview').replaceChildren()
}
$('officeFields').onchange=officeMode
$('officeDlg').onclose=officeMode
function officeRows(items){
 const bands=[]
 for(const a of items.sort((a,b)=>a.origin[1]-b.origin[1])){
 const y=a.origin[1],last=bands.at(-1)
 if(last&&Math.abs(last.y-y)<=Math.max(1.2,Math.min(a.size,last.size)*.38))last.cells.push(a)
 else bands.push({y,size:a.size,cells:[a]})
 }
 for(const row of bands){
 row.cells.sort((a,b)=>a.box[0]-b.box[0])
 const cells=[]
 for(const c of row.cells){
 const prev=cells.at(-1)
 if(prev&&c.box[0]-prev.box[2]<Math.min(c.size,prev.size)*.38&&c.box[0]>=prev.box[2]-.5){
 prev.text+=' '+c.text;prev.box[2]=c.box[2]
 }else cells.push(c)
 }
 row.cells=cells
 }
 return bands
}
async function extractOffice(doc,index,excel){
 const p=doc.loadPage(index),[x,y,r,b]=p.getBounds()
 try{
 let items=read(p,false).map(a=>({...a,text:a.text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'').trim()})).filter(a=>a.text)
 let scan=false
 if(!items.length&&$('officeOCR').checked){
 await ensureOCR();cancelled()
 const cv=pageCanvas(p,3),sx=(r-x)/cv.width,sy=(b-y)/cv.height
 const {data:result}=await worker.recognize(cv,{tessedit_pageseg_mode:'3'},{blocks:true})
 scan=true
 for(const block of result.blocks||[])for(const par of block.paragraphs)for(const line of par.lines){
 for(const w of line.words){
 const {x0,y0,x1,y1}=w.bbox,box=[x+x0*sx,y+y0*sy,x+x1*sx,y+y1*sy]
 if(w.text.trim())items.push({text:w.text.trim(),box,origin:[box[0],box[3]],size:Math.max(6,(y1-y0)*sy*1.3)})
 }
 }
 cv.width=1
 }
 const rows=officeRows(items),images=[]
 if(!excel&&$('figures').checked){
 const boxes=[],st=p.toStructuredText('preserve-images')
 st.walk({onImageBlock(rect){
 if(rect[2]-rect[0]>20&&rect[3]-rect[1]>15)boxes.push(rect)
 }})
 st.destroy()
 if(boxes.length){
 const cv=pageCanvas(p,2),sx=cv.width/(r-x),sy=cv.height/(b-y)
 for(const [l,t,R,B] of boxes){
 if((R-l)*(B-t)>.8*(r-x)*(b-y)&&rows.length)continue
 const crop=document.createElement('canvas')
 crop.width=Math.ceil((R-l)*sx);crop.height=Math.ceil((B-t)*sy)
 const ctx=crop.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height)
 ctx.drawImage(cv,(x-l)*sx,(y-t)*sy)
 const blob=await new Promise(res=>crop.toBlob(res,'image/png'))
 images.push({y:t,w:R-l,h:B-t,bytes:new Uint8Array(await blob.arrayBuffer())})
 }
 cv.width=1
 }
 }
 return {index,rows,images,scan}
 }finally{p.destroy()}
}
function putPreview(result){
 const root=$('gridPreview');root.replaceChildren()
 const table=document.createElement('table')
 for(const row of result.rows.slice(0,80)){
 const tr=table.insertRow()
 for(const c of row.cells)tr.insertCell().textContent=c.text
 }
 root.append(table)
}
function numericCell(cell,s){
 cell.value=s
 if(!$('asNumber').checked||!/^%?[+−-]?(?:0|[1-9]\d*)(?:[.,]\d+)?%?$/.test(s)||s.replace(/\D/g,'').length>15)return
 const raw=s.replaceAll('%','').replace('−','-').replace(',','.'),pct=s.includes('%')
 const decimals=raw.split('.')[1]?.length||0
 cell.value=Number(raw)/(pct?100:1)
 cell.numFmt='0'+(decimals?'.'+'0'.repeat(decimals):'')+(pct?'%':'')
}
async function spreadsheet(results){
 const wb=new ExcelJS.Workbook()
 for(const result of results){
 const sheet=wb.addWorksheet('Sayfa '+(result.index+1))
 const max=Math.max(1,...result.rows.map(row=>row.cells.length))
 const widths=Array(max).fill(10)
 const firstHeader=result.rows.findIndex((row,i)=>row.cells.length>=2&&result.rows[i+1]?.cells.length===row.cells.length)
 for(const [i,row] of result.rows.entries()){
 const line=sheet.getRow(i+1),isTitle=i===0&&row.cells.length===1,band=row.cells.length>1&&row.cells.length===result.rows[i+1]?.cells.length&&row.cells.length!==result.rows[i-1]?.cells.length
 if(row.cells.length===1&&max>1)sheet.mergeCells(i+1,1,i+1,max)
 let height=isTitle?29:20
 for(const [j,c] of row.cells.entries()){
 const cell=line.getCell(j+1)
 numericCell(cell,c.text)
 const dark=isTitle||band
 cell.font={name:'Calibri',size:isTitle?14:11,bold:dark||!!c.bold,color:{argb:dark?'FFFFFFFF':'FF192D47'}}
 cell.alignment={vertical:'middle',wrapText:true,horizontal:typeof cell.value==='number'?'right':'left'}
 cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:isTitle?'FF173861':band?'FF22689A':i%2?'FFF0F6FA':'FFFFFFFF'}}
 if(row.cells.length>1||max===1)widths[j]=Math.min(60,Math.max(widths[j],c.text.length*1.15+3))
 height=Math.max(height,17*Math.ceil(c.text.length/(row.cells.length>1?49:Math.max(12,50*max))))
 }
 line.height=Math.min(405,height)
 }
 widths.forEach((w,i)=>sheet.getColumn(i+1).width=w)
 if(firstHeader>=0&&firstHeader<5)sheet.views=[{state:'frozen',ySplit:firstHeader+1}]
 sheet.pageSetup={orientation:max>5?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0}
 }
 return new Uint8Array(await wb.xlsx.writeBuffer())
}
async function wordFile(results){
 const {Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,Document,Packer}=Word
 const sections=[]
 for(const result of results){
 const children=[],items=[...result.rows,...result.images].sort((a,b)=>a.y-b.y)
 for(let i=0;i<items.length;){
 const item=items[i++]
 if(item.bytes){
 const ratio=Math.min(660/item.w,880/item.h,1.3)
 children.push(new Paragraph({spacing:{after:70},children:[new ImageRun({type:'png',data:item.bytes,transformation:{width:Math.round(item.w*ratio),height:Math.round(item.h*ratio)}})]}))
 continue
 }
 const group=[item],n=item.cells.length
 if(n>=2)while(i<items.length&&items[i].cells?.length===n&&items[i].y-group.at(-1).y<Math.max(35,item.size*3))group.push(items[i++])
 if(group.length<2||n>40){
 const c=item.cells[0],title=children.length===0
 children.push(new Paragraph({spacing:{after:75},children:[new TextRun({text:item.cells.map(c=>c.text).join('    '),font:'Calibri',size:title?29:Math.min(42,Math.max(18,Math.round(c.size*2))),bold:title||c.bold,italics:c.italic,color:title?'173861':'243850'})]}))
 continue
 }
 const weights=item.cells.map((c,j)=>Math.max(5,Math.min(42,Math.max(...group.map(row=>row.cells[j].text.length))+2)))
 const sum=weights.reduce((a,b)=>a+b,0),widths=weights.map(w=>Math.floor(10400*w/sum))
 children.push(new Table({width:{size:10400,type:WidthType.DXA},columnWidths:widths,layout:Word.TableLayoutType.FIXED,
 rows:group.map((row,k)=>new TableRow({tableHeader:k===0,children:row.cells.map((c,j)=>new TableCell({
 width:{size:widths[j],type:WidthType.DXA},shading:{fill:k===0?'225A85':k%2?'F1F6FA':'FFFFFF'},
 margins:{top:35,bottom:35,left:50,right:50},
 children:[new Paragraph({spacing:{after:0},children:[new TextRun({text:c.text,font:'Calibri',size:n>6?16:18,bold:k===0,color:k===0?'FFFFFF':'172D42'})]})]
 }))}))}))
 children.push(new Paragraph({spacing:{after:0,line:60},text:''}))
 }
 if(!children.length)children.push(new Paragraph(''))
 sections.push({properties:{page:{size:{width:11906,height:16838},margin:{top:650,bottom:650,left:720,right:720}}},children})
 }
 const blob=await Packer.toBlob(new Document({sections}))
 return new Uint8Array(await blob.arrayBuffer())
}
$('officeStop').onclick=()=>stop=true
async function officeConvert(previewOnly){
 if(busy)return
 const ext=$('officeType').value,excel=ext==='xlsx',status=$('officeStatus')
 busy=true;stop=false;$('officeStop').hidden=false
 $('officeFields').disabled=$('officePreview').disabled=$('officeSave').disabled=true
 const doc=new m.PDFDocument(data)
 try{
 const indices=ranges($('officePages').value,total),results=[]
 for(const i of previewOnly?indices.slice(0,1):indices){
 status.textContent=(i+1)+'. sayfa okunuyor…'
 await tick();cancelled()
 results.push(await extractOffice(doc,i,excel))
 }
 cancelled();putPreview(results[0])
 if(!previewOnly){
 status.textContent='Dosya oluşturuluyor…';await tick()
 const bytes=excel?await spreadsheet(results):await wordFile(results)
 cancelled();downloadBytes(bytes,(clean(filename)||'Belge')+'.'+ext)
 }
 const empty=results.filter(r=>!r.rows.length).length,scans=results.filter(r=>r.scan).length
 status.textContent=(previewOnly?'İlk seçili sayfadan metin önizlemesi. ':results.length+' sayfa işlendi. İndirme başlatıldı. ')+(scans?scans+' sayfada OCR kullanıldı. ':'')+(empty?empty+' sayfada metin bulunamadı.':'')
 }catch(e){console.error(e);status.textContent=e.message}
 finally{doc.destroy();busy=false;stop=false;$('officeStop').hidden=true;$('officeFields').disabled=$('officePreview').disabled=$('officeSave').disabled=false}
}
$('officePreview').onclick=()=>officeConvert(true)
$('officeSave').onclick=()=>officeConvert(false)

let logoBytes,proofTimer,markIndex=0,logoLoading=false
const fixed=n=>Number(n).toFixed(5)
function markedPage(doc,n,ordinal,count,refs){
 const p=doc.loadPage(n),[x,y,r,b]=p.getBounds(),w=r-x,h=b-y,obj=p.getObject()
 const res=copy(doc,obj.getInheritable('Resources'))
 const unique=(category,prefix,ref)=>{
 const sub=copy(doc,res.get(category));let k=1
 while(!sub.get(prefix+k).isNull())k++
 sub.put(prefix+k,ref);res.put(category,sub);return '/'+prefix+k
 }
 let ops='\nq '+m.Matrix.invert(p.getTransform()).map(fixed).join(' ')+' cm\n'
 const font=variants.SansBold
 let fontKey
 function textOp(value,pt,left,baseline,max,alignment=0,color='0.15 0.23 0.34'){
 if(!value)return ''
 if(!fontKey)fontKey=unique('Font','PAStamp',refs.font??=doc.addFont(font))
 const ids=Array.from(value.normalize('NFC'),c=>font.encodeCharacter(c.codePointAt(0)))
 if(ids.includes(0))throw Error('Metinde desteklenmeyen bir karakter var.')
 const units=ids.reduce((a,g)=>a+font.advanceGlyph(g),0),size=Math.min(pt,max/units)
 if(!Number.isFinite(size)||size<1)throw Error('Metni kısalt veya daha geniş bir alan seç.')
 const offset=left-alignment*size*units
 return 'BT '+fontKey+' '+fixed(size)+' Tf '+color+' rg 1 0 0 -1 '+fixed(offset)+' '+fixed(baseline===null?.34*size:baseline)+' Tm <'+ids.map(g=>g.toString(16).padStart(4,'0')).join('')+'> Tj ET\n'
 }
 const water=$('water').value
 if(water!=='none'){
 const alpha=+$('opacity').value/100,angle=+$('angle').value*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
 const state=doc.newDictionary();state.put('ca',alpha);state.put('CA',alpha)
 const key=unique('ExtGState','PAFade',state)
 ops+='q '+key+' gs '+[c,s,-s,c,x+w/2,y+h/2].map(fixed).join(' ')+' cm\n'
 const width=w*(+$('extent').value)/100
 if(water==='text'){
 const value=$('waterText').value.trim()
 if(!value)throw Error('Filigran metnini gir.')
 const color=$('ink').value.slice(1).match(/../g).map(a=>fixed(parseInt(a,16)/255)).join(' ')
 ops+=textOp(value,Math.min(w,h)*.28,0,null,Math.min(width,h/(Math.abs(s)+.01)*.87),.5,color)
 }else{
 if(!logoBytes||logoLoading)throw Error('Önce bir logo seç.')
 if(!refs.image){
 const image=new m.Image(logoBytes)
 refs.ratio=image.getHeight()/image.getWidth();refs.image=doc.addImage(image);image.destroy()
 }
 const key=unique('XObject','PALogo',refs.image)
 const a=Math.min(width,w*.95/(Math.abs(c)+refs.ratio*Math.abs(s)),h*.95/(Math.abs(s)+refs.ratio*Math.abs(c))),d=a*refs.ratio
 ops+=[a,0,0,-d,-a/2,d/2].map(fixed).join(' ')+' cm '+key+' Do\n'
 }
 ops+='Q\n'
 }
 const num=$('numbered').checked,pos=$('numberPos').value,side=pos[1],edge=Math.min(24,w*.08),fs=Math.min(10,w/28,h/28)
 const edgePix=p.toPixmap(m.Matrix.scale(.32,.32),m.ColorSpace.DeviceRGB,false)
 const pixels=edgePix.getPixels(),pw=edgePix.getWidth(),ph=edgePix.getHeight()
 function contrast(at,baseline){
 const row=Math.max(0,Math.min(ph-1,Math.round(ph*(baseline-y-fs*.35)/h)))
 const start=Math.round((at-x)/w*pw)
 const levels=[]
 for(let i=Math.max(0,start-3);i<Math.min(start+9,pw);i++){
 const k=(row*pw+i)*3
 levels.push(.21*pixels[k]+.72*pixels[k+1]+.07*pixels[k+2])
 }
 return levels.sort((a,b)=>a-b)[Math.floor(levels.length/2)]<135?'1 1 1':'0.15 0.23 0.34'
 }
 try{for(const top of [true,false]){
 const value=$(top?'topLine':'bottomLine').value.trim(),has=num&&pos[0]===(top?'t':'b')
 const baseline=top?y+fs*1.7:b-fs*1.1,space=w-2*edge
 const room=has?side==='c'?space*.36:space*.69:space
 const start=has&&side==='l'?x+edge+space*.31:x+edge
 ops+=textOp(value,fs,start,baseline,room,0,contrast(start,baseline))
 if(has){
 const no=+$('startNo').value,style=$('numberStyle').value
 const label=style==='page'?'Sayfa '+(no+ordinal):style==='total'?(no+ordinal)+' / '+(no+count-1):String(no+ordinal)
 const factor=side==='r'?1:side==='c'?.5:0
 ops+=textOp(label,fs,x+edge+space*factor,baseline,space*.25,factor,contrast(x+edge+space*factor,baseline))
 }
 }}finally{edgePix.destroy()}
 obj.put('Resources',res)
 const all=doc.newArray(),old=obj.get('Contents')
 all.push(doc.addStream('q\n',{}))
 if(old.isArray())old.forEach(a=>all.push(a));else if(!old.isNull())all.push(old)
 all.push(doc.addStream('\nQ '+ops+'Q\n',{}));obj.put('Contents',all)
 p.destroy()
}
function marks(apply=false){
 clearTimeout(proofTimer)
 const doc=new m.PDFDocument(data)
 try{
 const ids=ranges($('markPages').value,total)
 if($('numbered').checked&&(!$('startNo').value||!$('startNo').checkValidity()))throw Error('Geçerli bir başlangıç numarası gir.')
 if(!$('numbered').checked&&!$('topLine').value.trim()&&!$('bottomLine').value.trim()&&$('water').value==='none')throw Error('En az bir işlem seç.')
 markIndex=Math.max(0,Math.min(markIndex,ids.length-1))
 const refs={}
 if(apply)ids.forEach((n,i)=>markedPage(doc,n,i,ids.length,refs))
 else markedPage(doc,ids[markIndex],markIndex,ids.length,refs)
 const bytes=writePDF(doc,total)
 if(apply){
 commit(bytes,ids[markIndex]);$('markDlg').close()
 $('progress').textContent=ids.length+' sayfaya uygulandı. Geri al ile kaldırabilirsin.'
 }else{
 const verify=new m.PDFDocument(bytes)
 try{$('markView').replaceChildren(pageCanvas(verify.loadPage(ids[markIndex]),1.4))}finally{verify.destroy()}
 $('markCount').textContent='Sayfa '+(ids[markIndex]+1)
 $('markPrev').disabled=!markIndex;$('markNext').disabled=markIndex===ids.length-1
 $('markStatus').textContent=ids.length+' sayfa seçili.';$('markApply').disabled=false
 }
 }catch(e){$('markStatus').textContent=e.message;$('markView').replaceChildren();$('markApply').disabled=true}
 finally{doc.destroy()}
}
function scheduleProof(){
 const type=$('water').value
 $('markOptions').hidden=type==='none';$('waterLogo').hidden=type!=='logo';$('markText').hidden=type!=='text'
 $('numberOptions').hidden=!$('numbered').checked
 $('angleVal').textContent=$('angle').value+'°';$('alphaVal').textContent='%'+$('opacity').value;$('extentVal').textContent='%'+$('extent').value
 clearTimeout(proofTimer);$('markApply').disabled=true
 proofTimer=setTimeout(()=>marks(),160)
}
$('mark').onclick=()=>{
 if(!openFeature('markDlg'))return
 $('markPages').value=allRange();markIndex=page;scheduleProof()
}
$('markDlg').onclose=()=>{clearTimeout(proofTimer);$('markView').replaceChildren()}
$('markFields').oninput=e=>{
 if(e.target===$('markPages'))markIndex=0
 if(e.target===$('preset'))$('waterText').value=e.target.value
 scheduleProof()
}
$('waterLogo').onchange=async e=>{
 const f=e.target.files[0];logoBytes=null
 if(!f)return
 logoLoading=true
 try{
 const image=await createImageBitmap(f),cv=document.createElement('canvas')
 cv.width=image.width;cv.height=image.height;cv.getContext('2d').drawImage(image,0,0);image.close()
 const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'))
 logoBytes=new Uint8Array(await blob.arrayBuffer())
 }catch{$('markStatus').textContent='Logo okunamadı.'}
 finally{logoLoading=false;if($('markDlg').open)scheduleProof()}
}
$('markApply').onclick=()=>marks(true)
$('markPrev').onclick=()=>{markIndex--;marks()}
$('markNext').onclick=()=>{markIndex++;marks()}

let compressed
const byteSize=n=>new Intl.NumberFormat('tr-TR',{maximumFractionDigits:1}).format(n/1024)+' KB'
function clearCompression(){
 compressed=null;$('compressedSave').disabled=true
 $('compareSizes').textContent='Mevcut boyut · '+byteSize(data.length)
 $('compressStatus').textContent=''
}
$('compress').onclick=()=>{if(openFeature('compressDlg'))clearCompression()}
$('level').onchange=clearCompression
$('compressDlg').oncancel=e=>{if(busy)e.preventDefault()}
$('compressDlg').onclose=()=>{compressed=null}
function compressImages(doc,quality){
 let changed=0
 const seen=new Set()
 function visit(resources){
 const xo=resources.get('XObject')
 if(!xo.isDictionary())return
 xo.forEach(ref=>{
 const id=ref.asIndirect()
 if(!id||seen.has(id))return
 seen.add(id)
 if(ref.get('Subtype').asName()==='Form'){visit(ref.get('Resources'));return}
 if(ref.get('Subtype').asName()!=='Image'||!ref.get('SMask').isNull()||!ref.get('Mask').isNull()||!ref.get('Decode').isNull())return
 if(!ref.get('ColorSpace').isName()||!['DeviceRGB','DeviceGray'].includes(ref.get('ColorSpace').asName())||ref.get('BitsPerComponent').asNumber()!==8)return
 const pixels=ref.get('Width').asNumber()*ref.get('Height').asNumber()
 if(pixels<20000||pixels>50000000)return
 const img=doc.loadImage(ref),pix=img.toPixmap()
 try{
 const jpg=pix.asJPEG(quality).slice()
 if(jpg.length>=ref.get('Length').asNumber())return
 ref.delete('DecodeParms');ref.put('Filter',doc.newName('DCTDecode'));ref.writeRawStream(jpg);changed++
 }finally{pix.destroy();img.destroy()}
 })
 }
 for(let i=0;i<doc.countPages();i++)visit(doc.findPage(i).getInheritable('Resources'))
 return changed
}
$('tryCompress').onclick=async()=>{
 clearCompression();busy=true;$('level').disabled=$('tryCompress').disabled=true
 $('compressStatus').textContent='Boyut karşılaştırılıyor…';await tick()
 const doc=new m.PDFDocument(data)
 try{
 const quality=+$('level').value
 const count=quality?compressImages(doc,quality):0
 const buf=doc.saveToBuffer('garbage=4,compress,compress-fonts,compress-images')
 const bytes=buf.asUint8Array().slice();buf.destroy()
 const verify=new m.PDFDocument(bytes)
 try{
 if(verify.countPages()!==total)throw Error('Sayfa sayısı doğrulanamadı.')
 for(let i=0;i<total;i++){
 const p=verify.loadPage(i),pix=p.toPixmap(m.Matrix.scale(.2,.2),m.ColorSpace.DeviceRGB,false)
 pix.destroy();p.destroy()
 }
 }finally{verify.destroy()}
 const gain=100*(1-bytes.length/data.length)
 $('compareSizes').textContent=byteSize(data.length)+' → '+byteSize(bytes.length)
 if(gain>0){
 compressed=bytes;$('compressedSave').disabled=false
 $('compressStatus').textContent=(gain<.1?'%0,1’den az':'%'+gain.toFixed(1).replace('.',','))+' küçülme. '+(quality?count+' görsel yeniden sıkıştırıldı.':'Görseller yeniden örneklenmedi.')
 }else $('compressStatus').textContent='Bu ayarda dosya küçülmedi. Mevcut belge korundu.'
 }catch(e){console.error(e);$('compressStatus').textContent=e.message}
 finally{doc.destroy();busy=false;$('level').disabled=$('tryCompress').disabled=false}
}
$('compressedSave').onclick=()=>{if(compressed)downloadBytes(compressed,filename+'-sikistirilmis.pdf')}

// Excel → PDF mail merge
const MM=72/25.4
let book,template,fieldDrag,sizes=[],columns=[],records=[],slots=[],chosen,pending,record=0,mp=0,gesture,paintTimer
const stage=$('mailSheet')
function tell(s,error=false){
 $('mailStatus').textContent=s;$('mailStatus').classList.toggle('error',error)
}
function cellString(cell){
 let value=cell.value
 if(value==null)return ''
 if(typeof value==='object'&&('formula' in value||'sharedFormula' in value)){
 value=cell.result
 if(value==null)throw Error(cell.address+' hücresinde formül sonucu yok. Excel’de yeniden hesaplayıp kaydet.')
 }
 if(value instanceof Date)return new Intl.DateTimeFormat('tr-TR',{day:'2-digit',month:'2-digit',year:'numeric',timeZone:'UTC'}).format(value)
 if(value?.richText)value=value.richText.map(a=>a.text).join('')
 else if(value?.text!=null)value=value.text
 else if(value?.error)throw Error(cell.address+' hücresinde Excel hatası var.')
 if(typeof value==='number'){
 const fmt=(cell.numFmt||'').split(';')[0]
 if(/^0{2,}$/.test(fmt)&&Number.isInteger(value)&&value>=0)return String(value).padStart(Math.min(fmt.length,100),'0')
 const decimal=fmt.match(/\.(0+)/),percent=fmt.includes('%')
 const digits=decimal?Math.min(16,decimal[1].length):0
 return (percent?'%':'')+new Intl.NumberFormat('tr-TR',{minimumFractionDigits:digits,maximumFractionDigits:decimal||percent?digits:15,useGrouping:false}).format(value*(percent?100:1))
 }
 return String(value).replace(/\r\n?/g,'\n').replace(/\t/g,' ').trim()
}
function parseSheet(){
 records=[];columns=[];pending=null;record=0;chosen=null
 try{
 const ws=book?.worksheets[+$('mailTab').value],head=+$('mailHeader').value
 if(!ws||!Number.isInteger(head)||head<1||head>ws.rowCount)throw Error('Geçerli bir başlık satırı seç.')
 const keys=new Set()
 ws.getRow(head).eachCell((cell,col)=>{
 const name=cellString(cell)
 if(!name)return
 if(keys.has(name))throw Error('Aynı başlık iki kez kullanılmış. Excel’de ayırman gerekiyor — '+name)
 keys.add(name);columns.push({name,col})
 })
 if(!columns.length)throw Error('Bu satırda başlık bulunamadı.')
 ws.eachRow((row,no)=>{
 if(no<=head)return
 const values=new Map(columns.map(c=>[c.name,cellString(row.getCell(c.col))]))
 if([...values.values()].some(Boolean))records.push({no,values})
 })
 if(!records.length)throw Error('Başlıkların altında veri bulunamadı.')
 const lost=slots.filter(f=>!keys.has(f.key)).length
 if(lost)tell(lost+' alan bu sayfada bulunamadı. Alanları kaldır veya doğru Excel sayfasını seç.',true)
 else tell('Sütun adını şablona sürükle veya önce sütuna, sonra yerine tıkla.')
 }catch(err){columns=[];records=[];tell(err.message,true)}
 resetSource();drawFields();previewMail()
}
$('mailFile').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 book=null;$('mailTab').replaceChildren();records=[];columns=[]
 mailLock(true,false);tell('Excel okunuyor…')
 try{
 const wb=new ExcelJS.Workbook()
 await wb.xlsx.load(await file.arrayBuffer())
 if(!wb.worksheets.length)throw Error()
 book=wb;wb.worksheets.forEach((ws,i)=>$('mailTab').add(new Option(ws.name,String(i))))
 $('mailHeader').value=1;parseSheet()
 }catch{tell('Excel açılamadı. Parolasız bir .xlsx dosyası seç.',true);resetSource();drawFields();previewMail()}
 finally{mailLock(false);e.target.value=''}
}
$('mailTab').onchange=$('mailHeader').onchange=parseSheet
function fitStage(){
 if(!sizes[mp])return
 const [w,h]=sizes[mp],paper=$('mailPaper')
 const z=Math.min((paper.clientWidth-(showLines()?58:12))/w,(paper.clientHeight-(showLines()?50:12))/h)
 stage.style.width=Math.max(1,w*z)+'px';stage.style.height=Math.max(1,h*z)+'px'
}
new ResizeObserver(()=>{if($('mailDialog').open)fitStage()}).observe($('mailPaper'))
function setSlot(f){
 const [w,h]=sizes[f.page]
 f.size=Math.min(Math.max(4,f.size),300,h/1.3)
 f.width=Math.min(w,Math.max(Math.min(8,w),f.width))
 f.x=Math.min(Math.max(0,f.x),w-f.width)
 f.kind=f.kind||'text'
 f.height=Math.max(1,Math.min(h,f.kind==='text'?f.size*1.25:f.kind==='qr'?f.width:f.height||60))
 if(f.kind==='qr'){f.width=f.height;f.x=Math.min(f.x,w-f.width)}
 f.y=Math.min(Math.max(0,f.y),h-f.height)
 return f
}
function newSlot(key,x,y,width,size=14){
 return setSlot({key,page:mp,x,y,width,size,font:'Sans',bold:false,italic:false,color:'#182440',align:0})
}
function updateControls(){
 const valid=!!records.length&&!!slots.length&&slots.every(f=>columns.some(c=>c.name===f.key))
 refreshTools();$('inspect').disabled=busy||!records.length||!slots.length
 $('mailOne').disabled=$('mailZip').disabled=$('mailProduce').disabled=busy||!valid
 $('nameField').disabled=busy||!columns.length
 $('layoutSave').disabled=busy||!slots.length
 $('layoutLoad').disabled=busy||!columns.length
 $('mailAll').disabled=!columns.length
 $('mailClear').disabled=!slots.some(f=>f.page===mp)
 $('mrBack').disabled=record<=0;$('mrNext').disabled=record>=records.length-1
 $('mpBack').disabled=mp===0;$('mpNext').disabled=mp===total-1
 $('mpCount').textContent='Şablon '+(mp+1)+' / '+total
 $('mrCount').textContent=records.length?'Kayıt '+(record+1)+' / '+records.length+' · Excel satırı '+records[record].no:'Henüz kayıt yok'
 $('mailStats').textContent=columns.length?columns.length+' alan · '+records.length+' / '+sourceRows.length+' kayıt · '+records.length*total+' çıktı sayfası':'Başlığın altındaki tümü boş satırlar atlanır.'
 $('mailHint').textContent=pending?'Yerleştirilecek alan · '+pending:selection().length?selection().length+' alan seçili':''
 stage.classList.toggle('pending',!!pending)
}
function formatControls(){
 $('mailFormat').disabled=!chosen||!!chosen.locked
 if(!chosen)return
 const f=chosen
 $('mailKind').value=f.kind
 $('mailHeight').value=(f.height/MM).toFixed(1)
 $('mailTextTools').hidden=!['text','wrap'].includes(f.kind)
 $('heightPanel').hidden=!['wrap','photo','bar'].includes(f.kind)
 $('typeHelp').textContent=({wrap:'Metin kutu içinde satırlara bölünür.',photo:'Fotoğrafları üstteki dosya bölümünden seç. Görsel kırpılmadan ortalanır.',qr:'Hücre metni QR koda yazılır. Kişisel verileri paylaşmadan önce kontrol et.',bar:'Code 128 için standart Latin harfleri, sayılar ve ASCII işaretleri kullan.'})[f.kind]||''
 $('mailBold').disabled=$('mailItalic').disabled=f.font.startsWith('user:')
 for(const k of ['X','Y','Width'])$('mail'+k).value=(f[k.toLowerCase()]/MM).toFixed(1)
 $('mailSize').value=+f.size.toFixed(1);$('mailFont').value=f.font;$('mailAlign').value=String(f.align)
 $('mailColor').value=f.color;$('mailBold').checked=f.bold;$('mailItalic').checked=f.italic
}
function drawFields(){
 $('mailColumns').replaceChildren()
 for(const c of columns){
 const el=button(c.name,()=>{
 pending=pending===c.name?null:c.name;$('mailHide').checked=false
 drawFields();overlaySlots()
 })
 el.draggable=true
 el.ondragstart=e=>{
 fieldDrag=c.name;e.dataTransfer.setData('text/plain',c.name);e.dataTransfer.effectAllowed='copy'
 }
 el.ondragend=()=>{fieldDrag=null}
 el.classList.toggle('pending',pending===c.name)
 $('mailColumns').append(el)
 }
 const list=$('mailPlaced');list.replaceChildren(new Option('Alan seç…',''))
 slots.forEach((f,i)=>list.add(new Option((f.locked?'◆ ':'')+(f.page+1)+'. sayfa · '+f.key,String(i))))
 list.value=chosen?String(slots.indexOf(chosen)):''
 formatControls();updateControls()
}
function slotPosition(el,f){
 const [w,h]=sizes[mp]
 Object.assign(el.style,{left:100*f.x/w+'%',top:100*f.y/h+'%',width:100*f.width/w+'%',height:100*f.height/h+'%'})
}
function overlaySlots(){
 stage.querySelectorAll('.slot,.ruler,.guide').forEach(el=>el.remove())
 if($('mailHide').checked)return
 drawRulers()
 for(const f of slots.filter(f=>f.page===mp)){
 const el=document.createElement('div');el.className='slot';el.title=f.key
 el.classList.toggle('active',chosen===f);el.classList.toggle('marked',otherSlots.has(f));el.classList.toggle('locked',!!f.locked);slotPosition(el,f)
 const knob=document.createElement('i');el.append(knob)
 if(!records[record]?.values.get(f.key)||f.kind==='photo'&&!photoFor(records[record]?.values.get(f.key))){
 const tag=document.createElement('span');tag.textContent=f.key+' · boş';el.append(tag)
 }
 el.onpointerdown=e=>{
 if(busy)return
 e.preventDefault();e.stopPropagation();pending=null
 if(e.ctrlKey||e.metaKey||e.shiftKey){
 const selected=selection()
 if(selected.includes(f))selected.splice(selected.indexOf(f),1)
 else selected.push(f)
 chosen=selected.pop()||null;otherSlots=new Set(selected)
 drawFields();overlaySlots();return
 }
 otherSlots.clear();chosen=f
 stage.querySelectorAll('.marked').forEach(a=>a.classList.remove('marked'))
 if(f.locked){drawFields();overlaySlots();return}
 stage.querySelectorAll('.active').forEach(a=>a.classList.remove('active'));el.classList.add('active')
 gesture={before:stateOf(),el,f,x:e.clientX,y:e.clientY,origin:{...f},resize:e.target===knob}
 stage.setPointerCapture(e.pointerId);drawFields()
 }
 stage.append(el)
 }
}
stage.ondragover=e=>{
 if(!fieldDrag||busy)return
 e.preventDefault();e.stopPropagation();e.dataTransfer.dropEffect='copy'
}
stage.ondrop=e=>{
 e.preventDefault();e.stopPropagation()
 if(!fieldDrag||busy)return
 pending=fieldDrag;fieldDrag=null;$('mailHide').checked=false;stage.onpointerdown(e)
}
stage.onpointerdown=e=>{
 if(!pending||busy)return
 const box=stage.getBoundingClientRect(),[w,h]=sizes[mp],x=(e.clientX-box.left)*w/box.width,y=(e.clientY-box.top)*h/box.height
 checkpoint();otherSlots.clear();chosen=newSlot(pending,x,y,Math.min(w*.44,Math.max(20,w-x)))
 slots.push(chosen);pending=null;drawFields();previewMail()
}
stage.onpointermove=e=>{
 if(!gesture)return
 const {el,f,x,y,origin,resize}=gesture,[w,h]=sizes[mp]
 const dx=(e.clientX-x)*w/stage.clientWidth,dy=(e.clientY-y)*h/stage.clientHeight
 if(resize)f.width=Math.min(w-f.x,origin.width+dx)
 else{f.x=origin.x+dx;f.y=origin.y+dy
 if(showLines()&&!e.altKey)for(const [axis,len] of [['x','width'],['y','height']]){
 let min=5*w/stage.clientWidth,delta=0
 for(const g of guides.filter(g=>g.page===mp&&g.axis===axis))for(const factor of [0,.5,1]){
 const d=g.at-f[axis]-factor*f[len]
 if(Math.abs(d)<min){min=Math.abs(d);delta=d}
 }
 f[axis]+=delta
 }
 }
 setSlot(f);slotPosition(el,f);formatControls()
}
stage.onpointerup=stage.onpointercancel=()=>{if(gesture){if(gesture.before!==stateOf())checkpoint(gesture.before);gesture=null;refreshTools();previewMail()}}
$('mailFormat').oninput=e=>{
 if(!chosen)return
 const f=chosen,t=e.target,k=t.id.slice(4).toLowerCase()
 if(t.type==='number'&&(!t.value||!Number.isFinite(t.valueAsNumber)))return
 if(lastEdit!==t){checkpoint();lastEdit=t}
 if(k==='kind'&&t.value!==f.kind){
 const w=sizes[f.page][0]
 if(t.value==='photo'){f.width=Math.min(w*.25,90);f.height=f.width*1.3}
 if(t.value==='qr')f.width=Math.min(w*.25,85)
 if(t.value==='bar'){f.width=Math.min(w*.48,170);f.height=52}
 if(t.value==='wrap')f.height=f.size*4.2
 }
 f[k]=t.type==='checkbox'?t.checked:['x','y','width','height'].includes(k)?+t.value*MM:['size','align'].includes(k)?+t.value:t.value
 setSlot(f);overlaySlots();clearTimeout(paintTimer);paintTimer=setTimeout(previewMail,120)
}
$('mailFormat').onchange=()=>{lastEdit=null;formatControls();refreshTools()}
$('mailCenter').onclick=()=>{checkpoint();chosen.x=(sizes[mp][0]-chosen.width)/2;chosen.align=.5;refreshTools();formatControls();previewMail()}
$('mailRemove').onclick=()=>{checkpoint();otherSlots.clear();slots=slots.filter(f=>f!==chosen);chosen=null;drawFields();previewMail()}
$('mailClear').onclick=()=>{
 if(!confirm('Bu sayfadaki kilitsiz alanlar kaldırılsın mı?'))return
 checkpoint();otherSlots.clear();slots=slots.filter(f=>f.page!==mp||f.locked);chosen=null;pending=null;drawFields();previewMail()
}
$('mailPlaced').onchange=e=>{
 otherSlots.clear();chosen=slots[e.target.value];if(chosen)mp=chosen.page
 pending=null;$('mailHide').checked=false;drawFields();previewMail()
}
$('mailHide').onchange=()=>{pending=null;drawFields();fitStage();overlaySlots()}
$('mailAll').onclick=()=>{
 const add=columns.filter(c=>!slots.some(f=>f.key===c.name&&f.page===mp))
 if(!add.length)return tell('Tüm alanlar bu sayfada mevcut.')
 const [w,h]=sizes[mp],step=Math.min(27,h*.86/add.length)
 if(step<6)return tell('Tüm alanlar sığmıyor. Alanları farklı şablon sayfalarına böl.',true)
 checkpoint();otherSlots.clear();for(const [i,c] of add.entries()){
 chosen=newSlot(c.name,.1*w,.07*h+step*i,.8*w,Math.min(14,step*.7))
 slots.push(chosen)
 }
 pending=null;$('mailHide').checked=false;drawFields();previewMail()
}
for(const [id,delta] of [['mpBack',-1],['mpNext',1],['mrBack',-1],['mrNext',1]])$(id).onclick=()=>{
 if(id.startsWith('mp')){otherSlots.clear();mp+=delta;chosen=null;pending=null}else record+=delta
 drawFields();previewMail()
}
function mailPage(out,map,refs,idx,row,proof=false){
 map.graftPage(-1,template,idx)
 const target=out.countPages()-1
 if(!row)return
 const p=out.loadPage(target)
 try{
 const obj=p.getObject(),res=copy(out,obj.getInheritable('Resources')),fs=copy(out,res.get('Font'))
 const [x,y]=p.getBounds()
 let ops=''
 const fontKeys=new Map()
 for(const f of slots){
 if(f.page!==idx)continue
 const str=row.values.get(f.key)?.normalize('NFC')
 if(['qr','bar','photo'].includes(f.kind)){
 try{ops+=graphic(out,res,refs,f,str||'',x,y)}
 catch(err){
 if(!proof)throw Error('Excel satırı '+row.no+' · '+f.key+' · '+err.message)
 tell('Excel satırı '+row.no+' · '+err.message,true)
 }
 continue
 }
 if(!str)continue
 const custom=f.font.startsWith('user:')
 const face=custom?f.font:f.font+((f.bold?'Bold':'')+(f.italic?'Italic':'')||'Regular')
 const font=custom?mergeFonts.get(face):variants[face]
 if(!font)throw Error('Özel yazı tipini yeniden yükle · '+f.font.slice(5))
 const {runs,size}=fitText(str,font,f,row)
 if(!fontKeys.has(face)){
 let n=1;while(!fs.get('PAMail'+n).isNull())n++
 if(!refs.has(face))refs.set(face,out.addFont(font))
 fs.put('PAMail'+n,refs.get(face));fontKeys.set(face,'PAMail'+n)
 }
 for(const [lineIndex,{ids,units}] of runs.entries()){
 if(!ids.length)continue
 const start=x+f.x+(f.width-size*units)*f.align
 const baseline=y+f.y+(f.kind==='wrap'?size*(.94+lineIndex*1.24):f.size*.625+size*.32)
 const color=f.color.slice(1).match(/../g).map(n=>fixed(parseInt(n,16)/255)).join(' ')
 ops+='BT /'+fontKeys.get(face)+' '+fixed(size)+' Tf '+color+' rg 1 0 0 -1 '+fixed(start)+' '+fixed(baseline)+' Tm <'+ids.map(n=>n.toString(16).padStart(4,'0')).join('')+'> Tj ET\n'
 }
 }
 if(!ops)return
 res.put('Font',fs);obj.put('Resources',res)
 const streams=out.newArray(),old=obj.get('Contents')
 streams.push(out.addStream('q\n',{}))
 if(old.isArray())old.forEach(s=>streams.push(s));else if(!old.isNull())streams.push(old)
 streams.push(out.addStream('\nQ q '+m.Matrix.invert(p.getTransform()).map(fixed).join(' ')+' cm\n'+ops+'Q\n',{}))
 obj.put('Contents',streams)
 }finally{p.destroy()}
}
function previewMail(){
 clearTimeout(paintTimer)
 if(!template)return
 const out=new m.PDFDocument(),map=out.newGraftMap()
 try{
 mailPage(out,map,new Map(),mp,records[record],true)
 const p=out.loadPage(0)
 stage.replaceChildren(pageCanvas(p,Math.min(2,1800/Math.max(...sizes[mp]))));p.destroy();fitStage();overlaySlots()
 }catch(e){
 const p=template.loadPage(mp)
 try{stage.replaceChildren(pageCanvas(p,Math.min(2,1800/Math.max(...sizes[mp]))));fitStage();overlaySlots()}finally{p.destroy()}
 tell(e.message,true)
 }
 finally{map.destroy();out.destroy()}
}
function mailLock(on,allowStop=true){
 busy=on;stop=false
 $('mailEditor').disabled=on;$('mailStop').hidden=!on||!allowStop
 $('mailDialog').querySelector('[data-close]').disabled=on
 updateControls()
}
$('mailStop').onclick=()=>stop=true
async function produceMail(one,zip=false){
 if(busy||!records.length||!slots.length)return
 const list=one?[records[record]]:records
 const out=new m.PDFDocument(),map=out.newGraftMap(),refs=new Map()
 mailLock(true)
 try{
 if(!one&&!(await scanRows(list,false)))return
 checkPhotos(list)
 const keys=[...new Set(slots.map(f=>f.key))]
 const empty=list.filter(row=>keys.every(k=>!row.values.get(k))).length
 if(empty&&!confirm(empty+' kaydın seçili alanları boş. Bu kayıtlar için de şablon üretilecek. Devam edilsin mi?')){tell('İşlem iptal edildi.');return}
 if(zip){
 const entries=Object.create(null),used=new Set()
 for(const [i,row] of list.entries()){
 tell((i+1)+' / '+list.length+' ayrı PDF hazırlanıyor…')
 if(i%3===0)await tick()
 cancelled()
 const single=new m.PDFDocument(),graft=single.newGraftMap(),fonts=new Map()
 try{
 for(let j=0;j<total;j++)mailPage(single,graft,fonts,j,row)
 const base=clean(row.values.get($('nameField').value)||'')||'Kayıt-'+pad(row.no)
 let name=base,n=1
 while(used.has(name.toLowerCase())||used.has(name.toLocaleLowerCase('tr-TR')))name=base+' ('+(++n)+')'
 used.add(name.toLowerCase());used.add(name.toLocaleLowerCase('tr-TR'))
 entries[name+'.pdf']=writePDF(single,total)
 }finally{graft.destroy();single.destroy()}
 }
 await tick();cancelled()
 downloadBytes(zipSync(entries,{level:0}),(clean(filename)||'Belge')+'-kayitlar.zip',true)
 tell(list.length+' PDF tek ZIP dosyasında hazır.');return
 }
 for(const [i,row] of list.entries()){
 if(i%5===0){tell((i+1)+' / '+list.length+' kayıt işleniyor…');await tick();cancelled()}
 for(let j=0;j<total;j++)mailPage(out,map,refs,j,row)
 }
 await tick();cancelled()
 const bytes=writePDF(out,list.length*total)
 downloadBytes(bytes,(clean(filename)||'Belge')+(one?'-deneme-'+list[0].no:'-birlestirilmis')+'.pdf')
 tell(list.length+' kayıt · '+list.length*total+' sayfalık PDF hazır. İndirme başlatıldı.')
 }catch(e){tell(e.message,true)}
 finally{map.destroy();out.destroy();mailLock(false)}
}
$('mailOne').onclick=()=>produceMail(true)
$('mailProduce').onclick=()=>produceMail(false)
$('layoutSave').onclick=()=>{
 const json=JSON.stringify({version:1,sizes,slots,guides},null,2)
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));link.download=(clean(filename)||'PDF')+'-yerlesim.json';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 tell('Sütun başlıkları, konumlar ve biçimler kaydedildi. Excel satırları yerleşime eklenmedi.')
}
$('layoutLoad').onclick=()=>$('layoutFile').click()
$('layoutFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 mailLock(true,false)
 try{
 const recipe=JSON.parse(await file.text())
 if(recipe.version!==1||recipe.sizes.length!==sizes.length||sizes.some((size,i)=>size.some((v,j)=>!(Math.abs(v-recipe.sizes[i][j])<.5))))throw Error('PDF sayfa sayısı veya boyutları yerleşime uymuyor.')
 const fresh=recipe.slots.map(f=>{
 if(!columns.some(c=>c.name===f.key))throw Error('Excel başlığı eksik · '+f.key)
 if(!Number.isInteger(f.page)||!sizes[f.page]||!(typeof f.font==='string'&&(['Sans','Serif','Mono'].includes(f.font)||f.font.startsWith('user:')))||![0,.5,1].includes(f.align)||!/^#[0-9a-f]{6}$/i.test(f.color)||![f.x,f.y,f.width,f.size].every(Number.isFinite))throw Error('Yerleşim biçimi geçersiz.')
 const {page,key,font,color,x,y,width,size,align}=f
 const kind=f.kind||'text'
 if(!['text','photo','wrap','qr','bar'].includes(kind)||!Number.isFinite(f.height??50))throw Error('Geçersiz alan türü veya yükseklik.')
 if(font.startsWith('user:')&&!mergeFonts.has(font))throw Error('Önce şu özel yazı tipini yükle · '+font.slice(5))
 return setSlot({page,key,font,color,x,y,width,size,align,kind,locked:f.locked===true,height:f.height,bold:!!f.bold,italic:!!f.italic})
 })
 if(!fresh.length)throw Error('Yerleşim boş.')
 const lines=(recipe.guides||[]).map(({page,axis,at})=>{
 if(!Number.isInteger(page)||!sizes[page]||!['x','y'].includes(axis)||!Number.isFinite(at)||at<0||at>sizes[page][axis==='x'?0:1])throw Error('Geçersiz kılavuz.')
 return {page,axis,at}
 })
 checkpoint();otherSlots.clear();guides=lines;if(lines.length)$('rulers').checked=true
 slots=fresh;chosen=slots[0];mp=chosen.page;pending=null;$('mailHide').checked=false
 drawFields();previewMail();tell(slots.length+' alan yüklendi. Önizlemeyi kontrol et.')
 }catch(err){tell(err.message,true)}
 finally{mailLock(false)}
}
let lastTemplate
$('mailMerge').onclick=()=>{
 if(!readyForExport())return
 try{
 template=sourceDoc(data)
 sizes=Array.from({length:total},(_,i)=>{
 const p=template.loadPage(i),[x,y,r,b]=p.getBounds();p.destroy();return [r-x,b-y]
 })
 if(lastTemplate!==data){
 lastTemplate=data;slots=[];record=0;columns=[];records=[];book=null;resetSource()
 $('mailTab').replaceChildren();$('mailHeader').value=1
 }
 otherSlots.clear();mp=page;pending=null;chosen=null;gesture=null
 $('mailHide').checked=false;$('mailDialog').showModal()
 tell('Açık PDF şablondur. Her dolu satır için şablonun tüm sayfaları tekrarlanır.')
 drawFields();previewMail()
 }catch(e){tell(e.message,true);alert(e.message)}
}
$('mailDialog').oncancel=e=>{if(busy)e.preventDefault()}
$('mailDialog').onclose=()=>{
 clearTimeout(paintTimer);gesture=null;fieldDrag=null;stage.replaceChildren();template?.destroy();template=null
}

// Additional merge field types and record filters
const mergeFonts=new Map(),photoMap=new Map()
let sourceRows=[],filters=[]
function resetSource(){
 historyReset();if(!slots.length)guides=[]
 sourceRows=records.slice();filters=[];photoMap.clear()
 $('photoStatus').textContent='';$('allowMissing').checked=false;$('rules').replaceChildren()
 $('filterVal').value='';$('filterColumn').replaceChildren();$('nameField').replaceChildren(new Option('Dosya adı · Satır no',''))
 for(const c of columns){
 $('filterColumn').add(new Option(c.name,c.name))
 $('nameField').add(new Option('Dosya adı · '+c.name,c.name))
 }
 if(columns.length)$('nameField').selectedIndex=1
}
function lower(s){return s.normalize('NFC').toLocaleLowerCase('tr-TR').trim()}
function decimal(val){
 const s=val.trim().replace(/%/g,'').replace('−','-')
 if(!/^[+-]?\d+(?:[,.]\d+)?$/.test(s))return NaN
 return Number(s.replace(',','.'))
}
function filterRecords(){
 records=sourceRows.filter(row=>filters.every(rule=>{
 const actual=row.values.get(rule.key)||'',v=rule.value
 if(rule.op==='eq')return lower(actual)===lower(v)
 if(rule.op==='has')return lower(actual).includes(lower(v))
 if(rule.op==='nonempty')return !!actual.trim()
 const a=decimal(actual),b=decimal(v)
 return ({gt:a>b,ge:a>=b,lt:a<b,le:a<=b})[rule.op]
 }))
 record=0
 $('rules').replaceChildren()
 filters.forEach((f,i)=>$('rules').append(button(f.key+' '+f.label+' '+f.value+' ×',()=>{filters.splice(i,1);filterRecords()})))
 tell(records.length+' / '+sourceRows.length+' kayıt seçili.',!records.length)
 drawFields();previewMail()
}
$('filterOp').onchange=()=>$('filterVal').disabled=$('filterOp').value==='nonempty'
$('applyFilter').onclick=()=>{
 const key=$('filterColumn').value,op=$('filterOp').value,value=op==='nonempty'?'':$('filterVal').value.trim()
 if(!key||(!value&&op!=='nonempty'))return tell('Sütun seçip koşul değeri gir.',true)
 if(['ge','gt','lt','le'].includes(op)&&!Number.isFinite(decimal(value)))return tell('Karşılaştırma için sayısal bir değer gir.',true)
 filters.push({key,op,value,label:$('filterOp').selectedOptions[0].textContent});filterRecords()
}
$('resetFilter').onclick=()=>{filters=[];filterRecords()}
$('mailZip').onclick=()=>produceMail(false,true)
$('mergeFont').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 mailLock(true,false)
 try{
 if(!/\.(ttf|otf)$/i.test(file.name))throw Error()
 const key='user:'+file.name
 const font=new m.Font('MailCustom'+mergeFonts.size,new Uint8Array(await file.arrayBuffer()))
 if(!mergeFonts.has(key))$('mailFont').add(new Option(file.name,key))
 else mergeFonts.get(key).destroy()
 mergeFonts.set(key,font)
 if(chosen){chosen.font=key;formatControls()}
 tell(file.name+' yüklendi.');previewMail()
 }catch{tell('Yazı tipi okunamadı. TTF veya OTF seç.',true)}
 finally{mailLock(false)}
}
function photoKey(name){
 return lower(String(name||'').split(/[\\/]/).pop().replace(/\.(jpe?g|png|webp)$/i,''))
}
function photoFor(value){return photoMap.get(photoKey(value))}
$('photos').onchange=async e=>{
 const files=[...e.target.files];e.target.value=''
 if(!files.length)return
 mailLock(true);photoMap.clear()
 const errors=[]
 try{
 for(const [i,file] of files.entries()){
 cancelled();$('photoStatus').textContent=(i+1)+' / '+files.length+' fotoğraf yükleniyor'
 const key=photoKey(file.name)
 if(photoMap.has(key)){photoMap.set(key,null);errors.push(file.name);continue}
 let bitmap
 try{
 bitmap=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
 const jpeg=await new Promise(done=>canvas.toBlob(done,'image/jpeg',.94))
 if(!jpeg)throw Error()
 photoMap.set(key,new Uint8Array(await jpeg.arrayBuffer()));canvas.width=1
 }catch{errors.push(file.name)}
 finally{bitmap?.close()}
 }
 $('photoStatus').textContent=[...photoMap.values()].filter(Boolean).length+' fotoğraf yüklendi.'+(errors.length?' Çakışan veya okunamayan dosya sayısı '+errors.length:'')
 tell('Fotoğraf için Excel sütununu şablona yerleştirip türünü Fotoğraf seç.');previewMail()
 }catch(e){photoMap.clear();$('photoStatus').textContent=e.message;previewMail()}
 finally{mailLock(false)}
}
function checkPhotos(rows){
 const missing=[],duplicates=[]
 for(const f of slots.filter(f=>f.kind==='photo'))for(const row of rows){
 const photo=photoFor(row.values.get(f.key))
 if(photo===null)duplicates.push(row.no)
 else if(!photo)missing.push(row.no)
 }
 if(duplicates.length)throw Error('Aynı adlı birden fazla fotoğraf var. Excel satırları '+duplicates.slice(0,8).join(', '))
 if(missing.length&&!$('allowMissing').checked)throw Error('Fotoğraf eksik. Excel satırları '+missing.slice(0,8).join(', ')+'. Dosyaları seç veya eksik fotoğrafları boş bırak seçeneğini işaretle.')
}
function graphic(out,res,refs,f,str,x,y){
 const isPhoto=f.kind==='photo',key=JSON.stringify([f.kind,isPhoto?photoKey(str):str])
 let cached=refs.get(key)
 if(!cached){
 let bytes
 if(isPhoto){
 bytes=photoFor(str)
 if(bytes===null)throw Error('Çakışan fotoğraf adı · '+str)
 if(!bytes){
 if($('allowMissing').checked)return ''
 throw Error('Eşleşen fotoğraf bulunamadı · '+(str||'boş değer'))
 }
 }else{
 if(!str)return ''
 const qr=f.kind==='qr'
 if(!qr&&!/^[\x20-\x7e]+$/.test(str))throw Error('Code 128 için ASCII kullan. Türkçe karakterler için QR kod seç.')
 if(str.length>(qr?1800:100))throw Error('Kod için veri çok uzun.')
 const canvas=document.createElement('canvas')
 const config=qr?{bcid:'qrcode',eclevel:'M',scale:5,padding:5}:{bcid:'code128',scale:4,height:13,paddingwidth:12,paddingheight:3}
 bwipjs.toCanvas(canvas,{...config,text:str,backgroundcolor:'FFFFFF'})
 bytes=decode(canvas.toDataURL('image/png').split(',')[1])
 }
 const img=new m.Image(bytes)
 try{cached={id:out.addImage(img),ratio:img.getWidth()/img.getHeight()};refs.set(key,cached)}
 finally{img.destroy()}
 }
 const xo=copy(out,res.get('XObject'))
 let k=1;while(!xo.get('MailImg'+k).isNull())k++
 xo.put('MailImg'+k,cached.id);res.put('XObject',xo)
 const w=Math.min(f.width,f.height*cached.ratio),h=w/cached.ratio
 const l=x+f.x+(f.width-w)/2,t=y+f.y+(f.height-h)/2
 return 'q '+[w,0,0,-h,l,t+h].map(fixed).join(' ')+' cm /MailImg'+k+' Do Q\n'
}
function fitText(value,font,f,row){
 const fail=msg=>{throw Error('Excel satırı '+row.no+' · '+f.key+' · '+msg)}
 const encode=s=>{
 const ids=Array.from(s,c=>font.encodeCharacter(c.codePointAt(0)))
 if(ids.includes(0))fail('Yazı tipinde eksik karakter var.')
 return {ids,units:ids.reduce((n,g)=>n+font.advanceGlyph(g),0)}
 }
 if(f.kind!=='wrap'){
 const run=encode(value.replace(/\n+/g,' ')),size=Math.min(f.size,f.width/run.units)
 if(size<3)fail('Metin çok uzun. Alanı genişlet.')
 return {size,runs:[run]}
 }
 const paragraphs=value.split('\n').map(s=>s.trim().split(/\s+/).map(encode))
 const space=encode(' ')
 function wrap(size){
 const max=f.width/size,runs=[]
 for(const words of paragraphs){
 let line={ids:[],units:0}
 const flush=()=>{runs.push(line);line={ids:[],units:0}}
 for(const word of words){
 if(line.ids.length&&line.units+space.units+word.units>max)flush()
 if(line.ids.length){line.ids.push(...space.ids);line.units+=space.units}
 for(const id of word.ids){
 const advance=font.advanceGlyph(id)
 if(advance>max)return null
 if(line.units+advance>max)flush()
 line.ids.push(id);line.units+=advance
 }
 }
 flush()
 if(runs.length*size*1.24>f.height)return null
 }
 return {runs,size}
 }
 let result=wrap(f.size)
 if(result)return result
 let lo=3,hi=f.size
 result=wrap(lo)
 if(!result)fail('Alan yüksekliğini veya genişliğini artır.')
 for(let i=0;i<12;i++){
 const mid=(lo+hi)/2,current=wrap(mid)
 if(current){result=current;lo=mid}else hi=mid
 }
 return result
}

// Layout tools. History contains geometry and formatting only.
let otherSlots=new Set(),guides=[],past=[],future=[],clip=[],lastEdit=null
function selection(){return [...otherSlots,chosen].filter(f=>f&&slots.includes(f)&&f.page===mp)}
function historyReset(){past=[];future=[];otherSlots.clear();clip=[];lastEdit=null}
function stateOf(){return JSON.stringify({mp,slots,guides,ids:selection().map(f=>slots.indexOf(f))})}
function checkpoint(snapshot=stateOf()){
 past.push(snapshot);if(past.length>50)past.shift()
 future=[];lastEdit=null
}
function redrawLayout(){
 pending=null;gesture=null;$('mailHide').checked=false
 drawFields();previewMail()
}
function restoreLayout(from,to){
 if(!from.length||busy)return
 to.push(stateOf())
 const obj=JSON.parse(from.pop())
 slots=obj.slots;guides=obj.guides;mp=obj.mp
 chosen=slots[obj.ids.pop()]||null;otherSlots=new Set(obj.ids.map(i=>slots[i]))
 lastEdit=null;redrawLayout()
}
function refreshTools(){
 const list=selection(),free=list.filter(f=>!f.locked)
 $('mu').disabled=!past.length;$('mr').disabled=!future.length
 $('pin').textContent=list.length&&!free.length?'Kilidi aç':'Kilitle'
 $('pin').disabled=$('copySlot').disabled=$('dupField').disabled=!list.length
 $('pasteSlot').disabled=!clip.length
 $('arrange').disabled=free.length<2
 $('selectPage').disabled=!slots.some(f=>f.page===mp)
 $('clearLines').disabled=!guides.some(g=>g.page===mp)
 $('mailHint').title=list.length+' alan seçili'
}
$('mu').onclick=()=>restoreLayout(past,future)
$('mr').onclick=()=>restoreLayout(future,past)
$('selectPage').onclick=()=>{
 const list=slots.filter(f=>f.page===mp)
 chosen=list.pop();otherSlots=new Set(list);redrawLayout()
}
$('pin').onclick=()=>{
 const list=selection(),lock=list.some(f=>!f.locked)
 checkpoint();list.forEach(f=>f.locked=lock);redrawLayout()
}
function pasteFields(fields){
 if(!fields.length)return
 checkpoint()
 const list=fields.map(f=>setSlot({...f,page:mp,locked:false,x:f.x+4*MM,y:f.y+4*MM}))
 slots.push(...list);chosen=list.pop();otherSlots=new Set(list);redrawLayout()
}
$('copySlot').onclick=()=>{
 clip=selection().map(f=>({...f}));refreshTools();tell(clip.length+' alan kopyalandı. Diğer şablon sayfalarına da yapıştırabilirsin.')
}
$('pasteSlot').onclick=()=>pasteFields(clip)
$('dupField').onclick=()=>pasteFields(selection())
$('arrange').onchange=e=>{
 const [axis,mode]=e.target.value;e.target.value=''
 if(!axis)return
 const list=selection().filter(f=>!f.locked).sort((a,b)=>a[axis]-b[axis])
 const len=axis==='x'?'width':'height',start=list[0][axis],end=Math.max(...list.map(f=>f[axis]+f[len]))
 if(mode==='d'){
 if(list.length<3)return tell('Eşit dağıtmak için en az üç kilitsiz alan seç.',true)
 const gap=(end-start-list.reduce((n,f)=>n+f[len],0))/(list.length-1)
 if(gap<-.001)return tell('Alanlar sığmıyor. Dıştaki alanları birbirinden uzaklaştır.',true)
 checkpoint();let pos=start
 for(const f of list){f[axis]=pos;pos+=f[len]+gap}
 }else{
 checkpoint()
 const ratio=mode==='5'?.5:Number(mode)
 for(const f of list)f[axis]=start+(end-start-f[len])*ratio
 }
 redrawLayout();tell(list.length+' alan düzenlendi. Kilitli alanlar korunur.')
}
$('mailDialog').addEventListener('keydown',e=>{
 e.stopPropagation()
 if(busy||gesture||e.target.matches('input:not([type=checkbox]),textarea'))return
 const key=e.key.toLowerCase(),id=(e.ctrlKey||e.metaKey)&&({z:e.shiftKey?'mr':'mu',y:'mr',c:'copySlot',v:'pasteSlot',d:'dupField'})[key]
 if(id){e.preventDefault();$(id).click()
 if(!e.target.matches('button'))$('selectPage').focus({preventScroll:true})}
})
function showLines(){return $('rulers').checked&&!$('mailHide').checked}
$('rulers').onchange=()=>{if($('rulers').checked)$('mailHide').checked=false;fitStage();overlaySlots()}
$('clearLines').onclick=()=>{checkpoint();guides=guides.filter(g=>g.page!==mp);refreshTools();overlaySlots()}
function drawRulers(){
 if(!showLines())return
 for(const axis of ['x','y']){
 const horiz=axis==='x',len=sizes[mp][horiz?0:1],prop=horiz?'left':'top'
 const r=document.createElement('div');r.className='ruler '+(horiz?'h':'v')
 r.title='Milimetre · Kılavuz için tıkla, kaldırmak için aynı noktaya tekrar tıkla'
 const step=Math.max(10,10*Math.ceil(len/MM*32/Math.max(1,horiz?stage.clientWidth:stage.clientHeight)/10))
 for(let mm=0;mm<len/MM;mm+=step){
 const mark=document.createElement('span');mark.textContent=mm;mark.style[prop]=100*mm*MM/len+'%';r.append(mark)
 }
 r.onpointerdown=e=>{
 e.stopPropagation();if(busy)return
 const box=r.getBoundingClientRect(),scale=len/(horiz?box.width:box.height)
 const at=Math.max(0,Math.min(len,Math.round((horiz?e.clientX-box.left:e.clientY-box.top)*scale/MM)*MM))
 const old=guides.find(g=>g.page===mp&&g.axis===axis&&Math.abs(g.at-at)<3*scale)
 checkpoint()
 if(old)guides.splice(guides.indexOf(old),1)
 else guides.push({page:mp,axis,at})
 refreshTools();overlaySlots();tell(old?'Kılavuz kaldırıldı.':'Kılavuz eklendi · '+Math.round(at/MM)+' mm')
 }
 stage.append(r)
 for(const g of guides.filter(g=>g.page===mp&&g.axis===axis)){
 const line=document.createElement('div');line.className='guide'
 line.style.cssText=horiz?'height:100%;top:0;border-left-width:1px':'width:100%;left:0;border-top-width:1px'
 line.style[prop]=100*g.at/len+'%';stage.append(line)
 }
 }
}

$('checkedDone').onclick=()=>$('checkDialog').close()
$('inspect').onclick=async()=>{
 mailLock(true)
 try{await scanRows(records,true)}catch(e){tell(e.message,true)}finally{mailLock(false)}
}
async function scanRows(list,manual){
 const notes=[],cache=new Map()
 let errors=0,warnings=0
 function report(row,f,msg,bad){
 if(bad)errors++;else warnings++
 if((bad?errors:warnings)<=100)notes.push({row,f,msg,bad})
 }
 for(const [i,row] of list.entries()){
 if(i%40===0){tell('Kontrol ediliyor · '+(i+1)+' / '+list.length);await tick();cancelled()}
 for(const f of slots){
 const str=row.values.get(f.key)?.normalize('NFC')
 if(str===undefined){report(row,f,'Excel sütunu bulunamadı',true);continue}
 if(f.kind==='photo'){
 const photo=photoFor(str)
 if(!photo)report(row,f,photo===null?'Aynı adlı fotoğraflar':'Fotoğraf eksik',photo===null||!$('allowMissing').checked)
 continue
 }
 if(!str){report(row,f,'Boş hücre',false);continue}
 try{
 if(f.kind==='bar'){
 if(!/^[\x20-\x7e]{1,100}$/.test(str))throw Error('Code 128 için en fazla 100 yazdırılabilir ASCII karakteri kullan.')
 }else if(f.kind==='qr'){
 if(str.length>1800||new TextEncoder().encode(str).length>2331)throw Error('QR kod verisi çok uzun.')
 }else{
 const face=f.font.startsWith('user:')?f.font:f.font+( (f.bold?'Bold':'')+(f.italic?'Italic':'')||'Regular')
 const font=mergeFonts.get(face)||variants[face]
 if(!font)throw Error('Yazı tipi bulunamadı.')
 if(!cache.has(f))cache.set(f,new Map())
 const seen=cache.get(f)
 if(!seen.has(str)){
 const {size}=fitText(str,font,f,row)
 if(seen.size<500)seen.set(str,size)
 if(size<6)report(row,f,'Metin 6 puntodan küçük',false)
 }else if(seen.get(str)<6)report(row,f,'Metin 6 puntodan küçük',false)
 }
 }catch(e){report(row,f,e.message.replace(/^Excel satırı \d+ · .*? · /,''),true)}
 }
 }
 const summary=list.length+' kayıt · '+list.length*total+' sayfa · '+errors+' hata · '+warnings+' uyarı'
 tell(summary+(errors?' · '+notes.find(n=>n.bad).msg:''),!!errors)
 if(manual||errors){
 $('checkSummary').textContent=summary+(errors?' — Üretim için hataları giderin.':' — Kontrol tamamlandı.')+(notes.length?' Satıra gitmek için bulguya tıklayın.':'')+(warnings+errors>notes.length?' Liste kısaltıldı.':'')
 $('issues').replaceChildren()
 for(const {row,f,msg,bad} of notes.sort((a,b)=>Number(b.bad)-Number(a.bad))){
 $('issues').append(button((bad?'Hata':'Uyarı')+' · Satır '+row.no+' · Sayfa '+(f.page+1)+' · '+f.key+' · '+msg,()=>{
 $('checkDialog').close();record=records.indexOf(row);mp=f.page;chosen=f;otherSlots.clear();redrawLayout()
 }))
 }
 $('checkDialog').showModal()
 }
 return !errors
}

// v1.0 launcher, preferences and keyboard navigation
let requestedTask='',openingFile=false
function displayTheme(dark){
 document.documentElement.classList.toggle('dark',dark)
 $('theme').setAttribute('aria-pressed',String(dark))
 $('theme').title=dark?'Açık temaya geç':'Koyu temaya geç'
 $('theme').innerHTML='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">'+(dark?'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>':'<path d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z"/>')+'</svg>'
}
let savedTheme
try{savedTheme=localStorage.getItem('pdf-atolyesi-theme')}catch{}
displayTheme(savedTheme?savedTheme==='dark':matchMedia('(prefers-color-scheme: dark)').matches)
$('theme').onclick=()=>{
 displayTheme(!document.documentElement.classList.contains('dark'))
 try{localStorage.setItem('pdf-atolyesi-theme',document.documentElement.classList.contains('dark')?'dark':'light')}catch{}
}
$('manual').onclick=()=>{$('guide').showModal();$('guide').scrollTop=0}
$('brand').onclick=()=>{
 if(!data||!readyForExport())return
 $('work').hidden=true;$('home').hidden=false;$('resume').hidden=false
 $('resume').firstElementChild.textContent='Açık belge · '+$('name').textContent
 window.scrollTo(0,0)
}
function resumeWork(){
 if(!data)return
 $('home').hidden=true;$('work').hidden=false;layout();window.scrollTo(0,0)
}
$('resume').querySelector('button').onclick=resumeWork
for(const filter of document.querySelectorAll('[data-cat]'))filter.onclick=()=>{
 for(const el of document.querySelectorAll('[data-cat]'))el.setAttribute('aria-pressed',String(filter===el))
 for(const card of document.querySelectorAll('[data-task]'))card.hidden=filter.dataset.cat!=='0'&&card.dataset.group!==filter.dataset.cat
}
function launchAction(task){
 if(task==='photosPdf')return openConverter(true)
 if(task==='mergeBtn'||task==='convert')return $(task).click()
 if(!data){requestedTask=task;$('file').click();return}
 resumeWork()
 if(task==='docx'||task==='xlsx'){
 $('officeType').value=task;$('office').click()
 }else if(task==='editText'){
 if($('mode').value!=='line'){$('mode').value='line';render()}
 }else if(task)$(task).click()
}
for(const card of document.querySelectorAll('[data-task]'))card.onclick=()=>launchAction(card.dataset.task)
$('file').oncancel=()=>requestedTask=''
$('drop').ondragover=e=>{e.preventDefault();$('drop').classList.add('over')}
$('drop').ondragleave=$('drop').ondrop=()=>$('drop').classList.remove('over')
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||busy||openingFile)return
 if(e.key==='F1'){e.preventDefault();$('manual').click();return}
 if(!(e.ctrlKey||e.metaKey)||e.altKey)return
 const k=e.key.toLowerCase()
 if(k==='o'){e.preventDefault();$('openfile').click();return}
 if(!data||!$('home').hidden||e.target.matches('textarea,input,select,[contenteditable]'))return
 const command=({f:'find',s:'download',z:e.shiftKey?'redo':'undo',y:'redo'})[k]
 if(!command)return
 e.preventDefault()
 if(!e.repeat&&(!['undo','redo'].includes(command)||readyForExport()))$(command).click()
})

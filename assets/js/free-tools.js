
(function(){
'use strict';
var $ = function(id){return document.getElementById(id);};
var on = function(id, events, fn){var el=$(id);if(!el)return;events.split(' ').forEach(function(ev){el.addEventListener(ev,fn);});};
var val = function(id){var el=$(id);return el?el.value:'';};
var num = function(id){return Number(val(id))||0;};
var setText = function(id,text){var el=$(id);if(el)el.textContent=text;};
var setHTML = function(id,html){var el=$(id);if(el)el.innerHTML=html;};
var writeCode = function(code){setText('code-output',code);};
var copy = function(text){if(!text)return;var done=function(){var b=document.activeElement;if(b&&b.dataset)b.dataset.copied='1';};if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(done).catch(function(){fallbackCopy(text);});}else fallbackCopy(text);};
function fallbackCopy(text){var t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy');}catch(e){}t.remove();}
document.querySelectorAll('[data-copy]').forEach(function(btn){btn.addEventListener('click',function(){var target=document.querySelector(btn.getAttribute('data-copy'));if(target)copy(target.value!==undefined?target.value:target.textContent);btn.textContent='Copied';setTimeout(function(){btn.textContent='Copy';},1300);});});
function hexToRgb(hex){var s=String(hex||'').trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(s))s=s.split('').map(function(x){return x+x;}).join('');if(/^[0-9a-f]{4}$/i.test(s))s=s.split('').map(function(x){return x+x;}).join('');if(!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s))return null;var r=parseInt(s.slice(0,2),16),g=parseInt(s.slice(2,4),16),b=parseInt(s.slice(4,6),16),a=s.length===8?parseInt(s.slice(6,8),16)/255:1;return{r:r,g:g,b:b,a:a};}
function rgbToHex(c){return '#'+[c.r,c.g,c.b].map(function(x){return Math.round(x).toString(16).padStart(2,'0');}).join('').toUpperCase();}
function rgbToHsl(r,g,b){r/=255;g/=255;b/=255;var max=Math.max(r,g,b),min=Math.min(r,g,b),h=0,s=0,l=(max+min)/2;if(max!==min){var d=max-min;s=l>.5?d/(2-max-min):d/(max+min);switch(max){case r:h=(g-b)/d+(g<b?6:0);break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;}return{h:Math.round(h),s:Math.round(s*100),l:Math.round(l*100)};}
function syncRange(id,out){var el=$(id),target=$(out);if(el&&target){var fn=function(){target.textContent=el.value;};el.addEventListener('input',fn);fn();}}
var page=document.body.getAttribute('data-tool');
if(page==='css-animation-generator'){
var presets={
'fade-in':'0% { opacity: 0; transform: translateY(14px); }\n  100% { opacity: 1; transform: translateY(0); }',
'slide-up':'0% { opacity: 0; transform: translateY(34px); }\n  100% { opacity: 1; transform: translateY(0); }',
'slide-left':'0% { opacity: 0; transform: translateX(34px); }\n  100% { opacity: 1; transform: translateX(0); }',
'bounce':'0%, 100% { transform: translateY(0); }\n  35% { transform: translateY(-28px); }\n  65% { transform: translateY(-10px); }',
'pulse':'0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.13); }',
'spin':'0% { transform: rotate(0deg); }\n  100% { transform: rotate(360deg); }',
'shake':'0%, 100% { transform: translateX(0); }\n  20%, 60% { transform: translateX(-9px); }\n  40%, 80% { transform: translateX(9px); }',
'zoom-in':'0% { opacity: 0; transform: scale(.65); }\n  100% { opacity: 1; transform: scale(1); }',
'float':'0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-16px); }',
'flip':'0% { transform: perspective(400px) rotateY(-90deg); opacity: 0; }\n  100% { transform: perspective(400px) rotateY(0); opacity: 1; }'
};
function animationUpdate(){
var name=(val('anim-name')||'myAnimation').replace(/[^a-zA-Z0-9_-]/g,'')||'myAnimation';
var preset=val('anim-preset');var duration=num('anim-duration'),delay=num('anim-delay');
var iter=val('anim-iterations'),direction=val('anim-direction'),fill=val('anim-fill'),ease=val('anim-easing');
var frames=presets[preset]||presets['fade-in'];
var code='@keyframes '+name+' {\n  '+frames+'\n}\n\n.animated-element {\n  animation: '+name+' '+duration+'ms '+ease+' '+delay+'ms '+iter+' '+direction+' '+fill+';\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .animated-element { animation: none; }\n}';
writeCode(code);
var style=$('anim-live-style');if(style)style.textContent='@keyframes ab-tool-preview { '+frames+' }';
var p=$('anim-preview');if(p){p.style.animation='none';void p.offsetWidth;p.style.animation='ab-tool-preview '+duration+'ms '+ease+' '+delay+'ms '+iter+' '+direction+' '+fill;}
['anim-duration','anim-delay'].forEach(function(id){var span=$(id+'-value');if(span)span.textContent=val(id)+' ms';});
}
['anim-name','anim-preset','anim-duration','anim-delay','anim-iterations','anim-direction','anim-fill','anim-easing'].forEach(function(id){on(id,'input change',animationUpdate);});on('anim-replay','click',animationUpdate);animationUpdate();
}
if(page==='css-grid-generator'){
function gridUpdate(){var c=Math.max(1,Math.min(8,num('grid-cols'))),r=Math.max(1,Math.min(8,num('grid-rows'))),g=num('grid-gap');setText('grid-cols-value',c);setText('grid-rows-value',r);setText('grid-gap-value',g+' px');var preview=$('grid-preview');if(preview){preview.style.gridTemplateColumns='repeat('+c+',minmax(0,1fr))';preview.style.gap=g+'px';preview.innerHTML='';for(var i=0;i<c*r;i++){var cell=document.createElement('div');cell.className='ft-grid-cell';cell.textContent=i+1;preview.appendChild(cell);}}writeCode('.grid-container {\n  display: grid;\n  grid-template-columns: repeat('+c+', minmax(0, 1fr));\n  grid-template-rows: repeat('+r+', minmax(80px, auto));\n  gap: '+g+'px;\n}');}
['grid-cols','grid-rows','grid-gap'].forEach(function(id){on(id,'input change',gridUpdate);});gridUpdate();
}
if(page==='css-box-shadow-generator'){
function shadowUpdate(){var x=num('shadow-x'),y=num('shadow-y'),b=num('shadow-blur'),s=num('shadow-spread'),o=num('shadow-opacity')/100,col=val('shadow-color'),inset=$('shadow-inset').checked;var rgba='rgba('+parseInt(col.slice(1,3),16)+', '+parseInt(col.slice(3,5),16)+', '+parseInt(col.slice(5,7),16)+', '+o.toFixed(2)+')';var shadow=(inset?'inset ':'')+x+'px '+y+'px '+b+'px '+s+'px '+rgba;var preview=$('shadow-preview');if(preview)preview.style.boxShadow=shadow;writeCode('box-shadow: '+shadow+';');['shadow-x','shadow-y','shadow-blur','shadow-spread','shadow-opacity'].forEach(function(id){var oel=$(id+'-value');if(oel)oel.textContent=val(id)+(id==='shadow-opacity'?'%':' px');});}
['shadow-x','shadow-y','shadow-blur','shadow-spread','shadow-opacity','shadow-color','shadow-inset'].forEach(function(id){on(id,'input change',shadowUpdate);});shadowUpdate();
}
if(page==='css-gradient-generator'){
function gradientUpdate(){var type=val('gradient-type'),angle=num('gradient-angle'),a=val('gradient-a'),b=val('gradient-b'),c=val('gradient-c'),css=type==='radial'?'radial-gradient(circle, '+a+' 0%, '+b+' 52%, '+c+' 100%)':'linear-gradient('+angle+'deg, '+a+' 0%, '+b+' 52%, '+c+' 100%)';var preview=$('gradient-preview');if(preview)preview.style.background=css;writeCode('background: '+css+';');setText('gradient-angle-value',angle+'°');}
['gradient-type','gradient-angle','gradient-a','gradient-b','gradient-c'].forEach(function(id){on(id,'input change',gradientUpdate);});gradientUpdate();
}
if(page==='random-color-generator'){
function randomColor(){return '#'+Math.floor(Math.random()*16777216).toString(16).padStart(6,'0').toUpperCase();}
function colorUpdate(hex){var c=hexToRgb(hex);if(!c)return;var color=rgbToHex(c),h=rgbToHsl(c.r,c.g,c.b);var sw=$('random-swatch');if(sw)sw.style.background=color;var picker=$('random-picker');if(picker)picker.value=color;setText('random-hex',color);setText('random-rgb','rgb('+c.r+', '+c.g+', '+c.b+')');setText('random-hsl','hsl('+h.h+', '+h.s+'%, '+h.l+'%)');writeCode(':root {\n  --brand-color: '+color+';\n  --brand-color-rgb: '+c.r+', '+c.g+', '+c.b+';\n}');}
on('randomize','click',function(){colorUpdate(randomColor());});on('random-picker','input',function(){colorUpdate(val('random-picker'));});colorUpdate(randomColor());
}
if(page==='hex-to-rgb'){
function convert(){var raw=val('hex-input'),c=hexToRgb(raw);var result=$('hex-result');if(!c){if(result)result.textContent='Enter a valid HEX colour such as #FF6B35 or #F63.';return;}var h=rgbToHsl(c.r,c.g,c.b),alpha=c.a<1?', alpha: '+c.a.toFixed(2):'';var text='HEX: '+rgbToHex(c)+'\nRGB: rgb('+c.r+', '+c.g+', '+c.b+')\nRGBA: rgba('+c.r+', '+c.g+', '+c.b+', '+c.a.toFixed(2)+')\nHSL: hsl('+h.h+', '+h.s+'%, '+h.l+'%)';if(result)result.textContent=text;writeCode('color: rgb('+c.r+', '+c.g+', '+c.b+');'+(c.a<1?'\nopacity: '+c.a.toFixed(2)+';':''));var sw=$('hex-swatch');if(sw)sw.style.background='rgba('+c.r+','+c.g+','+c.b+','+c.a+')';}
on('hex-input','input change',convert);on('hex-picker','input',function(){var c=hexToRgb(val('hex-picker'));if(c){$('hex-input').value=rgbToHex(c);convert();}});on('hex-copy','click',function(){copy($('hex-result').textContent);});convert();
}
if(page==='color-name-finder'){
var names=('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgrey darkgreen darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray grey green greenyellow honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgrey lightgreen lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen').split(' ');
var canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),palette=[];
names.forEach(function(name){ctx.fillStyle='#000';ctx.fillStyle=name;var normalized=ctx.fillStyle;var match=normalized.match(/\d+/g);if(match&&match.length>=3)palette.push({name:name,r:+match[0],g:+match[1],b:+match[2]});else{var c=hexToRgb(normalized);if(c)palette.push({name:name,r:c.r,g:c.g,b:c.b});}});
function findName(){var c=hexToRgb(val('name-input'));if(!c){setText('name-result','Enter a valid 3- or 6-digit HEX colour.');return;}var best=null;palette.forEach(function(n){var d=Math.sqrt(Math.pow(c.r-n.r,2)+Math.pow(c.g-n.g,2)+Math.pow(c.b-n.b,2));if(!best||d<best.d)best={name:n.name,r:n.r,g:n.g,b:n.b,d:d};});if(!best)return;var hx=rgbToHex(best);setText('name-best',best.name);setText('name-hex',hx);setText('name-distance',best.d===0?'Exact CSS colour match':'RGB distance: '+best.d.toFixed(1));var a=$('name-input-swatch'),b=$('name-output-swatch');if(a)a.style.background=rgbToHex(c);if(b)b.style.background=hx;setText('name-result','Closest match from the standard CSS named colours.');writeCode('color: '+best.name+'; /* '+hx+' */');}
on('name-input','input change',findName);on('name-picker','input',function(){var c=hexToRgb(val('name-picker'));if(c){$('name-input').value=rgbToHex(c);findName();}});findName();
}
if(page==='cubic-bezier-generator'){
function draw(){var x1=num('bez-x1')/100,y1=num('bez-y1')/100,x2=num('bez-x2')/100,y2=num('bez-y2')/100;var p1x=20+x1*200,p1y=220-y1*200,p2x=20+x2*200,p2y=220-y2*200;var path=$('bez-curve');if(path)path.setAttribute('d','M20 220 C '+p1x+' '+p1y+', '+p2x+' '+p2y+', 220 20');var a=$('bez-handle-1'),b=$('bez-handle-2');if(a){a.setAttribute('cx',p1x);a.setAttribute('cy',p1y);}if(b){b.setAttribute('cx',p2x);b.setAttribute('cy',p2y);}var l1=$('bez-line-1'),l2=$('bez-line-2');if(l1)l1.setAttribute('x2',p1x),l1.setAttribute('y2',p1y);if(l2)l2.setAttribute('x1',p2x),l2.setAttribute('y1',p2y);var value='cubic-bezier('+x1.toFixed(2)+', '+y1.toFixed(2)+', '+x2.toFixed(2)+', '+y2.toFixed(2)+')';setText('bez-value',value);writeCode('transition-timing-function: '+value+';');var ball=$('bez-ball');if(ball)ball.style.transitionTimingFunction=value;}
['bez-x1','bez-y1','bez-x2','bez-y2'].forEach(function(id){on(id,'input change',function(){setText(id+'-value',val(id));draw();});});
var presets={linear:[0,0,100,100],ease:[25,10,25,100],'ease-in':[42,0,100,100],'ease-out':[0,0,58,100],'ease-in-out':[42,0,58,100],snappy:[16,100,32,100]};
on('bez-preset','change',function(){var v=presets[val('bez-preset')];if(v){['bez-x1','bez-y1','bez-x2','bez-y2'].forEach(function(id,i){$(id).value=v[i];});draw();}});
on('bez-play','click',function(){var ball=$('bez-ball');if(ball){ball.classList.toggle('moved');ball.style.transform=ball.classList.contains('moved')?'translateX(155px)':'translateX(0)';}});
[['bez-handle-1','bez-x1','bez-y1'],['bez-handle-2','bez-x2','bez-y2']].forEach(function(item){var el=$(item[0]);if(!el)return;var svg=$('bez-svg');var drag=false;el.addEventListener('pointerdown',function(e){drag=true;el.setPointerCapture(e.pointerId);});el.addEventListener('pointermove',function(e){if(!drag||!svg)return;var rect=svg.getBoundingClientRect(),x=(e.clientX-rect.left)*240/rect.width,y=(e.clientY-rect.top)*240/rect.height;$(item[1]).value=Math.round(Math.max(0,Math.min(100,(x-20)/2)));$(item[2]).value=Math.round(Math.max(0,Math.min(200,(220-y)/2)));draw();});el.addEventListener('pointerup',function(){drag=false;});});
draw();
}
})();

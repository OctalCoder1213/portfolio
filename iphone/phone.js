'use strict';
const $ = selector => document.querySelector(selector);
const screenEl = $('#screen'), slider = $('#slider'), pane = $('#window'), shade = $('#shade');
const player = $('#player');
const asset = path => window.embedded?.[path] || path;
const baseURL = location.protocol === 'file:' ? 'https://arnavkini.com/' : new URL('../', location.href).href;
const today = () => new Date();
const dateKey = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
const escapeHTML = text => String(text).replace(/[&<>"']/g, character => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[character]);
function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem('ak6-'+key)) ?? fallback; }
    catch { return fallback; }
}
function save(key, value) {
    try { localStorage.setItem('ak6-'+key, JSON.stringify(value)); }
    catch { notify('Settings','Storage full. Changes are temporary.'); }
}
const wallpapers = {100:'Blue Ripples',101:'Shoreline',102:'Grass',116:'Slate',1231:'Sand',1232:'Rose',1233:'Citrus',1234:'Leaves',1235:'Crimson'};
const defaults = {wall:100, sounds:true, motion:true, brightness:100, showBattery:true, clock24:false};
const preferences = {...defaults, ...read('prefs', {})};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = () => preferences.motion && !reduced.matches;
function applyLook() {
    $('.wall').style.backgroundImage = 'url("'+asset('art/bg'+preferences.wall+'.webp')+'")';
    screenEl.style.setProperty('--dimming', 1 - preferences.brightness / 100);
    $('.charge').hidden = !preferences.showBattery;
    document.body.classList.toggle('still',!motion());
}
applyLook();
reduced.onchange=applyLook;
let soundContext;
function clickTone(hz=780) {
    if (!preferences.sounds || !window.AudioContext) return;
    soundContext ??= new AudioContext();
    soundContext.resume().catch(()=>{});
    const osc=soundContext.createOscillator(), volume=soundContext.createGain();
    const start=soundContext.currentTime;
    osc.frequency.setValueAtTime(hz,start);
    osc.frequency.exponentialRampToValueAtTime(hz*.4,start+.045);
    volume.gain.setValueAtTime(.07,start);
    volume.gain.exponentialRampToValueAtTime(.0001,start+.06);
    osc.connect(volume).connect(soundContext.destination);
    osc.start(); osc.stop(start+.065);
}
function fit() {
    const phone = $('.phone');
    const width = document.body.clientWidth - 24;
    const height = document.body.clientHeight - 36;
    const scale = Math.min(width / phone.offsetWidth, height / phone.offsetHeight, 1.45);
    phone.style.setProperty('--phone-scale', Math.max(0.1, scale));
}
fit();
addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe(document.body);
const icons = {'Game Center':'GameCenter',About:'Contacts'};
function icon(name) {
    if(name==='Calendar') return '<span class="face calendar"><span id="day"></span><span id="num"></span></span>';
    const src = name==='Fireside' ? 'art/Fireside.webp' : 'art/'+(icons[name]||name)+'.png';
    return '<img class="face" alt="" src="'+asset(src)+'">';
}
function grid(names) {
    return names.map(name=>'<button class="app" data-app="'+name+'">'+icon(name)+name+'</button>').join('');
}
$('.pages').innerHTML = [['Calendar','Photos','Notes','Game Center','About','Settings'],['Calculator','Clock']].map(names=>'<div class="apps">'+grid(names)+'</div>').join('');
$('.dock').innerHTML=grid(['Messages','Safari','Fireside','Music']);
function tick() {
    const now = today();
    const time = now.toLocaleTimeString('en-US', {
        hour: preferences.clock24 ? '2-digit' : 'numeric',
        minute: '2-digit',
        hourCycle: preferences.clock24 ? 'h23' : 'h12'
    });
    $('#clock').textContent=time.split(/\s/)[0];
    $('#mini').textContent=time;
    $('#date').textContent=now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
    $('#day').textContent=now.toLocaleDateString('en-US',{weekday:'long'});
    $('#num').textContent=now.getDate();
    if ($('#world')) updateWorld();
}
tick(); setInterval(tick,1000);
let active='', page=0, originIcon, closing=false, alerts=[{app:'Messages',text:'Welcome to AK’s iPhone'}];
function notify(app,text) {
    alerts.unshift({app,text});
    alerts=alerts.slice(0,10);
    if (!shade.inert) renderAlerts();
}
function renderAlerts() {
    $('#alerts').innerHTML=alerts.map(({app,text},i)=>'<button data-alert="'+i+'"><b>'+escapeHTML(app)+'</b>'+escapeHTML(text)+'</button>').join('')||'<p>No New Notifications</p>';
}
function notifications(open) {
    if(open && !screenEl.classList.contains('open'))return;
    shade.inert=!open;
    shade.style.transform='';
    shade.classList.toggle('downward',open);
    if(open)renderAlerts();
}
$('#clear').onclick=()=>{alerts=[];renderAlerts()};
$('#handle').onclick=()=>notifications(false);
$('#alerts').onclick=e=>{
    const item=e.target.closest('[data-alert]');
    if(!item)return;
    const app=alerts.splice(Number(item.dataset.alert),1)[0].app;
    notifications(false);
    launch(app);
};
function goPage(n) {
    page=Math.max(0,Math.min(1,n));
    $('.pages').style.transform='translateX('+(-320*page)+'px)';
    document.querySelectorAll('.dots button').forEach((el,i)=>el.classList.toggle('selected',i===page));
}
document.querySelectorAll('.dots button').forEach((el,i)=>el.onclick=()=>goPage(i));
goPage(0);
function gesture(el,axis,move,finish) {
    let start=null,dragging=false,block=false;
    el.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        start={x:e.clientX,y:e.clientY,id:e.pointerId};
        e.target.setPointerCapture(e.pointerId);
        dragging=block=false;
    });
    function distance(e) {
        const scale=screenEl.getBoundingClientRect().width/320;
        return (axis==='x'?e.clientX-start.x:e.clientY-start.y)/scale;
    }
    el.addEventListener('pointermove',e=>{
        if(!start||start.id!==e.pointerId)return;
        const delta=distance(e);
        if(Math.abs(delta)>5&&!dragging){
            dragging=block=true;
            el.classList.add('tracking');
        }
        if(dragging)move(delta);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
        el.addEventListener(type,e=>{
            if(!start||start.id!==e.pointerId)return;
            const delta=type==='pointerup'?distance(e):0;
            start=null;
            el.classList.remove('tracking');
            if(dragging)finish(delta);
            dragging=false;
        });
    }
    el.addEventListener('click',e=>{if(block){e.preventDefault();e.stopImmediatePropagation();block=false}},true);
}
gesture($('.pages'),'x',dx=>{
    if((page===0&&dx>0)||(page===1&&dx<0))dx*=.25;
    $('.pages').style.transform='translateX('+(-320*page+dx)+'px)';
},dx=>goPage(page+(Math.abs(dx)>42?-Math.sign(dx):0)));
const bar=$('.bar');
bar.onclick=()=>notifications(shade.inert);
bar.onkeydown=e=>{if(e.key==='Enter')bar.click()};
gesture(bar,'y',dy=>{
    if(!screenEl.classList.contains('open'))return;
    renderAlerts();
    shade.style.transform='translateY('+Math.min(0,-460+Math.max(0,dy))+'px)';
},dy=>notifications(dy>75));
gesture($('#handle'),'y',dy=>shade.style.transform='translateY('+Math.min(0,dy)+'px)',dy=>notifications(dy>=-35));
function launch(name) {
    if(closing)return;
    clickTone();
    originIcon=document.querySelector('[data-app="'+name+'"]');
    const box=originIcon.querySelector('.face').getBoundingClientRect(), rect=screenEl.getBoundingClientRect();
    const x=(box.x+box.width/2-rect.x)*320/rect.width;
    const y=(box.y+box.height/2-rect.y)*480/rect.height-20;
    pane.style.transformOrigin=x+'px '+y+'px';
    pane.getAnimations().forEach(a=>a.cancel());
    active=name;
    $('#spring').inert=true;
    pane.hidden=false;
    screenEl.classList.add('running');
    apps[name]();
    if(motion())pane.animate([{transform:'scale(.15)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:330,easing:'cubic-bezier(.17,.68,.27,1)'});
}
function closeApp() {
    if(!active||closing)return;
    closing=true;
    screenEl.classList.remove('running');
    function finish(){
        pane.hidden=true;
        pane.replaceChildren();
        active='';
        closing=false;
        $('#spring').inert=!screenEl.classList.contains('open');
        originIcon?.focus({preventScroll:true});
    }
    if(motion())pane.animate([{transform:'scale(1)',opacity:1},{transform:'scale(.12)',opacity:0}],{duration:250,easing:'ease-in'}).finished.then(finish,finish);
    else finish();
}
$('#spring').addEventListener('click',event=>{
    const icon=event.target.closest('[data-app]');
    if(icon)launch(icon.dataset.app);
});
function drag() {
    $('.thumb').style.transform='translateX('+slider.value*2.13+'px)';
    $('.prompt').style.opacity=Math.max(0,1-slider.value/30);
}
function show(mode) {
    notifications(false);
    screenEl.className=mode+(active&&!closing?' running':'');
    slider.disabled=mode!=='';
    $('#spring').inert=mode!=='open'||!!active;
    pane.inert=mode!=='open';
    slider.value=0;
    drag();
}
function unlock(){show('open');clickTone(1150)}
slider.oninput=drag;
slider.onchange=()=>slider.value>=88?unlock():show('');
slider.onkeydown=e=>{if(['End','Enter'].includes(e.key))unlock()};
function home(){
    if(screenEl.classList.contains('off'))return show('');
    if(!screenEl.classList.contains('open'))return unlock();
    if(!shade.inert)return notifications(false);
    if(active)return closeApp();
    goPage(0);
}
$('#home').onclick=home;
$('#power').onclick=()=>{clickTone(490);show(screenEl.classList.contains('off')?'':'off')};
document.addEventListener('keydown',e=>{
    if(e.key==='Escape')home();
    if(!active&&shade.inert&&screenEl.classList.contains('open')){
        if(e.key==='ArrowRight')goPage(1);
        if(e.key==='ArrowLeft')goPage(0);
    }
});
show('');

const loadingScreen = document.querySelector(".loading-screen");
const letterA = document.querySelector(".letter-a");
const letterK = document.querySelector(".letter-k");
const logo = document.querySelector(".logo");
const API = "https://portfolio-vh1i.onrender.com";
setTimeout(() => {

    letterA.style.transform = "translateX(0)";
    letterK.style.transform = "translateX(0)";
    letterK.style.opacity = "1";

}, 500);
setTimeout(() => {

    loadingScreen.style.opacity = "0";
    loadingScreen.style.pointerEvents = "none";
    logo.style.opacity = "1";

}, 1250);

const clock = document.getElementById("clock");
function updateClock() {
    const now = new Date();
    clock.textContent = now.toLocaleTimeString();
}
updateClock();
setInterval(updateClock, 1000);

const weather = document.getElementById("weather");
async function updateWeather() {

    const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=12.97&longitude=77.59&current=temperature_2m");
    const data = await response.json();
    weather.textContent = data.current.temperature_2m + "°C";
}
updateWeather().catch(()=>weather.textContent="Unavailable");
setInterval(()=>updateWeather().catch(()=>weather.textContent="Unavailable"), 60000);

const stockPrice = document.getElementById("stock-price");
const stockChange = document.getElementById("stock-change");
async function updateStock() {
    try {
        const response = await fetch(`${API}/stock`);
        const data = await response.json();

        stockPrice.textContent = "$" + data.c.toFixed(2);
        stockChange.textContent =`${data.d.toFixed(2)} (${data.dp.toFixed(2)}%)`;
          stockChange.style.color =data.d >= 0 ? "#22c55e" : "#ef4444";
    } 
    catch {
        stockPrice.textContent = "Unavailable";
        stockChange.textContent = "";
    }
}
updateStock();
setInterval(updateStock, 10000);



const contactForm = document.getElementById("contact-form");
contactForm.addEventListener("submit", async (event) => {
    
    event.preventDefault();
const name = document.getElementById("name").value;
const email = document.getElementById("email").value;
const message = document.getElementById("message").value;

    const response = await fetch(`${API}/contact`, {
    method: "POST",

    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({
        name,
        email,
        message
    })
});
const data = await response.json();
if (data.success) {
    alert("✅ Thanks! I'll get back to you soon.");
    contactForm.reset();
} else {
    alert("❌ Something went wrong. Please try again.");
}})



const visitorCount = document.getElementById("visitor-count");
async function updateVisitors() {

    if (!localStorage.getItem("visited")) {

        await fetch(`${API}/visit`, {
            method: "POST"
        });

        localStorage.setItem("visited", "true");
    }

    const response = await fetch(`${API}/visitors`);
    const data = await response.json();

    visitorCount.textContent = data.visitors;
}
updateVisitors().catch(()=>visitorCount.textContent="Unavailable");


const sky = document.querySelector('#sky'), pen = sky.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const hero = sky.parentElement;
const stars = Array.from({length:190},()=>({
    x:Math.random(), y:Math.random(), r:Math.random(), ox:0, oy:0, vx:0, vy:0
}));
let pointer=null, ripple=null, frame=0, previous=0, elapsed=0;
function position(e){
    const rect=sky.getBoundingClientRect();
    return {x:e.clientX-rect.left,y:e.clientY-rect.top};
}
function schedule(){
    if(!frame) frame=requestAnimationFrame(paint);
}
hero.addEventListener('pointermove',e=>{pointer=position(e);schedule()});
hero.addEventListener('pointerdown',e=>{
    pointer=position(e);
    ripple={...pointer,start:performance.now()};
    schedule();
});
function leave(){pointer=null;schedule()}
hero.addEventListener('pointerleave',leave);
hero.addEventListener('pointercancel',leave);
hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()});
window.addEventListener('blur',leave);
window.addEventListener('scroll',leave,{passive:true});
window.addEventListener('resize',schedule);
still.addEventListener('change',schedule);
function paint(time){
    frame=0;
    const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio,2);
    if(scrollY>h)return;
    const moving=!still.matches;
    if(moving)schedule();
    if(moving && time-previous<16)return;
    const dt=Math.min(2,(time-previous)/16.67);
    previous=time;
    if(moving)elapsed+=dt;
    if(sky.width!==Math.round(w*d)||sky.height!==Math.round(h*d)){
        sky.width=Math.round(w*d);sky.height=Math.round(h*d);
        pen.setTransform(d,0,0,d,0,0);
    }
    pen.clearRect(0,0,w,h);
    const points=[], range=Math.min(195,w*.36), link=w<600?94:120;
    if(ripple && time-ripple.start>950)ripple=null;
    for(const s of stars.slice(0,Math.max(57,Math.ceil(w*h/7000)))){
        const x=s.x*w+15*Math.sin(elapsed*.003+s.y*31);
        const y=h-(s.y*h+elapsed*(.05+s.r*.12))%h;
        const dx=pointer?x-pointer.x:999,dy=pointer?y-pointer.y:999;
        const dist=Math.hypot(dx,dy)||1,near=Math.max(0,1-dist/range);
        let tx=dx/dist*near*46,ty=dy/dist*near*46,flash=0;
        if(ripple && moving){
            const age=(time-ripple.start)/950,rx=x-ripple.x,ry=y-ripple.y;
            const radius=Math.hypot(rx,ry)||1;
            flash=Math.max(0,1-Math.abs(radius-age*420)/65)*(1-age);
            tx+=rx/radius*flash*55;ty+=ry/radius*flash*55;
        }
        if(moving){
            s.vx=(s.vx+(tx-s.ox)*.067*dt)*Math.pow(.76,dt);
            s.vy=(s.vy+(ty-s.oy)*.067*dt)*Math.pow(.76,dt);
            s.ox+=s.vx*dt;s.oy+=s.vy*dt;
        }
        const px=x+(moving?s.ox:0),py=y+(moving?s.oy:0);
        const intensity=Math.max(near,flash);
        function line(a,b,alpha){
            pen.strokeStyle='rgba(255,255,255,'+alpha+')';
            pen.beginPath();pen.moveTo(px,py);pen.lineTo(a,b);pen.stroke();
        }
        if(near)line(pointer.x,pointer.y,near*.64);
        for(const other of points){
            const gap=Math.hypot(px-other.x,py-other.y);
            if(gap<link)line(other.x,other.y,(1-gap/link)*(.19+.55*intensity));
        }
        pen.fillStyle='rgba(255,255,255,'+Math.min(1,.36+s.r*.34+intensity)+')';
        pen.beginPath();pen.arc(px,py,.55+s.r*1.15+intensity*1.8,0,2*Math.PI);pen.fill();
        points.push({x:px,y:py});
    }
}
schedule();

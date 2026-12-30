'use strict';
const apps = {};
const actions = new Map();
let actionId=0;
let direction='';
function action(label,run,style='') {
    const id=++actionId;
    actions.set(id,run);
    return '<button class="'+style+'" data-action="'+id+'">'+label+'</button>';
}
pane.addEventListener('click',e=>{
    const target=e.target.closest('[data-action]');
    if(!target)return;
    direction=target.classList.contains('back')?'returning':target.matches('.row,.noteline,.plus')?'entering':'';
    actions.get(Number(target.dataset.action))?.();
    direction='';
});
function view(title,body,left='',right='',theme='') {
    pane.className=theme;
    pane.innerHTML='<header><div>'+left+'</div><strong>'+escapeHTML(title)+'</strong><div>'+right+'</div></header><article>'+body+'</article>';
    if(direction && motion())pane.querySelector('article').classList.add(direction);
    for(const key of actions.keys())if(!pane.querySelector('[data-action="'+key+'"]'))actions.delete(key);
}
function row(label,run,extra=''){
    return action('<span>'+escapeHTML(label)+'</span><small>'+escapeHTML(extra)+'</small><i>›</i>',run,'row');
}
function back(fn,label='Back'){return action(label,fn,'back')}
function external(label,url) {
    return '<a class="row" href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer"><span>'+escapeHTML(label)+'</span><i>↗</i></a>';
}
function list(body){return '<div class="list">'+body+'</div>'}
function empty(title,detail){return '<div class="empty"><b>'+title+'</b>'+detail+'</div>'}
function requestText(label,previous=''){
    const result=window.prompt(label,previous);
    return result?.trim().slice(0,70);
}
apps.About=()=>view('About Me','<div class="profile">'+icon('About')+'<div><b>Arnav Kini</b><br>MIT Bengaluru</div></div><p>I study Computer Science and build projects around software, AI and financial markets.</p>'+list(
    external('Portfolio',baseURL)+external('Résumé',baseURL+'Arnav_Kini_CV.pdf')+external('GitHub','https://github.com/OctalCoder1213')+external('LinkedIn','https://www.linkedin.com/in/arnav-kini-5b094b239/')+external('Instagram','https://instagram.com/arnavkini')+external('Email','mailto:kini.arnav@gmail.com')));
apps.Safari=()=>view('Safari','<div class="address">arnavkini.com</div><div class="web"><div class="ak">AK</div><h1>Arnav Kini<span>.</span></h1><p>Computer Science at MIT Bengaluru</p>'+external('Open Portfolio',baseURL)+external('Projects',baseURL+'#projects')+external('Contact',baseURL+'#contact')+'</div>','',action('Go',()=>location.assign(baseURL)),'safari');
apps.Fireside=()=>view('Christmas Eve','<div class="firecard">'+icon('Fireside')+'<h2>Christmas Eve</h2><p>Firelight, snowfall and piano jazz.</p>'+external('Enter the cabin',baseURL+'fireplace/')+'</div>','','','dark');
function saveSettings() {
    save('prefs', preferences);
    applyLook();
    tick();
}
apps.Settings = () => {
    function toggle(label, key) {
        const enabled = preferences[key];
        const content = '<span>' + label + '</span><b class="switch ' +
            (enabled ? 'on' : '') + '">' + (enabled ? 'ON' : 'OFF') + '</b>';
        return action(content, () => {
            const scroll = pane.querySelector('article').scrollTop;
            preferences[key] = !preferences[key];
            saveSettings();
            clickTone();
            apps.Settings();
            pane.querySelector('article').scrollTop = scroll;
        }, 'row');
    }
    const brightness = '<label class="row brightness">Brightness' +
        '<input type="range" min="35" max="100" aria-label="Brightness" value="' +
        preferences.brightness + '"></label>';
    const wallpaper = action('<img alt="" src="' + asset('art/bg' + preferences.wall +
        '.webp') + '"><span>Wallpaper</span><small>' + wallpapers[preferences.wall] +
        '</small><i></i>', chooseWall, 'row wallpaper-setting');
    const reset = action('Reset Settings', () => {
        if (!confirm('Restore the original display, sound and wallpaper settings?')) return;
        Object.assign(preferences, defaults);
        saveSettings();
        apps.Settings();
    }, 'row reset');
    view('Settings',
        '<h3>Display</h3>' + list(wallpaper + brightness +
            toggle('24-Hour Time', 'clock24') + toggle('Battery Percentage', 'showBattery')) +
        '<h3>Sound & Motion</h3>' + list(toggle('Sound Effects', 'sounds') +
            toggle('Animations', 'motion')) +
        list(row('About', apps.About) + row('Artwork Sources', credits)) + list(reset) +
        '<p>Settings, notes and imports are saved in this browser. Reset only restores phone preferences.</p>',
        '', action('Done', closeApp, 'blue'), 'preferences');
    const control = $('.brightness input');
    control.oninput = () => {
        preferences.brightness = Number(control.value);
        screenEl.style.setProperty('--dimming', 1 - preferences.brightness / 100);
    };
    control.onchange = saveSettings;
};
function chooseWall(){
    view('Wallpaper','<div class="walls">'+Object.entries(wallpapers).map(([id,name])=>action('<img src="'+asset('art/bg'+id+'.webp')+'" alt="">'+name,()=>{
        preferences.wall=id;
        saveSettings();apps.Settings();
    },preferences.wall==id?'chosen':'')).join('')+'</div>',back(apps.Settings,'Settings'));
}
function credits(){
    view('Artwork',list(external('iOS 6 icon archive','https://github.com/zagnut531/iOS-6-Icons')+external('Wallpaper archive','https://github.com/alkopotov/ios-wallpapers'))+'<p>Classic icons and wallpapers by Apple. Independent portfolio project by Arnav Kini.</p>',back(apps.Settings));
}
const notes=read('notes',[]);
apps.Notes=()=>view('Notes',notes.length?notes.map((item,i)=>action('<b>'+escapeHTML(item.text.trim().split('\n')[0]||'New Note')+'</b><small>'+escapeHTML(item.date)+'</small>',()=>noteEditor(i),'noteline')).join(''):empty('No Notes','Tap + to write a note.'),'',action('+',()=>noteEditor(-1),'plus'),'paper');
function noteEditor(index){
    let item=notes[index]||{text:'',date:''};
    view('Note','<textarea aria-label="Note" id="paper" placeholder="Start writing…"></textarea>'+action('Delete Note',()=>{
        if(!confirm('Delete this note?'))return;
        if(notes.includes(item))notes.splice(notes.indexOf(item),1);
        save('notes',notes);apps.Notes();
    },'discard'),back(apps.Notes,'Notes'),action('Done',apps.Notes,'blue'),'paper');
    const editor=$('#paper');
    editor.value=item.text;
    editor.oninput=()=>{
        item.text=editor.value;
        item.date=today().toLocaleDateString();
        if(!notes.includes(item))notes.unshift(item);
        save('notes',notes);
    };
    editor.focus();
}
let chat=read('chat',[{text:'Hey, welcome to my old phone! What do you want to explore?',mine:false}]);
apps.Messages=()=>{
    view('AK','<div id="chat"></div><form id="send"><input aria-label="Message" maxlength="250" placeholder="Message" required autocomplete="off"><button>Send</button></form>',action('Reset',()=>{
        chat=chat.slice(0,1);save('chat',chat);apps.Messages();
    }),action('Info',()=>alert('A scripted welcome chat on this device. Messages stay here.')),'messages');
    const render=()=>{
        for(const button of pane.querySelectorAll('.choices button'))actions.delete(Number(button.dataset.action));
        const area=$('#chat');
        area.innerHTML=chat.map(m=>'<div class="bubble '+(m.mine?'mine':'')+'">'+escapeHTML(m.text)+'</div>').join('')+
            '<div class="choices">'+['About','Game Center','Fireside'].map(name=>action(name,()=>launch(name))).join('')+'</div>';
        area.scrollTop=area.scrollHeight;
    };
    render();
    $('#send').onsubmit=e=>{
        e.preventDefault();
        const field=$('#send input');
        const text=field.value.trim();
        if(!text)return;
        field.value='';
        chat.push({text,mine:true});
        const reply=/game|play/i.test(text)?'Try Last Bench in Game Center. Drag the paper up to throw it.':/fire|snow|cabin/i.test(text)?'Tap Fireside to visit the cabin. Turn on the sound once you’re there.':/music|song/i.test(text)?'Open Music and tap + to bring in a track from this device.':/photo/i.test(text)?'Open Photos and tap + to add your own pictures.':/contact|email/i.test(text)?'You can reach me at kini.arnav@gmail.com.':'This is a little welcome chat. Try asking about games, photos, music or the cabin.';
        chat.push({text:reply,mine:false});save('chat',chat);clickTone(1050);render();
    };
};
let selected=today();
const milestones=read('events',[]);
const fixed=[{date:'2026-12-30',title:'Christmas fireplace launched',fixed:true}];
apps.Calendar=()=>{
    const year=selected.getFullYear(),month=selected.getMonth(),key=dateKey(selected);
    const count=new Date(year,month+1,0).getDate(),offset=new Date(year,month,1).getDay();
    const all=fixed.concat(milestones);
    function turn(by){selected=new Date(year,month+by,1);apps.Calendar()}
    const heading='<div class="month">'+action('◀︎',()=>turn(-1))+selected.toLocaleDateString('en-US',{month:'long',year:'numeric'})+action('▶︎',()=>turn(1))+'</div>';
    let days='<div class="days">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>'<small>'+d+'</small>').join('')+'<span></span>'.repeat(offset);
    for(let n=1;n<=count;n++){
        const d=new Date(year,month,n),stamp=dateKey(d);
        days+=action(n+(all.some(x=>x.date===stamp)?'<i></i>':''),()=>{selected=d;apps.Calendar()},stamp===key?'selectedDay':stamp===dateKey(today())?'today':'');
    }
    const events=all.filter(x=>x.date===key).map(item=>'<div class="event">'+escapeHTML(item.title)+(item.fixed?'':action('Delete',()=>{
        milestones.splice(milestones.indexOf(item),1);save('events',milestones);apps.Calendar();
    }))+'</div>').join('');
    view('Calendar',heading+days+'</div>'+(events||'<p>No events</p>'),action('Today',()=>{selected=today();apps.Calendar()}),action('+',()=>{
        const title=requestText('Event for '+key);
        if(title){milestones.push({date:key,title});save('events',milestones);apps.Calendar();notify('Calendar',title+' · '+key)}
    },'plus'),'planner');
};
apps['Game Center']=()=>view('Game Center','<div class="profile">'+icon('Game Center')+'<b>Arcade</b></div>'+list(row('Last Bench',playBench,'After Hours')+row('Corner Chase',playBounce,'Canvas'))+'<p>Play here or open Last Bench in a larger window.</p>'+list(external('Full-size Last Bench',asset('last-bench.html'))),'','','felt');
function playBench(){
    view('Last Bench','<iframe title="Last Bench" src="'+asset('last-bench.html')+'"></iframe>',back(apps['Game Center'],'Games'),'','embedded');
}
function playBounce(){
    view('Corner Chase','<div id="arena"><button>AK</button><span>Tap AK · 0</span></div>',back(apps['Game Center'],'Games'),'','dark');
    const arena=$('#arena'),target=arena.querySelector('button');
    let x=20,y=48,vx=1.5,vy=1,score=0,last=performance.now();
    function frame(t) {
        if(!arena.isConnected)return;
        const dt=Math.min(2,(t-last)/16.66);last=t;
        if(screenEl.classList.contains('open')&&shade.inert){
            x+=vx*dt;y+=vy*dt;
            if(x<0||x>252){vx=-vx;x=Math.max(0,Math.min(x,252))}
            if(y<0||y>374){vy=-vy;y=Math.max(0,Math.min(y,374))}
            target.style.transform='translate('+x+'px,'+y+'px)';
        }
        requestAnimationFrame(frame);
    }
    target.onpointerdown=()=>{
        score++;clickTone();
        vx=Math.sign(vx)*Math.min(5,Math.abs(vx)+.15);
        target.style.color='hsl('+score*65+' 95% 66%)';
        arena.querySelector('span').textContent='Hits · '+score;
    };
    requestAnimationFrame(frame);
}
function updateWorld(){
    $('#world').innerHTML=[['Bengaluru','Asia/Kolkata'],['New York','America/New_York'],['Los Angeles','America/Los_Angeles']].map(([city,zone])=>'<div class="row"><span>'+city+'</span>'+today().toLocaleTimeString('en-US',{timeZone:zone,hourCycle:preferences.clock24?'h23':'h12'})+'</div>').join('');
}
apps.Clock=()=>{view('World Clock','<div class="list" id="world"></div>');updateWorld()};
apps.Calculator=()=>{
    let value='0',first=null,op='',fresh=true;
    function press(key){
        if(key==='C'){value='0';op='';first=null;fresh=true}
        else if(key==='±')value=String(-Number(value));
        else if(key==='%')value=String(Number(value)/100);
        else if('÷×−+='.includes(key)){
            const a=first,b=Number(value);
            if(op&&!fresh){
                const result={'+':a+b,'−':a-b,'×':a*b,'÷':a/b}[op];
                value=Number.isFinite(result)?String(+result.toPrecision(9)):'Error';
            }
            op=key==='='?'':key;first=Number(value);fresh=true;
        }else{
            if(fresh||value==='Error')value='0';
            fresh=false;
            if(key==='.'&&!value.includes('.'))value+='.';
            if(key!=='.'&&value.length<10)value=value==='0'?key:value+key;
        }
        $('#answer').textContent=value;
    }
    view('Calculator','<output id="answer">0</output><div class="keys">'+['C','±','%','÷','7','8','9','×','4','5','6','−','1','2','3','+','0','.','='].map(k=>action(k,()=>press(k))).join('')+'</div>','','','calc');
};

// Keep large user-selected files out of localStorage.
const library = [
    'Childhood portrait in blue',
    'Building lit gold at night',
    'Pastel jackets on display',
    'Two children together in 2010'
].map((name, index) => ({
    kind: 'Photos',
    id: 'portfolio-' + index,
    album: '',
    name,
    source: 'photos/' + (index + 1) + '.webp'
}));
let database;
const dbReady=new Promise(resolve=>{
    try {
        const request=indexedDB.open('AKPhoneMedia',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('media',{keyPath:'id'});
        request.onerror=()=>resolve();
        request.onsuccess=()=>{
            database=request.result;
            const read=database.transaction('media').objectStore('media').getAll();
            read.onsuccess=()=>{
                library.push(...read.result);
                resolve();
            };
            read.onerror=()=>resolve();
        };
    } catch { resolve(); }
});
async function storeItem(item,remove=false){
    await dbReady;
    if(!database){notify('Settings','Media storage unavailable. This session only.');return}
    await new Promise(resolve=>{
        const tx=database.transaction('media','readwrite');
        const store=tx.objectStore('media');
        if(remove)store.delete(item.id);
        else store.put(item);
        tx.oncomplete=resolve;
        tx.onabort=()=>{notify('Settings','Could not save media. Check storage.');resolve()};
    });
}
const urls=new Map();
function mediaURL(item) {
    if (item.source) return item.source;
    if(!urls.has(item.id))urls.set(item.id,URL.createObjectURL(item.file));
    return urls.get(item.id);
}
function removeItem(item){
    if (item.source) return;
    library.splice(library.indexOf(item),1);
    URL.revokeObjectURL(urls.get(item.id));urls.delete(item.id);
    storeItem(item,true);
}
function items(kind,album){
    return library.filter(item=>item.kind===kind&&(!album||item.album===album));
}
function collections(kind){
    return Array.from(new Set(items(kind).map(item=>item.album)));
}
const photoAlbums=read('albums',[]);
let destination='';
function choose(kind,album=''){
    destination=album;
    $(kind==='Photos'?'#pictures':'#tracks').click();
}
for(const [selector,kind] of [['#pictures','Photos'],['#tracks','Music']]){
    $(selector).onchange=async e=>{
        const files=Array.from(e.target.files);e.target.value='';
        if(!files.length)return;
        let album=destination;
        if(kind==='Music'&&!album)album=requestText('Album name','On My iPhone')||'On My iPhone';
        await dbReady;
        for(const file of files){
            const item={kind,album,file,name:file.name.replace(/\.[^.]+$/,''),id:Date.now()+'-'+Math.random()};
            library.push(item);
            await storeItem(item);
        }
        notify(kind,files.length+' added');
        if(active===kind){
            if(kind==='Photos')photoGrid(album);
            else songs(album);
        }
    };
}
apps.Photos=async()=>{
    await dbReady;
    if(active!=='Photos')return;
    const albums=['',...new Set([...photoAlbums,...collections('Photos').filter(Boolean)])];
    view('Albums',albums.map(album=>{
        const photos=items('Photos',album);
        const image=photos.length?'<img alt="" src="'+mediaURL(photos[0])+'">':icon('Photos');
        return action(image+'<span>'+escapeHTML(album||'Camera Roll')+'</span><small>'+photos.length+'</small><i>›</i>',()=>photoGrid(album),'row');
    }).join('')+'<p>Tap + to import photos from this device.</p>',action('New Album',()=>{
        const title=requestText('Album name');
        if(!title)return;
        if(!photoAlbums.includes(title))photoAlbums.push(title);
        save('albums',photoAlbums);
        photoGrid(title);
    }),action('+',()=>choose('Photos'),'plus'),'photos');
};
function photoGrid(album){
    const photos=items('Photos',album);
    const tiles=photos.map((item,i)=>action('<img loading="lazy" alt="'+escapeHTML(item.name)+'" src="'+mediaURL(item)+'">',()=>viewer(album,i))).join('');
    view(album||'Camera Roll',tiles?'<div class="tiles">'+tiles+'</div>':empty('No Photos','Tap + to add photos.'),back(apps.Photos,'Albums'),action('+',()=>choose('Photos',album),'plus'),'photos');
}
function viewer(album,index){
    const photos=items('Photos',album),item=photos[index];
    const full=pane.classList.contains('full');
    function change(by){
        const next=index+by;
        if(photos[next]){
            viewer(album,next);
            if(motion())$('#picture').animate([{transform:'translateX('+by*100+'%)'},{transform:'none'}],{duration:245,easing:'ease-out'});
        }else $('#picture').style.transform='';
    }
    view((index+1)+' of '+photos.length,'<div class="stage"><img draggable="false" id="picture" alt="" src="'+mediaURL(item)+'"></div><div class="tools">'+action('◀︎',()=>change(-1))+(item.source ? '' : action('Delete',()=>{
        if(confirm('Remove this photo from the phone?')){
            removeItem(item);photoGrid(album);
        }
    }))+action('▶︎',()=>change(1))+'</div>',back(()=>photoGrid(album),'Photos'),action('Full',()=>pane.classList.toggle('full')),'viewer');
    if(full)pane.classList.add('full');
    $('#picture').alt=item.name;
    const stage=$('.stage');
    gesture(stage,'x',dx=>$('#picture').style.transform='translateX('+dx+'px)',dx=>Math.abs(dx)>38?change(-Math.sign(dx)):change(0));
    stage.addEventListener('click',()=>pane.classList.toggle('full'));
}
let currentTrack,queue=[],repeat=false;
apps.Music=async()=>{
    await dbReady;
    if(active!=='Music')return;
    const albums=collections('Music');
    view('Music',list(row('All Songs',()=>songs(''),items('Music').length))+ (albums.length?list(albums.map(album=>row(album,()=>songs(album),items('Music',album).length)).join('')):empty('No Music','Tap + to choose audio files and name an album.')),action('+',()=>choose('Music'),'plus'),currentTrack?action('Playing',nowPlaying):'','music');
};
function songs(album){
    const tracks=items('Music',album);
    view(album||'Songs',tracks.length?tracks.map(item=>row(item.name,()=>{queue=tracks;play(item);nowPlaying()},item===currentTrack?'♫':'')).join(''):empty('No Songs','Tap + to choose music.'),back(apps.Music,'Music'),action('+',()=>choose('Music',album),'plus'),'music');
}
function play(item){
    currentTrack=item;
    player.src=mediaURL(item);
    player.play().catch(()=>{if(player.error)notify('Music','This browser cannot play the file.')});
}
function skip(by){
    if(!queue.length)return;
    play(queue[(queue.indexOf(currentTrack)+by+queue.length)%queue.length]);
    if($('#seek'))nowPlaying();
}
player.onended=()=>skip(1);
function stamp(seconds){
    return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}
function progress(){
    if(!$('#seek'))return;
    const duration=Number.isFinite(player.duration)?player.duration:0;
    $('#seek').max=duration||1;
    $('#seek').value=player.currentTime;
    $('#elapsed').textContent=stamp(player.currentTime);
    $('#duration').textContent=stamp(duration);
    $('#playPause').textContent=player.paused?'▶':'Ⅱ';
}
player.ontimeupdate=player.onplay=player.onpause=player.onloadedmetadata=progress;
player.onerror=()=>{if($('#songInfo'))$('#songInfo').textContent='Unsupported audio file'};
function nowPlaying(){
    const item=currentTrack;
    view('Now Playing','<div class="artwork">♫</div><b id="songInfo">'+escapeHTML(item.name)+'</b><small>'+escapeHTML(item.album)+'</small><div class="timeline"><span id="elapsed"></span><input aria-label="Seek" type="range" id="seek" step=".1"><span id="duration"></span></div><div class="transport">'+action('◀◀',()=>skip(-1))+'<button id="playPause" aria-label="Play or pause"></button>'+action('▶▶',()=>skip(1))+'</div>'+action(repeat?'Repeat On':'Repeat Off',()=>{player.loop=repeat=!repeat;nowPlaying()},'repeat'),back(()=>songs(''),'Songs'),action('Delete',()=>{
        if(!confirm('Remove this track from the phone?'))return;
        player.pause();player.removeAttribute('src');player.load();
        currentTrack=null;queue=[];removeItem(item);apps.Music();
    }),'player');
    $('#playPause').onclick=()=>player.paused?player.play().catch(()=>{}):player.pause();
    $('#seek').oninput=e=>{if(Number.isFinite(player.duration))player.currentTime=Number(e.target.value)};
    progress();
}

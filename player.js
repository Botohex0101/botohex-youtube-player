(() => {
  let player = null, ready = false, videoId = '', volume = 35, muted = false;
  const send = (type, extra = {}) => window.parent.postMessage({source:'botohex-youtube-player', type, ...extra}, '*');
  function applyTrack() {
    if (!ready || !videoId) return;
    player.cueVideoById(videoId); player.setVolume(volume);
    if (muted) player.mute(); else player.unMute();
  }
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('player', {width:'100%', height:'100%', playerVars:{autoplay:0,controls:1,playsinline:1,rel:0,origin:window.location.origin}, events:{
      onReady: () => { ready=true; player.setVolume(volume); send('ready'); applyTrack(); },
      onStateChange: e => send('state',{playing:e.data===YT.PlayerState.PLAYING,state:e.data}),
      onError: e => send('error',{code:e.data,message:'A videó nem érhető el, vagy a beágyazása tiltott.'})
    }});
  };
  const api=document.createElement('script'); api.src='https://www.youtube.com/iframe_api';
  api.onerror=()=>send('error',{code:'API',message:'Nem tölthető be a YouTube lejátszója.'}); document.head.appendChild(api);
  window.addEventListener('message', e => {
    if(e.source!==window.parent) return;
    const d=e.data||{}; if(d.source!=='botohex-loadscreen') return;
    if(d.type==='setTrack') { const id=String(d.videoId||''); if(!/^[A-Za-z0-9_-]{11}$/.test(id)) return; videoId=id; if(d.volume!==undefined) volume=Math.max(0,Math.min(100,Number(d.volume)||0)); applyTrack(); }
    else if(d.type==='setVolume') {volume=Math.max(0,Math.min(100,Number(d.volume)||0)); if(ready)player.setVolume(volume);}
    else if(d.type==='mute') {muted=!!d.muted; if(ready) muted?player.mute():player.unMute();}
    else if(d.type==='restart' && ready && videoId) player.seekTo(0,true);
    else if(d.type==='seekPercent' && ready && player.getDuration()>0) player.seekTo(player.getDuration()*Math.max(0,Math.min(100,Number(d.percent)||0))/100,true);
    else if(d.type==='requestTime' && ready) send('time',{currentTime:player.getCurrentTime(),duration:player.getDuration()});
  });
})();

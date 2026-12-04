(() => {
  let player = null;
  let ready = false;
  let videoId = '';
  let volume = 35;
  let muted = false;
  let lastState = -1;

  const send = (type, extra = {}) => {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ source: 'botohex-youtube-player', type, ...extra }, '*');
    }
  };

  function applyTrack(id) {
    if (!ready || !id) return;
    videoId = id;
    player.cueVideoById(id);
    player.setVolume(volume);
    if (muted) player.mute(); else player.unMute();
  }

  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('player', {
      width: 200,
      height: 200,
      videoId: '',
      playerVars: { autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: () => {
          ready = true;
          player.setVolume(volume);
          send('ready');
          if (videoId) {
            applyTrack(videoId);
            send('trackReady', { videoId });
          }
        },
        onStateChange: event => {
          lastState = event.data;
          send('state', { playing: event.data === YT.PlayerState.PLAYING, state: event.data });
        },
        onError: event => send('error', { code: event.data, message: 'A videó letilthatja a beágyazást vagy nem érhető el.' })
      }
    });
  };

  const api = document.createElement('script');
  api.src = 'https://www.youtube.com/iframe_api';
  api.onerror = () => send('error', { code: 'API', message: 'A YouTube IFrame API nem tölthető be.' });
  document.head.appendChild(api);

  document.getElementById('gesture').addEventListener('click', () => {
    if (!ready || !player) {
      send('error', { code: 'NOT_READY', message: 'A YouTube lejátszó még töltődik. Próbáld újra pár másodperc múlva.' });
      return;
    }
    if (!videoId) {
      send('error', { code: 'NO_TRACK', message: 'Előbb ments el egy YouTube-linket.' });
      return;
    }
    if (lastState === YT.PlayerState.PLAYING || lastState === YT.PlayerState.BUFFERING) player.pauseVideo();
    else player.playVideo();
  });

  window.addEventListener('message', event => {
    const data = event.data || {};
    if (data.source !== 'botohex-loadscreen') return;
    if (data.type === 'setTrack') {
      videoId = String(data.videoId || '').trim();
      if (data.volume !== undefined) volume = Math.max(0, Math.min(100, Number(data.volume) || 0));
      send('trackSet', { videoId });
      if (ready && videoId) {
        applyTrack(videoId);
        send('trackReady', { videoId });
      }
    } else if (data.type === 'setVolume') {
      volume = Math.max(0, Math.min(100, Number(data.volume) || 0));
      if (ready) player.setVolume(volume);
    } else if (data.type === 'mute') {
      muted = !!data.muted;
      if (ready) muted ? player.mute() : player.unMute();
    } else if (data.type === 'restart') {
      if (ready && videoId) player.seekTo(0, true);
    } else if (data.type === 'seekPercent') {
      if (ready && player.getDuration() > 0) player.seekTo(player.getDuration() * Math.max(0, Math.min(100, Number(data.percent) || 0)) / 100, true);
    } else if (data.type === 'toggle' || data.type === 'playPause' || data.type === 'togglePlayback') {
      if (!ready || !player) {
        send('error', { code: 'NOT_READY', message: 'A YouTube lejátszó még töltődik.' });
        return;
      }
      if (!videoId) {
        send('error', { code: 'NO_TRACK', message: 'Nem érkezett meg a mentett YouTube-link a lejátszóhoz.' });
        return;
      }
      if (lastState === YT.PlayerState.PLAYING || lastState === YT.PlayerState.BUFFERING) player.pauseVideo();
      else player.playVideo();
    } else if (data.type === 'play') {
      if (ready && videoId) player.playVideo();
      else send('error', { code: 'NO_TRACK', message: 'Nincs betöltött YouTube-zene.' });
    } else if (data.type === 'pause') {
      if (ready) player.pauseVideo();
    } else if (data.type === 'requestTime') {
      if (ready) send('time', { currentTime: player.getCurrentTime(), duration: player.getDuration() });
    }
  });
})();

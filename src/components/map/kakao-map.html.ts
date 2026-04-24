// HTML shell for Kakao Maps inside WebView.
// The page loads the Kakao Maps JS SDK via provided JS key and exposes a tiny
// bridge: window.addEventListener('message', ...) receives commands from RN,
// window.ReactNativeWebView.postMessage(...) emits events back.

export const kakaoMapHtml = (kakaoJsKey: string) => /* html */ `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<style>
  html, body, #map { margin:0; padding:0; height:100%; width:100%; }
  body { background:#f0f0f0; -webkit-tap-highlight-color: transparent; }
</style>
<script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${kakaoJsKey}&autoload=false&libraries=services"></script>
</head>
<body>
<div id="map"></div>
<script>
  (function () {
    var map, meMarker, radiusCircle, postOverlays = {};
    var isReady = false, queue = [];

    function send(msg) {
      try {
        window.ReactNativeWebView.postMessage(JSON.stringify(msg));
      } catch (e) {}
    }

    function handle(raw) {
      var cmd;
      try { cmd = JSON.parse(raw); } catch (e) { return; }
      if (!isReady) { queue.push(cmd); return; }
      dispatch(cmd);
    }

    function dispatch(cmd) {
      switch (cmd.type) {
        case 'setCenter':
          map.setCenter(new kakao.maps.LatLng(cmd.lat, cmd.lng));
          if (cmd.zoom) map.setLevel(cmd.zoom);
          break;
        case 'setMe':
          if (meMarker) meMarker.setMap(null);
          var pos = new kakao.maps.LatLng(cmd.lat, cmd.lng);
          meMarker = new kakao.maps.Marker({ position: pos, zIndex: 99 });
          meMarker.setMap(map);
          break;
        case 'setRadius':
          if (radiusCircle) radiusCircle.setMap(null);
          radiusCircle = new kakao.maps.Circle({
            center: new kakao.maps.LatLng(cmd.lat, cmd.lng),
            radius: cmd.radius_m,
            strokeWeight: 2,
            strokeColor: '#2f80ed',
            strokeOpacity: 0.8,
            fillColor: '#2f80ed',
            fillOpacity: 0.12,
          });
          radiusCircle.setMap(map);
          break;
        case 'setPosts':
          Object.keys(postOverlays).forEach(function (k) {
            postOverlays[k].setMap(null);
          });
          postOverlays = {};
          (cmd.posts || []).forEach(function (p) {
            var m = new kakao.maps.Marker({
              position: new kakao.maps.LatLng(p.lat, p.lng),
              title: p.title || '',
            });
            kakao.maps.event.addListener(m, 'click', function () {
              send({ type: 'postTap', id: p.id });
            });
            m.setMap(map);
            postOverlays[p.id] = m;
          });
          break;
        case 'clear':
          Object.keys(postOverlays).forEach(function (k) {
            postOverlays[k].setMap(null);
          });
          postOverlays = {};
          if (radiusCircle) { radiusCircle.setMap(null); radiusCircle = null; }
          break;
      }
    }

    // RN -> WebView
    document.addEventListener('message', function (e) { handle(e.data); });
    window.addEventListener('message', function (e) { handle(e.data); });

    kakao.maps.load(function () {
      map = new kakao.maps.Map(document.getElementById('map'), {
        center: new kakao.maps.LatLng(37.5665, 126.9780),
        level: 4,
      });
      kakao.maps.event.addListener(map, 'click', function (mouseEvent) {
        var ll = mouseEvent.latLng;
        send({ type: 'mapTap', lat: ll.getLat(), lng: ll.getLng() });
      });
      kakao.maps.event.addListener(map, 'idle', function () {
        var c = map.getCenter();
        send({ type: 'idle', lat: c.getLat(), lng: c.getLng(), level: map.getLevel() });
      });
      isReady = true;
      send({ type: 'ready' });
      queue.splice(0).forEach(dispatch);
    });
  })();
</script>
</body>
</html>`;

// Open a completed capture in the bundled, same-origin Perfetto viewer.
export async function openK3Trace(traceURL, title = 'K3 capture', comparison = null) {
  const url = new URL(traceURL, location.href);
  if (url.origin !== location.origin) throw new Error('Expected a local capture URL.');
  // The bundled viewer is local. Keep the optional analytics and extension
  // servers off on this recorder's origin, retaining all other UI preferences.
  for (const [key, preferences] of [
    ['perfettoSettings', {analyticsEnable: false}],
    ['perfettoFeatureFlags', {'plugin_dev.perfetto.ExtensionServers': 'OVERRIDE_FALSE'}],
  ]) {
    let stored;
    try { stored = JSON.parse(localStorage.getItem(key) || '{}'); } catch { stored = {}; }
    localStorage.setItem(key, JSON.stringify({...stored, ...preferences}));
  }
  const origin = location.origin;
  const commands = [{id: 'dev.perfetto.ExpandTracksByRegex', args: ['.*', 'name']}];
  const viewerURL = new URL('./perfetto/', document.baseURI).href + '#!/?startupCommands=' + encodeURIComponent(JSON.stringify(commands));
  const viewer = window.open(viewerURL, '_blank');
  if (!viewer) throw new Error('Allow pop-ups to open Perfetto.');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  let ping;
  let listener;
  try {
    const ready = new Promise((resolve, reject) => {
      listener = event => {
        if (event.source === viewer && event.origin === origin && event.data === 'PONG') resolve();
      };
      window.addEventListener('message', listener);
      controller.signal.addEventListener('abort', () => reject(new Error('Perfetto did not respond in time.')), {once: true});
      ping = setInterval(() => {
        if (viewer.closed) reject(new Error('The Perfetto window was closed.'));
        else viewer.postMessage('PING', origin);
      }, 150);
    });
    const request = {signal: controller.signal, cache:'no-store', redirect:'error'};
    if (comparison) {
      request.method = 'POST';
      request.headers = {'Content-Type':'application/json','X-Ruyi-Capture':'1'};
      request.body = comparison;
    }
    const download = fetch(url, request).then(response => {
      if (!response.ok) throw new Error('Capture could not be opened (HTTP ' + response.status + ').');
      return response.arrayBuffer();
    });
    const [buffer] = await Promise.all([download, ready]);
    if (!buffer.byteLength) throw new Error('The trace is empty.');
    viewer.postMessage({perfetto: {buffer, title, fileName: 'k3-capture.pftrace', shareable: false, downloadable: true}}, origin, [buffer]);
  } catch (error) {
    viewer.close();
    throw error;
  } finally {
    clearInterval(ping);
    clearTimeout(timer);
    window.removeEventListener('message', listener);
    controller.abort();
  }
}

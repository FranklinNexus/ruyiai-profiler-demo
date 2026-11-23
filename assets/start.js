/* All trial files, captures and metadata are served by this local workbench. */
'use strict';
const sampleLink = document.querySelector('#sample-link');
const downloadLink = document.querySelector('#download-link');
const checksumLink = document.querySelector('#checksum-link');
const metadata = document.querySelector('#release-meta');
async function loadRelease() {
  try {
    const response = await fetch('/ruyiai-profiler-demo/api/trial-release', {cache: 'no-store'});
    if (!response.ok) throw new Error('No trial metadata');
    const r = await response.json();
    document.querySelector('#buddy-link').hidden = r.workbench_available !== true;
    sampleLink.hidden = r.sample_available !== true;
    const valid = r.available === true && typeof r.filename === 'string' && /^ruyiai-profiler-trial-[0-9A-Za-z.\-]+\.zip$/.test(r.filename);
    if (valid) {
      downloadLink.href = '/ruyiai-profiler-demo/download/' + encodeURIComponent(r.filename);
      downloadLink.hidden = false;
      checksumLink.hidden = false;
      const size = Number.isFinite(r.bytes) && r.bytes > 0 ? ' · '+(r.bytes / 1048576).toFixed(1)+' MiB' : '';
      metadata.textContent = 'Trial kit '+r.version+' · ZIP'+size+' · Python 3.10+ for offline use';
    } else {
      metadata.textContent = 'The offline kit is not installed on this server.';
    }
    if (sampleLink.hidden) metadata.append(' Sample capture unavailable on this server.');
  } catch {
    metadata.textContent = 'The local workbench is unavailable. Restart it and reload this page to access the sample and download.';
  }
}
loadRelease();

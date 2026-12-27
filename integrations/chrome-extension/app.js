import {
  compareRuns,
  checkCheckpoints,
  filterThreats,
  dailyUtcInfo,
  exportComparisonCsv,
} from './kit.mjs';

const $ = id => document.getElementById(id);
let latestReport = null;

function downloadText(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function updateUtc() {
  const info = dailyUtcInfo();
  $('utc-banner').textContent = `Active Daily Shift UTC date: ${info.utcDate} · Next midnight UTC reset in ${info.countdown}`;
}

function runCompare() {
  $('cmp-error').textContent = '';
  try {
    const mode = $('mode').value;
    latestReport = compareRuns(
      { label: $('a-label').value, mode, stops: Number($('a-stops').value), saved: Number($('a-saved').value), time: $('a-time').value },
      { label: $('b-label').value, mode, stops: Number($('b-stops').value), saved: Number($('b-saved').value), time: $('b-time').value }
    );
    $('cmp-out').textContent = JSON.stringify(latestReport, null, 2);
    $('dl-csv').disabled = false;
    $('dl-json').disabled = false;
  } catch (err) {
    latestReport = null;
    $('cmp-out').textContent = '';
    $('cmp-error').textContent = err.message;
    $('dl-csv').disabled = true;
    $('dl-json').disabled = true;
  }
}

function runCheckpoints() {
  $('cp-error').textContent = '';
  try {
    const res = checkCheckpoints({
      stop5: $('cp5').value,
      stop14: $('cp14').value,
      stop23: $('cp23').value,
      stop32: $('cp32').value,
    });
    $('cp-out').textContent = JSON.stringify(res, null, 2);
  } catch (err) {
    $('cp-out').textContent = '';
    $('cp-error').textContent = err.message;
  }
}

function renderThreats() {
  const list = filterThreats({
    room: $('f-room').value,
    action: $('f-action').value,
    query: $('f-query').value,
  });
  $('threat-list').replaceChildren(...list.map(t => {
    const li = document.createElement('li');
    const title = document.createElement('b');
    title.textContent = t.name;
    const room = document.createElement('small');
    room.textContent = t.roomLabel;
    const act = document.createElement('small');
    act.textContent = t.action === 'close-after-plus-one' ? 'Close after +1' : 'Close on reveal';
    const desc = document.createElement('p');
    desc.textContent = `${t.cue} Scan: ${t.scan}`;
    li.append(title, room, act, desc);
    return li;
  }));
}

$('run-compare').onclick = runCompare;
$('dl-csv').onclick = () => latestReport && downloadText('lastelevator-comparison.csv', exportComparisonCsv(latestReport), 'text/csv;charset=utf-8');
$('dl-json').onclick = () => latestReport && downloadText('lastelevator-comparison.json', JSON.stringify(latestReport, null, 2) + '\n', 'application/json');
$('run-cp').onclick = runCheckpoints;
$('f-room').onchange = renderThreats;
$('f-action').onchange = renderThreats;
$('f-query').oninput = renderThreats;

updateUtc();
setInterval(updateUtc, 1000);
runCompare();
runCheckpoints();
renderThreats();

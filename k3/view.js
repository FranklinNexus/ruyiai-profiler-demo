import {openK3Trace} from './perfetto.js';

const $ = id => document.getElementById(id);
const labels = {
  private: '每线程一份 B', shared: '8 线程共用一份 B',
  stock: '原排布 · 6 条', consecutive: '连续排布 · 6 条', grouped: '连续排布 · 2 条',
};
const questions = {
  A: ['矩阵 B 各打包一份，还是共用一份？',
      '8 个线程各算 64 行结果，都要读完整的 B。private 每线程打包全部 2048 行，shared 每线程处理 256 行，合成一份。'],
  B: ['把每轮循环的 6 条读取指令合成 2 条，整次矩乘会更快吗？',
      '先调整寄存器排布，再合并向量读取。默认比较连续排布下的两版，读取的数据量相同。'],
};
const phases = [
  ['打包 B','按计算需要重排右矩阵 B'],
  ['打包 A','重排本线程负责的 A 矩阵行'],
  ['屏障同步','等待所有线程完成打包'],
  ['计算与状态检查','检查线程状态，乘加并写回结果'],
];
const diffs = {
  A: [['ownership','打包范围与缓冲区 · shared → private']],
  B: [['consecutive','寄存器排布 · stock → consecutive'],['grouped','成组读取 · consecutive → grouped']],
};
const signed = v => (v > 0 ? '+' : '') + v.toFixed(2) + '%';
const ms = n => (n / 1e6).toFixed(3) + ' ms';
const duration = row => row.end - row.start;
function median(ns) {
  const a = [...ns].sort((x,y) => x-y);
  const i = Math.floor(a.length/2);
  return a.length%2 ? a[i] : (a[i-1]+a[i])/2;
}
function elem(tag, cls, content) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (content != null) el.textContent = content;
  return el;
}
function makeTable(names, rows) {
  const head = elem('tr');
  for (const col of ['轮次','执行顺序',...names]) head.append(elem('th','',col));
  const body = elem('tbody');
  rows.forEach((row,i) => {
    const tr = elem('tr');
    tr.append(elem('td','',i+1),elem('td','',Object.keys(row).join(' → ')));
    for (const name of names) tr.append(elem('td','',ms(row[name])));
    body.append(tr);
  });
  $('rows').replaceChildren(elem('thead'),body);
  $('rows').tHead.append(head);
}
function paired(rows, base, trial) {
  const changes = rows.map(r => 100*(r[trial]-r[base])/r[base]);
  const wins = changes.filter(x=>x<0).length;
  const metric = (title,value) => {
    const col = elem('div');
    col.append(elem('span','',title),elem('strong','',value));
    return col;
  };
  $('metrics').replaceChildren(metric('逐轮耗时变化中位数',signed(median(changes))),
    metric('对照版更快',wins+' / '+rows.length+' 轮'));
  const dots = $('dots');
  dots.replaceChildren();
  function reveal(i) {
    const row = rows[i];
    $('detail').textContent = '第 '+(i+1)+' 轮　'+ms(row[base])+' → '+ms(row[trial])+'　'+signed(changes[i]);
    for (const dot of dots.children) dot.setAttribute('aria-pressed',dot === dots.children[i]);
  }
  changes.forEach((c,i)=>{
    const button = elem('button',c < 0 ? 'win' : c > 0 ? 'loss' : 'tie');
    button.title = '第 '+(i+1)+' 轮 '+signed(c);
    button.setAttribute('aria-label',button.title);
    button.onclick = button.onfocus = button.onpointerenter = () => reveal(i);
    dots.append(button);
  });
  reveal(0);
}
function timings(sample, names) {
  const rows = sample.timed.map(row=>Object.fromEntries(row.map(c=>[c.arm,duration(c)])));
  const meds = names.map(n=>median(rows.map(row=>row[n])));
  $('method').textContent = '完整同步调用耗时中位数 · 每版预热 '+sample.warmups_per_arm+' 次，测 '+rows.length+' 轮 · 含打包、调度、同步和计算，不含输出校验';
  $('bars').replaceChildren();
  names.forEach((n,i)=>{
    const item = elem('div','bar');
    const line = elem('div','line');
    line.append(elem('b','',labels[n]), elem('code','',n),elem('strong','',ms(meds[i])));
    const rail = elem('div','rail');
    const value = elem('div','fill');
    value.style.width = 100*meds[i]/Math.max(...meds)+'%';
    rail.append(value);
    item.append(line,rail);
    $('bars').append(item);
  });
  const pairs = names.length===2 ? [[0,1]] : [[1,2],[0,1],[0,2]];
  const [from,to] = pairs[0].map(i=>names[i]);
  const count = rows.filter(row=>row[to]<row[from]).length;
  const frequency = count===rows.length ? rows.length+' 轮均' : rows.length+' 轮中有 '+count+' 轮';
  $('finding').textContent = names.length===2
    ? '这组输入下，共享版在 '+frequency+'快于各自打包版。结果仅适用于本次 panel32 内部对照。'
    : '连续排布下，2 条版在 '+frequency+'快于 6 条版。'+(count<=rows.length/2 ? '本次未见稳定提速。' : '');
  const choice = elem('select');
  choice.setAttribute('aria-label','基准版与对照版');
  for (const [a,b] of pairs) choice.add(new Option(names[a]+' → '+names[b]));
  choice.onchange = ()=>{
    const [a,b] = pairs[choice.selectedIndex];
    paired(rows,names[a],names[b]);
  };
  $('compare').replaceChildren(elem('span','','基准 → 对照'),pairs.length>1 ? choice : elem('b','',choice.value));
  choice.onchange();
  $('rounds').open = false;
  $('calculation').textContent = '条形图展示各版完整调用的中位耗时。逐轮变化按（对照版 ÷ 基准版 − 1）× 100% 计算后取中位数，负值代表耗时缩短。参考值由 PyTorch 用 FP32 计算后转回 FP16。每次计时后逐项核对 '+sample.checked_each.toLocaleString('en-US')+' 个输出。';
  makeTable(names,rows);
}
function timeline(calls) {
  const phased = calls[0].workers[0].b_done != null;
  const stages = phased ? phases.map(([name])=>name) : ['工作线程区间'];
  const marks = phased ? ['start','b_done','a_done','ready','end'] : ['start','end'];
  const scale = Math.max(...calls.map(duration));
  const lanes = $('lanes');
  lanes.replaceChildren();
  lanes.style.setProperty('--count',calls.length);
  $('scope').textContent = phased ? '实验 A 记录了以下四个阶段。' :
    '实验 B 只记录线程起止。下列四步仅说明程序流程，未分段计时。';
  $('legend').classList.toggle('unmeasured',!phased);
  $('legend').replaceChildren(...phases.map(([name,meaning],i)=>{
    const item = elem('div');
    item.append(elem('b',phased ? 'key s'+i : '',name),elem('span','',meaning));
    return item;
  }));
  const pct = ns => 100*ns/scale+'%';
  function select(cpu) {
    const box = $('readout');
    for (const b of lanes.querySelectorAll('button')) b.setAttribute('aria-pressed',+b.dataset.cpu===cpu);
    box.replaceChildren(elem('b','','CPU '+cpu));
    const table = elem('table');
    const head = elem('tr');
    head.append(elem('th','','阶段'),...calls.map(c=>elem('th','',c.arm)));
    table.append(head);
    stages.forEach((label,i)=>{
      const tr = elem('tr');
      const title = elem('td');
      title.append(elem('span','key s'+i,label));
      tr.append(title);
      for (const call of calls) {
        const w = call.workers.find(w=>w.cpu0===cpu);
        const ns = w[marks[i+1]] - w[marks[i]];
        const td = elem('td','',ns<1000 ? ns+' ns' : ms(ns));
        td.title = ns+' ns';
        tr.append(td);
      }
      table.append(tr);
    });
    box.append(table);
  }
  for (const call of calls) {
    const group = elem('div','lanegroup');
    const caption = elem('div','caption');
    caption.append(elem('b','',call.arm),elem('span','','诊断调用 '+ms(duration(call))));
    group.append(caption);
    for (const w of [...call.workers].sort((a,b)=>a.cpu0-b.cpu0)) {
      const row = elem('button','lane');
      row.dataset.cpu = w.cpu0;
      const track = elem('span','track');
      stages.forEach((label,i)=>{
        const x = elem('i','s'+i);
        x.style.left = pct(w[marks[i]]-call.start);
        const ns = w[marks[i+1]]-w[marks[i]];
        x.style.width = pct(ns);
        x.title = label+' '+ns+' ns';
        track.append(x);
      });
      const end = elem('i','end');
      end.style.left = pct(duration(call));
      track.append(end);
      row.append(elem('span','','CPU '+w.cpu0),track);
      row.onclick = ()=>select(w.cpu0);
      group.append(row);
    }
    const ruler = elem('div','ruler');
    for (const x of [0,0.5,1]) ruler.append(elem('span','',x ? ms(x*scale) : '0'));
    group.append(ruler);
    lanes.append(group);
  }
  select(calls[0].workers[0].cpu0);
  $('limit').textContent = phased
    ? '竖线表示调用返回。线程并行，时长不能相加。打包工作量和缓冲区大小同时改变，不能把总差异归给某一阶段。'
    : '竖线表示调用返回。仅记录线程起止，且合并读取时也调整了地址计算和向量配置，无法推断单条读取或乘加耗时。';
}
function patches(key) {
  $('patches').replaceChildren();
  $('change').textContent = key==='A' ? '两版每次调用都重新打包。对照代码从共享版改为每线程一份，打包 B 的缓冲区扩大到 8 倍。' :
    '原排布和连续排布每轮都执行 6 条向量读取指令。成组读取版改用 2 条，仍读 A 的 256 字节和 B 的 512 字节。';
  for (const [file,label] of diffs[key]) {
    const pre = elem('pre','diff','读取中…');
    const link = elem('a','',label+' ↗');
    link.href = 'https://github.com/FranklinNexus/ruyiai-profiler/blob/main/records/'+file+'.diff';
    link.target = '_blank';
    link.rel = 'noopener';
    $('patches').append(link,pre);
    fetch('k3/'+file+'.diff').then(r=>{if(!r.ok) throw Error();return r.text();}).then(text=>{
      pre.replaceChildren(...text.trimEnd().split('\n').map(s=>elem('span',s.startsWith('+')?'add':s.startsWith('-')?'del':'',s+'\n')));
    }).catch(()=>pre.textContent = '请点击上方链接查看源码。');
  }
}
let active, epoch = 0;
async function display() {
  const key = location.hash==='#B' ? 'B':'A';
  if (active && !['#A','#B',''].includes(location.hash)) return;
  if (active === key) return;
  const id = ++epoch;
  active = key;
  $('results').hidden = true;
  $('loading').hidden = false;
  for (const t of ['A','B']) $('tab'+t).setAttribute('aria-current',String(key===t));
  try {
    const response = await fetch('k3/'+key+'.json');
    if (!response.ok) throw Error();
    const sample = await response.json();
    if (id !== epoch) return;
    const [m,n,k] = sample.mnk;
    $('meta').replaceChildren(
      elem('span','',`A [${m} × ${k}] × B [${k} × ${n}]`),
      elem('span','',`→ C [${m} × ${n}]`),
      elem('span','',sample.dtype.toUpperCase()+' · '+sample.diagnostic[0].workers.length+' 线程 · 种子 '+sample.seed)
    );
    $('timings').textContent = questions[key][0];
    $('goal').textContent = questions[key][1];
    timings(sample,sample.diagnostic.map(c=>c.arm));
    timeline(sample.diagnostic);
    patches(key);
    $('source').open = location.hash==='#source';
    $('notice').hidden = true;
    $('report').href = $('full').href = 'k3/'+key+'.html';
    $('raw').href = 'k3/'+key+'.json';
    $('raw').textContent = key+'.json ↓';
    $('trace').href = 'k3/'+key+'.pftrace';
    $('results').hidden = false;
    $('loading').hidden = true;
    if (['#local','#source'].includes(location.hash)) $(location.hash.slice(1)).scrollIntoView();
  } catch(e) {
    $('loading').textContent = '读取记录失败，请刷新，或从 GitHub 的 records 目录获取记录。';
    active = null;
  }
}
$('source-link').onclick = e=>{
  e.preventDefault();
  $('source').open=true;
  $('source').scrollIntoView({block:'start'});
};
$('local-link').onclick = e=>{e.preventDefault();$('local').scrollIntoView();};
$('perfetto').onclick = async ()=>{
  $('notice').hidden = true;
  const key = active;
  $('perfetto').disabled = true;
  $('perfetto').textContent = '加载中…';
  try { await openK3Trace($('trace').href,'K3 · '+key+' · panel32'); }
  catch {
    if (active === key) {
      $('notice').textContent = '请在电脑浏览器中允许新窗口，或下载轨迹后用 Perfetto 打开。';
      $('notice').hidden = false;
    }
  } finally {
    $('perfetto').disabled=false;
    $('perfetto').textContent='打开 Perfetto ↗';
  }
};
$('copy').onclick = async ()=>{
  try {
    await navigator.clipboard.writeText($('commands').textContent);
    $('copy').textContent='已复制';
  } catch {
    getSelection().selectAllChildren($('commands'));
    $('copy').textContent='已选中，请复制';
  }
  setTimeout(()=>$('copy').textContent='复制命令',2600);
};
window.addEventListener('hashchange',display);
display();

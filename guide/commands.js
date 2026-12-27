'use strict';
const el = id => document.getElementById(id);
const field = id => el(id).value.trim();
const quote = s => "'" + s.replaceAll("'", "'\"'\"'") + "'";
let compare = false;
function render() {
  const mode = field("type");
  el("compare").setAttribute("aria-pressed", String(compare));
  el("record").setAttribute("aria-pressed", String(!compare));
  el("help").textContent = compare ?
    "保持算子源码不变。两侧分别预热 3 次，交替执行 12 对，每次对照参考输出。最后各做一次独立诊断。" :
    "从原命令中拆出 Python 和脚本。脚本会执行一次，保留工作目录和参数，只运行你信任的程序。";
  el("pylabel").textContent = compare ? "改动前的 Python" : "运行程序的 Python";
  el("filelabel").textContent = compare ? "两侧共用的算子源码" : "入口脚本";
  el("argslabel").hidden = compare;
  el("review").hidden = !compare;
  el("read").textContent = compare ?
    "核对输入、正确性、逐轮耗时、编译器指纹和诊断目标文件。热调用包含调度和函数内分配。未测单条 Load 或乘加。" :
    "按实际启动查看内核、网格、源码位置和编译产物。编译接口与启动器分开显示。启动器可能含构建和加载，无法据此判断优化收益。";
  for (const id of ["after","type","threads","entry","shape","seed","qkv"]) {
    el(id+"label").hidden = !compare || (id==="entry" && mode==="case") ||
      (["shape","seed"].includes(id) && mode!=="shape") || (id==="qkv" && mode!=="qkv");
  }
  el("status").textContent = "";
  el("copy").disabled = true;
  const error = message => { el("command").textContent = message; };
  const required = ["before","file","output"];
  if (compare) required.push("after","threads",...(mode==="shape"?["seed","shape"]:mode==="qkv"?["qkv"]:[]));
  if (!required.every(id => field(id) && !field(id).startsWith("-")))
    return error("请填写所需字段，路径以 - 开头时请加 ./ 前缀。");
  if (!field("file").endsWith(".py")) return error("请选择 .py 文件。");
  const cmd = ["python -m ruyiai_profiler compiler",compare?"compare":"record","--output",quote(field("output"))];
  if (el("save").checked) cmd.push("--save-artifacts");
  if (compare) {
    if (!/^[1-9]\d*$/.test(field("threads")) || +field("threads")>1024) return error("输入 1 到 1024 之间的线程数。");
    cmd.push("--before",quote(field("before")),"--after",quote(field("after")),"--source",quote(field("file")),"--threads",field("threads"));
    if (mode==="shape") {
      const dims = field("shape").split(/\s+/);
      if (dims.length!==5 || !dims.every(n => /^[1-9]\d*$/.test(n)) || !/^\d+$/.test(field("seed")))
        return error("请输入 5 个空格分隔的正整数和一个非负整数种子。");
      cmd.push("--shape",...dims,"--seed",field("seed"));
    } else if (mode==="qkv") cmd.push("--qkv",quote(field("qkv")));
    else cmd.push("--case");
    if (mode!=="case" && field("entry")) cmd.push("--entry",quote(field("entry")));
  } else {
    cmd.push("--python",quote(field("before")),"--",quote(field("file")));
    for (const arg of el("args").value.split("\n")) if (arg!=="") cmd.push(quote(arg));
  }
  el("command").textContent = cmd.join(" ");
  el("copy").disabled = false;
}
el("record").onclick = () => { compare=false; render(); };
el("compare").onclick = () => { compare=true; render(); };
el("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(el("command").textContent);
    el("status").textContent = "已复制。请在 Bash 中核对工作目录和路径后运行。";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(el("command"));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    el("status").textContent = "已选中，请手动复制。";
  }
};
document.addEventListener("input", render);
render();

# RuyiAI Profiler · 0.5.0rc20

[打开网站](https://franklinnexus.github.io/ruyiai-profiler-demo/) · [生成分析命令](https://franklinnexus.github.io/ruyiai-profiler-demo/guide/) · [本机分析与 K3 录制源码](https://github.com/FranklinNexus/ruyiai-profiler) · [旧版首页](https://franklinnexus.github.io/ruyiai-profiler-demo/legacy/) · [早期 x86 演示](https://franklinnexus.github.io/ruyiai-profiler-demo/triton/)

## 分析自己的 Triton 程序

网站只生成 Bash 命令和回放历史记录，不接收上传或执行板端命令。准备 Git 和 Python 3.10+，运行以下命令打开离线工作台。

```bash
git clone https://github.com/FranklinNexus/ruyiai-profiler.git
cd ruyiai-profiler
python run.py
```

已有克隆可在仓库根目录先执行 `git pull --ff-only`，再执行 `python run.py`。选择「分析」导入已有记录。

在主仓库根目录可直接运行 `python -m ruyiai_profiler compiler --help`。按[指南](https://franklinnexus.github.io/ruyiai-profiler-demo/guide/)生成命令，记录脚本实际启动的内核，或比较两套编译器在同一输入下的同步 CPU 调用。若需切换到原项目目录运行，先用已安装 setuptools 77+ 和 wheel 的 Python 在主仓库根目录执行 `python -m pip install --no-deps --no-build-isolation .`。详见[编译器对照文档](https://github.com/FranklinNexus/ruyiai-profiler/blob/main/docs/COMPILER.md)。

## 回看 K3 历史实测

[单行 Attention](https://franklinnexus.github.io/ruyiai-profiler-demo/attention/) 展示同一编译器下调整内核分块的结果，可对照 Triton 源码与中间代码。rc20 的编译器对照仍待 K3 真机验证。

网页读取 [A](k3/A.json) 和 [B](k3/B.json) 两份脱敏的 K3 矩乘记录，逐轮比较各版完整调用。线程时间线来自独立诊断，按调用起点对齐，Perfetto 保留它们原本的相对时间。运行记录和配套源码差异与主仓库的 records 目录一致。

电脑端可以下载 JSON、HTML 报告和 Perfetto 轨迹。两组均直接调用 panel32 矩乘库，未运行 Triton 内核，无法单独测出一条读取或乘加指令的时延。

## 开发

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1` 可以检查新版首页。旧版资源路径以 /ruyiai-profiler-demo/ 为前缀，需从上一级目录启动服务。

新版首页与 k3/ 中的自有代码采用 [Apache-2.0](LICENSE)。[Perfetto](perfetto/LICENSE) 和[品牌图形](assets/branding/LICENSE)沿用各自许可。Perfetto 的入口页增加了同源连接限制，防止探测本机 RPC 服务。参见 [NOTICE](NOTICE) 及[第三方声明](notices/README.md)。

# RuyiAI Profiler · 在线分析

[打开网站](https://franklinnexus.github.io/ruyiai-profiler-demo/) · [本机分析与 K3 录制源码](https://github.com/FranklinNexus/ruyiai-profiler) · [早期 x86 版本](https://franklinnexus.github.io/ruyiai-profiler-demo/legacy/)

网页读取 [A](k3/A.json) 和 [B](k3/B.json) 两份脱敏的 K3 矩乘记录，逐轮比较各版完整调用。线程时间线来自独立诊断，按调用起点对齐，Perfetto 保留它们原本的相对时间。运行记录和配套源码差异与主仓库的 records 目录一致。

页面为静态回放，不接收用户上传，不执行板端命令。电脑端可以下载 JSON、HTML 报告和 Perfetto 轨迹，或从主仓库运行离线分析。两组均为 panel32 内部实验，无法单独测出一条读取或乘加指令的时延。

## 开发

在仓库根目录运行 `python -m http.server 8000 --bind 127.0.0.1` 可以检查新版首页。旧版资源路径以 /ruyiai-profiler-demo/ 为前缀，需从上一级目录启动服务。

新版首页与 k3/ 中的自有代码采用 [Apache-2.0](LICENSE)。[Perfetto](perfetto/LICENSE) 和[品牌图形](assets/branding/LICENSE)沿用各自许可。Perfetto 的入口页增加了同源连接限制，防止探测本机 RPC 服务。参见 [NOTICE](NOTICE) 及[第三方声明](notices/README.md)。

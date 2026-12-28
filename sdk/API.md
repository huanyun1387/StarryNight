# 星夜跨语言接口 · v1

作者　狐狸　　[Telegram · TG@u2u2u2u2u2u2u](https://t.me/u2u2u2u2u2u2u)　　MITNC-1.0

## 运行环境

解压后保留组件相对位置。下文以包含 `StarryNight.exe` 的目录为工作目录。Windows x64 桌面程序依赖 .NET Framework 4.8 和 Microsoft Edge WebView2。单文件网页可在支持 Canvas、WebGL 和现代 JavaScript 的浏览器或 WebView 中加载。WebGL 不可用时自动改用 Canvas。

| 入口 | 使用方式 |
| --- | --- |
| `StarryNight.exe` | 双击运行普通桌面版，偏好在本地保存 |
| `StarryNight.exe --stdio` | 由项目启动独立的透明窗口，通过重定向的标准输入输出控制 |
| `StarryNight.dll` | x64 C ABI，管理上述子进程和通信管道 |
| `StarryNight.html#embed` | 将透明界面放在现有网页或 WebView 中 |
| `StarryNight.js` | 在同源页面中创建和销毁嵌入式界面，管理独立的消息端口 |
| `starry_night.py`、`StarryNight.cjs` | Python 和 Node.js 的标准库封装 |

所有受控实例从初始状态开始，跳过开场动画，独立于普通桌面版保存的偏好。普通桌面版仍支持原有的开场、鼠标视差、检视、换色与缩放。

## 快速运行示例

网页示例可直接打开 [examples/embed.html](examples/embed.html)。Python 和 Node.js 示例不需要额外安装第三方库。

~~~powershell
python .\examples\python_demo.py
node .\examples\node_demo.cjs
~~~

C、C++ 和 C# 示例编译为 x64，将生成的程序放在 DLL 旁。以下 C 命令使用 Zig 0.14.1，C# 命令使用 .NET Framework 附带的编译器。

~~~powershell
zig cc -target x86_64-windows-gnu examples/native.c StarryNight.lib -o NativeDemo.exe
.\NativeDemo.exe
zig cc -target x86_64-windows-gnu -x c++ -std=c++17 -nostdlib++ -fno-exceptions -fno-rtti examples/native.c -x none StarryNight.lib -o CppDemo.exe
.\CppDemo.exe
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /codepage:65001 /out:DotNetDemo.exe examples\DotNetDemo.cs
.\DotNetDemo.exe
~~~

以上四个源文件都接受 `--test` 参数，可在隐藏窗口中验证调用并自动退出。实际项目可直接复用 [C 头文件](StarryNight.h)、[Python 封装](starry_night.py) 或 [Node.js 封装](StarryNight.cjs)。

## 桌面通信

父进程用绝对路径启动 `StarryNight.exe --stdio`，重定向 stdin 和 stdout。可加 `--hidden` 仅用于后台测试。每行一个 UTF-8 JSON 对象，换行后刷新输出流。不要写 BOM。单条请求最多 65536 字节。父进程应持续读取 stdout，特别是在开启事件之后。诊断信息使用 stderr。

- `id` 为安全整数或 1 至 64 字符的字符串。并发请求应使用不同的 ID。
- `op` 为操作名。可选的 `params` 为 JSON 对象。
- 成功响应含 `id`、`ok: true` 和 `result`。失败响应含 `id`、`ok: false` 和 `error`。无法解析的请求使用空 ID。
- 默认每条请求对应一条响应。开启事件后，先检查是否存在 `event` 字段，再按 ID 匹配响应。
- 可直接发送首条请求。首次启动时程序会等绘图完成后再处理。需要自然结束时调用 `close`，或关闭子进程的标准输入。用户也能从窗口中退出。

按顺序发送以下请求，即可配置一颗开关和一个操作按钮，并测试回传。

~~~jsonl
{"id":1,"op":"set","params":{"theme":"iris","size":95,"settings":{"flow":true}}}
{"id":2,"op":"panel","params":{"controls":[{"id":"sync","label":"自动同步","value":true},{"id":"export","kind":"button","label":"立即导出"}]}}
{"id":3,"op":"watch","params":{"enabled":true}}
{"id":4,"op":"activate","params":{"id":"export"}}
~~~

第 4 条请求对应的响应和事件如下。用户直接点击时，事件中的 `source` 为 `ui`。

~~~jsonl
{"id":4,"ok":true,"result":{"id":"export","kind":"button","source":"api"}}
{"event":"control","data":{"id":"export","kind":"button","source":"api"}}
~~~

## 命令

| op | params | 结果 |
| --- | --- | --- |
| `describe` | 省略 | 接口版本、可用操作、主题、内置控件的 ID 与文言释义、数值范围 |
| `get` | 省略 | 当前状态快照 |
| `set` | 下表列出的任意字段 | 更新后的快照。先校验整个请求，字段无效时不应用其余修改 |
| `panel` | `{"controls":[...]}` | 用自定义控件替换总览页，返回新快照。传空数组恢复内置布局 |
| `activate` | `{"id":"sync"}` | 触发自定义控件，返回按钮或开关的数据 |
| `action` | `{"name":"inspect","linger":true}` | 发起动效或窗口操作，返回当时状态。动画完成后可收到 `motion` 事件 |
| `watch` | `{"enabled":true}` | 开关子进程或网页端口的主动事件 |
| `close` | 省略 | 仅限桌面子进程。返回 `{"closed":true}` 后退出 |

### set 支持的字段

| 字段 | 范围 |
| --- | --- |
| `lang` | `zh` 文言，`en` 英文 |
| `theme` | `blue` 星夜流金，`iris` 紫藤垂露，`jade` 碧海生潮，`rose` 山茶映霞，`amber` 落日熔金，`ice` 霜月凝辉 |
| `size` | 72 至 126 的百分比，保留两位小数 |
| `speed`、`volume` | 0 至 100 的整数。浏览器可能需要一次用户交互才能播放声音 |
| `dim`、`reduced`、`pinned` | 布尔值，分别为调暗、减少动画和桌面置顶。置顶仅适用于桌面 |
| `settings` | 内置控件 ID 到布尔值的映射。例如 `{"parallax":true,"flow":true,"fps":false}` |
| `values` | 自定义开关 ID 到布尔值的映射。例如 `{"sync":false}`。程序写值不会模拟用户点击 |
| `favorites` | 收藏的内置控件 ID 数组 |
| `tab` | `all` 总览，`stats` 计时，`sky` 星空，`wind` 动效，`sound` 声音，`colors` 调色 |

快照另外包含 `controls`、`page`、`view`、`folded` 和 `paused`。以 `describe` 返回的稳定 ID 操作开关，无需匹配界面文字。

### 自定义控件

每个实例可放入 0 至 45 个控件，每页 15 个。总览页展示项目自己的控件，侧栏仍可调节星空与配色。自定义文本只按纯文本显示，按钮只回传事件。由宿主程序决定收到事件后做什么。

| 属性 | 说明 |
| --- | --- |
| `id` | 必填。英文字母开头，后续可含英文字母、数字、点、下划线及短横线。总长不超过 48，面板内唯一 |
| `label` | 必填。1 至 24 个字符，建议使用 2 至 6 个汉字 |
| `kind` | 默认 `toggle`，也可选 `button` |
| `value` | 仅用于开关，默认关闭 |
| `tip` | 1 至 48 个字符的悬停说明，省略时沿用 label |
| `disabled`、`favorite` | 布尔值，默认均为 false |

### 动作与事件

- `fold` 收起，`open` 展开，`center` 回到中央，`replay` 重播开场，`reset` 恢复默认设置并清空自定义控件。
- `inspect` 进入检视。可附加 `linger:true` 持续停留。检视中使用 `pause`、`resume` 和 `exit`。其他动作不接受 linger。
- `control` 携带自定义控件的 id、kind、source 和可选的 value。用户点击为 `ui`，程序触发为 `api`。
- `change` 携带变化后的状态快照。`motion` 携带动画名和 `phase`，取值为 `start` 或 `end`。开场及重播的动画名均为 `intro`。
- 过渡或拖动过程中写入可返回 `busy`。等待结束事件，或用 `get` 确认视图处于 `open`、`folded` 后再写入。检视操作不受此限制。
- 其他常见错误含 `invalid_json`、`invalid_params`、`unknown_op`、`wrong_state`、`disabled` 和 `not_found`。调用方应按错误码处理，避免依赖英文提示文本。

## C 接口

在同一目录保留 `StarryNight.exe` 和 `StarryNight.dll`，使用 `cdecl` 和 UTF-8。每个句柄允许一个读线程和一个写线程。建议在工作线程等待响应，避免阻塞自己的 UI 线程。

1. `sn_open(NULL, 0)` 启动 DLL 同目录的程序。也可传入 UTF-8 的绝对路径。失败返回空指针。
2. `sn_send` 接收不含换行符的 JSON 文本，成功返回 1。
3. `sn_read` 读取完整一行。建议分配 `SN_CAPACITY` 字节。正数为有效字节数，末尾补零。0 表示超时。缓冲区不足会保留原消息，可扩大后重读。
4. 等待读写线程结束，对每个成功打开的句柄调用一次 `sn_close`。负数错误见 [StarryNight.h](StarryNight.h)。

## 网页与 WebView

将 `StarryNight.js` 和 `StarryNight.html` 放在同一目录。页面与组件应同源。也可以直接从磁盘打开随包示例。容器需要非零宽高。

~~~html
<div id="panel" style="width:100%;height:75vh"></div>
<script src="./StarryNight.js"></script>
<script>
  const ui = StarryNightUI.mount(document.querySelector('#panel'))
  ui.on(packet => console.log(packet.event, packet.data))
  ui.call('watch', {enabled:true})
  ui.call('set', {theme:'jade', settings:{flow:true}})
</script>
~~~

调用 `ui.destroy()` 会释放 iframe 和消息端口。独立 WebView 可直接加载 `StarryNight.html#embed`，待页面加载后调用 `window.StarryNight.call('get')`。该方法会等待首次绘制完成。用 `window.StarryNight.on(handler)` 直接监听时无需开启 watch，返回值为取消监听函数。透明区域的鼠标穿透由嵌入容器决定。

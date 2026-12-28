# 星夜 · Starry Night

星夜是一套可以嵌入项目的动态油画界面。星空、村落、月亮和开关都由程序实时绘制。鼠标移动时，前景控件与远景有不同的视差。单击弯月，金色笔触会沿旋涡展开，镜头向村庄推进。按 **M** 可以把面板收成一颗流动的星云球。

**作者　狐狸**　　[Telegram · TG@u2u2u2u2u2u2u](https://t.me/u2u2u2u2u2u2u)

[界面操作与文言选项对照](使用说明.md) · [跨语言接口](sdk/API.md) · [接入示例](sdk/examples) · [MITNC-1.0 许可](LICENSE)

## 选择接入方式

| 目标 | 接入方式 | 示例 |
| --- | --- | --- |
| 在网页或 WebView 内嵌入透明面板 | 使用本地 HTML 和 JavaScript，提供有尺寸的容器 | [嵌入网页](sdk/examples/embed.html) |
| 从任意可管理子进程的语言控制桌面窗口 | 启动程序并通过标准输入输出交换 UTF-8 JSON 行 | [Python](sdk/examples/python_demo.py) · [Node.js](sdk/examples/node_demo.cjs) |
| 从 x64 原生项目或支持 FFI 的语言调用 | 加载 DLL，使用 C 调用约定 | [头文件](sdk/StarryNight.h) · [C 或 C++](sdk/examples/native.c) · [C#](sdk/examples/DotNetDemo.cs) |

桌面窗口使用 Windows x64 和 WebView2。DLL 管理独立的桌面进程。需要把画面放进已有窗口时，使用 WebView 加载 `StarryNight.html#embed`。三种方式共用同一组命令、控件 ID 和事件。实例之间互相独立，无需启动网络服务。

## 从源码构建

在 Windows 的 PowerShell 中进入项目根目录。网页构建只需要 PowerShell，可以离线运行。

~~~powershell
.\build.ps1 -WebOnly
~~~

打开生成的 `星夜.html`，即可使用默认的 32 个开关、六套配色和文言界面。按 **L** 切换英文，按 **I** 检视，按 **Esc** 退出检视。

桌面版需要 .NET Framework 4.8 和 Microsoft Edge WebView2 运行时。关闭同目录下正在运行的星夜，再执行以下命令。第一次构建会下载固定版本的 WebView2 SDK，校验通过后缓存在本地。

~~~powershell
.\build.ps1
~~~

## 生成开发组件和源码包

完整打包另需 Zig 作为 C 编译器，已用 0.14.1 验证。将 `zig.exe` 放入 PATH 后运行下列命令，也可用 `-ZigPath` 指定路径。只需要源码时，运行 `.\package.ps1 -SourceOnly` 即可。

~~~powershell
.\package.ps1
~~~

| 生成位置 | 用途 |
| --- | --- |
| `dist/StarryNight/` | 可直接调用的组件目录，含 DLL、独立程序、网页、语言封装、示例和协议文档 |
| `dist/星夜-跨语言组件.zip` | 上述组件的可分发压缩包 |
| `dist/星夜-纯源码.zip` | 构建脚本、实现、测试、示例、文档和许可证 |
| `dist/星夜-程序与源码.zip` | 独立星夜桌面程序、单文件网页及源码 |

解压组件包后打开 `StarryNight/examples/embed.html`。点击「另换丹青」，外层网页会收到按钮事件并切换整个界面的配色。在「总览诸项」中可切回内置选项。

## 接入自己的功能

在组件目录中创建 Python 文件。下面的代码启动一个窗口，放入自定义开关和按钮。开关状态由你的程序接收，具体的业务逻辑由你实现。

~~~python
from starry_night import StarryNight

with StarryNight() as ui:
    ui.call("panel", {"controls": [
        {"id": "sync", "label": "自动同步", "value": True},
        {"id": "exit", "label": "阖卷而退", "kind": "button"}
    ]})
    ui.call("watch", {"enabled": True})
    try:
        while True:
            event = ui.next_event()
            if event["event"] == "control":
                data = event["data"]
                if data["id"] == "exit":
                    break
                print(data["id"], data["value"])
    except EOFError:
        pass
~~~

[接口文档](sdk/API.md)列出每条命令、完整的输入输出格式、事件、异常及各语言的运行方式。

## 验证

在完成构建和打包后运行下列命令。浏览器测试使用 Node.js 20 以上版本和本机 Edge。桌面测试使用独立配置。

~~~powershell
npm ci --prefix .\tests
npm test --prefix .\tests
npm run interop --prefix .\tests
npm run sdk --prefix .\tests
.\tests\native.ps1
~~~

## 授权

Copyright © 2026 狐狸。项目源码与文档采用 [MIT + NO CLAUDE License 1.0](LICENSE)，标识为 `LicenseRef-MITNC-1.0`。第 2 条载明 Anthropic、Claude 相关排除范围及独立用户条款。WebView2 组件遵循 [Microsoft 的许可](desktop/WebView2-LICENSE.txt)。

# 本次交付检查记录

## 已执行，通过

- `npm test`：PASS — HTML 本地资源、存在性、CSS 不含远程资源引用、JS 语法检查、固定今天日期、CSP、依赖版本一致、Manifest 权限移除标记、五种密度启动图标。
- 实际 Chromium（Playwright），离线上下文，内存注入原始 HTML/CSS/JS（因为当前浏览器安全策略禁止本地地址直接导航）。模拟 localStorage 读写并在新页面重新载入模拟保存的数据。所有下列尺寸通过：

| CSS 视口 | 检查 |
|---|---|
| 320 × 568 | PASS |
| 360 × 640 | PASS |
| 390 × 844 | PASS |
| 412 × 915 | PASS |
| 480 × 854 | PASS |
| 768 × 1024 | PASS |
| 844 × 390 | PASS |

每组测试：初始八月 31 天/42 格、8 月 30 日星期日与唯一今天标记、无横向溢出、日期详情、前后天跨月、返回月历、备忘圆点、箭头及模拟触摸滑动、跨年、2027 年 2 月 28 天、2028 年 2 月 29 天、回到今天、模拟备忘重新载入、没有可见年份、没有外部资源请求或 JS 页面错误。

命令：`CALENDAR_TEST_INLINE=1 CHROMIUM_PATH=/usr/bin/chromium python scripts/browser-smoke.py`。

## 需在首次云端构建或真机确认

- npm 下载、传递依赖锁文件、原生 Android 工程生成、资源同步、Manifest 合并和 Gradle 编译。
- `scripts/verify-apk.py` 对真实 APK 的资源路径、字节内容、权限、应用 ID、SDK、DEX、启动 Activity、APK 签名及 SHA-256 验证（已集成 CI，当前环境未运行真实 APK 验证）。
- 真机首次安装、桌面冷启动、飞行模式、Android 系统返回键、持久化的真实 WebView localStorage、覆盖安装、厂商系统及旧 WebView 兼容性。

当前环境已尝试访问 npm 注册表，但 DNS 访问失败；无 Android SDK，因此不存在本次实际编译出来的 APK。不能把网页交互测试等同于 Android 真机测试。首次 CI 成功后请提交锁文件，按 README 第 8 节执行真机验收。

- 配置语法：Python AST、Node 脚本语法、Manifest XML、GitHub Actions YAML 解析及 push / workflow_dispatch 触发器、artifact 上传步骤静态检查通过。

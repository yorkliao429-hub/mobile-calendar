# 日历 · Android 离线应用

这是可直接提交 GitHub 的完整应用源码项目（不是设计稿）。HTML、CSS、JavaScript 原生界面由 Capacitor 7 包装为 Android App；不需要 Vite、React、网站服务或远程运行资源。

## 1. 功能和技术规格

- 打开默认显示八月完整月历，8 月 30 日固定标记为今天；不读取手机实际日期替代它。内部以 2026 年 8 月 30 日为基准计算星期，跨年、闰年按公历处理；界面不显示年份。之后翻至其他年份的 8 月 30 日不会重复标记今天。
- 点击任意日期进入详情，可查看星期、前后日期、编辑当日备忘；箭头及水平滑动切换月份；今天按钮回到初始八月。日详情返回按钮及网页历史返回均已实现。
- 备忘通过 WebView 的 localStorage 存于应用私有数据，不需要存储权限；不上传，不云同步。卸载、清除应用数据或改变应用 ID/本地 URL 会导致旧备忘丢失或无法访问。
- 响应式布局、系统字体、内置 SVG 图标、原生桌面启动图标（五种密度）。兼容目标 Android 6（API 23）及以上，实际还需有可用且支持页面 CSS/JS 的 Android System WebView；推荐使用更新版本的系统 WebView。没有 iOS 安装包，也不能承诺每个品牌的旧系统或系统定制 WebView 都完全兼容。
- Capacitor core、CLI、Android 均锁定为 7.4.3；Node.js 22.16.0、JDK 21、compile/target SDK 35、最低 SDK 23。选择 Capacitor 7 是为了兼顾旧 Android 设备和稳定的构建工具链，而不是追求最新大版本。
- 应用 ID：`com.offlinecalendar.mobile`；应用名：`日历`；版本：`1.0.0`（Android 模板默认 versionCode 1）。这是为 Debug 安装测试准备的配置，不代表满足当前 Google Play 的上架要求。

## 2. 文件布局

```text
calendar-android/                    # GitHub 仓库根目录
├── .github/workflows/android-debug.yml  # Push 自动构建、手动构建
├── .gitignore
├── .nvmrc
├── package.json                     # 精确固定直接依赖及脚本
├── capacitor.config.json            # webDir=www、本地 HTTPS origin
├── README.md
├── TEST-REPORT.md
├── www/
│   ├── index.html                   # 页面结构、本地资源及 CSP
│   ├── styles.css                   # 响应式布局
│   └── app.js                       # 日期、翻月、详情、备忘、历史返回
├── android-overlay/app/src/main/
│   ├── AndroidManifest.xml          # 权限及桌面启动配置
│   └── res/mipmap-*/calendar_launcher.png
└── scripts/
    ├── check-web.mjs                # 无需安装依赖的静态检查
    ├── prepare-android.mjs          # 自动 cap add + sync + 原生覆盖
    ├── build-android.mjs            # Gradle Debug APK
    ├── verify-apk.py                # APK 内容、权限、签名及哈希校验
    └── browser-smoke.py             # 可选 Chromium 交互检查
```

`android/` 不预先提交；脚本利用固定版本的官方 Capacitor CLI 生成 Android Studio 工程，包括 MainActivity、Gradle wrapper、Gradle 配置和默认原生资源，然后同步网页、覆盖本项目 manifest 和启动图标。这样无需手工拼写原生模板，也不会上传 node_modules 或大量构建文件。原生自定义持久放在 `android-overlay/`，不要只改被忽略的 `android/`。`android/`、`node_modules/`、`artifacts/` 均由构建产生，已列入 .gitignore。第一次构建会生成 `package-lock.json`；务必提交它，之后 CI 自动使用 `npm ci`。

## 3. 最简单的部署：GitHub 自动生成 APK（无需电脑安装 Android Studio）

### 3.1 建立仓库并提交

1. 解压项目 ZIP。打开 `calendar-android/`，确认根目录能看到 `package.json`、`capacitor.config.json`、`www/` 和隐藏的 `.github/`（工作流必须在根目录 `.github/workflows/android-debug.yml`，不能放成仓库的二级目录）。
2. 登录 https://github.com/new ，新建例如 `calendar-android` 的空仓库。推荐 Private（私有），无需勾选初始化 README。
3. 若用电脑的 Git，在解压后的项目根目录执行（将 `<你的用户名>` 替换为实际 GitHub 用户名，先完成 GitHub 身份认证）：

```bash
git init
git add .
git commit -m "Initial offline calendar Android app"
git branch -M main
git remote add origin https://github.com/<你的用户名>/calendar-android.git
git push -u origin main
```

也可通过 GitHub Desktop 添加本地仓库后 Publish repository。使用网页上传时，进入仓库根目录 → Add file → Upload files，保留目录结构并提交；若网页文件选择器遗漏 `.github` 隐藏目录，用 Add file → Create new file 手动建立 `.github/workflows/android-debug.yml`，从本地同名文件完整复制内容后提交。不要上传 ZIP 本身当作源码。若一次无法上传多个文件，逐批上传后再通过 Actions 手动构建最终完整提交。

如果需要安装后无损覆盖升级，建议 **首次构建前** 先设置第 7 节的固定 Debug 签名 Secret。不设置也可以完成首次安装。

### 3.2 编译和下载

- 仓库顶部 Actions → Build Android Debug APK → 选择最新成功的绿色运行记录。每次 push（任意分支）自动触发，也可点击 Run workflow 手动运行。如果仓库限制 Actions，先在 Settings → Actions → General 允许所需 GitHub Actions。
- 工作流在 `ubuntu-24.04` GitHub 托管运行器安装 SDK、npm 依赖，执行 `npm test`，生成 Android 原生工程、同步资源、Gradle `:app:assembleDebug`，检查 APK。
- 运行页面底部 Artifacts → `calendar-debug-apk` 下载 ZIP，解压获得 `calendar-debug.apk`、`SHA256SUMS.txt`、`verification.txt`。Artifacts 是构建结果，不会自动出现在仓库根目录或 Releases。下载通常要求登录并有访问仓库权限；保留期配置为 30 天（受 GitHub 仓库/组织设置限制）。
- 首次成功后同时下载 `npm-lockfile` artifact，解压其中的 `package-lock.json` 上传至仓库根目录并提交。此后 `npm ci` 使用锁文件固定传递依赖。未提交锁文件前，直接依赖已固定，但其传递依赖会随 npm 仓库变化，不能声称完全锁定。若修改 package.json，使用 `npm install` 更新锁文件并一起提交。当前交付环境无法访问 npm 注册表，因此未伪造锁文件。

注意：云端编译需要访问 npm、Maven、Google SDK、Gradle 和 GitHub；**安装后的日历运行完全不需要这些网络服务**。云端编译使用网络是构建依赖下载，与 APK 运行时离线是不同概念。GitHub 私有仓库的 Actions 使用量受账户配额限制。

## 4. Android 手机安装

1. 在 Android 手机将上述 Artifact ZIP 解压，点击 `calendar-debug.apk`。它是 Gradle 调试签名 APK，不是未签名文件。
2. 系统提示“允许安装未知应用”时，只为可信的文件管理器/浏览器临时允许安装，然后完成安装；可以再次关闭该来源的安装权限。不同品牌的菜单名有所不同，不需要关闭 Play Protect 或其他系统安全保护。
3. 主屏幕或应用抽屉找到名为“日历”的图标并打开。首次启动不需要登录、网站或 VPN。
4. 更新时，如果新旧 APK 使用同一个应用 ID 和签名，可覆盖安装。若报告签名冲突，先核对签名（见第 7 节），不要直接卸载有重要备忘的旧版。

可选电脑 ADB 安装：开启设备开发者选项和 USB 调试，连接电脑并授权，执行：

```bash
adb devices
adb install -r artifacts/calendar-debug.apk
adb shell am start -n com.offlinecalendar.mobile/.MainActivity
```

## 5. 本地开发与编译（可选）

安装 Node.js 22、JDK 21、Android Studio（Capacitor 7 要求 Ladybug 2024.2.1 或更高）、Android SDK Platform 35、Build-Tools 35.0.0、Platform-Tools 和命令行工具。将 `JAVA_HOME` 指向 JDK 21，将 `ANDROID_HOME` 指向本机 SDK 根目录，并将 SDK `platform-tools` 加入 PATH。用 Android Studio SDK Manager 安装 SDK 并接受许可。Capacitor 生成 Gradle wrapper，因此不需要另外安装全局 Gradle。

```bash
node --version
java -version
# 在项目根目录；第一次没有 lockfile 时：
npm install
# 如果已有 package-lock.json，改用 npm ci
npm test
npm run android:prepare
npm run android:open
```

`android:prepare` 会在第一次自动调用 `cap add android`，以后调用 `cap sync android`。Android Studio 可直接打开生成的 `android/` 工程并运行到 USB 设备/模拟器。也可直接生成 APK：

```bash
npm run android:build
python3 scripts/verify-apk.py
```

Windows 若 Python 命令是 `py`：`py -3 scripts/verify-apk.py`。脚本会处理 Windows 的 gradlew.bat 和 Linux/macOS 的 gradlew。构建产物：`android/app/build/outputs/apk/debug/app-debug.apk`，同时复制到 `artifacts/calendar-debug.apk`。校验脚本使用 SDK `build-tools/35.0.0/aapt` 与 `apksigner`。如果 SDK 环境变量未设置，可传 `--build-tools <绝对路径>`。

网页预览：双击 `www/index.html`（浏览器对 file:// 的存储策略可能不同），或在根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory www`，浏览器打开 `http://127.0.0.1:8000/`。这只用于开发预览；正式 APK 不使用该服务器。

## 6. 后续修改 / 自动重编译

编辑 `www/index.html`（页面）、`www/styles.css`（样式）、`www/app.js`（逻辑）。固定日期在 `app.js` 的 `TODAY` 常量，若你确实需要改掉八月三十日，请同时更新 HTML 底部“今天”文字和测试断言。修改 Android 权限/图标在 `android-overlay/`。若需增加联网功能，要有意修改 CSP、Manifest、Capacitor 配置及静态检查；目前默认全部禁用。

```bash
npm test
git add .
git commit -m "Update calendar UI"
git push
```

GitHub Actions 自动启动新构建，进入新运行记录下载新 APK。单纯修改网页文件不需要手动操作 Android Studio。不要在网页内加入 CDN、外部字体或图片网址，否则离线条件被破坏。

## 7. 固定 Debug 签名（建议首次安装前做）

GitHub 托管运行器每次是新的环境，Gradle 默认生成的 debug.keystore 可能不同。Android 不允许不同签名覆盖同一个应用 ID。为了能安装更新、保留备忘，请为自己的私有项目生成一次固定调试密钥、妥善保管，然后保存为 GitHub Actions Secret（不要提交密钥文件）。在有 JDK 的电脑执行：

```bash
keytool -genkeypair -v -keystore calendar-debug.keystore -storetype JKS -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Calendar Debug,O=Personal,C=US"
```

Linux/macOS 将密钥编码成单行 Base64：

```bash
base64 < calendar-debug.keystore | tr -d '\n'
```

Windows PowerShell：

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path 'calendar-debug.keystore')))
```

复制输出，GitHub 仓库 → Settings → Secrets and variables → Actions → New repository secret，名称 `DEBUG_KEYSTORE_BASE64`，值为上面的 Base64（私密保存）。工作流会自动恢复至 `$HOME/.android/debug.keystore`，保留同一签名。该固定密钥仅用于 Debug 测试，不用于正式发布。Base64 不是加密，不要分享输出或提交到公开仓库。需要正式发布时另建 Release 签名，管理版本号与签名私钥。

本地编译如果也想与云端 APK 互相覆盖，备份已有 `~/.android/debug.keystore`，再将同一份 calendar-debug.keystore 放到该路径（Windows 通常为 `%USERPROFILE%\.android\debug.keystore`）。不同设备的 Android 用户数据独立，不会同步。

## 8. 离线保障与测试

- HTML 仅引用 `./styles.css` 和 `./app.js`，SVG 内嵌，使用系统字体；没有第三方运行时 JS、API 请求或远程资源。CSP `connect-src 'none'` 禁止网页连接外部网络，资源仅允许本地来源。`script-src` 保留 inline 以兼容 Capacitor 的本地桥注入；这不是外部资源白名单。
- Capacitor 配置 `webDir: "www"`，没有 `server.url`，`https://localhost` 是 Capacitor 在 WebView 内拦截并读取 APK 内部文件的本地 origin，并不是要启动服务器。禁用明文网络和混合内容，禁用 Capacitor HTTP/Cookies 原生插件；原生 manifest 删除 INTERNET 和 ACCESS_NETWORK_STATE，关闭应用云备份。没有通知、定位、相机或外部存储权限需求。
- `npm test` 对资源引用、文件存在、JS 语法、配置、依赖一致性、Manifest 和图标进行静态检查。
- `android:prepare` 检查三份网页资源与生成 Android 工程中的副本字节一致。`verify-apk.py` 进一步检查最终 APK 的 `assets/public/`、本地配置、包名、启动 Activity、min/target SDK、网络权限缺失、DEX 和 APK 签名，生成哈希及验证报告。如果任何检查失败，Actions 将失败，不会上传未验证的 APK artifact。
- 可选真实 Chromium 测试（只用于开发测试，不是应用运行依赖）：

```bash
python3 -m pip install playwright
python3 -m playwright install chromium
python3 scripts/browser-smoke.py
```

该脚本用 Playwright 拦截 `https://localhost/`，只返回本地源码并阻止其他请求，浏览器上下文 offline；验证七种屏幕、跨月/年、闰年、备忘与刷新。若开发环境禁止导航到本地 URL，可以启用 `CALENDAR_TEST_INLINE=1`，在空白页面内注入同一份 CSS/JS，模拟存储读写；该模式不证明原生 WebView 的实际持久化或 APK 启动。指定系统 Chromium 时设置 `CHROMIUM_PATH`。本次本地执行的是 inline 模式（详见 TEST-REPORT.md）。

### 真机验收清单（首次拿到 APK 后）

1. 安装 APK，确认桌面图标“日历”可启动；立即关闭 Wi-Fi、移动数据，打开飞行模式。强制停止日历后再冷启动（不要清除应用数据），应直接展示八月，8 月 30 日红色，界面不显示年份，无空白网页或错误页。
2. 在飞行模式进入 8 月 30 日，确认星期日，写入测试备忘，返回月历可见备忘圆点。打开任意日期，前/后一天切换跨月，按系统返回键应返回月历（有软键盘时系统可能先收起键盘）；点“今天”回到八月。
3. 翻至七月、九月及十二月/一月，检查月份天数与星期；滑动左右，检查月份变化。横竖屏切换、不同字体大小、刘海屏和手势导航下检查无遮挡或横向溢出。
4. 强制停止再冷启动，打开原备忘日期，确认文本仍存在；可关闭网络后再重复整个操作。验证清空备忘也能保存。请不要为测试清除有价值的数据。
5. 安装同一签名的新 APK（`adb install -r` 或手机文件管理器覆盖安装），确认备忘仍保留。需要测试多品牌时，分别在三星、小米、OPPO、vivo 等目标手机及 Android 版本上执行上述步骤。

## 9. 常见问题

| 情况 | 检查 / 处理 |
|---|---|
| Actions 页面没有任务 | `.github/workflows/android-debug.yml` 是否在仓库根目录？是否允许 Actions？是否已 push 或手动 Run workflow？ |
| npm ci 失败 | package.json 与 lockfile 是否一致？运行 npm install，提交更新后的 lockfile。 |
| 找不到 SDK 或 JAVA_HOME | 本地 JDK 必须为 21，SDK 含 API 35 和 build-tools 35.0.0；CI 会安装。 |
| cap add 或 sync 异常 | 确认三份 Capacitor 依赖版本一致并已安装；若 `android/` 是失败构建留下的不完整目录，备份原生修改后删除它，再 npm run android:prepare。 |
| 打开黑屏/空白 | 看 Actions 校验、`adb logcat`、设备 Android System WebView 版本；确认没有 server.url，更新系统 WebView 后再试。 |
| APK 下载后打不开 | Artifact 是 ZIP，先解压，点击内部的 .apk 文件；确认系统是支持的 Android 版本。 |
| 应用未安装 / 签名冲突 | 确认新旧 APK 签名一致。安装更新应使用固定 Debug Secret；卸载会删除本地备忘。 |
| 备忘不保存 | 检查应用数据是否被清除或系统 WebView 存储故障；备忘为本机私有 localStorage，未实现备份或导出。 |
| 构建失败且没有 Artifact | 打开失败步骤日志定位 npm、SDK、Gradle 或 verify-apk 的具体错误；修复后提交/重新运行。 |

## 10. 官方参考

- Capacitor 7 环境：https://capacitorjs.com/docs/v7/getting-started/environment-setup
- Capacitor 7 Android 迁移（JDK、SDK、Gradle）：https://capacitorjs.com/docs/v7/updating/7-0
- Capacitor 配置：https://capacitorjs.com/docs/v7/config
- GitHub Actions 工作流：https://docs.github.com/en/actions/writing-workflows/workflow-syntax-for-github-actions
- Artifacts：https://docs.github.com/en/actions/using-workflows/storing-workflow-data-as-artifacts

## 11. 本次交付的验证边界

本项目源码、校验脚本和 CI 工作流已交付。当前执行环境没有 Android SDK/Gradle 依赖，访问 npm 注册表也失败（EAI_AGAIN），因此未在本次环境实际执行 `cap add android`、Gradle、GitHub Actions、Android 真机安装或真实飞行模式测试；没有交付伪造 APK，也没有伪造 npm 锁文件。首次云端构建将生成这些文件并执行 APK 校验。请以成功的 Actions 运行记录和真机验收为最终确认。

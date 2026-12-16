# Doocs MD 个人版维护指南

日常写作用 **Doocs MD.app**，个人定制放在 **`personal`**，官方源码跟随 **`main`**。编辑器从独立运行目录启动，切换开发分支、重装项目依赖和清理构建产物都不会改变正在使用的版本。

## 日常使用

在 Spotlight 搜索 `Doocs MD`，或从「应用程序」打开 `/Applications/Doocs MD.app`。也可以把它拖到 Dock。重启电脑或重新登录后，第一次打开应用会启动本地服务。关闭浏览器后服务继续运行，未设置开机自启。

- 固定使用 [http://127.0.0.1:4173/md/](http://127.0.0.1:4173/md/)。仅监听本机，原版页面可能请求外部资源。
- 草稿保存在浏览器中。请沿用同一个浏览器、用户配置和地址。换成 `localhost`、其他端口或其他浏览器，可能看不到原草稿。重要文章请另存 Markdown，并备份图片。
- 更新前先保存文章，等更新完成后再刷新页面。首次加载时等加载提示消失后再点「复制」。

## 更新与回退

在 Finder 打开仓库的 `personal` 目录，双击相应的文件。也可以在仓库根目录执行下列命令。

| 目标           | 命令                                | 效果                                                    |
| -------------- | ----------------------------------- | ------------------------------------------------------- |
| 跟进官方更新   | `./personal/update.command`         | 获取官方 main，合入个人版，在隔离目录中构建、检查并发布 |
| 只发布本地定制 | `./personal/update.command --local` | 构建本地 personal 已提交的版本，跳过官方同步            |
| 回到上一版     | `./personal/rollback.command`       | 切换当前与上一次部署，重复执行可切回来                  |

更新要求当前分支为 `personal`、工作区干净、Git 作者信息已配置，并能访问依赖仓库。每次成功重建都会生成一个版本，即使官方没有新提交。回退需要至少两个版本，**只切换 Web 构建，不撤销 Git 提交，不恢复浏览器草稿或设置**。

### 更新过程与异常处理

1. 默认从 `upstream/main` 获取源码。在临时克隆中合并，避免在写作环境中留下冲突文件。若 `main` 无法快进或合并冲突，停止更新。可从 `personal` 新建临时分支手动合并 `upstream/main`，解决冲突、测试并合回后再运行更新。
2. 按目标提交的 `package.json` 选用 pnpm，执行 `pnpm install --frozen-lockfile` 和 `pnpm web build`（含类型检查）。只使用已提交的内容。失败时查看终端和 `logs/build-*.log`。
3. 将产物复制到独立版本目录，用临时本机端口检查首页和 HTML 引用的本地资源。检查通过后，默认模式快进本地 `main` 和 `personal`，不自动推送。若工作区在构建期间发生变化，脚本会在发布前重新检查。
4. 通过原子替换 `current` 链接切换版本，再验证 4173 端口。切换后检查失败会恢复原链接，已快进的 Git 分支保留。若发现视觉或功能问题，使用回退命令。请勿同时运行多个安装、更新或回退任务。
5. 在独立浏览器配置里输入临时标题、加粗文字和列表，确认预览与复制的富文本样式。无需上传文章或进入公众号后台。

## 本机运行目录

所有运行数据位于 `~/Library/Application Support/DoocsMD/`。启动器按当前登录用户定位该目录，服务由当前登录会话的 `launchd` 管理，标签为 `local.cory.doocs-md`。

| 位置                  | 用途                                                        |
| --------------------- | ----------------------------------------------------------- |
| `runtime/`            | 独立 Node.js 可执行文件、服务控制、静态服务器和版本切换脚本 |
| `releases/`           | 每次构建的独立副本，目录名包含时间戳、源码提交号和随机后缀  |
| `current`、`previous` | 当前版本和上一版本的相对符号链接                            |
| `logs/`               | 服务错误和更新构建日志                                      |
| `backups/`            | 安装前的启动器归档、旧运行环境或旧版部署脚本                |

版本和安装备份不会自动清理。磁盘不足时先用 `readlink` 核对两个链接，保留它们指向的目录和需要的恢复点。早期的 `dist/local/` 和 `apps/web/dist/` 不再用于启动。

### 服务控制

在终端中先设置下面的变量，随后按需执行单条命令。即使仓库不在 `personal` 分支，这些操作也能使用。

```sh
base="$HOME/Library/Application Support/DoocsMD"
editor="$base/runtime/editor"
```

| 操作                   | 命令                                    |
| ---------------------- | --------------------------------------- |
| 启动并打开页面         | `"$editor" open`                        |
| 仅启动服务             | `"$editor" start`                       |
| 停止、重启服务         | `"$editor" stop` 或 `"$editor" restart` |
| 查看当前版本和服务地址 | `"$editor" status`                      |
| 查看上一版本           | `readlink "$base/previous"`             |
| 无需仓库直接回退       | `"$editor" rollback`                    |
| 查看监听进程           | `lsof -nP -iTCP:4173 -sTCP:LISTEN`      |
| 检查页面               | `curl -fsSI http://127.0.0.1:4173/md/`  |

正常时应看到 `127.0.0.1:4173` 和 HTTP 200。若端口被其他应用占用，先核对进程归属，避免误停其他服务。若启动失败，查看 `logs/error.log`。

## 重新安装与维护

在 Mac 上准备 Git、命令行开发工具和满足仓库版本要求的 Node.js（参考 `.nvmrc`），确保有权限写入 `/Applications`。从个人 Fork 检出 `personal`，核对 `git remote -v`。若缺少官方远端，可执行 `git remote add upstream https://github.com/doocs/md.git`。更新时需要本地 `main`，新克隆缺少该分支时执行 `git branch main origin/main`。

在仓库根目录运行 `./personal/scripts/install`。首次安装从本地 `personal` 提交构建，已有 `current` 时保留使用中的 Web 版本，备份并更新启动器和运行环境。修改运行脚本、图标或更新独立 Node.js 时重新执行此命令。日常 Web 升级无需重装启动器。

- `macos/` 存放启动器 AppleScript 源码和图标原图。安装时生成多尺寸图标，在本机签名。
- `scripts/` 存放安装、构建、启停、版本管理和检查脚本。运行 `node --test personal/scripts/smoke.mjs` 检查静态服务和候选版本验证逻辑。
- 2026-12-16 首次迁移从 `29239cdb` 构建导入，保留原地址和图标。使用 Node.js 24.18.0、pnpm 12.29.0。迁移时的 `install --import <提交号>` 仅用于已有可信 `apps/web/dist/` 且没有 `current` 的情况。

## 分支与提交约定

| 分支或远端                   | 职责                                                                  |
| ---------------------------- | --------------------------------------------------------------------- |
| `upstream`                   | 官方仓库 [doocs/md](https://github.com/doocs/md)，用于获取更新        |
| `origin`                     | 个人 Fork [coryshipit/md](https://github.com/coryshipit/md)，按需推送 |
| `main`                       | 跟随官方主线，只做快进更新，不提交个人定制                            |
| `personal`                   | 日常使用的稳定版本，维护个人功能、样式、脚本和本文档                  |
| `feat/*`、`fix/*`、`style/*` | 较大改动从 `personal` 分出，验证后合回 `personal`                     |

小改动可直接在 `personal` 上完成。将本机部署、主题和编辑器功能分开提交。提交信息遵循英文 Conventional Commits。提交前检查 `git diff --cached`，不纳入个人绝对路径、密钥、草稿、日志、依赖和构建产物。

后续按需开发个人主题和排版偏好。定期检查官方更新尚未启用。文档增多后可在 `personal/docs/` 拆分专题，保留本页作为入口。

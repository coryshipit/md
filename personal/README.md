# Doocs MD 个人版维护指南

日常写作用 **Doocs MD.app**，个人定制放在 **`personal`**，同步官方源码用 **`main`**。本页记录这台 Mac 的使用方式和后续维护方案。部署方式变化时，同步更新本页。

## 日常使用

在 Spotlight 搜索 `Doocs MD`，或从「应用程序」打开 `/Applications/Doocs MD.app`。也可以把它拖到 Dock。重启电脑或重新登录后，第一次打开应用会启动本地服务。服务已运行时，启动器会核对页面并用默认浏览器打开编辑器。

- **固定地址**为 [http://127.0.0.1:4173/md/](http://127.0.0.1:4173/md/)，仅本机可访问。关闭浏览器后服务继续运行，未设置开机自启。
- **草稿**保存在浏览器中。请沿用相同的浏览器、用户配置和地址。换用 `localhost`、其他端口或其他浏览器，可能看不到原来的草稿。清除站点数据、升级或迁移前，请把重要文章另存为 Markdown，单独备份图片。
- **首次加载**可能需要稍等。等加载提示消失后再点「复制」。原版页面可能请求外部资源，离线时部分功能可能受限。

需要手动控制服务时，在终端进入仓库根目录，按需执行其中一条命令。

| 操作             | 命令                                   |
| ---------------- | -------------------------------------- |
| 启动并打开编辑器 | `./dist/local/launch`                  |
| 仅启动服务       | `./dist/local/editor start`            |
| 停止服务         | `./dist/local/editor stop`             |
| 重启服务         | `./dist/local/editor restart`          |
| 查看监听进程     | `lsof -nP -iTCP:4173 -sTCP:LISTEN`     |
| 检查页面         | `curl -fsSI http://127.0.0.1:4173/md/` |

正常时应看到 `127.0.0.1:4173` 和 HTTP 200。若端口被其他应用占用，先核对进程归属，避免误停其他服务。若启动失败，查看 `dist/local/error.log`，检查下方列出的文件和依赖是否仍在。

## 当前部署与备份

2026-12-16，基于 `29239cdb` 部署原版 Web 编辑器，并从本地 `main` 创建 `personal`。创建时尚未推送该分支。已用临时 Chrome 配置验证 Markdown 输入、预览和富文本复制，未验证公众号后台实际粘贴效果。

| 位置                                   | 用途                                   | 保存方式               |
| -------------------------------------- | -------------------------------------- | ---------------------- |
| `/Applications/Doocs MD.app`           | 带深蓝底图标的 macOS 启动器            | 安装在系统应用程序目录 |
| `dist/local/`                          | 启动器源码、图标、服务脚本及日志       | Git 忽略，需单独备份   |
| `apps/web/dist/`                       | 当前正在使用的 Web 生产构建            | Git 忽略，可重新构建   |
| `packages/md-cli/node_modules/express` | 本地静态服务依赖                       | 由 pnpm 安装           |
| `personal/`                            | 个人维护文档，后续存放可复用的定制源码 | 在 `personal` 分支管理 |

**当前启动器依赖原项目路径。** 它调用 `~/Projects/doocs-md/dist/local/launch`，由用户登录会话中的 `launchd` 管理 `local.cory.doocs-md`。移动仓库、清理忽略文件或重装依赖都可能影响使用。重新克隆仓库无法恢复整套启动器。

在完成脚本迁移前，请将 `dist/local/` 备份到仓库外，尤其是 `launcher.applescript`、`launch`、`editor`、`serve.cjs`、`dock.png` 和 `dock.icns`。不要直接清空 `dist/` 或对当前工作区执行 `git clean -fdx`。

## 分支与提交约定

| 分支或远端                   | 职责                                                                  |
| ---------------------------- | --------------------------------------------------------------------- |
| `upstream`                   | 官方仓库 [doocs/md](https://github.com/doocs/md)，用于获取更新        |
| `origin`                     | 个人 Fork [coryshipit/md](https://github.com/coryshipit/md)，按需推送 |
| `main`                       | 跟随官方主线，只做快进更新，不提交个人定制                            |
| `personal`                   | 日常使用的稳定版本，维护个人功能、样式、脚本和本文档                  |
| `feat/*`、`fix/*`、`style/*` | 较大改动从 `personal` 分出，验证后合回 `personal`                     |

小改动可直接在 `personal` 上完成。将本机部署、主题和编辑器功能分开提交，方便解决上游冲突和单独撤回。提交信息遵循英文 Conventional Commits，例如 `docs: document personal deployment workflow`。

个人脚本优先用相对路径或环境变量。提交前用 `git diff --cached` 检查内容，不纳入个人绝对路径、账号、密钥、草稿、日志、依赖和构建产物。推送到 Fork 前确认仓库可见性。

## 官方更新与发布流程

以下是维护步骤，当前需手动执行。日常打开应用无需更新源码。

### 1. 准备恢复点

先保存文章，确认个人改动已妥善提交，`git status --short` 无输出。记录当前可用版本的提交号、Node.js 和 pnpm 版本。在仓库外备份 `dist/local/` 和 `apps/web/dist/`。如果要更换依赖，保留对应的锁文件和运行环境信息。

### 2. 同步官方源码

在仓库根目录逐步执行。先检查官方更新范围，再决定是否合并。

```sh
git fetch upstream
git log --oneline main..upstream/main
git switch main
git merge --ff-only upstream/main
git switch personal
git merge main
```

若 `main` 无法快进，先检查分叉原因，避免强制覆盖。若 `personal` 合并冲突，逐项核对官方变更和个人定制。需要取消正在进行的冲突合并时可用 `git merge --abort`。同步本地分支不会自动更新 GitHub 上的 Fork。

### 3. 构建与验收

当前服务直接读取 `apps/web/dist/`。优先在独立工作目录或 Git worktree 中试构建，防止失败的构建覆盖日常版本。若直接在当前仓库重建，先完成备份并停止服务，构建通过后再启动。

使用目标提交的 `.nvmrc`、`package.json` 和 `pnpm-lock.yaml` 确定工具版本。初次部署使用 Node.js 24.18.0、pnpm 12.29.0。本机 pnpm 安装在仓库内，以下第一行仅适用于该工具仍在且版本匹配的情况。

```sh
export PATH="$PWD/node_modules/.local-tools/node_modules/.bin:$PATH"
pnpm install --frozen-lockfile
pnpm web build
```

验收时检查以下项目。

- [ ] 生产构建和类型检查通过，核对 `git status --short` 中的自动生成文件。
- [ ] 服务仅监听本机，固定地址返回 HTTP 200，启动器可在服务停止时重新启动它。
- [ ] 在独立浏览器配置中输入临时示例，确认标题、加粗和列表正确预览。
- [ ] 点击「复制」，确认剪贴板含纯文本和带内联样式的 HTML。无需登录公众号或上传文章。
- [ ] 检查个人主题和功能，记录通过验收的提交号及对应构建备份。

### 4. 更新失败时恢复

试构建失败时继续使用原有版本。如果已覆盖日常构建，先停止服务，将失败的构建移到旁边，再把已验证的备份恢复到 `apps/web/dist/`。如服务脚本或依赖也发生了变化，一并恢复匹配的脚本和依赖。重新启动并按上面的清单验收。

构建回退不会恢复浏览器草稿。若需要从源码重建旧版本，优先在独立工作目录签出已记录的提交，保留当前分支和未完成的工作。

## 后续计划（尚未实施）

1. **保存个人部署源码**。将启动器源码和图标迁至 `personal/macos/`，把安装、启动、停止脚本放在 `personal/scripts/`，消除写死的用户路径。验证新启动器后再移除旧依赖。
2. **分离开发与运行目录**。在 `~/Library/Application Support/DoocsMD/` 下用 `releases/` 保留版本，`current` 指向已验证版本，`runtime/` 和 `logs/` 分别存放运行依赖和日志。保留既有访问地址。
3. **简化升级和回退**。先在独立目录构建并验证，通过后切换 `current`。保留上一个可用版本，提供手动升级和回退命令。
4. **按需增加个人功能**。主题、排版偏好和编辑器功能分别维护。后续文档增多时，再在 `personal/docs/` 下拆分专题，保留本页作为入口。

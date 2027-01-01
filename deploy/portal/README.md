# 门户一键部署

一条命令启动五个容器：门户（Nginx）、new-api、邀请服务、独立的 PostgreSQL、Redis。数据库和 Redis 不占用服务器端口，不影响服务器上已有的数据库。

| 地址 | 给谁用 | 默认端口 |
| --- | --- | --- |
| 门户 | 同事和合作方：建密钥、看模型、查用量、调用 API | `28680` |
| 管理界面 | 管理员：接入上游、设价格、建账号 | `28681`，只能在服务器本机打开 |

## 部署

需要 Docker 和 Docker Compose v2，建议至少 4 GB 可用内存（构建门户时用）。

```bash
git clone --depth 1 -b feat/portal https://github.com/colojayce/new-api.git
cd new-api
./deploy/portal/deploy.sh
```

第一次运行会生成 `deploy/portal/.env`，里面有随机密码。**请另外备份这个文件**，它不会进入 git。

端口被占用时，修改 `.env` 里的 `PORTAL_PORT` 或 `ADMIN_PORT`，再运行一次脚本。

## 第一次设置

1. 在你自己的电脑上打开到服务器的通道，然后访问 `http://127.0.0.1:28681`：

   ```bash
   ssh -L 28681:127.0.0.1:28681 <用户>@<服务器>
   ```

2. 按页面提示创建超级管理员。
   如果会给外部人员用，**不要选“自用模式”**：选了以后，没定价的模型会按很高的默认价扣费；不选则会直接拒绝调用，并提示联系管理员。

3. 新部署已默认关闭注册，并开启 30 秒一次的连接心跳（避免长回答被中途断开），不用再设。
4. 给超级管理员启用两步验证。
5. 把**服务器地址**设为同事访问门户的地址。
6. 创建渠道、设置模型价格、给同事建账号并分配额度。

### 在内网直接打开管理界面

默认只能在服务器本机或通过上面的 SSH 打开。想让内网电脑直接访问：

1. 先给超级管理员设强密码，并启用两步验证。
2. 把 `.env` 里的 `ADMIN_BIND` 改成服务器的**内网 IP**，例如 `ADMIN_BIND=192.168.1.10`，再运行 `./deploy.sh`。
3. 访问 `http://<内网 IP>:28681`。

服务器有公网 IP 时不要填 `0.0.0.0`，Docker 开放的端口可能绕过 `ufw`。也不要把 `28681` 映射到公网。开启公网 HTTPS 后，这种方式会很快掉线，改用管理域名或 SSH。

### 接入这台服务器上的服务（Magpie、Ollama 等）

new-api 在容器里运行，它的 `127.0.0.1` 是容器自己，不是服务器。服务只监听服务器的 `127.0.0.1` 时：

1. 在 `.env` 里写上端口，多个用英文逗号隔开，再运行 `./deploy.sh`：

   ```env
   HOST_PORTS=3425,11434
   ```

2. 渠道的 API 地址填 `http://host.internal:3425`（端口换成你的），不要带 `/v1`。
3. API 密钥填服务自己的；服务不要密钥时随便填，不能为空。

服务不用改监听地址，服务器上也不会多开端口。注意：服务会把这些请求当成本机来的，有的服务对本机不检查密钥。

服务在别的机器上时不用设置，直接填 `http://<内网 IP>:<端口>`。

## 用 Google 登录和注册

第一次用 Google 登录的人会自动得到一个普通账号，不用邀请码，不需要密码，服务器也不用发邮件。新账号额度为 0，管理员加额度或发兑换码后才能用。

需要 HTTPS 域名（见“开公网”），并且系统设置里的**服务器地址**就是门户地址。

1. 在 [Google Cloud 控制台](https://console.cloud.google.com/auth/clients)创建 OAuth 客户端，类型选“Web 应用”，重定向 URI 填 `https://门户域名/oauth/google`，要完全一致。然后在“目标对象”里把应用发布为正式版，否则只有测试名单里的人能登录。
2. 把得到的两个值填到 `.env`，再运行 `./deploy.sh`，脚本会配好其余内容：

   ```env
   GOOGLE_CLIENT_ID=….apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=…
   ```

3. 在**系统设置 → 身份验证 → 基本身份验证**里开启**注册已启用**。不想同时开放邮箱注册时，关闭**密码注册**。想暂停注册时关掉第一项，已有账号仍可登录。

默认只允许 Gmail 邮箱。要改，在**系统设置 → 身份验证 → 自定义 OAuth** 里编辑 Google 的访问策略，之后重新部署不会覆盖。

访问策略决定谁能登录：

- 任何 Google 账号：`{"conditions":[{"field":"email_verified","op":"eq","value":true}]}`
- 只限 Gmail 邮箱：`{"conditions":[{"field":"email_verified","op":"eq","value":true},{"field":"email","op":"contains","value":"@gmail.com"}]}`
- 只限公司（公司使用 Google Workspace 时）：`{"conditions":[{"field":"hd","op":"eq","value":"公司域名"}]}`

前两种等于对所有人开放注册，所以要保持**新用户配额**为 0，也不要把模型价格设成 0。

已有密码账号的人，先用密码登录，再到**安全**页绑定 Google；直接用 Google 登录会另建一个账号，邮箱相同时会提示邮箱已被使用。

## 用邮箱注册

访客填用户名、密码和邮箱，收到验证码后创建账号，不需要 Google。先配好发信，再开放注册，都在管理界面操作：

1. **系统设置 → 运维 → 邮件与通知**：选一种发信方式。
   - **Resend API**：在 [Resend](https://resend.com) 添加自己的域名，按提示加 DNS 记录，验证通过后创建只能发信的 API 密钥。这里填发件邮箱地址（例如 `noreply@你的域名`）、发件人名称和密钥。
   - **SMTP**：填邮箱服务商给的主机、端口、用户名、发件地址和密码。端口 465 选 SSL/TLS，587 选 STARTTLS。不要勾选跳过证书验证。
2. **系统设置 → 身份验证 → 机器人保护**：开启 Turnstile，否则有人能用脚本反复发邮件。
3. **系统设置 → 身份验证 → 基本身份验证**：依次开启**电子邮件验证**、**密码注册**、**注册已启用**。只想让部分公司注册时，再开启**电子邮件域限制**并填白名单。
4. 用一个没注册过的邮箱在门户试一次。收不到时先看垃圾邮件，再看 `docker compose logs --tail 100 new-api`。

默认只有受邀请的人能注册，见下一节。如果改成谁都能注册，要保持**新用户配额**为 0，也不要把模型价格设成 0。同一地址每分钟最多发 2 封验证码、注册 5 次，超过的会被拒绝（允许短时间多几次）。门户还没有开放自助找回密码，忘记密码要由管理员重置。

## 邀请注册

用账号密码注册时，默认要有邀请。**用 Google 注册不用邀请**，谁能用由 Google 的访问策略决定。已有账号和管理员手动建的账号不受影响。

打开管理界面地址后面加 `/invites` 的页面，例如 `http://127.0.0.1:28681/invites`，用管理员账号登录：

- **新建邀请码**：发给对方链接或邀请码，用任何邮箱都能注册。可以限制次数和有效期，默认 1 次、7 天。之后可以在列表里再复制。邀请码加密保存，密钥是 `.env` 里的 `CRYPTO_SECRET`；换了它，以前的邀请码仍然能用，只是不能再复制。
- **添加邮箱**：完整邮箱，或 `@example.com` 表示这个后缀的所有人。名单里的人注册时不用邀请码。
- **用户自己的邀请码**：每个有账号的人都有一个，在门户的“邀请好友”里。填它也能注册，并且会记下是谁邀请的。所以打开“需要邀请”时，已有账号的人都可以邀请别人。

注意：

- 必须先配好发信，并开启**电子邮件验证**，否则邀请注册一律拒绝。
- 只想让受邀请的人进来，就要同时收紧 Google 的访问策略，或停用 Google 登录，否则没有邀请的人可以改用 Google 注册。
- 后台的**电子邮件域限制**仍然有效，名单里的邮箱也要符合它。
- 名单外的人点“发送验证码”会看到和名单内一样的提示，但收不到邮件。这样外人试不出谁在名单里。

## 邀请返利

同一个页面的**邀请返利**页签。好友用邀请码注册后兑换了余额，这里就会出现待审核的记录，**不会自动加余额**：

1. 每笔兑换一行，显示邀请人和被邀请人的用户名和 ID。点这一行的**审核**。
2. 金额按“建议返利比例”预填，可以改，但不能超过这笔兑换的金额。
3. 点**加余额**，或者**不返**。每笔兑换只能处理一次；标成“不返”的可以重新审核。

要知道的：

- 只统计兑换码。管理员直接加的余额不算，赠送的兑换码会算进来，按兑换码名称区分，点“不返”即可。
- 邀请关系在注册时确定，之后不能补填。用 Google 注册时，要先在注册页填好邀请码或打开邀请链接，再点 Google。
- 加余额用的是 new-api 自己的接口，用户的余额记录和后台的操作日志里都能看到。
- 处理记录里显示**待确认**，说明 new-api 没有答复，不确定加上没有。先去用户管理查看对方的余额，再点“已到账”或“没到账”。

实现方式：`invites/` 是一个独立的小服务，只接管注册相关的几个接口和这个页面；谁邀请了谁记在 new-api 的 `users.inviter_id`；数据库的 `users` 表上另有一个检查，带密码的新账号都要过这一关。邀请数据在同一个数据库的 `portal` 里，备份时会一起备份。不想再用时，关掉页面上的开关；要彻底去掉，执行 `drop schema portal cascade`。

## 模型广场

主页顶部的“模型广场”和“文档”（接入说明）不登录就能打开。模型广场和登录后的“模型”页是同一页。访客看到的是勾选了**用户可选**的分组：模型、价格、分组名和说明，以及最近的速度和成功率。没勾选的分组不会出现；一个都没勾选时，访客看到的列表是空的。

想改回登录后才能看，在**系统设置 → 站点与品牌 → 顶部导航**里开启**要求登录才能查看模型**。

## 用兑换码发额度

管理员生成兑换码发给同事或合作方，对方在门户的**额度**页自己兑换。不需要对接任何在线支付，门户也没有开放支付接口。

1. 第一次使用前，超级管理员要在**系统设置 → 计费 → 支付网关**里阅读并确认合规条款，否则兑换码功能是锁着的。只确认条款就行，不用配置支付。
2. 在**兑换码**里点**创建兑换码**，填额度、数量（一次最多 100 个）和过期时间。
3. 把码发给对方。每个码只能用一次，谁先兑换算谁的，请当作现金保管。

也可以不用兑换码，直接在**用户**里给账号加额度。两种方式都会出现在对方的“额度变动”里。

## 给合作方使用

门户可以直接给外部人员用。每个账号只能看到自己分组的模型，以及自己的密钥、用量和日志，看不到其他账号，也看不到渠道和上游地址。

每个合作方一个分组，在管理界面操作：

1. **分组定价**里新增分组，比如 `partner-a`，倍率决定给他的价格。**不要勾选“用户可选”**，勾选后所有人都能用这个分组。
2. 建渠道（或编辑已有渠道），把 `partner-a` 加到渠道的分组里。这个合作方只能用这些渠道里的模型。
3. 给模型设置价格。
4. 建账号，分组选 `partner-a`，分配额度。初始密码用随机的，请对方登录后立刻修改，并启用两步验证。
5. 需要限速时，在**速率限制**里按分组设置每分钟的请求数。

合作结束时禁用账号，登录和密钥会一起失效。

对外之前，建议再做：

- 设置**用户协议**和**隐私政策**，门户登录页、主页和“关于”页会自动显示链接。
- 开启 **Turnstile** 人机验证，挡住自动试密码。
- **公告、用户可选分组的说明和价格不用登录就能读到**，不要写内部信息。
- 确认上游供应商的条款允许转给第三方使用；面向外部提供生成式 AI 服务，还可能有备案等合规要求。

### 部署两套（内部和外部分开）

两套的数据库、账号、密钥和渠道完全独立。在另一个目录再放一份代码，**第一次运行 `deploy.sh` 之前**，修改 `deploy/portal/.env.example` 里的这三项：

```env
COMPOSE_PROJECT_NAME=new-api-partner
PORTAL_PORT=28690
ADMIN_PORT=28691
```

两套要用不同的域名（或不同的 IP）打开。只有端口不同的话，浏览器会共用登录状态，登录一套会把另一套挤下线。

## 门户放行了哪些接口

门户只转发它自己用到的账号接口，清单在 `nginx/portal-api.map`，其余一律拒绝，包括后端以后新增的接口。升级后如果门户某个功能提示 `Not available here`，就是这个清单需要补一行。模型调用不受影响。

模型调用只开放 `/v1`，包括 OpenAI 格式、Claude Code 用的 `/v1/messages` 和 Codex 用的 `/v1/responses`。门户的“在线测试”另外用到 `/pg/chat/completions`，只放行 POST：要登录，不需要 API 密钥，按所选分组的价格从用户余额扣费，密钥上的额度和模型限制对它无效。Gemini 格式（`/v1beta`）、Midjourney（`/mj`）、`/pg` 下的其他地址和 `/dashboard/billing` 返回 404。要重新开放，修改 `nginx/snippets/portal.conf`。

## 日常操作

以下命令都在 `deploy/portal` 目录运行。

| 操作 | 命令 |
| --- | --- |
| 看状态 | `docker compose ps` |
| 看日志 | `docker compose logs -f --tail 100 new-api` |
| 改完 `.env` 后生效 | `./deploy.sh` |
| 停止（保留数据） | `docker compose down` |

> `docker compose down -v` 会**删除全部数据**，不要使用。

### 备份

```bash
docker compose exec -T postgres pg_dump -U newapi -d newapi -Fc > newapi-$(date +%F).dump
```

建议每天执行一次，并把文件存到另一台机器。

### 恢复

会用备份覆盖现有数据：

```bash
docker compose stop new-api
docker compose exec -T postgres pg_restore -U newapi -d newapi --clean --if-exists < newapi-2026-01-01.dump
docker compose up -d --wait
```

### 升级

先备份，再执行：

```bash
git pull
./deploy.sh
```

后端版本由 `.env` 里的 `NEW_API_IMAGE` 决定。更换版本后，数据库结构会自动升级，要退回旧版本必须先恢复备份。

## 开公网（Cloudflare Tunnel）

需要一个托管在 Cloudflare 的域名。完成上面的“第一次设置”之后再做。

1. 在 Cloudflare 创建隧道，复制令牌。
2. **先**为管理域名配置 Cloudflare Access，只允许管理员登录。
3. 给隧道添加两个域名：

   | 域名 | 指向 |
   | --- | --- |
   | 门户域名 | `http://portal:8081` |
   | 管理域名 | `http://portal:8083` |

   门户域名不要加 Access，否则同事的 API 客户端会被拦住。

4. 修改 `.env`，再运行 `./deploy.sh`：

   ```env
   PORTAL_BIND=127.0.0.1
   SESSION_COOKIE_SECURE=true
   SESSION_COOKIE_TRUSTED_URL=https://门户域名,https://管理域名
   COMPOSE_PROFILES=tunnel
   TUNNEL_TOKEN=隧道令牌
   ```

5. 在系统设置里，把服务器地址改成门户的 HTTPS 地址。

开启后，公司内部也要用 HTTPS 域名访问，用 `http://` 登录会很快掉线。

### 调用模型用另一个域名

想让网页和模型调用走不同的线路时，在 `.env` 里填调用地址，再运行 `./deploy.sh`：

```env
PORTAL_API_URL=https://api.example.com
```

主页、接入说明、密钥页和模型详情会显示这个地址；留空就显示门户地址。这个域名要自己转发到门户，并且只放行 `/v1/` 和 `/api/usage/token/`（Magpie 用它显示余额）。系统设置里的**服务器地址**仍然填门户地址，否则 Google 登录会失败。

## 许可证和修改说明

本分支是 [QuantumNous/new-api](https://github.com/QuantumNous/new-api) 的**修改版**，整体按 [AGPL-3.0](../../LICENSE) 发布，并遵守 [NOTICE](../../NOTICE) 里的附加条款。

2026 年 12 月起的修改：

- `web/portal/`、`web/rsbuild.portal.config.ts`、`web/tsconfig.portal.json`、`web/vitest.portal.config.ts`：新增给使用者的门户，部分文件由 `web/src/` 里的对应文件改写。
- `deploy/portal/`：新增部署文件和邀请服务（`invites/`）。邀请服务会在数据库里新建 `portal`，并在 `users` 表上加一个检查。
- `web/src/features/pricing/components/` 里的 `pricing-sidebar.tsx` 和 `pricing-toolbar.tsx`：增加 `hideEmptyOptions` 选项，默认关闭，只有门户使用。
- `web/src/features/pricing/components/` 里的 `model-details.tsx` 和 `model-details-performance.tsx`：增加可选的 `notice`（显示分组说明）和 `performanceGroups`（性能数据按分组分开，并显示最近 24 小时每小时的可用率），`model-details.tsx` 还有 `highlightedGroup`（标出所选分组的价格）和 `hideEndpoints`（不显示端点，`pricing-table.tsx` 也有），默认不变，只有门户使用。为此新增 `hooks/use-model-performance.ts` 和 `performance-metrics/` 里的 `hourly-availability.tsx`、`hourly.ts`，`performance-metrics/api.ts` 可以只查一个分组。
- `web/src/features/keys/components/` 里的 `api-keys-table.tsx`、`api-keys-columns.tsx` 和 `api-keys-cells.tsx`：增加 `compact` 选项，让表格更窄，默认关闭，只有门户使用。
- `web/src/components/language-switcher.tsx`：增加可选的 `languages`，限制可选语言，默认仍是全部，只有门户使用。
- `web/src/components/notification-popover.tsx`：增加可选的 `headerClassName`，调整标题的样式，默认不变，只有门户使用。
- 原项目的后端没有修改。管理界面和后端都使用官方镜像 `calciumion/new-api`，不包含上面的修改。

部署和再修改时要遵守：

- 让所有使用者（包括通过网络使用的同事）能拿到**正在运行的那一版**源代码。另有书面授权的除外。`.env` 里的 `PORTAL_SOURCE_URL` 填了就会显示在“关于”页、登录页和主页，默认留空，不显示。
- 不要移除“关于”页里的署名和原项目链接，也不要去掉菜单里的“关于”入口。

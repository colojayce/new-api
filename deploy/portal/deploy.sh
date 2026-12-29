#!/usr/bin/env bash
# First run: creates .env with random secrets. Every run: builds and starts.
set -euo pipefail
cd "$(dirname "$0")"

fail() { echo "错误：$*" >&2; exit 1; }

command -v docker >/dev/null || fail "没有找到 docker，请先安装。"
docker compose version >/dev/null 2>&1 || fail "需要 Docker Compose v2（docker compose 命令）。"
docker info >/dev/null 2>&1 || fail "连不上 Docker，请确认它已启动，并且当前用户有权限。"

random_hex() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }

if [ ! -f .env ]; then
  umask 077
  while IFS= read -r line; do
    case "$line" in
      POSTGRES_PASSWORD=|REDIS_PASSWORD=|SESSION_SECRET=|CRYPTO_SECRET=) echo "$line$(random_hex)" ;;
      *) echo "$line" ;;
    esac
  done < .env.example > .env.tmp
  mv .env.tmp .env
  echo "已生成 .env（含随机密码）。请另外备份一份。"
fi

setting() { sed -n "s/^$1=//p" .env | tail -n 1; }

if [ "$(setting SESSION_COOKIE_SECURE)" = true ]; then
  [ -n "$(setting SESSION_COOKIE_TRUSTED_URL)" ] || fail "SESSION_COOKIE_SECURE=true 时，必须填写 SESSION_COOKIE_TRUSTED_URL。"
elif [ -n "$(setting SESSION_COOKIE_TRUSTED_URL)" ]; then
  fail "SESSION_COOKIE_TRUSTED_URL 只能和 SESSION_COOKIE_SECURE=true 一起使用。"
fi
case ",$(setting COMPOSE_PROFILES)," in
  *,tunnel,*)
    [ -n "$(setting TUNNEL_TOKEN)" ] || fail "启用 tunnel 时，必须填写 TUNNEL_TOKEN。"
    [ "$(setting SESSION_COOKIE_SECURE)" = true ] || fail "开公网前，请先设置 SESSION_COOKIE_SECURE=true。" ;;
esac

api_url=$(setting PORTAL_API_URL)
[[ "$api_url" =~ ^(https?://[A-Za-z0-9.-]+(:[0-9]+)?)?$ ]] || fail "PORTAL_API_URL 只填到域名，例如 https://api.example.com，不要带 /v1、末尾的斜杠、引号或空格。"

host_ports=$(setting HOST_PORTS)
[[ "$host_ports" =~ ^([0-9]+(,[0-9]+)*)?$ ]] || fail "HOST_PORTS 只能填端口号，多个用英文逗号隔开，例如 3425,11434。"

google_id=$(setting GOOGLE_CLIENT_ID)
google_secret=$(setting GOOGLE_CLIENT_SECRET)
if [ -n "$google_id$google_secret" ]; then
  [[ "$google_id" =~ ^[A-Za-z0-9._-]+\.apps\.googleusercontent\.com$ ]] || fail "GOOGLE_CLIENT_ID 不对，应该以 .apps.googleusercontent.com 结尾，前后不要有引号和空格。"
  [[ "$google_secret" =~ ^[A-Za-z0-9_-]+$ ]] || fail "GOOGLE_CLIENT_SECRET 没填或不对，前后不要有引号和空格。"
fi

docker compose up -d --build --wait --remove-orphans || {
  docker compose ps
  fail "有服务没有正常启动。查看原因：docker compose logs --tail 50"
}

admin_port=$(setting ADMIN_PORT)
portal_port=$(setting PORTAL_PORT)
echo
echo "启动完成。"
echo "  门户（同事用）：http://<服务器地址>:${portal_port:-28680}"
echo "  管理界面：      http://127.0.0.1:${admin_port:-28681}（默认只能在服务器本机打开）"
echo "  邀请注册：      http://127.0.0.1:${admin_port:-28681}/invites（新建邀请码、添加允许注册的邮箱）"

for port in ${host_ports//,/ }; do
  if docker compose exec -T host-ports socat -u OPEN:/dev/null "TCP4:127.0.0.1:$port" 2>/dev/null; then
    echo "  本机服务 ${port}：  渠道的 API 地址填 http://host.internal:${port}"
  else
    echo "提醒：服务器的 127.0.0.1:${port} 现在没有服务在监听，请确认它已启动、端口没填错。"
  fi
done

sql() { docker compose exec -T postgres psql -U newapi -d newapi -Atqc "$1"; }

if [ -n "$google_id" ]; then
  # Written on stdin, so the secret never shows in the process list. Only the
  # two values are updated later: who may sign in is changed in the admin
  # interface and stays as it was set there.
  changed=$(docker compose exec -T postgres psql -U newapi -d newapi -Atq -v ON_ERROR_STOP=1 <<SQL
insert into custom_oauth_providers (name, slug, enabled, client_id, client_secret,
  authorization_endpoint, token_endpoint, user_info_endpoint, scopes,
  user_id_field, username_field, display_name_field, email_field,
  icon, well_known, auth_style, access_policy, access_denied_message, created_at, updated_at)
values ('Google', 'google', true, '$google_id', '$google_secret',
  'https://accounts.google.com/o/oauth2/v2/auth', 'https://oauth2.googleapis.com/token',
  'https://openidconnect.googleapis.com/v1/userinfo', 'openid profile email',
  'sub', 'preferred_username', 'name', 'email', '', '', 0,
  '{"conditions":[{"field":"email_verified","op":"eq","value":true},{"field":"email","op":"contains","value":"@gmail.com"}]}',
  '请使用 Gmail 邮箱登录', now(), now())
on conflict (slug) do update
  set client_id = excluded.client_id, client_secret = excluded.client_secret, updated_at = now()
  where (custom_oauth_providers.client_id, custom_oauth_providers.client_secret)
    is distinct from (excluded.client_id, excluded.client_secret)
returning 1;
SQL
  ) || fail "Google 登录没有配置成功。"
  if [ -n "$changed" ]; then
    # new-api reads the providers when it starts.
    docker compose restart new-api >/dev/null 2>&1
    docker compose up -d --wait new-api >/dev/null 2>&1 || fail "new-api 重启后没有正常启动。查看原因：docker compose logs --tail 50 new-api"
  fi
  address=$(sql "select value from options where key = 'ServerAddress'")
  case "$address" in
    https://*) echo "  Google 登录：    已配置。Google 里的重定向 URI 要填 ${address%/}/oauth/google" ;;
    *) echo "提醒：Google 登录要先在系统设置里把“服务器地址”改成门户的 https 地址。" ;;
  esac
  [ "$(sql "select value from options where key = 'RegisterEnabled'")" != false ] ||
    echo "提醒：注册是关闭的，只有绑定过 Google 的账号能用 Google 登录。"
fi

if docker compose exec -T new-api wget -qO- http://127.0.0.1:3000/api/setup | grep -q '"status":false'; then
  # Start closed: no self-registration, and an account only sees the models of
  # its own group.
  # Existing values are never changed; new-api reads these within a minute.
  sql "insert into options (key, value) values
    ('RegisterEnabled', 'false'),
    ('PasswordRegisterEnabled', 'false'),
    ('UserUsableGroups', '{}'),
    ('general_setting.ping_interval_enabled', 'true'),
    ('general_setting.ping_interval_seconds', '30')
    on conflict (key) do nothing"
  echo
  echo "下一步：系统还没有初始化。请打开管理界面，创建超级管理员。"
  echo "给外部人员使用时，初始化页面不要选“自用模式”，见 README。"
  exit 0
fi

if [ "$(sql "select invite_only from portal.settings")" = f ] &&
  [ "$(sql "select value from options where key = 'RegisterEnabled'")" != false ] &&
  [ "$(sql "select value from options where key = 'PasswordRegisterEnabled'")" != false ] &&
  [ "$(sql "select value from options where key = 'EmailVerificationEnabled'")" != true ]; then
  echo "提醒：现在任何人不验证邮箱就能注册。请在后台开启“电子邮件验证”，或关闭“密码注册”，见 README。"
fi
case "$(sql "select value from options where key = 'UserUsableGroups'")" in
  '{}') ;;
  *) echo "提醒：有对所有人开放的“用户可选”分组，合作方也能使用这些分组的模型。见 README 的“给合作方使用”。" ;;
esac

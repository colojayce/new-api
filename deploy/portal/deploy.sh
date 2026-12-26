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

host_ports=$(setting HOST_PORTS)
[[ "$host_ports" =~ ^([0-9]+(,[0-9]+)*)?$ ]] || fail "HOST_PORTS 只能填端口号，多个用英文逗号隔开，例如 3425,11434。"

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

for port in ${host_ports//,/ }; do
  if docker compose exec -T host-ports socat -u OPEN:/dev/null "TCP4:127.0.0.1:$port" 2>/dev/null; then
    echo "  本机服务 ${port}：  渠道的 API 地址填 http://host.internal:${port}"
  else
    echo "提醒：服务器的 127.0.0.1:${port} 现在没有服务在监听，请确认它已启动、端口没填错。"
  fi
done

sql() { docker compose exec -T postgres psql -U newapi -d newapi -Atqc "$1"; }

if docker compose exec -T new-api wget -qO- http://127.0.0.1:3000/api/setup | grep -q '"status":false'; then
  # Start closed: no self-registration (switched on later, it is for Google
  # accounts only), and an account only sees the models of its own group.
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

if [ "$(sql "select value from options where key = 'RegisterEnabled'")" != false ] &&
  [ "$(sql "select value from options where key = 'PasswordRegisterEnabled'")" != false ]; then
  echo "提醒：后台仍允许用密码注册（门户只放行 Google 注册，建议在后台关闭“密码注册”）。"
fi
case "$(sql "select value from options where key = 'UserUsableGroups'")" in
  '{}') ;;
  *) echo "提醒：有对所有人开放的“用户可选”分组，合作方也能使用这些分组的模型。见 README 的“给合作方使用”。" ;;
esac

#!/bin/bash
# 以 root 权限执行以下命令，系统需已安装 wget。
# wget https://raw.githubusercontent.com/xnx3/translate/refs/heads/master/deploy/service.sh -O ~/install.sh && bash ~/install.sh
#

ARCH=$(uname -m)
if [ "$ARCH" != "x86_64" ]; then
    echo "当前 CPU 架构为 $ARCH，安装包仅支持 x86_64。" >&2
    exit 1
fi

. /etc/os-release
if [ "$ID" = ubuntu ]; then
    # Ubuntu 使用发行版提供的 Redis。dmidecode 用于读取机器码。
    if [ ! -d /run/systemd/system ]; then
        echo "请在运行 systemd 的 Ubuntu 系统中执行安装脚本。" >&2
        exit 1
    fi
    apt-get update && apt-get install -y ca-certificates wget tar xz-utils dmidecode redis-server || exit 1
    systemctl enable --now redis-server.service || exit 1
else
    yum -y install unzip
    if ! command -v tar >/dev/null || ! command -v xz >/dev/null; then
        yum -y install tar xz || exit 1
    fi

    # 校验 down.zvo.cn 下载源，沿用 CentOS 的 DNS 和 Redis 安装方式。
    sed -i '/[[:space:]]down\.zvo\.cn$/d' /etc/hosts
    wget https://gitee.com/HuaweiCloudDeveloper/huaweicloud-solution-build-wangmarketcms/raw/master/shell/hosts.sh -O ~/hosts.sh && chmod -R 777 ~/hosts.sh && sh ~/hosts.sh
    rm -rf ~/hosts.sh
    yum -y install nscd
    service nscd restart

    wget https://gitee.com/HuaweiCloudDeveloper/huaweicloud-solution-build-wangmarketcms/raw/master/shell/redis_no_install.sh -O ~/redis.sh && chmod -R 777 ~/redis.sh && sh ~/redis.sh
    rm -rf ~/redis.sh
fi

# 在程序目录下临时解包。下载或解包失败时保留已有程序，成功后在同一文件系统内替换。
mkdir -p /mnt/service/bin || exit 1
install_dir=$(mktemp -d /mnt/service/bin/.install.XXXXXX) || exit 1
trap 'rm -rf -- "$install_dir"' EXIT
archive="$install_dir/translate-service-linux-x86_64.tar.xz"
binary="$install_dir/bin/translate.service"
echo "正在下载 x86_64 版 translate.service"
if ! wget -O "$archive" https://down.zvo.cn/translate/translate.service/linux_x86_64/translate-service-linux-x86_64.tar.xz ||
   ! tar -xJf "$archive" -C "$install_dir" bin/translate.service ||
   ! test -s "$binary" || ! chmod 0755 "$binary" ||
   ! mv -fT -- "$binary" /mnt/service/bin/translate.service; then
    echo "translate.service 安装失败，请检查下载和解包结果。" >&2
    exit 1
fi

# 初始化目录
mkdir -p /mnt/service/logs /mnt/service/cache || exit 1

# 配置文件
wget https://down.zvo.cn/translate/translate.service/config.properties -O /mnt/service/config.properties || exit 1
wget https://down.zvo.cn/translate/translate.service/domain.json -O /mnt/service/domain.json || exit 1

# ip2region.xdb
# 已经不带服务端判定地址能力了，有浏览器来获取用户所使用的语言。只有开源版本暂时保留着这个，以适配非常老旧的版本进行兼容
#wget http://down.zvo.cn/translate/translate.service/ip2region.xdb -O /mnt/service/bin/ip2region.xdb

if [ "$ID" = ubuntu ]; then
    # systemd 直接管理前台 ELF 进程，使用系统权限读取机器码并监听默认的 80 端口。
    cat > /etc/systemd/system/translate.service <<'EOF' || exit 1
[Unit]
Description=Translate Service
Wants=redis-server.service
After=network.target redis-server.service

[Service]
WorkingDirectory=/mnt/service
ExecStart=/mnt/service/bin/translate.service
Restart=on-failure

[Install]
WantedBy=multi-user.target
EOF
    if command -v ufw >/dev/null && LC_ALL=C ufw status | grep -q '^Status: active'; then
        ufw allow 80/tcp || exit 1
    fi
    systemctl daemon-reload && systemctl enable --now translate.service
    exit $?
fi

# 下载启动文件
cd /mnt/service/
wget http://down.zvo.cn/translate/translate.service/start.sh -O /mnt/service/start.sh
chmod -R 777 /mnt/service/start.sh

# 加入开机自启动
echo '/mnt/service/start.sh'>>/etc/rc.d/rc.local

# 赋予可执行权限
chmod +x /mnt/service/start.sh
chmod +x /etc/rc.d/rc.local

#放开80端口访问权限
firewall-cmd --zone=public --add-port=80/tcp --permanent
#重新载入防火强
firewall-cmd --reload

# 启动 
cd /mnt/service/
./start.sh

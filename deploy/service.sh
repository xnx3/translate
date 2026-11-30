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
    # dmidecode 用于读取机器码，curl 和 sudo 供 hosts.sh 使用。
    if [ ! -d /run/systemd/system ]; then
        echo "请在运行 systemd 的 Ubuntu 系统中执行安装脚本。" >&2
        exit 1
    fi
    apt-get update && apt-get install -y ca-certificates curl sudo wget tar xz-utils dmidecode || exit 1
else
    if ! command -v tar >/dev/null || ! command -v xz >/dev/null; then
        yum -y install tar xz || exit 1
    fi
    # CentOS 沿用原有的下载域名清理步骤，避免上次安装留下的 IP 影响探测。
    sed -i '/[[:space:]]down\.zvo\.cn$/d' /etc/hosts
fi

# 在程序目录下临时解包。下载或解包失败时保留已有程序，成功后在同一文件系统内替换。
mkdir -p /mnt/service/bin || exit 1
install_dir=$(mktemp -d /mnt/service/bin/.install.XXXXXX) || exit 1
trap 'rm -rf -- "$install_dir"' EXIT

# 两种系统共用辅助脚本，由辅助脚本检测系统并处理下载源和 Redis。
wget -O "$install_dir/hosts.sh" https://gitee.com/HuaweiCloudDeveloper/huaweicloud-solution-build-wangmarketcms/raw/master/shell/hosts.sh && bash "$install_dir/hosts.sh" || exit 1
wget -O "$install_dir/redis.sh" https://gitee.com/HuaweiCloudDeveloper/huaweicloud-solution-build-wangmarketcms/raw/master/shell/redis_no_install.sh && sh "$install_dir/redis.sh" || exit 1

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
Wants=wangmarket-redis.service
After=network.target wangmarket-redis.service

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

# 启动文件下载成功且非空后，才能加入开机自启动。
cd /mnt/service/
wget http://down.zvo.cn/translate/translate.service/start.sh -O /mnt/service/start.sh || exit 1
[ -s /mnt/service/start.sh ] || exit 1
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

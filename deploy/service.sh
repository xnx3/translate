#!/bin/bash
# yum -y install wget && wget https://raw.githubusercontent.com/xnx3/translate/refs/heads/master/deploy/service.sh -O ~/install.sh && bash ~/install.sh
#

ARCH=$(uname -m)
if [ "$ARCH" != "x86_64" ]; then
    echo "当前 CPU 架构为 $ARCH，安装包仅支持 x86_64。" >&2
    exit 1
fi

yum -y install unzip
if ! command -v tar >/dev/null || ! command -v xz >/dev/null; then
    yum -y install tar xz || exit 1
fi


# 校验down.zvo.cn下载源的通畅
# 先删除所有 down.zvo.cn 的条目
sed -i '/[[:space:]]down\.zvo\.cn$/d' /etc/hosts
wget https://gitee.com/HuaweiCloudDeveloper/huaweicloud-solution-build-wangmarketcms/raw/master/shell/hosts.sh -O ~/hosts.sh && chmod -R 777 ~/hosts.sh &&  sh ~/hosts.sh
rm -rf ~/hosts.sh
yum -y install nscd
service nscd restart

# 安装 redis
wget https://gitee.com/HuaweiCloudDeveloper/huaweicloud-solution-build-wangmarketcms/raw/master/shell/redis_no_install.sh -O ~/redis.sh && chmod -R 777 ~/redis.sh &&  sh ~/redis.sh
rm -rf ~/redis.sh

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
mkdir /mnt/service/logs/
mkdir /mnt/service/cache/

# 配置文件
wget http://down.zvo.cn/translate/translate.service/config.properties -O /mnt/service/config.properties
wget http://down.zvo.cn/translate/translate.service/domain.json -O /mnt/service/domain.json

# ip2region.xdb
# 已经不带服务端判定地址能力了，有浏览器来获取用户所使用的语言。只有开源版本暂时保留着这个，以适配非常老旧的版本进行兼容
#wget http://down.zvo.cn/translate/translate.service/ip2region.xdb -O /mnt/service/bin/ip2region.xdb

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

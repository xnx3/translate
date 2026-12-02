#!/bin/bash
#
# wget https://gitee.com/mail_osc/translate/raw/master/deploy/service_upgrade.sh -O ~/upgrade.sh && bash ~/upgrade.sh
#

ID=
if [ -r /etc/os-release ]; then
    . /etc/os-release || exit 1
elif [ -r /usr/lib/os-release ]; then
    . /usr/lib/os-release || exit 1
fi

TCDN_EXEC="/mnt/service/bin/translate.service"

update_binary() {
    echo "下载最新 translate.service ..."
    archive=$(mktemp) || exit 1
    trap 'rm -f -- "$archive"' EXIT
    wget -O "$archive" https://down.zvo.cn/translate/translate.service/linux_x86_64/translate-service-linux-x86_64.tar.xz || exit 1
    tar -xJf "$archive" -C /mnt/service bin/translate.service || exit 1
    chmod -R 777 "$TCDN_EXEC"
}

if [ "$ID" = ubuntu ]; then
    systemctl stop translate.service || exit 1
    update_binary || exit 1
    systemctl start translate.service && systemctl is-active translate.service
    exit $?
fi

# 清理旧的下载域名映射，有 nscd 缓存时只刷新 hosts 缓存。
sed -i '/[[:space:]]down\.zvo\.cn$/d' /etc/hosts
if command -v nscd >/dev/null 2>&1 && pgrep -x nscd >/dev/null 2>&1; then
    nscd -i hosts
fi

LOG_FILE="/mnt/service/logs/translate.service.log"

echo "更新 translate.service 到最新版本..."

# 检查是否已经在运行
echo "检查是否有正在运行的 进程..."

# 使用 pgrep 查找所有与 tcdn 相关的进程 ID，并存储在数组中
TCDN_PIDS=($(pgrep -f "$TCDN_EXEC"))

if [ ${#TCDN_PIDS[@]} -gt 0 ]; then
  echo "检测到 tanslate.service 正在运行，PID 为 ${TCDN_PIDS[*]}。"
  
  # 逐一终止所有匹配的 应用 进程
  for PID in "${TCDN_PIDS[@]}"; do
    echo "正在停止 应用 进程 $PID..."
    kill -9 "$PID"
    
    # 检查单个进程是否成功终止
    if [ $? -eq 0 ]; then
      echo "进程 $PID 已成功停止。"
    else
      echo "无法停止进程 $PID，请检查权限。"
    fi
  done
else
  echo "未检测到 应用 正在运行。"
fi

# 免得结束不掉在结束一次
pkill translate.service

update_binary || exit 1

nohup $TCDN_EXEC > $LOG_FILE 2>&1 &

# 检查启动是否成功
if [ $? -eq 0 ]; then
  echo "更新并启动成功，日志输出到 $LOG_FILE"
else
  echo "启动失败，请检查日志以获取更多信息。"
  exit 1
fi


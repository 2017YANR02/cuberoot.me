# v0.1 固件开发与复现

[Windows 烧录](README.md)只用现成 HEX。以下命令在仓库根目录的 Bash 或 zsh 执行，复现环境为 macOS arm64。未验证 Windows 原生编译。

## 改动入口

- [main.c](src/main.c) 管时钟、BLE 广播、GATT、按键和灯。首台接入后应继续广播，最多两条外设链路。
- [sim.c](src/sim.c) 和 [sim.h](src/sim.h) 管模拟状态、独立订阅、握手、发送与回执。下一版保留每路会话，替换固定时间和按键驱动的事件源。收包和采样不能阻塞 BLE 调度。
- 接收端对照 [session.ts](../../core/packages/shared/src/timer/external/session.ts)、[qiyi.ts](../../core/packages/shared/src/timer/external/qiyi.ts)、[地址识别](../../core/packages/shared/src/timer/external/qiyi-mac.ts)。真实输入参考 [波形解码](../../core/packages/shared/src/timer/external/stackmat-decoder.ts)、[帧解析](../../core/packages/shared/src/timer/external/stackmat-packet.ts)、[状态转换](../../core/packages/shared/src/timer/external/stackmat-state.ts)。以 G5 实测校正假设。
- [build.py](build.py) 单独构建，不进入网站或 App 发布流程。固件使用 [WCH CH592 SDK](https://github.com/openwch/ch592/tree/d839fa17492cc62d29eef2d2b7e44a6725a23e32) 的启动代码、驱动和预编译库，仅用于沁恒芯片，沿用上游许可。随附 [tiny-AES-c](https://github.com/kokke/tiny-AES-c/tree/23856752fbd139da0b8ca6e471a13d5bcc99a08d) 的[版本](src/vendor/VERSION)和[许可](src/vendor/unlicense.txt)。

## 复现 HEX

准备 Python 3 和 [xPack RISC-V GCC 15.2.0-1](https://github.com/xpack-dev-tools/riscv-none-elf-gcc-xpack/releases/tag/v15.2.0-1)。把工具链 bin 加入 PATH，或设置 CROSS_COMPILE 为以 /bin/riscv-none-elf- 结尾的绝对路径前缀。已有同版 SDK 可将 CH592_EXAM 指向 EVT/EXAM 的绝对路径，跳过下载。保留 Python 断言。

```sh
(
set -e
cache=.tmp/cache/g5-ble
mkdir -p "$cache"
curl -fL https://codeload.github.com/openwch/ch592/zip/d839fa17492cc62d29eef2d2b7e44a6725a23e32 -o "$cache/sdk.zip"
python3 - <<'PY'
from pathlib import Path
import hashlib, zipfile
sdk = Path('.tmp/cache/g5-ble/sdk.zip')
if hashlib.sha256(sdk.read_bytes()).hexdigest() != '4473929587ced0d486e5141998c1591a6ff34cf0890ea3dc66cf6bca56ee0fa9':
    raise SystemExit('SDK archive changed')
with zipfile.ZipFile(sdk) as z:
    for s in z.namelist():
        if '/EVT/EXAM/' in s and s.isascii() and any(i in s for i in ['/EXAM/SRC/', '/BLE/HAL/', '/BLE/LIB/']):
            z.extract(s, sdk.parent)
PY
python3 research/g5-ble/build.py --verify-v01
)
```

输出在 `.tmp/scratch/g5-ble/build/`。检查向量、地址、UUID、HEX 校验和及与归档 HEX 的逐字节一致性。v0.1 程序 148232 字节，BSS 末端到 RAM 顶部 6720 字节，其中包含 3072 字节预留栈。实机栈峰值待测。改版时去掉 --verify-v01，另起版本名再存档，勿覆盖对照样本。

## 桌面互操作

准备 Clang、Node 和已按[仓库说明](../../docs/contributing/local-setup.md)安装的 core 依赖。[C 端口](tests/port.c)连接[测试脚本](tests/check.mts)，脚本先核对固定版 csTimer 驱动摘要。以下命令与固件交叉编译相互独立。

```sh
(
set -e
mkdir -p .tmp/scratch/g5-ble .tmp/cache/g5-ble
curl -fL https://raw.githubusercontent.com/cs0x7f/cstimer/f804ec2e76c7b3eb2901e093a4553fd60683686c/src/js/hardware/qiyitimer.js -o .tmp/cache/g5-ble/cstimer.js
clang -std=c11 -Os -Wall -Wextra -Werror -DCBC=0 -DCTR=0 -Iresearch/g5-ble/src -fsanitize=address,undefined \
  research/g5-ble/src/sim.c research/g5-ble/src/vendor/aes.c research/g5-ble/tests/port.c -o .tmp/scratch/g5-ble/port
core/node_modules/.bin/tsx research/g5-ble/tests/check.mts
)
```

交接时四组检查均通过，覆盖单连、两端独立回执、断开和重连、中途加入及一路发送受阻时的去重。GATT 由脚本模拟，未执行板上 main.c、射频、Windows 下载或真实 G5 采集。实测请填写[记录表](RESULTS.md)。

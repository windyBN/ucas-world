@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ==================================================================
echo   果壳大世界 · 中国科学院大学雁栖湖校区 校园网局域网联机启动器
echo ==================================================================
echo.
if not exist "dist\index.html" (
  echo [1/2] 首次运行，正在构建 3D 校园前端包...
  call npm run build
)
echo [2/2] 正在启动局域网 HTTP + WebSocket 联机服务器 (0.0.0.0:5173)...
echo 提示：同一校园网/Wi-Fi 的同学直接用浏览器打开下方显示的局域网地址即可同服联机！
echo.
node server.js --serve-dist
pause

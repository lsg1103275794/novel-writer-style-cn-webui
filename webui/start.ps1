# Novel Writer Style CN WebUI 启动脚本 (Windows PowerShell)
# 用法: .\webui\start.ps1

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "Novel Writer Style CN - WebUI 启动脚本" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 检查 Node.js
Write-Host "[1/5] 检查 Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✓ Node.js 版本: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "✗ 未找到 Node.js，请先安装 Node.js >= 18.0.0" -ForegroundColor Red
    Write-Host "下载地址: https://nodejs.org/" -ForegroundColor Yellow
    exit 1
}

# 检查依赖
Write-Host ""
Write-Host "[2/5] 检查依赖..." -ForegroundColor Yellow

if (-not (Test-Path "webui\server\node_modules")) {
    Write-Host "安装后端依赖..." -ForegroundColor Yellow
    Set-Location webui\server
    npm install
    Set-Location ..\..
}

if (-not (Test-Path "webui\client\node_modules")) {
    Write-Host "安装前端依赖..." -ForegroundColor Yellow
    Set-Location webui\client
    npm install
    Set-Location ..\..
}

Write-Host "✓ 依赖检查完成" -ForegroundColor Green

# 创建必要目录
Write-Host ""
Write-Host "[3/5] 创建必要目录..." -ForegroundColor Yellow
$dirs = @("samples\uploads", "nlp", "clean", "output")
foreach ($dir in $dirs) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        Write-Host "✓ 创建目录: $dir" -ForegroundColor Green
    }
}

# 检查端口占用
Write-Host ""
Write-Host "[4/5] 检查端口..." -ForegroundColor Yellow

$port6988 = Get-NetTCPConnection -LocalPort 6988 -ErrorAction SilentlyContinue
$port36889 = Get-NetTCPConnection -LocalPort 36889 -ErrorAction SilentlyContinue

if ($port6988) {
    Write-Host "⚠ 端口 6988 已被占用，尝试终止..." -ForegroundColor Yellow
    $pid = $port6988.OwningProcess
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

if ($port36889) {
    Write-Host "⚠ 端口 36889 已被占用，尝试终止..." -ForegroundColor Yellow
    $pid = $port36889.OwningProcess
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
}

Write-Host "✓ 端口检查完成" -ForegroundColor Green

# 启动服务
Write-Host ""
Write-Host "[5/5] 启动服务..." -ForegroundColor Yellow
Write-Host ""

# 启动后端
Write-Host "启动后端服务器 (http://localhost:6988)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\webui\server'; npm run dev"
Start-Sleep -Seconds 3

# 启动前端
Write-Host "启动前端服务器 (http://localhost:36889)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\webui\client'; npm run dev"
Start-Sleep -Seconds 3

# 运行测试
Write-Host ""
Write-Host "运行功能测试..." -ForegroundColor Cyan
Start-Sleep -Seconds 2
node webui\test-upload.js

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "✓ WebUI 启动完成！" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "前端地址: http://localhost:36889" -ForegroundColor Yellow
Write-Host "后端地址: http://localhost:6988" -ForegroundColor Yellow
Write-Host ""
Write-Host "提示:" -ForegroundColor Cyan
Write-Host "- 两个新窗口已打开，显示前后端日志" -ForegroundColor White
Write-Host "- 关闭这些窗口即可停止服务" -ForegroundColor White
Write-Host "- 如遇问题，请查看 webui\TROUBLESHOOTING.md" -ForegroundColor White
Write-Host ""
Write-Host "按任意键打开浏览器..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# 打开浏览器
Start-Process "http://localhost:36889"

Write-Host ""
Write-Host "浏览器已打开，祝使用愉快！" -ForegroundColor Green
Write-Host ""

@echo off
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -like '*prodServer.mjs*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force; Write-Host 'Stopped TradeCraft server PID' $_.ProcessId }"
echo Done.

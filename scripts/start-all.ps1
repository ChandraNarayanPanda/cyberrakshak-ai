Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\ai-service; .venv\Scripts\Activate.ps1; uvicorn app.main:app --port 8000'
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\backend; npm run dev'
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\frontend; npm run dev'
Start-Sleep -Seconds 8
Start-Process chrome 'http://localhost:5173'

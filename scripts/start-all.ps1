# Starts everything for local development: database, AI service, backend, website.

# 1. Local database (PGlite, no Docker needed), only if backend/.env points to it.
if (Select-String -Path 'C:\CyberRakshak\backend\.env' -Pattern '127\.0\.0\.1:54329' -Quiet) {
    Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\backend; npm run db:local'
    Start-Sleep -Seconds 4
}

# 2. AI service, backend and website, each in its own window.
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\ai-service; .venv\Scripts\Activate.ps1; uvicorn app.main:app --port 8000'
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\backend; npm run dev'
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\frontend; npm run dev'
Start-Sleep -Seconds 8
Start-Process 'http://localhost:5173'

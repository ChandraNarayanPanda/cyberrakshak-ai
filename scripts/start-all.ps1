# Starts everything for local development: database, AI service, backend, website.

# 1. Local MongoDB in Docker (only reachable from this computer). Needs Docker Desktop.
if (-not (docker ps --filter "name=cyberrakshak-mongo" --filter "status=running" --format '{{.Names}}' 2>$null)) {
    if (docker ps -a --filter "name=cyberrakshak-mongo" --format '{{.Names}}' 2>$null) {
        docker start cyberrakshak-mongo | Out-Null
    } else {
        docker run -d --name cyberrakshak-mongo -p 127.0.0.1:27017:27017 -v cyberrakshak-mongo-data:/data/db --restart unless-stopped mongo:8 | Out-Null
    }
}

# 2. AI service, backend and website, each in its own window.
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\ai-service; .venv\Scripts\Activate.ps1; uvicorn app.main:app --port 8000'
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\backend; npm run dev'
Start-Process powershell -ArgumentList '-NoExit','-Command','cd C:\CyberRakshak\frontend; npm run dev'
Start-Sleep -Seconds 8
Start-Process 'http://localhost:5173'

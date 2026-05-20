# One-click PowerShell starter for TimeChess RTS
# Installs deps, starts dev server, and automatically opens the browser

$nodeDir = "C:\Program Files\nodejs\"
$npmCmd = Join-Path $nodeDir "npm.cmd"
$projectRoot = $PSScriptRoot
$port = 3000
$browserUrl = "http://localhost:$port"

if (-not (Test-Path $npmCmd)) {
	throw "npm.cmd not found at $npmCmd. Please install Node.js or update the path in run_dev.ps1."
}

$env:Path = "$nodeDir;$env:Path"
Set-Location -Path $projectRoot

Write-Host "Installing dependencies (if needed)..."
& $npmCmd install

Write-Host "Starting Next.js dev server..."
$process = Start-Process -FilePath $npmCmd -ArgumentList "run", "dev" -NoNewWindow -PassThru

Write-Host "Waiting for server to be ready..."
$attempt = 0
while ($attempt -lt 60) {
    try {
        $response = Invoke-WebRequest -Uri $browserUrl -UseBasicParsing -ErrorAction Stop
        Write-Host "Server is ready! Opening browser..."
        Start-Process $browserUrl
        break
    }
    catch {
        $attempt++
        Start-Sleep -Milliseconds 500
    }
}

if ($attempt -eq 60) {
    Write-Host "Server startup timeout, but attempting to open browser anyway..."
    Start-Process $browserUrl
}

Write-Host "Dev server is running. Press Ctrl+C to stop."
$process.WaitForExit()

Write-Host "Waiting for server to start..."
$maxAttempts = 120
$attempt = 0
while ($attempt -lt $maxAttempts) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:11434/api/tags" -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host "Server is up!"
            break
        }
    } catch {
        # Ignore and try again
    }
    Start-Sleep -Seconds 5
    $attempt++
}

if ($attempt -ge $maxAttempts) {
    Write-Host "Timeout waiting for server."
    exit 1
}

Write-Host "Sending chat request to model..."
$body = @{
    model = "Qwen/Qwen3.5-0.8B"
    messages = @(
        @{ role = "user"; content = "Hello! Are you there?" }
    )
} | ConvertTo-Json -Depth 5

try {
    $response = Invoke-RestMethod -Uri "http://localhost:11434/api/chat" -Method POST -Body $body -ContentType "application/json" -TimeoutSec 120
    Write-Host "Response received:"
    Write-Host $response.message.content
} catch {
    Write-Host "Error during chat request:"
    Write-Host $_.Exception.Message
}

$json = [System.IO.File]::ReadAllText("C:\Users\ASUS\Desktop\java\mqttai\fault-cases.json", [System.Text.Encoding]::UTF8)
$bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
$result = Invoke-RestMethod -Uri "http://localhost:8080/api/knowledge/fault-case/batch" -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes
$result | ConvertTo-Json

# Batch send simulated device data to MQTT AI Analyzer
$baseUrl = "http://localhost:8080/api/data/collect/batch"

function Get-TimeSeriesData {
    param([string]$sourceId, [string]$dataType, [string]$unit, [double]$baseValue, [double]$normalVariation, [hashtable[]]$anomalies)
    $records = @()
    $now = Get-Date
    for ($h = 168; $h -ge 0; $h--) {
        $timestamp = $now.AddHours(-$h).ToString("yyyy-MM-ddTHH:mm:ss")
        $isAnomaly = $false
        $anomalyValue = 0
        foreach ($a in $anomalies) { if ($a.hour -eq $h) { $isAnomaly = $true; $anomalyValue = $a.value; break } }
        if ($isAnomaly) { $value = $anomalyValue }
        else {
            $random = (Get-Random -Minimum (-$normalVariation * 100) -Maximum ($normalVariation * 100)) / 100
            $value = [math]::Round($baseValue + $random, 2)
        }
        $records += @{ sourceId=$sourceId; dataType=$dataType; value=$value; unit=$unit; timestamp=$timestamp }
    }
    return $records
}

Write-Host "=== Generating simulated device data ===" -ForegroundColor Cyan

# 1. Motor temperature (with overheat anomaly ~24h ago)
$motorTemp = Get-TimeSeriesData -sourceId "motor-001" -dataType "temperature" -unit "C" -baseValue 45 -normalVariation 5 -anomalies @(@{hour=24;value=78.5},@{hour=23;value=82.3},@{hour=22;value=85.1},@{hour=21;value=87.6},@{hour=20;value=83.2},@{hour=19;value=76.8},@{hour=12;value=72.4},@{hour=8;value=74.1})

# 2. Motor vibration (synced with temperature anomaly)
$motorVib = Get-TimeSeriesData -sourceId "motor-001" -dataType "vibration" -unit "mm/s" -baseValue 2.5 -normalVariation 0.8 -anomalies @(@{hour=24;value=7.2},@{hour=23;value=8.1},@{hour=22;value=8.5},@{hour=21;value=9.0},@{hour=20;value=7.8},@{hour=19;value=6.5},@{hour=12;value=6.8},@{hour=8;value=7.0})

# 3. Workshop humidity (exceeded threshold ~48h ago)
$humidity = Get-TimeSeriesData -sourceId "workshop-env-01" -dataType "humidity" -unit "%RH" -baseValue 45 -normalVariation 8 -anomalies @(@{hour=48;value=78.0},@{hour=47;value=80.5},@{hour=46;value=83.2},@{hour=45;value=85.7},@{hour=44;value=84.1},@{hour=43;value=81.0},@{hour=42;value=76.5})

# 4. Compressor pressure (pressure drop ~36h ago)
$pressure = Get-TimeSeriesData -sourceId "compressor-01" -dataType "pressure" -unit "MPa" -baseValue 0.8 -normalVariation 0.05 -anomalies @(@{hour=36;value=0.62},@{hour=35;value=0.58},@{hour=34;value=0.55},@{hour=33;value=0.52},@{hour=32;value=0.50},@{hour=31;value=0.54},@{hour=30;value=0.60})

# 5. VFD current (oscillation ~60h ago)
$current = Get-TimeSeriesData -sourceId "vfd-pump-01" -dataType "current" -unit "A" -baseValue 22 -normalVariation 2 -anomalies @(@{hour=60;value=28.5},@{hour=59;value=15.2},@{hour=58;value=30.1},@{hour=57;value=14.8},@{hour=56;value=29.3},@{hour=55;value=16.0},@{hour=54;value=27.8},@{hour=53;value=18.5})

# 6. Gateway network latency (spike ~72h ago)
$latency = Get-TimeSeriesData -sourceId "gateway-01" -dataType "network_latency" -unit "ms" -baseValue 50 -normalVariation 20 -anomalies @(@{hour=72;value=850},@{hour=71;value=1200},@{hour=70;value=2500},@{hour=69;value=5000},@{hour=68;value=3200},@{hour=67;value=1800},@{hour=66;value=950},@{hour=65;value=600})

Write-Host "Sending data to server..." -ForegroundColor Cyan

$allData = @(
    @{name="motor-temperature"; data=$motorTemp},
    @{name="motor-vibration"; data=$motorVib},
    @{name="workshop-humidity"; data=$humidity},
    @{name="compressor-pressure"; data=$pressure},
    @{name="vfd-current"; data=$current},
    @{name="gateway-latency"; data=$latency}
)

$totalSent = 0
foreach ($dataset in $allData) {
    $name = $dataset.name
    $data = $dataset.data
    $batchSize = 50
    for ($i = 0; $i -lt $data.Count; $i += $batchSize) {
        $end = [math]::Min($i + $batchSize, $data.Count)
        $batch = $data[$i..($end-1)]
        $json = $batch | ConvertTo-Json -Depth 3
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($json)
        try {
            Invoke-RestMethod -Uri $baseUrl -Method Post -ContentType "application/json; charset=utf-8" -Body $bytes | Out-Null
            $totalSent += $batch.Count
        } catch { Write-Host "  FAILED: $_" -ForegroundColor Red }
    }
    Write-Host "  OK: $name - $($data.Count) records sent" -ForegroundColor Green
}

Write-Host ""
Write-Host "=== Done! Total: $totalSent records ===" -ForegroundColor Cyan
Write-Host "Data types: temperature, vibration, humidity, pressure, current, network_latency" -ForegroundColor Gray
Write-Host "Sources: motor-001, workshop-env-01, compressor-01, vfd-pump-01, gateway-01" -ForegroundColor Gray
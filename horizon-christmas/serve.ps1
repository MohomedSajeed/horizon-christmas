# Horizon Campus 3D Christmas Tree — Local Server + Ornaments, Moderation & Custom Wishes API
# Run in PowerShell: .\serve.ps1
param(
  [int]$Port = 8090
)

$root = $PSScriptRoot
$dataDir = Join-Path $root "data"
$dataFile = Join-Path $dataDir "ornaments.json"
$modLogFile = Join-Path $dataDir "moderation-log.json"
$wishesFile = Join-Path $dataDir "wishes.json"

if (-not (Test-Path $dataDir)) {
  New-Item -ItemType Directory -Path $dataDir -Force | Out-Null
}
if (-not (Test-Path $dataFile)) {
  [System.IO.File]::WriteAllText($dataFile, "[]", [System.Text.Encoding]::UTF8)
}
if (-not (Test-Path $modLogFile)) {
  [System.IO.File]::WriteAllText($modLogFile, "[]", [System.Text.Encoding]::UTF8)
}
if (-not (Test-Path $wishesFile)) {
  $defaultWishes = @(
    "Wishing you a peaceful Christmas and a rewarding year ahead, {name}. Thank you for being part of the Horizon Campus community.",
    "Warmest season's greetings, {name}. May the holidays bring quiet rest, time with the people you love, and fresh energy for 2027.",
    "Dear {name}, thank you for helping decorate our campus tree. May your coming year be filled with curiosity, growth, and proud milestones.",
    "Merry Christmas, {name}. From everyone at Horizon Campus, we wish you joy this season and every success in the chapters ahead.",
    "May this festive season bring warmth to your home and clarity to your goals, {name}. Happy holidays from Horizon Campus.",
    "Dear {name}, may the year ahead reward your hard work with new opportunities, lasting friendships, and meaningful achievements.",
    "Season's greetings, {name}. Take a moment to celebrate everything you accomplished this year — the Horizon Campus family is proud of you.",
    "Wishing you and your family a bright, joyful Christmas and a healthy, inspiring New Year, {name}.",
    "Dear {name}, thank you for adding your personal touch to the Horizon Campus tree. May your holidays be restful and memorable.",
    "Merry Christmas and Happy New Year, {name}. May every step you take at Horizon Campus lead you closer to your ambitions."
  )
  [System.IO.File]::WriteAllText($wishesFile, ($defaultWishes | ConvertTo-Json -Compress), [System.Text.Encoding]::UTF8)
}

$bannedTerms = @(
  "fuck","shit","bitch","asshole","bastard","dick","pussy","cunt","whore","slut",
  "faggot","retard","nigger","nigga","crap","damn you","go to hell","kill yourself",
  "kys","die","hate you","stupid","idiot","moron","loser","ugly","trash","sucks",
  "worst campus","scam","fake","bullshit","motherfucker","wtf","stfu","porn","sex",
  "nude","drugs","suicide","bomb","terror","attack","murder","rape","harass","bully",
  "huththa","pakaya","ponnaya","balla","wesige","kariya","paka"
)

function Test-ContentSafe([string]$text) {
  if ([string]::IsNullOrWhiteSpace($text)) {
    return @{ safe = $true; reason = "" }
  }
  $norm = $text.ToLowerInvariant()
  $norm = $norm -replace '[@4]', 'a' -replace '[3]', 'e' -replace '[1!|]', 'i' -replace '[0]', 'o' -replace '[$5]', 's' -replace '[7]', 't'
  $collapsed = [regex]::Replace($norm, '(.)\1{2,}', '$1$1')

  foreach ($term in $bannedTerms) {
    $escaped = [regex]::Escape($term)
    if ($term.Contains(" ")) {
      if ($collapsed -match $escaped -or $norm -match $escaped) {
        return @{ safe = $false; reason = "Contains inappropriate or negative wording" }
      }
    } else {
      if ($collapsed -match "\b$escaped\b" -or $norm -match "\b$escaped\b") {
        return @{ safe = $false; reason = "Contains inappropriate or negative wording" }
      }
    }
  }

  if ($norm -match 'https?://|www\.|\.com|\.xyz|telegram|t\.me') {
    return @{ safe = $false; reason = "External links are not allowed on ornaments" }
  }

  return @{ safe = $true; reason = "" }
}

function Read-JsonList([string]$filePath) {
  $list = New-Object System.Collections.ArrayList
  if (Test-Path $filePath) {
    $raw = [System.IO.File]::ReadAllText($filePath, [System.Text.Encoding]::UTF8)
    if (-not [string]::IsNullOrWhiteSpace($raw)) {
      $parsed = $raw | ConvertFrom-Json
      if ($null -ne $parsed) {
        if ($parsed -is [System.Array]) {
          foreach ($item in $parsed) { [void]$list.Add($item) }
        } else {
          [void]$list.Add($parsed)
        }
      }
    }
  }
  return ,$list
}

function Write-JsonList([string]$filePath, $list) {
  $count = if ($null -eq $list) { 0 } else { $list.Count }
  $jsonOut = if ($count -eq 0) {
    "[]"
  } elseif ($count -eq 1) {
    "[" + ($list[0] | ConvertTo-Json -Depth 12 -Compress) + "]"
  } else {
    ($list.ToArray() | ConvertTo-Json -Depth 12 -Compress)
  }
  [System.IO.File]::WriteAllText($filePath, $jsonOut, [System.Text.Encoding]::UTF8)
}

function Log-BlockedAttempt([string]$name, [string]$note, [string]$reason) {
  $logs = Read-JsonList $modLogFile
  [void]$logs.Add([PSCustomObject]@{
    timestamp = (Get-Date).ToString("o")
    studentName = $name
    note = $note
    reason = $reason
  })
  while ($logs.Count -gt 100) { $logs.RemoveAt(0) }
  Write-JsonList $modLogFile $logs
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

Write-Host ""
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  Horizon Campus 3D Christmas Tree Server is LIVE" -ForegroundColor Green
Write-Host "  Open: http://localhost:$Port/" -ForegroundColor Yellow
Write-Host "  Admin Login PIN: horizon2026" -ForegroundColor DarkCyan
Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host ""

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
  ".webp" = "image/webp"
  ".ico"  = "image/x-icon"
  ".woff2"= "font/woff2"
}

function Send-Json($res, $jsonString, [int]$status = 200) {
  $res.StatusCode = $status
  $res.ContentType = "application/json; charset=utf-8"
  $res.Headers.Add("Cache-Control", "no-store")
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($jsonString)
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response
    $path = $req.Url.AbsolutePath

    try {
      # GET /api/ornaments
      if ($path -eq "/api/ornaments" -and $req.HttpMethod -eq "GET") {
        $raw = [System.IO.File]::ReadAllText($dataFile, [System.Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($raw)) { $raw = "[]" }
        Send-Json $res $raw 200
        $res.Close()
        continue
      }

      # GET /api/moderation/log
      if ($path -eq "/api/moderation/log" -and $req.HttpMethod -eq "GET") {
        $raw = [System.IO.File]::ReadAllText($modLogFile, [System.Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($raw)) { $raw = "[]" }
        Send-Json $res $raw 200
        $res.Close()
        continue
      }

      # GET /api/wishes (custom admin-managed wishes list)
      if ($path -eq "/api/wishes" -and $req.HttpMethod -eq "GET") {
        $raw = [System.IO.File]::ReadAllText($wishesFile, [System.Text.Encoding]::UTF8)
        if ([string]::IsNullOrWhiteSpace($raw)) { $raw = "[]" }
        Send-Json $res $raw 200
        $res.Close()
        continue
      }

      # POST /api/wishes (add one wish or replace list)
      if ($path -eq "/api/wishes" -and $req.HttpMethod -eq "POST") {
        $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
        $body = $reader.ReadToEnd()
        $reader.Close()
        $payload = $body | ConvertFrom-Json

        $wishes = Read-JsonList $wishesFile
        if ($null -ne $payload.text -and -not [string]::IsNullOrWhiteSpace([string]$payload.text)) {
          [void]$wishes.Add(([string]$payload.text).Trim())
          Write-JsonList $wishesFile $wishes
          Send-Json $res '{"ok":true}' 201
        } else {
          Send-Json $res '{"ok":false,"error":"Wish text required"}' 400
        }
        $res.Close()
        continue
      }

      # DELETE /api/wishes/<index>
      if ($path -match '^/api/wishes/(\d+)$' -and $req.HttpMethod -eq "DELETE") {
        $idx = [int]$Matches[1]
        $wishes = Read-JsonList $wishesFile
        if ($idx -ge 0 -and $idx -lt $wishes.Count) {
          $wishes.RemoveAt($idx)
          Write-JsonList $wishesFile $wishes
        }
        Send-Json $res '{"ok":true}' 200
        $res.Close()
        continue
      }

      # POST /api/ornaments (single or batch of up to 3, with server moderation)
      if ($path -eq "/api/ornaments" -and $req.HttpMethod -eq "POST") {
        $reader = New-Object System.IO.StreamReader($req.InputStream, [System.Text.Encoding]::UTF8)
        $body = $reader.ReadToEnd()
        $reader.Close()

        $incoming = $body | ConvertFrom-Json
        $itemsToAdd = New-Object System.Collections.ArrayList
        if ($incoming -is [System.Array]) {
          foreach ($it in $incoming) { [void]$itemsToAdd.Add($it) }
        } elseif ($null -ne $incoming) {
          [void]$itemsToAdd.Add($incoming)
        }

        $blocked = $false
        foreach ($item in $itemsToAdd) {
          $nCheck = Test-ContentSafe ([string]$item.studentName)
          $mCheck = Test-ContentSafe ([string]$item.note)
          $iCheck = Test-ContentSafe ([string]$item.config.initials)

          if (-not $nCheck.safe -or -not $mCheck.safe -or -not $iCheck.safe) {
            $reason = if (-not $nCheck.safe) { $nCheck.reason } elseif (-not $mCheck.safe) { $mCheck.reason } else { $iCheck.reason }
            Log-BlockedAttempt ([string]$item.studentName) ([string]$item.note) $reason
            $errObj = @{ ok = $false; flagged = $true; error = "Please keep your name and holiday wish positive and respectful. ($reason)" } | ConvertTo-Json -Compress
            Send-Json $res $errObj 400
            $res.Close()
            $blocked = $true
            break
          }
        }
        if ($blocked) { continue }

        $list = Read-JsonList $dataFile
        foreach ($item in $itemsToAdd) {
          [void]$list.Add($item)
        }
        Write-JsonList $dataFile $list
        Send-Json $res '{"ok":true}' 201
        $res.Close()
        continue
      }

      # DELETE /api/ornaments/<id>
      if ($path -match '^/api/ornaments/([^/]+)$' -and $req.HttpMethod -eq "DELETE") {
        $targetId = [Uri]::UnescapeDataString($Matches[1])
        $list = Read-JsonList $dataFile
        $kept = New-Object System.Collections.ArrayList
        $removed = $false
        foreach ($item in $list) {
          if ([string]$item.id -eq $targetId) {
            $removed = $true
          } else {
            [void]$kept.Add($item)
          }
        }
        Write-JsonList $dataFile $kept
        $respJson = (@{ ok = $true; removed = $removed; id = $targetId } | ConvertTo-Json -Compress)
        Send-Json $res $respJson 200
        $res.Close()
        continue
      }

      # DELETE /api/ornaments
      if ($path -eq "/api/ornaments" -and $req.HttpMethod -eq "DELETE") {
        [System.IO.File]::WriteAllText($dataFile, "[]", [System.Text.Encoding]::UTF8)
        Send-Json $res '{"ok":true,"cleared":true}' 200
        $res.Close()
        continue
      }

      # Static file serving
      $reqPath = [Uri]::UnescapeDataString($path.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($reqPath)) { $reqPath = "index.html" }
      $safePath = ($reqPath -replace '/', '\').TrimStart('\')
      $filePath = Join-Path $root $safePath

      if ((Test-Path $filePath) -and -not (Get-Item $filePath).PSIsContainer) {
        $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
        $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
        $bytes = [System.IO.File]::ReadAllBytes($filePath)
        $res.ContentLength64 = $bytes.Length
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
        $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $res.OutputStream.Write($msg, 0, $msg.Length)
      }
    } catch {
      $res.StatusCode = 500
      $errJson = '{"error":"Server error"}'
      $bytes = [System.Text.Encoding]::UTF8.GetBytes($errJson)
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    } finally {
      $res.Close()
    }
  }
} finally {
  $listener.Stop()
}

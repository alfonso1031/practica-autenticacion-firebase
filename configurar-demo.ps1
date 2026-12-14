$ErrorActionPreference = 'Stop'
$rutaEnv = Join-Path $PSScriptRoot '.env'
$lineas = if (Test-Path -LiteralPath $rutaEnv) { @(Get-Content -LiteralPath $rutaEnv) } else { @() }
$generadas = @{}

foreach ($nombre in @('PRACTICA_CLAVE_ESTUDIANTE', 'PRACTICA_CLAVE_ADMINISTRADOR')) {
    $encontrada = $lineas | Where-Object { $_ -match "^$nombre=" } | Select-Object -First 1
    if (-not $encontrada) {
        $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
        $bytes = New-Object byte[] 24
        $rng.GetBytes($bytes)
        $rng.Dispose()
        $valor = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
        $lineas += "$nombre=$valor"
        $generadas[$nombre] = $valor
    }
}

$utf8SinBOM = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllLines($rutaEnv, [string[]]$lineas, $utf8SinBOM)

if ($generadas.Count -gt 0) {
    Write-Host 'Credenciales locales para el emulador (guárdalas para iniciar sesión):'
    if ($generadas.ContainsKey('PRACTICA_CLAVE_ESTUDIANTE')) {
        Write-Host "Estudiante | estudiante@ejemplo.com | $($generadas['PRACTICA_CLAVE_ESTUDIANTE'])"
    }
    if ($generadas.ContainsKey('PRACTICA_CLAVE_ADMINISTRADOR')) {
        Write-Host "Administrador | admin@ejemplo.com | $($generadas['PRACTICA_CLAVE_ADMINISTRADOR'])"
    }
} else {
    Write-Host 'Las credenciales locales ya existen y se conservaron en .env.'
}

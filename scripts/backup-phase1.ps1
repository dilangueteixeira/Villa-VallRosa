[CmdletBinding()]
param(
    [string]$ProjectRef = 'vqitkzqoqibxbdxpoaiv',
    [string]$LocalBackupRoot = '',
    [string]$OneDriveBackupRoot = ''
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($LocalBackupRoot)) {
    $LocalBackupRoot = Join-Path $env:USERPROFILE 'Documents\Backup\Villa-ValRosa'
}
if ([string]::IsNullOrWhiteSpace($OneDriveBackupRoot)) {
    $OneDriveBackupRoot = Join-Path $env:USERPROFILE 'OneDrive\Backups\Villa-ValRosa'
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$localDriveRoot = [System.IO.Path]::GetPathRoot([System.IO.Path]::GetFullPath($LocalBackupRoot))
if ($localDriveRoot -notmatch '^[A-Za-z]:\\$') {
    throw 'A pasta local do backup tem de estar num disco local Windows cifrado.'
}
$localMountPoint = $localDriveRoot.Substring(0, 2)
$supabaseCommand = Get-Command supabase -ErrorAction Stop
$gpgCommand = Get-Command gpg -ErrorAction Stop
$gitCommand = Get-Command git -ErrorAction Stop

try {
    $volume = Get-BitLockerVolume -MountPoint $localMountPoint -ErrorAction Stop
} catch {
    throw "Não consegui confirmar a cifragem de $localMountPoint. Executa este script numa sessão PowerShell elevada e confirma o estado do BitLocker. Nenhum dump foi criado."
}

if ($volume.ProtectionStatus.ToString() -ne 'On' -or [int]$volume.EncryptionPercentage -lt 100) {
    throw "O disco $localMountPoint tem de estar cifrado a 100% e com Protection On antes de criar dumps com dados pessoais. Nenhum dump foi criado."
}
if (Test-Path Env:SUPABASE_DB_PASSWORD) {
    throw 'Remove a variável SUPABASE_DB_PASSWORD do ambiente antes de executar esta rotina; a password será pedida localmente.'
}

if (-not (Test-Path -LiteralPath (Split-Path -Parent $OneDriveBackupRoot) -PathType Container)) {
    throw "Não encontrei a pasta OneDrive esperada. Confirma a sincronização do OneDrive ou indica o caminho com -OneDriveBackupRoot."
}

$gitStatus = & $gitCommand.Source -C $repoRoot status --porcelain
if ($LASTEXITCODE -ne 0) {
    throw 'Não consegui verificar o estado do repositório Git.'
}
if (-not [string]::IsNullOrWhiteSpace(($gitStatus | Out-String).Trim())) {
    throw 'O repositório tem alterações por guardar. Faz commit primeiro para o snapshot conter uma versão identificável.'
}

$commit = (& $gitCommand.Source -C $repoRoot rev-parse HEAD).Trim()
if ($LASTEXITCODE -ne 0) {
    throw 'Não consegui identificar o commit do snapshot.'
}
$runId = Get-Date -Format 'yyyy-MM-dd_HHmmss'
$localRunRoot = Join-Path $LocalBackupRoot $runId
$cloudRunRoot = Join-Path $OneDriveBackupRoot $runId
$stageRoot = Join-Path $localRunRoot 'staging'

if (Test-Path -LiteralPath $localRunRoot) {
    throw "A pasta de backup local já existe: $localRunRoot"
}
if (Test-Path -LiteralPath $cloudRunRoot) {
    throw "A pasta de backup no OneDrive já existe: $cloudRunRoot"
}

$null = New-Item -ItemType Directory -Path $stageRoot -Force
$sourceZip = Join-Path $stageRoot 'villa-valrosa-source.zip'
$schemaDump = Join-Path $stageRoot 'database-schema.sql'
$dataDump = Join-Path $stageRoot 'database-data.sql'
$rolesDump = Join-Path $stageRoot 'database-roles.sql'
$bundleZip = Join-Path $stageRoot 'villa-valrosa-backup.zip'
$verifiedZip = Join-Path $stageRoot 'verified-backup.zip'
$encryptedFile = Join-Path $localRunRoot "Villa-ValRosa-$runId.zip.gpg"
$manifestFile = Join-Path $localRunRoot 'MANIFEST.txt'
$localBackupVerified = $false

try {
    & $gitCommand.Source -C $repoRoot archive --format=zip "--output=$sourceZip" HEAD
    if ($LASTEXITCODE -ne 0) {
        throw 'A criação do snapshot do código falhou.'
    }

    Write-Host 'A CLI vai pedir uma password opcional para validar a ligação. Carrega Enter para não a guardar na credencial local da CLI.'
    & $supabaseCommand.Source link --project-ref $ProjectRef
    if ($LASTEXITCODE -ne 0) {
        throw 'A ligação local à base Supabase falhou.'
    }

    Write-Host 'A seguir, escreve a password da base. A prompt segura não mostra caracteres nem asteriscos.'
    $secureDbPassword = Read-Host 'Password da base Supabase' -AsSecureString
    if ($secureDbPassword.Length -eq 0) {
        $secureDbPassword.Dispose()
        throw 'A password chegou vazia. Esta prompt não mostra caracteres nem asteriscos; escreve a password e prime Enter.'
    }
    $passwordPointer = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureDbPassword)
    $dbPassword = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    try {
        $env:SUPABASE_DB_PASSWORD = $dbPassword
        & $supabaseCommand.Source db dump --linked --file $schemaDump
        if ($LASTEXITCODE -ne 0) { throw 'A exportação do esquema falhou.' }
        & $supabaseCommand.Source db dump --linked --data-only --file $dataDump
        if ($LASTEXITCODE -ne 0) { throw 'A exportação dos dados falhou.' }
        & $supabaseCommand.Source db dump --linked --role-only --file $rolesDump
        if ($LASTEXITCODE -ne 0) { throw 'A exportação das roles personalizadas falhou.' }
    } finally {
        Remove-Item Env:\SUPABASE_DB_PASSWORD -ErrorAction SilentlyContinue
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
        $dbPassword = $null
        $secureDbPassword.Dispose()
    }

    foreach ($dump in @($schemaDump, $dataDump)) {
        if (-not (Test-Path -LiteralPath $dump -PathType Leaf) -or (Get-Item -LiteralPath $dump).Length -eq 0) {
            throw "O ficheiro esperado não foi criado ou está vazio: $dump"
        }
    }
    if (-not (Test-Path -LiteralPath $rolesDump -PathType Leaf) -or (Get-Item -LiteralPath $rolesDump).Length -eq 0) {
        Set-Content -LiteralPath $rolesDump -Value '-- Nenhuma role personalizada exportada.' -Encoding utf8
    }

    Compress-Archive -LiteralPath @($sourceZip, $schemaDump, $dataDump, $rolesDump) -DestinationPath $bundleZip -CompressionLevel Optimal
    if (-not (Test-Path -LiteralPath $bundleZip -PathType Leaf)) {
        throw 'A preparação do pacote de backup falhou.'
    }

    Write-Host 'O GPG vai pedir uma frase secreta. Escolhe uma frase forte e guarda-a fora do computador e do OneDrive, por exemplo num gestor de passwords.'
    & $gpgCommand.Source --symmetric --cipher-algo AES256 --output $encryptedFile $bundleZip
    if ($LASTEXITCODE -ne 0) {
        throw 'A cifragem GPG falhou.'
    }

    Write-Host 'O GPG vai pedir novamente a frase secreta para verificar o arquivo cifrado.'
    & $gpgCommand.Source --decrypt --output $verifiedZip $encryptedFile
    if ($LASTEXITCODE -ne 0) {
        throw 'A verificação do arquivo cifrado falhou.'
    }
    $bundleHash = (Get-FileHash -LiteralPath $bundleZip -Algorithm SHA256).Hash
    $verifiedHash = (Get-FileHash -LiteralPath $verifiedZip -Algorithm SHA256).Hash
    if ($bundleHash -ne $verifiedHash) {
        throw 'O conteúdo decifrado não corresponde ao pacote original.'
    }
    $localBackupVerified = $true

    $encryptedHash = (Get-FileHash -LiteralPath $encryptedFile -Algorithm SHA256).Hash
    $encryptedSize = (Get-Item -LiteralPath $encryptedFile).Length
    $manifest = @(
        'Villa ValRosa — backup cifrado',
        "Data local: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')",
        "Projeto Supabase: $ProjectRef",
        "Commit do código: $commit",
        "Arquivo: $(Split-Path -Leaf $encryptedFile)",
        "Tamanho: $encryptedSize bytes",
        "SHA-256: $encryptedHash",
        'Conteúdo: snapshot do código, esquema SQL, dados SQL e roles personalizadas.',
        'Auth e Storage geridos pelo Supabase não fazem parte dos dumps da CLI.'
    )
    Set-Content -LiteralPath $manifestFile -Value $manifest -Encoding utf8

    $null = New-Item -ItemType Directory -Path $cloudRunRoot -Force
    $cloudArchive = Join-Path $cloudRunRoot (Split-Path -Leaf $encryptedFile)
    $cloudManifest = Join-Path $cloudRunRoot 'MANIFEST.txt'
    Copy-Item -LiteralPath $encryptedFile -Destination $cloudArchive
    Copy-Item -LiteralPath $manifestFile -Destination $cloudManifest
    $cloudHash = (Get-FileHash -LiteralPath $cloudArchive -Algorithm SHA256).Hash
    if ($cloudHash -ne $encryptedHash) {
        throw 'A cópia do OneDrive não corresponde ao arquivo cifrado local.'
    }

    Write-Host "Backup cifrado local: $encryptedFile"
    Write-Host "Segunda cópia local do OneDrive: $cloudArchive"
    Write-Host "SHA-256: $encryptedHash"
    Write-Host 'Confirma no ícone do OneDrive que a sincronização terminou antes de considerar a segunda cópia concluída.'
} finally {
    if (Test-Path -LiteralPath $stageRoot) {
        $resolvedRunRoot = [System.IO.Path]::GetFullPath($localRunRoot).TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
        $resolvedStageRoot = [System.IO.Path]::GetFullPath($stageRoot)
        if (-not $resolvedStageRoot.StartsWith($resolvedRunRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
            throw 'O caminho temporário saiu da pasta de backup local; interrompi a limpeza por segurança.'
        }
        Remove-Item -LiteralPath $resolvedStageRoot -Recurse -Force
    }
    if (-not $localBackupVerified -and (Test-Path -LiteralPath $encryptedFile)) {
        Remove-Item -LiteralPath $encryptedFile -Force
    }
}

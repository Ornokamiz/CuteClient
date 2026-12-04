#requires -Version 5.1
# Gera a identidade visual fps/pink do CuteClient e o resource pack 26.3.
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

$Root = Split-Path -Parent $PSScriptRoot
$Brand = Join-Path $Root "brand"
$Pack = Join-Path $Root "client\26.3\resourcepacks\CuteClient"
New-Item -ItemType Directory -Force -Path $Brand | Out-Null
New-Item -ItemType Directory -Force -Path $Pack | Out-Null

$C = @{
  Bg1    = [System.Drawing.Color]::FromArgb(255, 18, 8, 24)
  Bg2    = [System.Drawing.Color]::FromArgb(255, 36, 16, 51)
  Bg3    = [System.Drawing.Color]::FromArgb(255, 52, 22, 74)
  Violet = [System.Drawing.Color]::FromArgb(255, 179, 107, 255)
  Pink   = [System.Drawing.Color]::FromArgb(255, 255, 95, 200)
  Soft   = [System.Drawing.Color]::FromArgb(255, 255, 209, 240)
  White  = [System.Drawing.Color]::FromArgb(255, 255, 244, 255)
  Muted  = [System.Drawing.Color]::FromArgb(255, 190, 170, 205)
}

function New-Bitmap([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  return @($bmp, $g)
}

function New-RoundedPath([single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc($x, $y, $d, $d, 180, 90)
  $p.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $p.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $p.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

function Fill-Rounded($g, $brush, [single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-RoundedPath $x $y $w $h $r
  $g.FillPath($brush, $p)
  $p.Dispose()
}

function Stroke-Rounded($g, $pen, [single]$x, [single]$y, [single]$w, [single]$h, [single]$r) {
  $p = New-RoundedPath $x $y $w $h $r
  $g.DrawPath($pen, $p)
  $p.Dispose()
}

function New-LinearBrush([single]$x, [single]$y, [single]$w, [single]$h, $c1, $c2, [single]$angle = 90) {
  $rect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
  $b = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, $c1, $c2, $angle)
  return $b
}

function Draw-CenteredText($g, [string]$text, $font, $brush, [single]$x, [single]$y, [single]$w, [single]$h) {
  $fmt = New-Object System.Drawing.StringFormat
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  # NoClip/NoWrap: evita que o GDI+ corte o texto se ele for maior que o rect.
  $fmt.FormatFlags = [System.Drawing.StringFormatFlags]::NoClip -bor [System.Drawing.StringFormatFlags]::NoWrap
  $rect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
  $g.DrawString($text, $font, $brush, $rect, $fmt)
  $fmt.Dispose()
}

# Retorna sempre uma NOVA fonte, reduzida se necessário para caber no rect.
# O chamador é responsável por descartar a fonte retornada.
function Fit-Font($g, [string]$text, $font, [single]$w, [single]$h, [single]$safety = 0.96) {
  $m = $g.MeasureString($text, $font)
  $maxW = [Math]::Max(1, $w * $safety)
  $maxH = [Math]::Max(1, $h * $safety)
  $scale = 1.0
  if ($m.Width -gt $maxW) { $scale = [Math]::Min($scale, $maxW / $m.Width) }
  if ($m.Height -gt $maxH) { $scale = [Math]::Min($scale, $maxH / $m.Height) }
  $size = [single][Math]::Max(8, $font.Size * $scale)
  return New-Object System.Drawing.Font($font.FontFamily, $size, $font.Style, [System.Drawing.GraphicsUnit]::Pixel)
}

function Draw-GlowText($g, [string]$text, $font, $glow, $fill, [single]$x, [single]$y, [single]$w, [single]$h, [int]$radius = 6) {
  for ($i = $radius; $i -ge 1; $i--) {
    $a = [Math]::Max(4, 26 - ($i * 3))
    $b = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, $glow))
    Draw-CenteredText $g $text $font $b ($x - $i) ($y - $i) ($w + 2 * $i) ($h + 2 * $i)
    Draw-CenteredText $g $text $font $b ($x + $i) ($y + $i) ($w + 2 * $i) ($h + 2 * $i)
    $b.Dispose()
  }
  Draw-CenteredText $g $text $font $fill $x $y $w $h
}

function Save-Png($bmp, $g, [string]$path) {
  $g.Dispose()
  $dir = Split-Path -Parent $path
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

# ---------- icon ----------
$bmp, $g = New-Bitmap 512 512
$bg = New-LinearBrush 0 0 512 512 $C.Bg3 $C.Bg1 60
Fill-Rounded $g $bg 0 0 512 512 96
$bg.Dispose()
$glow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(55, $C.Violet))
$g.FillEllipse($glow, 56, 56, 400, 400)
$glow.Dispose()

# coração
$heart = New-Object System.Drawing.Drawing2D.GraphicsPath
$heart.AddBezier(256, 392, 128, 300, 96, 232, 128, 176)
$heart.AddBezier(128, 176, 160, 120, 232, 128, 256, 184)
$heart.AddBezier(256, 184, 280, 128, 352, 120, 384, 176)
$heart.AddBezier(384, 176, 416, 232, 384, 300, 256, 392)
$heart.CloseFigure()
$hb = New-LinearBrush 100 120 312 280 $C.Pink $C.Violet 70
$g.FillPath($hb, $heart)
$hb.Dispose()
$hp = New-Object System.Drawing.Pen($C.Soft, 7)
$hp.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$g.DrawPath($hp, $heart)
$hp.Dispose()
$heart.Dispose()

$fontIcon = New-Object System.Drawing.Font("Comic Sans MS", 54, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fontIconFit = Fit-Font $g "CuteClient" $fontIcon 512 100
Draw-CenteredText $g "CuteClient" $fontIconFit (New-Object System.Drawing.SolidBrush($C.White)) 0 392 512 100
$fontIconFit.Dispose()
$fontIcon.Dispose()
Save-Png $bmp $g (Join-Path $Brand "cuteclient-icon.png")

# ---------- banner ----------
$bmp, $g = New-Bitmap 1280 360
$bg = New-LinearBrush 0 0 1280 360 $C.Bg3 $C.Bg1 25
$g.FillRectangle($bg, 0, 0, 1280, 360)
$bg.Dispose()
$rnd = New-Object System.Random(7)
for ($i = 0; $i -lt 90; $i++) {
  $x = $rnd.Next(0, 1280); $y = $rnd.Next(0, 360); $s = $rnd.Next(1, 3)
  $a = $rnd.Next(25, 110)
  $b = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb($a, $C.Soft))
  $g.FillEllipse($b, $x, $y, $s, $s)
  $b.Dispose()
}
$glow = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(40, $C.Violet))
$g.FillEllipse($glow, 90, 30, 320, 320)
$g.FillEllipse($glow, 850, 40, 300, 300)
$glow.Dispose()

$fontLogo = New-Object System.Drawing.Font("Comic Sans MS", 104, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fontLogoFit = Fit-Font $g "CuteClient" $fontLogo 800 190
$grad = New-LinearBrush 250 90 800 160 $C.Pink $C.Violet 0
Draw-GlowText $g "CuteClient" $fontLogoFit $C.Pink $grad 240 82 800 190 8
$grad.Dispose()
$fontTag = New-Object System.Drawing.Font("Segoe UI", 26, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$fontTagFit = Fit-Font $g "fast  |  cute  |  fps" $fontTag 800 50
Draw-CenteredText $g "fast  |  cute  |  fps" $fontTagFit (New-Object System.Drawing.SolidBrush($C.Muted)) 240 246 800 50
$fontTagFit.Dispose()
$fontTag.Dispose()
$fontLogoFit.Dispose()
$fontLogo.Dispose()
Save-Png $bmp $g (Join-Path $Brand "cuteclient-banner.png")

# ---------- resource pack ----------
$tex = Join-Path $Pack "assets\minecraft\textures"
New-Item -ItemType Directory -Force -Path (Join-Path $tex "gui\title"), (Join-Path $tex "gui\sprites\widget"), (Join-Path $tex "gui") | Out-Null

# logo do título (1024x256, transparente)
# O jogo (LogoRenderer) trata a textura como 256x64 e desenha 256x44, ou seja,
# só a região superior 44/64 = 176 px de uma textura 1024x256 é visível.
# Por isso o texto TEM que ficar dentro de y=0..176, senão a base é cortada.
$bmp, $g = New-Bitmap 1024 256
$fontTitle = New-Object System.Drawing.Font("Comic Sans MS", 150, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$grad = New-LinearBrush 100 6 824 164 $C.Pink $C.Violet 0
Draw-GlowText $g "CuteClient" $fontTitle $C.Pink $grad 0 0 1024 176 10
$grad.Dispose()
$fontTitle.Dispose()
Save-Png $bmp $g (Join-Path $tex "gui\title\minecraft.png")

# edição (512x64, transparente)
# O jogo amostra 128x16 e desenha 128x14, ou seja, só os primeiros 14/16 da
# altura (top 56 px de 64). Desenhe dentro de y=0..56.
$bmp, $g = New-Bitmap 512 64
$fontEd = New-Object System.Drawing.Font("Segoe UI", 30, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
$fontEdFit = Fit-Font $g "FPS EDITION" $fontEd 512 56
Draw-CenteredText $g "FPS EDITION" $fontEdFit (New-Object System.Drawing.SolidBrush($C.Pink)) 0 0 512 56
$fontEdFit.Dispose()
$fontEd.Dispose()
Save-Png $bmp $g (Join-Path $tex "gui\title\edition.png")

# botões 200x20
function New-Button([string]$name, $top, $bottom, $border, $inner) {
  $bmp, $g = New-Bitmap 200 20
  $fill = New-LinearBrush 0 0 200 20 $top $bottom 90
  Fill-Rounded $g $fill 0.5 0.5 199 19 4
  $fill.Dispose()
  $pen = New-Object System.Drawing.Pen($border, 1)
  Stroke-Rounded $g $pen 0.5 0.5 199 19 4
  $pen.Dispose()
  $pen2 = New-Object System.Drawing.Pen($inner, 1)
  $g.DrawLine($pen2, 5, 2, 195, 2)
  $pen2.Dispose()
  Save-Png $bmp $g (Join-Path $tex "gui\sprites\widget\$name.png")
}
New-Button "button" ([System.Drawing.Color]::FromArgb(255, 58, 26, 85)) ([System.Drawing.Color]::FromArgb(255, 26, 11, 38)) $C.Pink ([System.Drawing.Color]::FromArgb(120, $C.Violet))
New-Button "button_highlighted" ([System.Drawing.Color]::FromArgb(255, 92, 42, 128)) ([System.Drawing.Color]::FromArgb(255, 42, 17, 60)) ([System.Drawing.Color]::FromArgb(255, 255, 138, 219)) ([System.Drawing.Color]::FromArgb(180, $C.Soft))
New-Button "button_disabled" ([System.Drawing.Color]::FromArgb(255, 34, 26, 40)) ([System.Drawing.Color]::FromArgb(255, 20, 15, 24)) ([System.Drawing.Color]::FromArgb(255, 74, 58, 85)) ([System.Drawing.Color]::FromArgb(80, $C.Muted))
New-Button "slider" ([System.Drawing.Color]::FromArgb(255, 44, 20, 62)) ([System.Drawing.Color]::FromArgb(255, 24, 10, 34)) $C.Violet ([System.Drawing.Color]::FromArgb(100, $C.Pink))
New-Button "slider_highlighted" ([System.Drawing.Color]::FromArgb(255, 66, 30, 92)) ([System.Drawing.Color]::FromArgb(255, 32, 13, 46)) ([System.Drawing.Color]::FromArgb(255, 255, 138, 219)) ([System.Drawing.Color]::FromArgb(150, $C.Soft))
New-Button "text_field" ([System.Drawing.Color]::FromArgb(255, 26, 12, 36)) ([System.Drawing.Color]::FromArgb(255, 18, 8, 26)) ([System.Drawing.Color]::FromArgb(255, 120, 74, 160)) ([System.Drawing.Color]::FromArgb(60, $C.Violet))
New-Button "text_field_highlighted" ([System.Drawing.Color]::FromArgb(255, 40, 18, 56)) ([System.Drawing.Color]::FromArgb(255, 22, 9, 32)) $C.Pink ([System.Drawing.Color]::FromArgb(100, $C.Pink))

# fundo de menu 16x16
$bmp, $g = New-Bitmap 16 16
$g.Clear($C.Bg1)
$p = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 28, 13, 38), 1)
$g.DrawLine($p, 0, 0, 15, 0)
$g.DrawLine($p, 0, 8, 15, 8)
$p.Dispose()
Save-Png $bmp $g (Join-Path $tex "gui\menu_background.png")
$bmp, $g = New-Bitmap 16 16
$g.Clear([System.Drawing.Color]::FromArgb(255, 14, 6, 20))
$p = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(255, 24, 10, 34), 1)
$g.DrawLine($p, 0, 0, 15, 0)
$p.Dispose()
Save-Png $bmp $g (Join-Path $tex "gui\options_background.png")

# pack.mcmeta + splashes
$packMeta = @'
{
  "pack": {
    "description": "§dCuteClient §8- §5fps §7& §dpink",
    "min_format": [ 97, 1 ],
    "max_format": [ 97, 1 ]
  }
}
'@
[System.IO.File]::WriteAllText((Join-Path $Pack "pack.mcmeta"), $packMeta, [System.Text.UTF8Encoding]::new($false))

$splashes = @(
  "CuteClient 26.3",
  "Fast and clean!",
  "Powered by Fabric!",
  "Frame time matters",
  "Low latency, high FPS",
  "Built for performance",
  "Smooth by design",
  "Zero stutter",
  "Rendered at full speed",
  "FPS first",
  "Optimized for Minecraft",
  "Sodium inside!"
) -join "`n"
$texts = Join-Path $Pack "assets\minecraft\texts"
New-Item -ItemType Directory -Force -Path $texts | Out-Null
[System.IO.File]::WriteAllText((Join-Path $texts "splashes.txt"), $splashes, [System.Text.UTF8Encoding]::new($false))

Write-Host "CuteClient theme generated:"
Get-ChildItem $Brand, $Pack -Recurse -File | Select-Object FullName, Length

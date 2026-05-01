Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"
$OutputDir = Split-Path -Parent $MyInvocation.MyCommand.Path

function C($hex) {
    return [System.Drawing.ColorTranslator]::FromHtml($hex)
}

function Font-Of($size, $style = [System.Drawing.FontStyle]::Regular) {
    return [System.Drawing.Font]::new("Segoe UI", [float]$size, $style, [System.Drawing.GraphicsUnit]::Pixel)
}

function Rect($x, $y, $w, $h) {
    return [System.Drawing.RectangleF]::new([float]$x, [float]$y, [float]$w, [float]$h)
}

function RoundedPath($x, $y, $w, $h, $r) {
    $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
    $d = [float]($r * 2)
    $path.AddArc($x, $y, $d, $d, 180, 90)
    $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
    $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
    $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function Fill-RoundedRect($g, $x, $y, $w, $h, $r, $fill, $stroke = $null, $strokeWidth = 2) {
    if ($r -le 0) {
        $rect = Rect $x $y $w $h
        $g.FillRectangle($fill, $rect)
        if ($null -ne $stroke) {
            $pen = [System.Drawing.Pen]::new($stroke, [float]$strokeWidth)
            $g.DrawRectangle($pen, $x, $y, $w, $h)
            $pen.Dispose()
        }
        return
    }

    $path = RoundedPath $x $y $w $h $r
    $g.FillPath($fill, $path)
    if ($null -ne $stroke) {
        $pen = [System.Drawing.Pen]::new($stroke, [float]$strokeWidth)
        $g.DrawPath($pen, $path)
        $pen.Dispose()
    }
    $path.Dispose()
}

function Draw-Text($g, $text, $x, $y, $w, $h, $font, $color, $align = "Center", $valign = "Center") {
    $brush = [System.Drawing.SolidBrush]::new($color)
    $fmt = [System.Drawing.StringFormat]::new()
    $fmt.Alignment = if ($align -eq "Left") { [System.Drawing.StringAlignment]::Near } elseif ($align -eq "Right") { [System.Drawing.StringAlignment]::Far } else { [System.Drawing.StringAlignment]::Center }
    $fmt.LineAlignment = if ($valign -eq "Top") { [System.Drawing.StringAlignment]::Near } elseif ($valign -eq "Bottom") { [System.Drawing.StringAlignment]::Far } else { [System.Drawing.StringAlignment]::Center }
    $fmt.Trimming = [System.Drawing.StringTrimming]::EllipsisWord
    $g.DrawString($text, $font, $brush, (Rect $x $y $w $h), $fmt)
    $fmt.Dispose()
    $brush.Dispose()
}

function Draw-Arrow($g, $x1, $y1, $x2, $y2, $colorHex, $width = 6, $label = $null, $labelColorHex = "#ffffff") {
    $pen = [System.Drawing.Pen]::new((C $colorHex), [float]$width)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Custom
    $cap = [System.Drawing.Drawing2D.AdjustableArrowCap]::new(7, 9)
    $pen.CustomEndCap = $cap
    $g.DrawLine($pen, [float]$x1, [float]$y1, [float]$x2, [float]$y2)
    $pen.Dispose()
    $cap.Dispose()

    if ($label) {
        $lx = (($x1 + $x2) / 2) - 80
        $ly = (($y1 + $y2) / 2) - 20
        $brush = [System.Drawing.SolidBrush]::new((C $colorHex))
        Fill-RoundedRect $g $lx $ly 160 40 12 $brush (C "#ffffff") 2
        $brush.Dispose()
        Draw-Text $g $label $lx $ly 160 40 (Font-Of 17 ([System.Drawing.FontStyle]::Bold)) (C $labelColorHex)
    }
}

function Draw-Cloud($g, $x, $y, $scale, $colorHex, $alpha = 175) {
    $color = [System.Drawing.Color]::FromArgb($alpha, (C $colorHex))
    $brush = [System.Drawing.SolidBrush]::new($color)
    $g.FillEllipse($brush, $x + 30*$scale, $y + 25*$scale, 72*$scale, 48*$scale)
    $g.FillEllipse($brush, $x + 78*$scale, $y + 8*$scale, 82*$scale, 64*$scale)
    $g.FillEllipse($brush, $x + 140*$scale, $y + 24*$scale, 72*$scale, 50*$scale)
    $g.FillRectangle($brush, $x + 52*$scale, $y + 50*$scale, 140*$scale, 28*$scale)
    $brush.Dispose()
}

function Draw-Icon($g, $type, $cx, $cy, $size, $primaryHex, $secondaryHex = "#ffffff") {
    $p = C $primaryHex
    $s = C $secondaryHex
    $pen = [System.Drawing.Pen]::new($p, [float]([Math]::Max(3, $size / 16)))
    $brush = [System.Drawing.SolidBrush]::new($p)
    $light = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(48, $p))
    $white = [System.Drawing.SolidBrush]::new($s)
    $x = $cx - $size / 2
    $y = $cy - $size / 2

    switch ($type) {
        "laptop" {
            Fill-RoundedRect $g ($x+8) ($y+8) ($size-16) ($size*0.55) 6 $light $p 4
            $g.FillRectangle($brush, $x+16, $y+$size*0.72, $size-32, 6)
            $g.FillRectangle($brush, $x+5, $y+$size*0.80, $size-10, 8)
            $g.DrawLine($pen, $x+22, $y+28, $x+$size-22, $y+28)
            $g.DrawLine($pen, $x+22, $y+42, $x+$size-36, $y+42)
        }
        "document" {
            Fill-RoundedRect $g ($x+18) ($y+4) ($size-36) ($size-8) 7 $white $p 4
            $g.DrawLine($pen, $x+31, $y+28, $x+$size-31, $y+28)
            $g.DrawLine($pen, $x+31, $y+43, $x+$size-31, $y+43)
            $g.DrawLine($pen, $x+31, $y+58, $x+$size-42, $y+58)
        }
        "chat" {
            Fill-RoundedRect $g ($x+6) ($y+14) ($size-12) ($size*0.55) 14 $light $p 4
            $g.FillPolygon($brush, @(
                [System.Drawing.PointF]::new($x+32, $y+$size*0.69),
                [System.Drawing.PointF]::new($x+22, $y+$size*0.90),
                [System.Drawing.PointF]::new($x+56, $y+$size*0.70)
            ))
            $g.FillEllipse($brush, $cx-24, $cy-2, 9, 9)
            $g.FillEllipse($brush, $cx-4, $cy-2, 9, 9)
            $g.FillEllipse($brush, $cx+16, $cy-2, 9, 9)
        }
        "server" {
            for ($i = 0; $i -lt 3; $i++) {
                Fill-RoundedRect $g ($x+14) ($y+10+$i*26) ($size-28) 19 5 $light $p 3
                $g.FillEllipse($brush, $x+25, $y+16+$i*26, 7, 7)
                $g.DrawLine($pen, $x+42, $y+20+$i*26, $x+$size-28, $y+20+$i*26)
            }
        }
        "database" {
            $rectTop = Rect ($x+10) ($y+8) ($size-20) 24
            $g.FillEllipse($light, $rectTop)
            $g.DrawEllipse($pen, $rectTop)
            $g.FillRectangle($light, $x+10, $y+20, $size-20, $size-38)
            $g.DrawLine($pen, $x+10, $y+20, $x+10, $y+$size-18)
            $g.DrawLine($pen, $x+$size-10, $y+20, $x+$size-10, $y+$size-18)
            $g.DrawArc($pen, $x+10, $y+$size-31, $size-20, 24, 0, 180)
            $g.DrawArc($pen, $x+10, $y+39, $size-20, 24, 0, 180)
        }
        "brain" {
            $g.FillEllipse($light, $x+20, $y+18, $size*0.32, $size*0.34)
            $g.FillEllipse($light, $x+42, $y+9, $size*0.34, $size*0.40)
            $g.FillEllipse($light, $x+62, $y+26, $size*0.28, $size*0.34)
            $g.FillEllipse($light, $x+28, $y+45, $size*0.52, $size*0.34)
            $g.DrawArc($pen, $x+20, $y+18, $size*0.32, $size*0.34, 110, 250)
            $g.DrawArc($pen, $x+42, $y+9, $size*0.34, $size*0.40, 160, 240)
            $g.DrawArc($pen, $x+62, $y+26, $size*0.28, $size*0.34, 280, 230)
            $g.DrawLine($pen, $cx, $y+28, $cx, $y+$size-14)
        }
        "shield" {
            $points = @(
                [System.Drawing.PointF]::new($cx, $y+6),
                [System.Drawing.PointF]::new($x+$size-16, $y+18),
                [System.Drawing.PointF]::new($x+$size-22, $y+$size-18),
                [System.Drawing.PointF]::new($cx, $y+$size-4),
                [System.Drawing.PointF]::new($x+16, $y+$size-18),
                [System.Drawing.PointF]::new($x+16, $y+18)
            )
            $g.FillPolygon($light, $points)
            $g.DrawPolygon($pen, $points)
            $g.DrawLine($pen, $cx-18, $cy+4, $cx-4, $cy+19)
            $g.DrawLine($pen, $cx-4, $cy+19, $cx+24, $cy-18)
        }
        "cloud" {
            Draw-Cloud $g ($x+1) ($y+8) ($size/220) $primaryHex 215
        }
        default {
            $g.FillEllipse($light, $x+8, $y+8, $size-16, $size-16)
            $g.DrawEllipse($pen, $x+8, $y+8, $size-16, $size-16)
        }
    }

    $pen.Dispose()
    $brush.Dispose()
    $light.Dispose()
    $white.Dispose()
}

function New-Canvas($width, $height, $bg1, $bg2) {
    $bmp = [System.Drawing.Bitmap]::new($width, $height)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
    $grad = [System.Drawing.Drawing2D.LinearGradientBrush]::new((Rect 0 0 $width $height), (C $bg1), (C $bg2), 90)
    $g.FillRectangle($grad, 0, 0, $width, $height)
    $grad.Dispose()
    return @{ Bitmap = $bmp; Graphics = $g }
}

function Save-Canvas($canvas, $fileName) {
    $path = Join-Path $OutputDir $fileName
    $canvas.Bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $canvas.Graphics.Dispose()
    $canvas.Bitmap.Dispose()
    Write-Host "Created $path"
}

function Draw-Panel($g, $x, $y, $w, $h, $header, $colorHex, $subtitle = $null) {
    $body = [System.Drawing.Drawing2D.LinearGradientBrush]::new((Rect $x $y $w $h), (C "#ffffff"), (C "#eaf7ff"), 90)
    Fill-RoundedRect $g $x $y $w $h 16 $body (C $colorHex) 5
    $body.Dispose()
    $head = [System.Drawing.Drawing2D.LinearGradientBrush]::new((Rect $x $y $w 72), (C $colorHex), (C "#0f3e95"), 0)
    Fill-RoundedRect $g ($x+4) ($y+4) ($w-8) 76 12 $head $null
    $head.Dispose()
    Draw-Text $g $header $x ($y+10) $w 32 (Font-Of 24 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    if ($subtitle) {
        Draw-Text $g $subtitle $x ($y+40) $w 28 (Font-Of 18) (C "#ffffff")
    }
}

function Draw-Node($g, $x, $y, $w, $h, $label, $icon, $colorHex) {
    $brush = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(245, (C "#ffffff")))
    Fill-RoundedRect $g $x $y $w $h 14 $brush (C "#d2e3f7") 2
    $brush.Dispose()
    Draw-Icon $g $icon ($x + $w/2) ($y + 38) 58 $colorHex
    Draw-Text $g $label ($x+10) ($y+76) ($w-20) ($h-80) (Font-Of 15 ([System.Drawing.FontStyle]::Bold)) (C "#18324a")
}

function Draw-TechnicalArchitecture {
    $canvas = New-Canvas 1600 1000 "#0759b7" "#0ad0f5"
    $g = $canvas.Graphics
    Draw-Cloud $g 55 88 1.1 "#ffffff" 82
    Draw-Cloud $g 1260 72 1.0 "#ffffff" 92
    Draw-Cloud $g 540 760 1.3 "#ffffff" 170
    Draw-Cloud $g 1070 775 1.1 "#ffffff" 150

    Draw-Text $g "ConfigPilot AI Technical Architecture" 0 52 1600 46 (Font-Of 34 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Draw-Text $g "RAG-powered network configuration assistant with grounded answers, source citations, and streaming responses" 0 100 1600 32 (Font-Of 19) (C "#dff8ff")
    $linePen = [System.Drawing.Pen]::new([System.Drawing.Color]::FromArgb(90, (C "#ffffff")), 2)
    $g.DrawLine($linePen, 180, 140, 1420, 140)
    $linePen.Dispose()

    Draw-Panel $g 70 200 370 590 "Frontend Interface" "#f26a1b" "React 18 + Vite + Zustand"
    Draw-Panel $g 535 200 530 590 "Backend Logic" "#3b63df" "FastAPI + Python RAG services"
    Draw-Panel $g 1160 200 370 590 "Data & External Services" "#16a35e" "Storage, auth, AI APIs"

    Draw-Node $g 105 310 140 150 "Login & Firebase Auth" "shield" "#0a83d8"
    Draw-Node $g 265 310 140 150 "Chat UI + Sidebar" "chat" "#0a83d8"
    Draw-Node $g 105 505 140 150 "Document Upload" "document" "#0a83d8"
    Draw-Node $g 265 505 140 150 "Sources & Response Modes" "laptop" "#0a83d8"

    Draw-Node $g 570 302 140 144 "API Routes`nAuth Docs Chat`nSessions" "server" "#3657cf"
    Draw-Node $g 730 302 140 144 "Query Rewrite`nRetriever" "brain" "#3657cf"
    Draw-Node $g 890 302 140 144 "Prompt Builder`nSSE Stream" "chat" "#3657cf"
    Draw-Node $g 580 510 150 144 "Document`nIngestion`nPipeline" "document" "#3657cf"
    Draw-Node $g 755 510 150 144 "Embeddings`nFAISS Search" "database" "#3657cf"
    Draw-Node $g 930 510 110 144 "Config`nValidator" "shield" "#3657cf"

    Draw-Node $g 1198 305 130 144 "Firebase`nAuth" "shield" "#178b52"
    Draw-Node $g 1362 305 130 144 "Groq Llama`n3.3 70B" "brain" "#178b52"
    Draw-Node $g 1198 510 130 144 "Supabase`nPostgreSQL" "database" "#178b52"
    Draw-Node $g 1362 510 130 144 "FAISS Vector`nIndexes" "server" "#178b52"

    Draw-Arrow $g 440 386 535 386 "#ff8a1e" 8 "REST API"
    Draw-Arrow $g 535 590 440 590 "#00a4ff" 8 "SSE stream"
    Draw-Arrow $g 1065 384 1160 384 "#6bd663" 8 "Auth/LLM"
    Draw-Arrow $g 1065 592 1160 592 "#ff8a1e" 8 "Data CRUD"

    Draw-Text $g "Frontend Web App" 90 870 330 34 (Font-Of 20 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Draw-Text $g "Backend Processing & RAG Orchestration" 565 870 470 34 (Font-Of 20 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Draw-Text $g "Persistence, Authentication & Model APIs" 1165 870 360 34 (Font-Of 20 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Save-Canvas $canvas "technical_architecture.png"
}

function Draw-HighLevelArchitecture {
    $canvas = New-Canvas 1500 1020 "#f8fbff" "#edf5fb"
    $g = $canvas.Graphics
    Draw-Text $g "HIGH-LEVEL ARCHITECTURE DIAGRAM" 0 42 1500 46 (Font-Of 36 ([System.Drawing.FontStyle]::Bold)) (C "#294765")
    $pen = [System.Drawing.Pen]::new((C "#c7d6e2"), 2)
    $g.DrawLine($pen, 95, 110, 1405, 110)
    $pen.Dispose()

    $legend = @(
        @("#0a83d8", "Frontend"),
        @("#ff7a1a", "Backend"),
        @("#43a047", "Data / AI"),
        @("#6f45ad", "External APIs")
    )
    $lx = 430
    foreach ($item in $legend) {
        $b = [System.Drawing.SolidBrush]::new((C $item[0]))
        $g.FillEllipse($b, $lx, 128, 12, 12)
        $b.Dispose()
        Draw-Text $g $item[1] ($lx+18) 120 140 28 (Font-Of 17 ([System.Drawing.FontStyle]::Bold)) (C "#294765") "Left"
        $lx += 170
    }

    $band = [System.Drawing.SolidBrush]::new((C "#e5f1fa"))
    Fill-RoundedRect $g 40 185 1420 210 8 $band $null
    $band.Dispose()

    $cols = @(
        @{ x=70; color="#0a83d8"; title="Frontend"; sub="React, Vite, Zustand"; icon="laptop"; body="Login | Chat | Documents | About" },
        @{ x=395; color="#ff7a1a"; title="Backend"; sub="FastAPI + Python"; icon="server"; body="Auth, Chat, Docs, Sessions APIs" },
        @{ x=720; color="#43a047"; title="Data & Retrieval"; sub="Supabase + FAISS"; icon="database"; body="Users, documents, sessions, vectors" },
        @{ x=1045; color="#6f45ad"; title="AI & External"; sub="Groq + Firebase"; icon="brain"; body="LLM streaming, query rewrite, auth" }
    )
    foreach ($c in $cols) {
        $head = [System.Drawing.SolidBrush]::new((C $c.color))
        Fill-RoundedRect $g $c.x 160 260 60 10 $head $null
        $head.Dispose()
        Draw-Text $g $c.title $c.x 174 260 34 (Font-Of 22 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
        $body = [System.Drawing.SolidBrush]::new((C "#ffffff"))
        Fill-RoundedRect $g $c.x 215 260 160 8 $body (C "#d1dfeb") 2
        $body.Dispose()
        Draw-Icon $g $c.icon ($c.x+130) 270 90 $c.color
        Draw-Text $g $c.body ($c.x+16) 325 228 34 (Font-Of 17 ([System.Drawing.FontStyle]::Bold)) (C "#294765")
        $foot = [System.Drawing.SolidBrush]::new((C $c.color))
        Fill-RoundedRect $g $c.x 375 260 42 0 $foot $null
        $foot.Dispose()
        Draw-Text $g $c.sub $c.x 381 260 28 (Font-Of 16 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    }
    Draw-Arrow $g 330 265 395 265 "#406c91" 6
    Draw-Arrow $g 655 265 720 265 "#406c91" 6
    Draw-Arrow $g 980 265 1045 265 "#406c91" 6

    Draw-Text $g "Component Interaction Diagram" 0 445 1500 38 (Font-Of 25 ([System.Drawing.FontStyle]::Bold)) (C "#294765")
    $pen2 = [System.Drawing.Pen]::new((C "#c7d6e2"), 2)
    $g.DrawLine($pen2, 95, 485, 1405, 485)
    $pen2.Dispose()

    $nodes = @(
        @{x=70; y=540; w=120; label="User"; icon=""; color="#0a83d8"},
        @{x=255; y=525; w=180; label="Frontend UI"; icon="laptop"; color="#0a83d8"},
        @{x=510; y=525; w=190; label="FastAPI Services"; icon="server"; color="#ff7a1a"},
        @{x=780; y=525; w=180; label="RAG Pipeline"; icon="brain"; color="#3657cf"},
        @{x=1030; y=525; w=180; label="Storage Layer"; icon="database"; color="#43a047"},
        @{x=1280; y=525; w=160; label="Groq / Firebase"; icon="cloud"; color="#6f45ad"}
    )
    foreach ($n in $nodes) {
        $b = [System.Drawing.SolidBrush]::new((C "#ffffff"))
        Fill-RoundedRect $g $n.x $n.y $n.w 122 16 $b (C $n.color) 3
        $b.Dispose()
        if ($n.icon -eq "") {
            $bb = [System.Drawing.SolidBrush]::new((C $n.color))
            $g.FillEllipse($bb, $n.x+35, $n.y+16, 50, 50)
            $g.FillEllipse($bb, $n.x+24, $n.y+65, 72, 46)
            $bb.Dispose()
        } else {
            Draw-Icon $g $n.icon ($n.x + $n.w/2) ($n.y+48) 72 $n.color
        }
        Draw-Text $g $n.label ($n.x+8) ($n.y+82) ($n.w-16) 30 (Font-Of 16 ([System.Drawing.FontStyle]::Bold)) (C "#294765")
    }
    Draw-Arrow $g 190 586 255 586 "#0a83d8" 5 "Request" "#ffffff"
    Draw-Arrow $g 435 586 510 586 "#ff7a1a" 5 "REST" "#ffffff"
    Draw-Arrow $g 700 586 780 586 "#3657cf" 5 "Retrieve" "#ffffff"
    Draw-Arrow $g 960 586 1030 586 "#43a047" 5 "Query" "#ffffff"
    Draw-Arrow $g 1210 586 1280 586 "#6f45ad" 5 "Call" "#ffffff"

    Draw-Text $g "Data / Request Flow" 0 710 1500 38 (Font-Of 25 ([System.Drawing.FontStyle]::Bold)) (C "#294765")
    $flowY = 785
    Draw-Arrow $g 145 $flowY 350 $flowY "#0a83d8" 8 "User query"
    Draw-Arrow $g 365 $flowY 590 $flowY "#ff7a1a" 8 "Auth + route"
    Draw-Arrow $g 605 $flowY 830 $flowY "#3657cf" 8 "Embed + search"
    Draw-Arrow $g 845 $flowY 1080 $flowY "#43a047" 8 "Sources"
    Draw-Arrow $g 1095 $flowY 1330 $flowY "#6f45ad" 8 "Stream answer"

    $tiles = @(
        @{x=70; label="Web & Mobile UI"; detail="Authenticated dashboard"},
        @{x=350; label="API & Business Logic"; detail="FastAPI routers"},
        @{x=630; label="Vector Retrieval"; detail="SentenceTransformer + FAISS"},
        @{x=910; label="Persistence"; detail="Supabase tables"},
        @{x=1190; label="Model Services"; detail="Groq streaming + Firebase"}
    )
    foreach ($t in $tiles) {
        $tb = [System.Drawing.SolidBrush]::new((C "#ffffff"))
        Fill-RoundedRect $g $t.x 860 240 105 8 $tb (C "#d4e1ec") 2
        $tb.Dispose()
        Draw-Text $g $t.label ($t.x+12) 880 216 30 (Font-Of 17 ([System.Drawing.FontStyle]::Bold)) (C "#294765")
        Draw-Text $g $t.detail ($t.x+12) 914 216 30 (Font-Of 15) (C "#57718a")
    }
    Save-Canvas $canvas "high_level_architecture_diagram.png"
}

function Draw-ComponentInteraction {
    $canvas = New-Canvas 1500 900 "#f9fbfd" "#ffffff"
    $g = $canvas.Graphics
    Draw-Text $g "Component Interaction Diagram" 0 22 1500 44 (Font-Of 32 ([System.Drawing.FontStyle]::Bold)) (C "#4b4f56")
    Draw-Text $g "Query, retrieval, ingestion, storage, and streaming response flow for ConfigPilot AI" 0 66 1500 28 (Font-Of 17) (C "#65717f")

    $userBox = [System.Drawing.SolidBrush]::new((C "#eef2f6"))
    Fill-RoundedRect $g 35 210 205 260 8 $userBox (C "#c7d1dc") 2
    $userBox.Dispose()
    Draw-Text $g "Users" 55 230 165 32 (Font-Of 22 ([System.Drawing.FontStyle]::Bold)) (C "#323a45")
    $uItems = @(
        @("Web App", "laptop"),
        @("Mobile Browser", "laptop"),
        @("API Access", "server")
    )
    $uy = 280
    foreach ($item in $uItems) {
        $b = [System.Drawing.SolidBrush]::new((C "#0868bf"))
        Fill-RoundedRect $g 62 $uy 150 50 8 $b $null
        $b.Dispose()
        Draw-Text $g $item[0] 83 $uy 118 50 (Font-Of 17 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
        $uy += 70
    }

    $blue = [System.Drawing.SolidBrush]::new((C "#005daf"))
    Fill-RoundedRect $g 300 205 455 300 10 $blue (C "#004c94") 3
    $blue.Dispose()
    Draw-Text $g "Search & Q&A Platform" 300 220 455 50 (Font-Of 25 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    $inner = @(
        @("Query Processing", 288),
        @("AI Model Orchestration", 358),
        @("Answer Generation + Citations", 428)
    )
    foreach ($row in $inner) {
        $rb = [System.Drawing.SolidBrush]::new((C "#0f76cb"))
        Fill-RoundedRect $g 335 $row[1] 385 52 7 $rb $null
        $rb.Dispose()
        Draw-Text $g $row[0] 335 $row[1] 385 52 (Font-Of 20 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    }

    $orange = [System.Drawing.SolidBrush]::new((C "#f47a00"))
    Fill-RoundedRect $g 840 205 420 300 10 $orange (C "#d35f00") 3
    $orange.Dispose()
    Draw-Text $g "Document Processing Pipeline" 840 220 420 50 (Font-Of 23 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    $steps = @(
        @("Document Ingestion", 286),
        @("Text Extraction: PDF / DOCX", 352),
        @("Chunking + Embeddings", 418),
        @("Metadata & Index Persistence", 484)
    )
    foreach ($s in $steps) {
        $sb = [System.Drawing.SolidBrush]::new((C "#d96400"))
        Fill-RoundedRect $g 875 $s[1] 350 48 7 $sb $null
        $sb.Dispose()
        Draw-Text $g $s[0] 875 $s[1] 350 48 (Font-Of 18 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    }

    $storeBrush = [System.Drawing.SolidBrush]::new((C "#3d4a57"))
    Fill-RoundedRect $g 1290 300 170 155 8 $storeBrush $null
    $storeBrush.Dispose()
    Draw-Text $g "Document`nStorage" 1300 320 150 58 (Font-Of 21 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Draw-Text $g "PDFs, DOCX,`nmetadata" 1300 385 150 50 (Font-Of 17) (C "#eef6ff")

    $vectorBrush = [System.Drawing.SolidBrush]::new((C "#3d4a57"))
    Fill-RoundedRect $g 300 635 370 115 8 $vectorBrush $null
    $vectorBrush.Dispose()
    Draw-Text $g "Vector Database & Metadata Store" 318 652 334 42 (Font-Of 22 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Draw-Text $g "FAISS index files + Supabase rows" 318 694 334 32 (Font-Of 17) (C "#eef6ff")

    $aiBrush = [System.Drawing.SolidBrush]::new((C "#6844a7"))
    Fill-RoundedRect $g 850 635 330 115 8 $aiBrush $null
    $aiBrush.Dispose()
    Draw-Text $g "External AI Services" 868 652 294 42 (Font-Of 22 ([System.Drawing.FontStyle]::Bold)) (C "#ffffff")
    Draw-Text $g "Groq LLM streaming + query rewrite" 868 694 294 32 (Font-Of 17) (C "#eef6ff")

    Draw-Arrow $g 240 340 300 340 "#3d4a57" 4
    Draw-Arrow $g 240 410 300 410 "#3d4a57" 4
    Draw-Arrow $g 755 355 840 355 "#3d4a57" 4 "Document extract"
    Draw-Arrow $g 1260 375 1290 375 "#3d4a57" 4
    Draw-Arrow $g 1030 505 1030 635 "#d96400" 5 "Processed docs"
    Draw-Arrow $g 840 640 670 692 "#3d4a57" 4 "Indexed vectors"
    Draw-Arrow $g 500 635 500 505 "#005daf" 4 "Semantic search"
    Draw-Arrow $g 670 705 850 705 "#6844a7" 4 "Prompt context"
    Draw-Arrow $g 850 680 755 445 "#6844a7" 4 "LLM response"

    Draw-Text $g "User Queries" 430 135 190 30 (Font-Of 19 ([System.Drawing.FontStyle]::Bold)) (C "#4b4f56")
    Draw-Arrow $g 485 165 485 205 "#3d4a57" 3
    Draw-Text $g "Document Uploads" 920 135 250 30 (Font-Of 19 ([System.Drawing.FontStyle]::Bold)) (C "#4b4f56")
    Draw-Arrow $g 1010 165 1010 205 "#3d4a57" 3
    Draw-Text $g "Answers & Sources" 278 523 240 30 (Font-Of 18 ([System.Drawing.FontStyle]::Bold)) (C "#4b4f56")
    Draw-Arrow $g 390 635 390 505 "#3d4a57" 3

    Save-Canvas $canvas "component_interaction_diagram.png"
}

Draw-TechnicalArchitecture
Draw-HighLevelArchitecture
Draw-ComponentInteraction

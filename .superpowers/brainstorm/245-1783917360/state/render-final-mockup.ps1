Add-Type -AssemblyName System.Drawing

$out = 'D:\PhD\ARPPL_code\.superpowers\brainstorm\245-1783917360\content\industrial-workbench-final-v1.png'
$w = 1920
$h = 1120
$bmp = [System.Drawing.Bitmap]::new($w, $h)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit

function Color([string]$hex) { [System.Drawing.ColorTranslator]::FromHtml($hex) }
function Rect([int]$x, [int]$y, [int]$width, [int]$height, [string]$fill, [string]$stroke = $null) {
  $brush = [System.Drawing.SolidBrush]::new((Color $fill))
  $g.FillRectangle($brush, $x, $y, $width, $height)
  $brush.Dispose()
  if ($stroke) {
    $pen = [System.Drawing.Pen]::new((Color $stroke), 1)
    $g.DrawRectangle($pen, $x, $y, $width, $height)
    $pen.Dispose()
  }
}
function RoundRect([int]$x, [int]$y, [int]$width, [int]$height, [int]$radius, [string]$fill, [string]$stroke = $null) {
  $path = [System.Drawing.Drawing2D.GraphicsPath]::new()
  $d = $radius * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $width - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $width - $d, $y + $height - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $height - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  $brush = [System.Drawing.SolidBrush]::new((Color $fill))
  $g.FillPath($brush, $path)
  $brush.Dispose()
  if ($stroke) { $pen = [System.Drawing.Pen]::new((Color $stroke), 1); $g.DrawPath($pen, $path); $pen.Dispose() }
  $path.Dispose()
}
function Line([int]$x1, [int]$y1, [int]$x2, [int]$y2, [string]$hex, [int]$width = 1) {
  $pen = [System.Drawing.Pen]::new((Color $hex), $width)
  $g.DrawLine($pen, $x1, $y1, $x2, $y2)
  $pen.Dispose()
}
function Text([string]$value, [float]$x, [float]$y, [float]$size, [string]$hex = '#1c2d3c', [bool]$bold = $false, [string]$family = 'Microsoft YaHei') {
  $style = if ($bold) { [System.Drawing.FontStyle]::Bold } else { [System.Drawing.FontStyle]::Regular }
  $font = [System.Drawing.Font]::new($family, $size, $style, [System.Drawing.GraphicsUnit]::Pixel)
  $brush = [System.Drawing.SolidBrush]::new((Color $hex))
  $g.DrawString($value, $font, $brush, $x, $y)
  $brush.Dispose(); $font.Dispose()
}
function Node([int]$x, [int]$y, [string]$accent, [string]$iconBg, [string]$iconColor, [string]$icon, [string]$title, [string]$meta, [string]$state, [string]$stateBg, [string]$stateColor, [string]$line1, [string]$line2, [string]$foot) {
  RoundRect $x $y 186 119 7 '#ffffff' '#cad8e3'
  Rect $x $y 4 119 $accent
  RoundRect ($x+12) ($y+12) 25 25 4 $iconBg
  Text $icon ($x+18) ($y+15) 16 $iconColor $true
  Text $title ($x+46) ($y+13) 16 '#263b4d' $true
  Text $meta ($x+46) ($y+32) 10 '#8395a7' $false 'Consolas'
  RoundRect ($x+138) ($y+13) 37 18 9 $stateBg
  Text $state ($x+145) ($y+17) 10 $stateColor $true
  Line $x ($y+49) ($x+186) ($y+49) '#e3ebf1'
  Text $line1 ($x+13) ($y+59) 12 '#5f7387'
  Text $line2 ($x+13) ($y+78) 12 '#5f7387'
  Line $x ($y+96) ($x+186) ($y+96) '#e3ebf1'
  Text $foot ($x+13) ($y+102) 10 $accent $true
}

Rect 0 0 $w $h '#cbd6e1'
RoundRect 42 34 1836 1038 12 '#f7f9fc' '#9aabba'
RoundRect 42 34 1836 58 12 '#1b2632'
Rect 42 80 1836 12 '#1b2632'
Rect 42 34 1836 3 '#3b87b6'

RoundRect 65 51 25 25 4 '#1b2632' '#9ed1ef'
Text '↗' 70 50 18 '#9ed1ef' $true
Text 'INDUSTRIAL WORKFLOW PLATFORM' 104 50 11 '#91b2ca' $true
Text 'Process Workbench' 104 68 18 '#f1f6fb' $true
Rect 375 40 83 48 '#233547'
Text '工作流' 397 56 15 '#ffffff' $true
Text '结果分析' 478 56 15 '#b8c9d8'
RoundRect 1594 48 136 29 5 '#202e3c' '#40576a'
$b = [System.Drawing.SolidBrush]::new((Color '#58bd9e')); $g.FillEllipse($b,1606,58,8,8); $b.Dispose()
Text 'API 已连接' 1621 56 12 '#b7c9d9'
RoundRect 1750 47 107 31 5 '#2a6f9e'
Text '运行工作流' 1773 55 13 '#ffffff' $true

Rect 42 92 50 954 '#202c38'
RoundRect 46 112 39 38 5 '#304658'
Rect 42 120 3 21 '#7bc3eb'
Text '◫' 57 115 20 '#e9f5fd'
Text '▷' 59 164 20 '#9fb1c5'
Text '▦' 57 211 20 '#9fb1c5'
Text '!' 60 259 19 '#9fb1c5' $true
Text '⚙' 58 1002 19 '#9fb1c5'

Rect 92 92 238 744 '#ffffff' '#d3dee8'
Text 'WORKFLOW' 111 111 11 '#2b78a8' $true
Text '节点库' 111 130 19 '#17293a' $true
Line 110 162 312 162 '#d8e1ea'
Text '工艺应用' 111 181 11 '#718396' $true
RoundRect 112 204 26 26 5 '#e5f5f1'; Text '◇' 119 208 16 '#147a70' $true
Text 'WTC 壁厚补偿' 148 207 14 '#1c2d3c' $true
Text '输入、过程、输出在 Inspector 查看' 148 225 11 '#718396'
RoundRect 112 258 26 26 5 '#f1ebfa'; Text '↯' 119 262 16 '#7655a8' $true
Text '条件分支' 148 261 14 '#1c2d3c' $true
Text '根据运行指标控制路径' 148 279 11 '#718396'
Line 110 318 312 318 '#d8e1ea'
Text '虚拟加工' 111 337 11 '#718396' $true
RoundRect 112 360 26 26 5 '#fff2dc'; Text '◌' 119 364 16 '#ae6b11' $true
Text 'VM 误差预测' 148 363 14 '#1c2d3c' $true
Text '预测、Unity 工序、结果分析' 148 381 11 '#718396'
RoundRect 110 720 202 75 6 '#f4f7fa'
Text '拖入 Canvas 创建节点。' 121 737 11 '#718396'
Text '参数与结果不会堆在此处。' 121 757 11 '#718396'
Text '选中后进入 Bottom Inspector。' 121 777 11 '#718396'

Rect 330 92 1126 47 '#ffffff' '#d3dee8'
Text '流程 / 叶片加工验证' 349 108 15 '#1c2d3c' $true
RoundRect 544 105 79 23 4 '#ffffff' '#cad7e2'; Text '导入快照' 557 109 11 '#718396'
RoundRect 632 105 79 23 4 '#ffffff' '#cad7e2'; Text '排列画布' 646 109 11 '#718396'
RoundRect 1244 104 189 25 4 '#2871a2'; Text '从选中节点运行' 1270 108 13 '#ffffff' $true
Rect 330 139 1126 507 '#f5f8fb'
for ($x = 350; $x -le 1430; $x += 20) { Line $x 139 $x 646 '#e3ebf3' }
for ($y = 159; $y -le 626; $y += 20) { Line 330 $y 1456 $y '#e3ebf3' }
RoundRect 351 155 474 29 4 '#ffffff' '#d9e4ed'
Text '默认画布仅显示业务节点；真实三节点细节在 Bottom Inspector 可查。' 362 162 11 '#647a8e'
Line 614 348 683 348 '#8db5cb' 3; Line 883 348 958 348 '#8db5cb' 3
Node 428 280 '#147a70' '#e5f5f1' '#147a70' '◇' 'WTC 壁厚补偿' 'process-group · WTC-01' '已完成' '#e4f5f1' '#147a70' '输入 2 项 · 补偿参数已应用' '输出：补偿后的工艺参数' '输入  →  过程  →  输出'
Node 697 280 '#7655a8' '#f1ebfa' '#7655a8' '↯' '误差阈值检查' 'logic · condition-02' '通过' '#e4f5f1' '#147a70' '条件：最大绝对误差 ≤ 0.10 mm' '当前路径：通过' '条件分支'
Node 968 280 '#ae6b11' '#fff2dc' '#ae6b11' '◌' '虚拟加工 · VM-03' 'virtual · result-v17' '待预览' '#fff2dc' '#ae6b11' '预测结果已生成' '最大绝对误差：0.082 mm' '查看误差结果'

Rect 1456 92 422 954 '#111927'
Text 'VIRTUAL MACHINING PLATFORM' 1477 111 11 '#78a9d6' $true
Text 'Unity 工业操作区' 1477 132 18 '#e8f2fd' $true
Text 'VM-03 · result-v17 · session 尚未准备' 1477 153 13 '#9fb2c8'
RoundRect 1477 181 378 61 6 '#192c44' '#355171'
Text '技术快捷操作' 1490 191 11 '#98b8d9' $true
RoundRect 1490 209 138 23 4 '#2d759e'; Text '▶ 执行预览工序' 1501 213 12 '#ffffff' $true
Text '不会自动重跑计算' 1640 214 10 '#a9bad0'
RoundRect 1477 254 378 185 6 '#152136' '#2b3f5b'
Text '当前工序：输入实体准备' 1490 267 14 '#f0f6fd' $true
Text '等待执行' 1762 268 10 '#e8bd70'
$steps = @(@('✓','工艺求解','result-v17','#1f4b48','#83d5bd'),@('2','输入实体准备','等待执行','#3a2d18','#ffd07b'),@('3','场景与误差场复核','','#152136','#9fb1c5'),@('4','仿真加工任务','','#152136','#9fb1c5'),@('5','TriDexel 实体归档','','#152136','#9fb1c5'))
$yy = 297
foreach ($step in $steps) { $bb=[System.Drawing.SolidBrush]::new((Color $step[3])); $g.FillEllipse($bb,1489,$yy,18,18); $bb.Dispose(); $isCurrent = $step[0] -eq '2'; $labelColor = if ($isCurrent) { '#f0f6fd' } else { '#b3c4d8' }; Text $step[0] 1493 ($yy+2) 11 $step[4] $true; Text $step[1] 1516 ($yy+2) 12 $labelColor $isCurrent; if ($step[2]) { Text $step[2] 1760 ($yy+2) 10 '#8fa3bb' }; $yy += 29 }
RoundRect 1477 451 378 384 6 '#0b1220' '#2b3f5b'
for ($x=1490; $x -le 1840; $x+=30) { Line $x 451 $x 835 '#1d3148' }
for ($y=650; $y -le 820; $y+=30) { Line 1480 $y 1851 $y '#243950' }
Rect 1560 680 220 35 '#2d4862' '#6686a3'
Rect 1750 500 9 132 '#b7c8d8'
foreach ($px in 1590,1637,1686,1727) { $bb=[System.Drawing.SolidBrush]::new((Color '#e6a13d')); $g.FillEllipse($bb,$px,655,10,10); $bb.Dispose() }
Text 'UNITY VIEWPORT · WORKPIECE LOCAL MM' 1490 462 10 '#9cb2cd' $false 'Consolas'
RoundRect 1490 760 166 47 4 '#152136' '#405570'; Text 'SELECTED VM' 1500 770 9 '#7f97b3'; Text 'VM-03' 1500 787 12 '#d6e6f6' $true
RoundRect 1667 760 166 47 4 '#152136' '#405570'; Text 'ERROR FIELD' 1677 770 9 '#7f97b3'; Text '设计面误差 · 48 点' 1677 787 12 '#d6e6f6' $true
RoundRect 1477 848 378 47 5 '#18263b' '#3a4d66'; Text '运行时状态：' 1490 858 11 '#ffd07b' $true; Text 'Unity idle 协议未确认；只报告已知命令、回调与 warning。' 1490 876 10 '#b2c0d1'

Rect 92 646 1364 200 '#ffffff' '#c6d3df'
Text 'Bottom Inspector' 112 659 15 '#1c2d3c' $true
Text '概览' 267 659 13 '#216b9b' $true; Text '输入' 325 659 12 '#718396'; Text '过程' 374 659 12 '#718396'; Text '输出' 423 659 12 '#718396'
Line 92 690 1456 690 '#d4dee7'
Text 'WTC 壁厚补偿' 113 707 15 '#1c2d3c' $true
Text '运行时结构' 113 738 11 '#718396'; Text '输入 → 过程 → 输出' 254 738 12 '#31485b' $true
Text '当前状态' 113 764 11 '#718396'; Text '已完成' 254 764 12 '#147a70' $true
Text '下游消费者' 113 790 11 '#718396'; Text 'VM-03' 254 790 12 '#31485b' $true
Line 486 710 486 823 '#e3eaf1'
Text '当前选择的解释' 510 707 15 '#1c2d3c' $true
Text '输入' 510 738 11 '#718396'; Text 'wall error / process params' 632 738 12 '#31485b' $true
Text '过程' 510 764 11 '#718396'; Text '补偿配置 v4' 632 764 12 '#31485b' $true
Text '输出' 510 790 11 '#718396'; Text '参数 patch 已生成' 632 790 12 '#31485b' $true
Line 929 710 929 823 '#e3eaf1'
Text '需要注意' 953 707 15 '#1c2d3c' $true
Rect 953 736 448 65 '#fff7e7'; Rect 953 736 4 65 '#cb8a28'
Text '工艺节点在 v1 不提供通用导出。' 970 750 12 '#785113'
Text 'VM 的预测误差请从“结果分析”查看和导出。' 970 773 12 '#785113'

Rect 92 862 1364 184 '#f7f9fc' '#c6d3df'
Text '同一主编辑区切换：结果分析' 113 881 11 '#2b78a8' $true
Text '误差结果表' 113 902 19 '#17293a' $true
Text 'VM-03 · result-v17 · 当前预测结果' 113 928 12 '#5f7387'
RoundRect 112 956 145 57 5 '#ffffff' '#d3dee8'; Text '最大绝对设计面误差' 124 966 10 '#718396'; Text '0.082 mm' 124 985 19 '#1c2d3c' $true
RoundRect 268 956 145 57 5 '#ffffff' '#d3dee8'; Text '平均设计面误差' 280 966 10 '#718396'; Text '0.031 mm' 280 985 19 '#1c2d3c' $true
RoundRect 424 956 112 57 5 '#ffffff' '#d3dee8'; Text '测点数' 436 966 10 '#718396'; Text '48' 436 985 19 '#1c2d3c' $true
RoundRect 1296 880 130 29 4 '#2871a2'; Text '↓ 导出 CSV' 1307 887 12 '#ffffff' $true
RoundRect 557 956 869 57 5 '#ffffff' '#d3dee8'
Text '测点 ID' 574 966 10 '#718396' $true; Text 'X / Y / Z (mm)' 688 966 10 '#718396' $true; Text '设计面误差 (mm)' 887 966 10 '#718396' $true
Text 'P-17' 574 985 12 '#31485b' $false 'Consolas'; Text '42.100 / 18.500 / 6.200' 688 985 12 '#31485b' $false 'Consolas'; Text '+0.082' 887 985 13 '#b54747' $true 'Consolas'; Text '更多列按需展开' 1100 985 10 '#718396'

Rect 42 1046 1836 26 '#1d2935'
Text '● 工作流状态：可运行' 63 1053 11 '#7bd0b7'; Text '选择：VM-03' 238 1053 11 '#b9c8d7'; Text 'API：已连接' 358 1053 11 '#b9c8d7'; Text 'Unity：idle 未确认' 1620 1053 11 '#eac16f'

$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose()
Write-Output $out

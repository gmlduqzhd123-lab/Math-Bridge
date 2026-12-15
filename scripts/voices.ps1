# Optional asset build on Windows with the Korean Heami desktop voice and Python lameenc.
$ErrorActionPreference='Stop'
$work=Join-Path $env:TEMP ('sudari-voice-'+[guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
New-Item -ItemType Directory -Path 'src/voice' -Force | Out-Null
$env:SUDARI_WAV=$work
$rows=@'
import {campaign} from './src/catalog.ts'
import {variations} from './src/journey.ts'
import {narration} from './src/narration.ts'
import {readFileSync} from 'node:fs'
const read=n=>JSON.parse(readFileSync('sudari-spec/data/'+n+'.json','utf8'))
const {list}=campaign(read('missions'),read('teaching'))
const all=list.flatMap(m=>[m,...variations(m)])
for(const key of ['horizontal','vertical'])for(const rule of new Set(all.map(m=>m[key])))console.log(key[0]+'-'+rule+'|'+narration(key,rule))
'@ |node --input-type=module -
if($LASTEXITCODE){exit $LASTEXITCODE}
$s=New-Object -ComObject SAPI.SpVoice
$s.Voice=$s.GetVoices('Language=412').Item(0)
$s.Rate=1
foreach($row in $rows){
  $name,$sentence=$row -split '\|',2
  # Speak numbers explicitly, including adjacent Korean particles.
  $sentence=[regex]::Replace($sentence,'\d+',{
    param($match)
    $n=[int]$match.Value
    $tens=@('','십','이십','삼십','사십','오십','육십','칠십','팔십','구십')
    $ones=@('','일','이','삼','사','오','육','칠','팔','구')
    if ($n -ge 100) {throw 'Unsupported number'}
    return $tens[[math]::Floor($n/10)]+$ones[$n%10]
  })
  $f=New-Object -ComObject SAPI.SpFileStream
  $f.Open((Join-Path $work ($name+'.wav')),3)
  $s.AudioOutputStream=$f
  $null=$s.Speak($sentence)
  $f.Close()
}
@'
import wave, os, lameenc
from pathlib import Path
for path in Path(os.environ['SUDARI_WAV']).glob('*.wav'):
    with wave.open(str(path)) as f:
        assert f.getsampwidth() == 2 and f.getnchannels() == 1 and f.getnframes() > f.getframerate()
        e = lameenc.Encoder()
        e.set_channels(1)
        e.set_in_sample_rate(f.getframerate())
        e.set_bit_rate(48)
        e.set_quality(2)
        data = e.encode(f.readframes(f.getnframes())) + e.flush()
        (Path('src/voice') / (path.stem+'.mp3')).write_bytes(data)
'@ |py -
if($LASTEXITCODE){exit $LASTEXITCODE}
Get-ChildItem -LiteralPath src/voice -File | Measure-Object -Property Length -Sum

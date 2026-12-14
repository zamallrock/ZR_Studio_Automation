param([Parameter(Mandatory=$true)][string]$Text, [Parameter(Mandatory=$true)][string]$Out, [string]$Voice = "Charon")
$py = Join-Path $PSScriptRoot "make_voiceover.py"
python $py $Text $Out $Voice
exit $LASTEXITCODE

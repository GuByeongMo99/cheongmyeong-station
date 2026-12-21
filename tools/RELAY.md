# 청명역 0.7.0 재현 방법

[결과 보기](../review/relay/index.html) · [측정값](../review/relay/measurements.json) · [프레임 간격](../review/relay/intervals.json.gz) · [소품 비교](../review/workshop/index.html)

## 보관된 결과 확인

프로젝트 루트에서 `npm.cmd run check:evidence:0.7`를 실행하면 보관본만으로 검증할 수 있다. 보고서에 기록한 각 파일의 SHA-256과 게임 진행, 터널 왕복, 조명과 화질 복귀, 소품 비교 기록을 검사한다. `npm.cmd run check:report:0.7`는 설치된 Chrome으로 창 크기 7개에서 사진 필터와 넘기기, 성능표, 두 영상의 재생과 이동을 확인한다. `npm.cmd run check:props`는 3D 비교 페이지에서 터치 제스처, 회전, 확대와 키보드 및 터치 표시 저장까지 시험한다. 검사는 인터넷을 사용하지 않는다.

## 측정값 읽기

- 게임 평균은 requestAnimationFrame 간격의 합으로 프레임 수를 나눈 값이다. 하위 1%는 느린 순서대로 가장 긴 구간을 전체의 1%만큼 올림해 모은 뒤 그 구간의 평균 시간으로 계산했다. 50ms를 **초과**한 구간만 긴 간격으로 집계한다.
- 윈도우에서 실행한 테스트 창 하나에 속한 WebView2의 GPU 자식 프로세스만 PresentMon 2.6.1로 기록했다. 첫 게임 프레임부터 마지막 프레임까지 시간 범위 전체를 확인하고 표시 체인이 하나인 경우에만 표시 FPS를 적는다. 업데이트 전 건너뛴 프레임을 제외하고 실제 표시 간격이 양수인 화면 수를 경과 시간으로 나눈다. 이 때문에 게임 FPS와 표시 FPS가 다를 수 있다. 모니터의 광출력이나 입력 지연은 따로 재지 않았다.
- 플레이어의 F8으로 승강장과 계단, 선로, 침수 터널, 손전등, 복귀까지 64초를 측정한다. 강변 측정은 출구 위쪽 계단, 전망대 4배 관찰, 해솔호 조종과 카메라 전환, 접안과 기적 두 번, 답신까지 실제 게임 루프의 같은 기능을 검사 모드로 구동한다. 게임의 첫 로딩과 측정을 위한 준비는 구간에서 제외한다. 내장 그래픽은 창이 보이지 않는 조건에서 게임이 갱신되는 속도만 기록한다.
- 주 컴퓨터는 윈도우 11 x64, Ryzen 7 7800X3D, RAM 32GB, RTX 5080 및 내장 Radeon이다. 외장 그래픽과 내장 그래픽은 해상도와 품질 조건도 다르다. 기종별 권장 사양이나 출시 검수 결과로 해석할 수 없다. 휴대폰 크기는 데스크톱에서 터치 입력을 흉내 냈다.
- 별도 시험 창과 게임 소리는 분리된다. 일반 실행 검사는 사용자의 자유 탐색 메뉴만 열고 프레임 표시와 최소화, 복귀, 종료를 확인한다. 성능과 진행도 검사는 시험용 폴더에서 실행한다. `intervals.json.gz`는 경과 시간, 일부 카메라·렌더 정보와 검사 결과만 보관한다. 사용자 경로, 원본 프로세스 식별자, 절대 시각은 제거한다.

## 다시 측정하기

아래는 [보관한 0.7.0](../review/craft/0.7.0.zip)을 별도 폴더에 푼 다음 그 버전에서 실행하는 PowerShell 명령이다. 게임과 영상을 다시 빌드하면 기존 보고서와 파일 해시가 달라진다. 원본을 보존하려면 별도 복사본에서 실행한다. Node.js, Chrome, Edge, FFmpeg, MSVC 및 WebView2가 필요하다. [플레이어 안내](../README.md)와 [기존 시험 도구](windows/BENCHMARK.md)를 참고한다. 외부 파일을 받지 않으려면 의존 패키지와 WebView2 SDK가 준비된 작업 폴더를 쓴다.

```powershell
npm.cmd run build:win
npm.cmd run package:win
$log = '.work/relay'
[IO.Directory]::CreateDirectory((Join-Path (Get-Location) $log)) | Out-Null
node -e "const fs=require('fs'),{spawnSync}=require('child_process');const q=spawnSync(process.execPath,['--test','tests/*.test.mjs'],{encoding:'utf8'});if(q.status!==0)throw Error(q.stdout+q.stderr);fs.writeFileSync('review/relay/tests.tap',q.stdout)"
npm.cmd run shots:props
npm.cmd run compare:props
node tools/inspection/check.mjs review/workshop/index.html .work/relay/lab10
npm.cmd run record:props
npm.cmd run shots:relay
npm.cmd run record:relay
$env:CM_CHECK_FOLDER = '.work/relay/check8'
node tools/check.mjs
node tools/check-tunnel.mjs index.html .work/relay/bore8
node tools/windows/check-tuning.mjs index.html relay08
node tools/check-adventure.mjs index.html .work/relay/play8
node tools/check-album.mjs index.html .work/relay/album8
node tools/check-voyage.mjs index.html .work/relay/v8 1440 810
node tools/check-voyage.mjs index.html .work/relay/vt8 420 850 touch
node tools/check-landing.mjs index.html .work/relay/pl8 1366 768
node tools/check-landing.mjs index.html .work/relay/plt8 410 870 touch
node tools/check-cruise.mjs index.html .work/relay/cruise8 1366 768
node tools/check-cruise.mjs index.html .work/relay/cruiset8 410 870 touch
$env:CM_EXE = (Get-Content -Encoding UTF8 -Raw .work/win/standalone.txt).Trim()
foreach ($task in @('smoke','story','resume')) {
  node tools/windows/run.mjs "packed8-$task" "--task=$task" --width=1920
  if ($LASTEXITCODE) { throw "Failed $task" }
}
```

## 이전 소품과 비교하는 별도 측정

[수정 전 모형과 실행본](../review/workshop/before-props.zip)의 루트의 `index.html`과 `Cheongmyeong.exe`를 `.work/relay/before-props/`에 풀어 둔다. `profile-views.mjs`는 한 브라우저 안에 이전 게임과 현재 게임을 열고 이동 지점 24곳을 같은 순서로 재현한다. 카메라 하나에서 앞선 게임을 먼저 그렸다면 다음 회차에서는 반대쪽을 먼저 그린다. 각 묶음은 동일한 작은 시점 이동을 포함한다. 준비를 한 번 한 뒤 여덟 번 반복하고 중앙값을 계산한다. 각 묶음은 외장 그래픽에서 13프레임, 내장 그래픽에서 6프레임이다. 마지막에 한 픽셀을 읽어 GPU가 끝날 때까지 기다린다. 전체 장면과 재질, 렌더러 변경을 포함하므로 순수한 소품 단독 시간이나 윈도우의 표시 속도로 해석할 수 없다. 두 버전을 별도 프로세스로 재면 소품이 없는 장면에서도 부하가 흔들려 이 보고서에는 한 브라우저에서 교대로 측정한 값만 사용했다.

```powershell
node tools/profile-views.mjs .work/relay/before-props/index.html .work/relay/same-rtx 1920 8 --pair=index.html
node tools/profile-views.mjs .work/relay/before-props/index.html .work/relay/same-ig 1280 8 --pair=index.html --integrated
```

## 윈도우 표시 시험과 보고서 생성

그래픽 성능 검사는 영상 출력이나 다른 그래픽 검사가 모두 끝난 뒤 한 번에 하나씩 실행한다. `.work/win/PresentMon-2.6.1-x64.exe`에 측정용 도구를 배치하면 [실행기](windows/run.mjs)가 해시를 확인한다. 기존 CSV를 덮어쓰지 않으므로 실행 묶음의 이름은 매번 새로 정한다. 게임 창이 잠시 뜨고 창 자체가 자동으로 닫힌다. GPU 센서 기록은 선택 사항이며 보고서의 FPS는 센서 수치로 계산하지 않는다.

```powershell
powershell.exe -NoProfile -NonInteractive -File tools/windows/launch-check.ps1 -Show -Label launch8
$env:RELAY_BENCH = 'cm-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
$batch = $env:RELAY_BENCH
node tools/windows/run.mjs "$batch-under" --task=live --width=1920 --quality=auto --show --present --gpu
node tools/windows/run.mjs "$batch-river" --task=river --width=1920 --quality=auto --show --present --gpu
node tools/windows/run.mjs "$batch-uhd" --task=live --width=3840 --quality=native --show --present --gpu
node tools/windows/run.mjs "$batch-eco" --task=live --width=1280 --quality=eco --integrated
$current = $env:CM_EXE
$old = (Resolve-Path -LiteralPath '.work/relay/before-props/Cheongmyeong.exe').Path
try {
  foreach ($case in @('propold1','propnew1','propnew2','propold2')) {
    if ($case.StartsWith('propold')) { $env:CM_EXE = $old }
    else { $env:CM_EXE = $current }
    node tools/windows/run.mjs $case --task=live --width=1280 --quality=eco --integrated
    if ($LASTEXITCODE) { throw "Failed $case" }
  }
} finally { $env:CM_EXE = $current }
npm.cmd run report:relay
npm.cmd run check:evidence
npm.cmd run check:report
```

마지막 네 번은 소품 수정 전 실행 파일과 현재 실행 파일을 각각 두 차례 재시작한다. 이전판과 개선판을 실행한 다음 순서를 뒤집는다. 같은 64초 경로에서 게임 갱신 간격을 비교한다. 내장 그래픽의 첫 번째 측정과 반복 측정 수치는 각각 남긴다.

로컬 검사 자료는 `.work/relay`, `.work/opt`, `.work/win/data`에 둔다. 이번 결과의 이름은 `cm8`이다. 소품의 예전 버전은 [기존 모형 보관본](../review/workshop/before-props.zip)에 들어 있다. 같은 카메라를 재현하려면 예전 `index.html`을 다른 경로에 풀고 `node tools/inspection/scenes.mjs 이전파일경로 review/workshop/before all 1360 4`를 사용한다. 촬영 명령은 기존 사진을 교체한다.

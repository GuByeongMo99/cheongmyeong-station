# 청명역 Windows 0.6.0 성능 시험 재현

현재 [0.7.0 실행 파일과 소품 비교 실험](../RELAY.md)은 별도로 기록했다.

[최적화 전후 보고서](../../review/optimization/index.html)에서 [0.6.0 시험판](../../review/optimization/Cheongmyeong-Windows-x64.zip)과 [이전 0.5.0 압축본](../../review/performance/Cheongmyeong-Windows-x64.zip)을 비교했다. [이전 측정 보고서](../../review/performance/index.html)는 0.5.0 당시 기록이다. 2026년 12월 20일에 남긴 기록은 Windows 11, Ryzen 7 7800X3D, 32GB, RTX 5080과 같은 CPU에 내장된 Radeon에서 측정했다. 주 디스플레이는 3840 × 2160, 약 144Hz, 배율 175%였다. 두 GPU에서 게임이 사용한 렌더러 이름은 ANGLE의 진단 정보로 확인했다.

## 플레이어가 직접 확인할 때

1. 게임을 열고 `F2`로 화질을 고른 후 `F3`에서 내부 해상도를 확인한다. 전체 화면으로 바꾸려면 측정을 시작하기 전에 `F11`을 누른다.
2. `F8`을 누르고 승강장, 계단, 선로, 침수 터널, 열차와 복귀 코스를 마칠 때까지 기다린다. 창을 바꾸면 중단된다. 처음 약 1.6초는 측정에서 뺀다.
3. 동일 조건을 여러 번 반복해 평균과 하위 1%, 50ms 초과 횟수를 비교한다. 36–44초에는 손전등을 켜고 열차 옆을 지나간다. 하위 1%는 가장 느린 프레임 수를 1%로 잡아 올림한 다음 그 구간의 평균 시간으로 환산한다.
4. 이동 계산은 너무 긴 한 프레임에 최대 70ms까지만 진행된다. 조작이 느린 PC에서 실제 소요 시간이 64초를 넘어도 통계에는 긴 간격 전체가 포함된다.

## 보관한 결과 검산

프로젝트 루트의 PowerShell에서 `npm.cmd run check:evidence`를 실행한다. 브라우저나 게임은 열리지 않는다. 이 명령은 EXE의 x64 GUI 헤더와 내장 HTML, ZIP 및 빌드의 SHA-256을 확인한다. 이어서 [현재 자료](../../review/optimization/intervals.json.gz)와 [이전 자료](../../review/performance/intervals.json.gz)를 읽고 전체와 구간별 FPS 및 지연 횟수를 게임 통계 함수와 독립적으로 계산해 [보고서 데이터](../../review/optimization/measurements.json)와 대조한다. 새로 만든 실행 파일의 해시가 다르면 이전 결과를 새 버전의 실적으로 쓸 수 없다.

아래는 0.5.0 기록의 구성이다.

- `archive.<실행 이름>.frameMs`는 회차 → 여섯 구간 → 게임의 프레임 간격(ms) 순서다. 측정 방식은 requestAnimationFrame의 타임스탬프 차이다.
- `trace`는 게임 창을 표시하고 PresentMon을 함께 실행한 네 경우에만 있다. 열 이름은 `columns`에 있다. 게임을 실행한 전용 WebView2 GPU 프로세스만 수집했다. 생성 시 기록한 프로세스 ID와 대조하고 표시 체인 하나와 코스 앞뒤 구간을 확인했다. 공개용 자료에는 프로세스 ID, 실제 시각과 메모리 주소를 넣지 않았다.
- `displayedGapMs` 중 `dropped == 0`이고 간격이 양수인 행만 화면 통계에 사용한다. 행 선택은 측정 시작 이후, 종료 직전까지 프레임을 제출한 시각을 기준으로 한다. 구간별 화면 통계에는 제출과 표시 사이의 지연만큼 경계 오차가 생길 수 있다.
- `sensors`는 1초마다 읽은 그래픽카드 전체의 상태다. `privateMB`는 게임과 WebView2 하위 프로세스의 전용 커밋 합계(MiB)다. 처음 한 번과 이후 약 7초마다 읽었다. 첫 64초 이후와 마지막 표본 및 중간 경향을 함께 본다.
- `measurements.json`의 `costObservations`는 열차 부근에서 기능을 하나씩 끈 렌더링 실험이다. 한 장당 소요 시간(ms)의 중앙값과 같은 회차에서 짝지어 비교한 단축률의 중앙값을 별도로 계산한다. 실제 표시 속도와 구분한다.

## 0.6.0 최적화 재현

먼저 프로젝트 루트에서 `npm.cmd ci`로 의존성을 설치하고 [빌드 절차](../../README.md)를 따른다. 이전 0.5.0 파일은 `node tools/windows/release-files.mjs`로 보관 ZIP에서 꺼낸다. ZIP, EXE, 내장 HTML의 해시를 대조하고 `.work/opt/base`에 둔다. 준비한 두 버전을 같은 컴퓨터에서 한 번에 하나씩 실행한다. 아래 예시는 Windows PowerShell 기준이다.

### 장면별 GPU 시간과 픽셀

```powershell
node tools/windows/release-files.mjs
$before = '.work/opt/base/index.html'
node tools/windows/perf-pair.mjs final-rtx $before index.html full rtx
node tools/windows/perf-pair.mjs final-amd $before index.html full amd
node tools/windows/perf-pair.mjs final-4k $before index.html 4k rtx
node tools/windows/perf-pair.mjs final-4k-flood $before index.html 4k-flood rtx
node tools/windows/perf-pair.mjs final-4k-walk $before index.html 4k-walk rtx
node tools/windows/perf-pair.mjs final-images $before index.html photo rtx
node tools/windows/perf-pair.mjs final-4k-images $before index.html 4k-stills rtx
node tools/windows/perf-pair.mjs final-eco-images $before index.html photo amd
node tools/windows/perf-pair.mjs final-eco-steady $before index.html steady amd
node tools/windows/check-tuning.mjs index.html final
```

- 이 기기에서 비교 대상이 같은지 확인하기 위해 RTX 5080과 AMD Radeon의 장치 이름을 확인한다. 다른 기기에서는 장치 설정과 검증할 이름을 함께 수정해야 한다.
- WebGL 2의 `EXT_disjoint_timer_query_webgl2`로 렌더링 명령 전체의 경과 시간을 기록한다. 한 묶음은 FHD 24장, 4K 14장, 내장 성능 모드 5장이다. 시간 측정은 같은 PC에서 A→B와 B→A 순을 번갈아 8쌍으로 나눴다. 각 쌍의 증감률 중앙값과 버전별 시간 중앙값은 별도로 계산한다. `wall`은 GPU 응답 대기까지 포함한 별도 수치다. GPU 시간의 역수를 모니터 FPS로 간주하지 않는다.
- 고정 카메라 15곳의 손전등 켜기와 끄기, 주행 경로 중 18곳을 비교했다. 4K는 그중 7곳이다. JPEG 저장 전 무손실 RGB 채널별 절대차, 임계값을 넘은 픽셀 수와 8×8 휘도 블록 SSIM을 기록한다. 성능 모드에서는 회전 직후와 게임 시간을 고정해 한 장 더 그린 뒤를 각각 기록한다. `steady` 검사는 두 버전의 반사 투영 행렬도 저장한다.
- 4K의 추가 주행 비교에서는 30~44초를 같은 속도로 걷는다. 물방울과 발걸음은 1/64초 간격으로 계산한다. 버전별로 침수 구간 384장과 손전등 구간 512장을 그린다. 8장마다 두 버전을 번갈아 비교한다. 한 초에 8개 구간씩이다. `moving.totals`에는 구간 전체의 프레임당 평균 GPU 시간과 단축된 묶음 수를 기록했다. 이 검사는 시간 진행을 고정하므로 실시간 FPS로 변환하지 않는다.
- `check-tuning.mjs`는 44프레임 동안 정지와 물결 갱신, 미세 이동, 시선 회전, 배율 변경, 손전등과 조명 변경, 바닥이 보이지 않는 시점, 화질 전환, 열두 번의 장소 이동을 시험한다.

### 실행 파일 전후 비교

구버전을 실행할 때만 현재 PowerShell 세션에서 `$env:CM_EXE='.work/opt/base/Cheongmyeong.exe'`를 설정한다. 새 버전은 `$env:CM_EXE=$null`로 지운 뒤 실행한다. 파일 이름은 `opt-조건-old`와 `opt-조건-new`다. 아래 명령은 순서대로 한 번씩 실행한다. 기본 창 측정과 입력 없이 구동하는 검사는 구분한다. 화면 표시 측정에는 이전에 설치한 같은 PresentMon 도구가 필요하다. 다른 프로그램 부하가 낮은 때에 측정하고, 이전 기록과 겹치는 이름은 별도 폴더에서 사용한다.

```powershell
function Invoke-StationPlayback([string]$Version, [string]$Mode, [string[]]$Options) {
    $saved = $env:CM_EXE
    try {
        $env:CM_EXE = if ($Version -eq 'old') { '.work/opt/base/Cheongmyeong.exe' } else { 'Cheongmyeong.exe' }
        node tools/windows/run.mjs "opt-$Mode-$Version" --task=live @Options
        if ($LASTEXITCODE -ne 0) { throw "Playback failed $Version $Mode" }
    } finally { $env:CM_EXE = $saved }
}
$uhd = @('--width=3840','--quality=native','--system-dpi','--gpu')
$eco = @('--width=1280','--quality=eco','--integrated')
$window = @('--show','--width=2560','--quality=auto','--system-dpi','--present','--gpu')
powershell.exe -NoProfile -NonInteractive -File tools/windows/read-system.ps1
node tools/windows/background-gpu.mjs screen
Invoke-StationPlayback old display $window
Invoke-StationPlayback new display $window
node tools/windows/background-gpu.mjs after
node tools/windows/background-gpu.mjs first
Invoke-StationPlayback old uhd $uhd
Invoke-StationPlayback new uhd $uhd
node tools/windows/background-gpu.mjs middle
Invoke-StationPlayback new uhd-repeat $uhd
Invoke-StationPlayback old uhd-repeat $uhd
node tools/windows/background-gpu.mjs last
Invoke-StationPlayback new eco $eco
Invoke-StationPlayback old eco $eco
node tools/windows/run.mjs opt-soak-new --width=2560 --system-dpi --quality=auto --runs=3
```

진단 중 저장된 화질에 따라 자동 검사에서 모드 이름이 어긋나는 문제가 있어, 세 버튼의 실제 선택 상태를 읽고 끝나면 원래 화질로 복원하도록 수정했다. 그 전의 진단용 EXE와 최종 EXE에는 같은 게임 HTML이 들어 있다. `early`에는 당시의 초기 실행 결과만 별도로 보관했다. 최종 통계에는 최종판과 0.5.0 파일을 다시 실행한 결과만 쓴다.

4K는 첫 주행에서 손전등을 켜기 직전 6초간의 수치가 낮아져 순서를 바꿔 한 차례 더 실행했다. 두 회차 모두 보존하고 프레임 간격 전체를 모아 집계한다. 4K와 내장 그래픽은 F8의 내부 FPS다. 기본 창의 표시 결과는 Windows에서 PresentMon으로 수집한 값이다. 자동 왕복은 게임 내부 프레임 간격, 소리, 메모리와 자원 재사용을 따로 검사한다.

### 0.6.0 검증과 보관

빌드와 패키징을 마친 후 최종 파일로 실행한다. `npm.cmd run check:launch`와 같은 검사는 잠깐 일반 게임 창을 연다. 다른 청명역 창이 있으면 일반 실행 검사는 건너뛴다.

```powershell
node --test tests/*.test.mjs | Out-File -Encoding utf8 review/optimization/tests.tap
$env:CM_EXE = (Get-Content .work/win/standalone.txt -Encoding utf8 -Raw).Trim()
node tools/windows/run.mjs opt-smoke --task=smoke --width=1920 --tunnel
$env:CM_EXE = $null
powershell.exe -NoProfile -NonInteractive -File tools/windows/launch-check.ps1 -Show -Label opt-launch
node tools/windows/check-recovery.mjs unsupported opt-unsupported
node tools/windows/check-recovery.mjs loss opt-loss
$env:CM_CHECK_FOLDER = '.work/win/opt-ui'
node tools/windows/check-player.mjs --short
node tools/check-tunnel.mjs index.html .work/win/opt-tunnel
foreach ($channel in @('chrome','msedge')) {
    $env:CM_CHECK_FOLDER = ".work/win/opt-$channel"
    $env:BROWSER = $channel
    node tools/check.mjs
}
$env:BROWSER = $null
$env:CM_CHECK_FOLDER = $null
node tools/windows/optimization.mjs
node tools/windows/render-optimization.mjs
npm.cmd run check:evidence
node tools/windows/check-optimization-ui.mjs
```

[측정값](../../review/optimization/measurements.json)의 `lab`에 세 가지 환경의 8쌍씩을, `flood`에 침수 구간의 추가 검사를, `quality`에 전체 화질 비교를 담았다. `route`는 EXE 주행 조건과 구간별 통계다. [프레임 기록](../../review/optimization/intervals.json.gz)의 `route.실행이름.frameMs`는 회차, 구간, 프레임 시간 순서다. `trace`는 기본 창에서 실제 표시를 확인한 두 실행에만 있다. `idle`은 청명역과 벤치마크를 닫은 뒤 측정한 RTX 전체 부하이고, `gpu`는 주행 중 카드 전체의 상태다. 개별 프로세스의 이름이나 실제 시각은 보관 결과에서 제외한다. 화면 결과와 내부 수치를 혼동하지 않도록 GPU 타이머, F8, PresentMon 수치를 따로 표시한다.

## 개발용 검사

빌드 도구와 절차는 [README](../../README.md)를 참고한다. 다음 명령은 빌드가 끝난 뒤 실행한다. 압축본과 원본을 덮어쓰지 않으려면 기존 측정용 폴더를 보존한 프로젝트 사본에서 새 버전을 패키징한다.

```powershell
npm.cmd test
npm.cmd run check:win
npm.cmd run package:win
npm.cmd run check:launch
npm.cmd run bench:win
npm.cmd run bench:chrome
```

일반 실행 검사는 방금 압축을 푼 사본을 진단 인수 없이 실행한다. 만든 창의 설정 메뉴와 FPS 표시만 Windows UI Automation으로 조작한 뒤 실제 최소화와 복구, 정상 종료를 확인한다. 게임 창이 잠깐 보인다. 이미 사용자가 게임을 실행 중이면 그 창에는 접근하지 않는다.

## 같은 조건의 추가 측정

아래 명령은 각각 끝난 뒤 다음 명령을 실행한다. 이름을 바꿔 두면 기존 기록이 남는다. `--present`를 쓰려면 Intel의 [PresentMon 2.6.1 x64](https://github.com/GameTechDev/PresentMon/releases/tag/v2.6.1) 콘솔 파일을 `.work/win/PresentMon-2.6.1-x64.exe`에 두거나 `PRESENTMON` 환경 변수로 경로를 지정한다. 도구가 확인한 파일 해시는 [run.mjs](run.mjs)에 고정되어 있다. 화면 로그가 필요 없으면 `--present`를 뺀다.

```powershell
node tools/windows/run.mjs local-fhd1 --task=live --show --width=1920 --present
node tools/windows/run.mjs local-uhd --task=live --show --width=3840 --system-dpi --quality=native --present
node tools/windows/run.mjs local-fhd2 --task=live --show --width=1920 --present
node tools/windows/run.mjs local-default --task=live --show --width=2560 --system-dpi --present --gpu
node tools/windows/run.mjs local-qhd --task=live --width=2560 --quality=native
node tools/windows/run.mjs local-amd720 --task=live --width=1280 --integrated
node tools/windows/run.mjs local-amd540 --task=live --width=1280 --quality=eco --integrated
node tools/windows/run.mjs local-loop --width=2560 --system-dpi --runs=10 --gpu
```

- `--show`가 있는 실행은 게임 창을 화면에 표시한다. 다른 창에 가리거나 화면보다 큰 경우는 같은 출력 조건으로 비교하지 않는다. `--integrated`는 저전력 GPU를 요청하므로 결과의 `boot.gpu`에서 실제 장치를 확인한다. `--gpu`는 NVIDIA 드라이버의 nvidia-smi가 있을 때만 붙인다.
- `--task=live`는 플레이어의 F8을 자동 시작하고 결과 대화상자 숫자와 기록을 대조한다. 반복 검사는 일반 HUD 없이 동일한 경로와 충돌, 물과 발소리, 손전등을 구동한다. 진단 모드는 음성 합성을 실행하고 게임 출력만 음소거한다.
- `node tools/windows/render-cost.mjs rtx`와 `node tools/windows/render-cost.mjs amd`는 코스 38.5초와 41.25초 지점에서 같은 카메라 움직임을 재현한다. 기능별로 순서를 바꿔 8회 추출하며, 마지막 픽셀을 읽어 그리기 완료를 기다린다. 이 실험은 Chrome에서 실행된다. 장치가 일치하지 않을 때는 결과를 저장하지 않는다.

모든 개발 로그는 `.work/win/`에 둔다. [evidence.mjs](evidence.mjs), [report.mjs](report.mjs)는 이 시험의 실행 이름과 화면 조건을 사용한 보고서 생성기다. 다른 PC에서 시험할 때는 그 PC의 장치명과 해상도를 기록하고 측정 조건과 해석을 다시 검토한다.
오류 안내를 재현하려면 `node tools/windows/check-recovery.mjs unsupported`와 `node tools/windows/check-recovery.mjs loss`를 순서대로 실행한다. 임시 Edge 세션에서만 WebGL을 비활성화하거나 해당 탭의 그래픽 연결 손실을 모의한다. 첫 검사는 초기화 실패에 대한 한국어 안내와 렌더러의 진단 예외를 확인한다. 두 번째 검사는 그래픽 설정 유지, 손실 시 초기화, 재시작 후 터널 진입을 확인한다. 실제 드라이버 장애나 런타임 미설치 상태를 재현하는 검사는 아니다.

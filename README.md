# 청명역 · 두 번의 불빛

![무너진 천장으로 햇빛이 들어오는 청명역 승강장](docs/station.jpg)

강이 도시를 삼킨 지 7년. 폐역 한편에서 동생의 수신기가 다시 울린다. 승강장과 물에 잠긴 선로를 지나 강변 교신소에 전원을 넣고, 해솔호에 올라 신호를 따라가는 1·3인칭 어드벤처다.

**0.11.0** · Three.js / WebGL 2 · 브라우저 단일 HTML · Windows x64

<p>
 <img src="docs/platform.jpg" width="49%" alt="배낭을 멘 한도윤이 어두운 승강장을 걷는 3인칭 화면">
 <img src="docs/tunnel.jpg" width="49%" alt="물에 잠긴 선로 끝에 멈춰 선 열차">
</p>
<p>
 <img src="docs/river.jpg" width="49%" alt="끊어진 다리와 물에 잠긴 도시가 보이는 강변">
 <img src="docs/boat.jpg" width="49%" alt="해 질 무렵 해솔호를 타고 강을 건너는 화면">
</p>

첫 화면은 폐역 전경이다. 이야기를 시작하면 한도윤의 시점으로 걷는다. 3인칭이나 인물 관찰은 직접 선택할 수 있다. 이 버전에서는 바닥에 디딘 발의 위치, 계단 높이와 보폭, 방향 전환 중 무게 이동, 배낭의 관성, 눈과 머리의 움직임을 다듬었다.

## 실행

저장소 루트에서 Node.js 22와 npm을 사용한다. Windows에서는 Node.js 22.16.0으로 확인했다.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run check:assets
Start-Process .\index.html
```

하드웨어 가속이 켜진 최신 Chrome 또는 Edge에서 실행한다. 게임 데이터는 `index.html`에 포함된다. 실행용 인물, 표면, 조명 데이터는 `assets/`에 있어 최초 빌드에 원본 사진이나 외부 게임 프로젝트가 필요하지 않다. 진행 상태와 사진은 해당 브라우저 또는 앱의 로컬 저장소에 남는다.

### Windows 실행 파일

x64 Windows, Visual Studio 2022의 C++ 데스크톱 개발 도구와 Windows SDK, PowerShell이 필요하다. 첫 빌드는 NuGet에서 버전과 해시를 고정한 WebView2 SDK를 받는다. 실행 PC에는 WebView2 Runtime이 필요하다.

```powershell
npm.cmd run build:win
npm.cmd run package:win
npm.cmd run check:release
npm.cmd run check:win
```

`build:win`은 HTML도 다시 만든다. 실행 파일은 `Cheongmyeong.exe`, 배포용 압축은 `review/doyun/Cheongmyeong-Windows-x64.zip`이다. 안내서와 고지, SHA-256 목록이 함께 들어간다. 테스트는 별도 프로필에서 실행한다.

## 조작

| 동작 | 키 |
| --- | --- |
| 이동, 달리기, 몸 낮추기 | W A S D / Shift / C |
| 둘러보기, 손전등, 확대 | 마우스 / F / Z |
| 1·3인칭 전환 | F4 또는 휠 클릭. 이야기 도보 중에는 V도 가능 |
| 조사, 수첩, 안내 숨기기 | Space 또는 Enter / Tab / H |
| 얼굴과 전신 관찰 | 메뉴에서 ‘한도윤 살펴보기’ 선택 후 마우스 드래그, 휠과 Z |
| 소리, 전체 화면, 포인터 해제 | M / F11 / Esc |

자세한 내용은 [게임 안내](windows/게임%20안내.txt)를 참조한다.

## 구조와 검증

- `src/engine`과 `src/scene`에서 이동·카메라·조명 및 역과 강변을 구성한다. `src/survivor`에 보행, 표정, 장비와 시점 전환 코드가 있다.
- [인물 동작 검증](tools/motion/README.md)과 [시작 화면·플레이어 검증](tools/avatar/README.md)에 측정 방법과 재현 명령이 있다. `npm run check:motion`은 브라우저 없이 보행을 계산한다.
- [소품 제작](tools/CRAFT.md)과 [최적화 기록](tools/OPTIMIZATION.md)에는 이전 버전에서 비교한 조건과 한계가 있다. 과거 문서의 `review/`와 `.work/` 경로는 로컬 제작 결과를 가리킨다.
- 조명이나 원본 인물을 다시 제작할 때에는 별도 도구와 제작 원본이 필요하다. [인물 출처](tools/face/SOURCES.md)와 [기준 해시](assets/doyun.source.json)를 함께 확인한다. 배포본에는 구운 재질과 모델만 쓴다.

## 이용 조건

자체 코드와 미술 자료에 대한 일반 재배포 허락은 부여하지 않는다. 외부 자료는 해당 라이선스를 따른다. 판매나 공개 전 [상업 이용 점검](COMMERCIAL_REVIEW.md)과 [사용 자료 및 고지](THIRD_PARTY.md)를 확인한다. 이 게임의 장소·사건·인물은 가상의 설정이며 철도 운영기관과 관련이 없다.

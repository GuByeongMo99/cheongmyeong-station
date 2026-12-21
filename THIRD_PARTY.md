# 청명역에 사용한 자료

## 화면과 빛

- 한도윤은 청명역을 위해 만든 가상의 성인이다. [인물 제작 자료](tools/face/SOURCES.md)에 원본과 작업 과정을 정리했다. MakeHuman Community의 [CC0 인체 데이터](tools/face/ref/LICENSE.ASSETS.md)에서 머리와 목의 초기 형상을 얻었다. 피부는 이 프로젝트에서 생성한 가상 인물 자료를 바탕으로 제작했다. 옷과 장비, 표정, 보행과 조타 동작은 이 게임에 맞게 만들었다. 제작 과정에 생성형 AI를 사용했고 플레이 중 실시간 생성은 없다.

- [Three.js](https://threejs.org/) 0.187.0을 사용한다. 배포용 `index.html` 끝에 MIT 라이선스 전문을 포함했다. 3D 형상의 삼각 분할에 쓰이는 [Earcut 3.0.2](https://github.com/mapbox/earcut/blob/v3.0.2/LICENSE)의 [ISC 고지](licenses/earcut.txt)도 HTML과 Windows 고지에 넣었다.
- 수신기와 단파 라디오, 공구함, 상자와 가방, 법랑 컵, 퓨즈함, 교신 장치는 이 프로젝트에서 설계한 모형이다. 눈금과 상표, 수첩 번호와 짐표는 가상의 도안이다.
- 모형을 준비할 때 Three.js에 들어 있는 meshoptimizer 1.1의 MeshoptSimplifier를 사용했다. Copyright (C) 2016–2026 Arseny Kapoulkine, MIT. 게임에는 계산을 마친 모형 자료가 들어가며 이 빌드 도구는 포함하지 않는다.
- 사용자의 해무 수영장과 제7 양수장 프로젝트에 있는 걷기, 시점, 빛 계산, 반사, 소리 합성, 자동 촬영 코드를 청명역에 맞게 옮겨 사용했다. 두 원본 폴더에는 기록하지 않았다.
- 청명역의 방, 파손된 단면, 계단, 선로, 식물, 파편 배치는 이 프로젝트에서 만든다. 역명판은 글자를 그려 만드는 표식이다. 선택한 폐역 기준 그림은 비교용으로만 보관한다. 표지와 한글 표시는 시스템 글꼴을 사용하며 글꼴 파일은 배포하지 않는다.
- 강 건너의 건물·안테나·산과 교량·차량·선박·선착장은 이 게임용 3D 구조물이다. 창문, 물결, 안내판, 계기판과 승선권은 프로그램이 그린다. 실재 역과 이름이 겹치지만 역의 구조, 사건과 인물은 창작 설정이다. 실제 철도 운영기관의 공식 작품이나 후원작이 아니다.
- 녹음 파일은 사용하지 않는다. 물방울과 발소리, 바람, 무전음, 배 엔진과 기적은 Web Audio로 합성한다. 두 차례의 교신에서 들리는 선율과 음색은 이 게임용으로 만들었다.
- 개발 도구인 esbuild와 playwright-core는 브라우저 실행 파일에 포함되지 않는다. 동영상은 시스템의 FFmpeg로 인코딩한다.

## 표면 자료

해무 수영장 프로젝트에 보관되어 있던 [Poly Haven의 CC0 자료](https://polyhaven.com/license)를 사용한다. 원저자와 원본 링크도 해당 프로젝트의 출처 기록에서 옮겼다. 이 프로젝트에 포함한 24개 파일은 [검증 목록](assets/surfaces.sha256)에 있다.

| 원본 | 제작자 | 청명역에서 사용한 곳 |
| --- | --- | --- |
| [Worn Mossy Plasterwall](https://polyhaven.com/a/worn_mossy_plasterwall) | Amal Kumar | 젖은 벽의 이끼, 이음새 |
| [Rough Plaster Broken](https://polyhaven.com/a/rough_plaster_broken) | Rob Tuytel | 벗겨진 회벽과 부서진 단면 |
| [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) | Amal Kumar | 명판, 철근, 의자, 난간, 레일 |
| [Concrete Floor Damaged 01](https://polyhaven.com/a/concrete_floor_damaged_01) | Rob Tuytel | 바닥 얼룩과 요철 |
| [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) | Dimitrios Savva, Rico Cilliers | 선로 침목과 가지 |
| [Dry Decay Leaves](https://polyhaven.com/a/dry_decay_leaves) | Amal Kumar | 낙엽과 바닥의 흙 |
| [Cracked Concrete Wall](https://polyhaven.com/a/cracked_concrete_wall) | Dimitrios Savva, Rico Cilliers | 균열, 타일 접착층 |
| [Peeling Painted Wall](https://polyhaven.com/a/peeling_painted_wall) | Dimitrios Savva | 갈라진 도막과 유약의 잔금 |
| [Worn Concrete Floor](https://polyhaven.com/a/worn_concrete_floor) | Dimitrios Savva | 마모된 승강장 포장석 |
| [Rubble](https://polyhaven.com/a/rubble) | Amal Kumar | 콘크리트 골재와 파편 |

위 여섯 세트는 색과 요철 두 파일씩, 아래 네 세트는 색, 요철, 높이·차폐·거칠기 세 파일씩 사용한다. `tools/build.mjs`가 파일 내용을 확인한 뒤 실행 파일에 넣는다.


## 윈도우 실행 파일

- [Microsoft.Web.WebView2 SDK 1.0.4402.50](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4402.50)의 x64 정적 로더를 사용했다. 로더와 관련 자료의 고지는 실행 파일의 리소스 103과 배포 압축본의 `NOTICES.txt`에 담았다. 브라우저 엔진 자체는 윈도우에 설치된 [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)을 사용한다.
- 아이콘은 청명역의 터널 단면과 선로 모양으로 직접 그렸다. 코드는 `tools/windows/icon.mjs`에 있다.
- [Intel PresentMon](https://github.com/GameTechDev/PresentMon/releases/tag/v2.6.1) 2.6.1은 제작 PC에서 게임의 그래픽 처리 과정만 측정하는 데 사용했다. 배포본에는 넣지 않았다.

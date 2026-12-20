# Insane-flight-simulator-

## [✈ Skybound 웹에서 바로 플레이](https://fast812.github.io/Insane-flight-simulator-/)

설치와 로그인 없이 WebGL 지원 브라우저에서 실행합니다. W로 가속해 61 kt를 넘기고 ↓로 이륙하세요. N은 공중 연습, G는 EXPERT, X는 CRAZY, E는 ENDLESS입니다. P로 일시정지하고 R로 재시작합니다. 프레임이 낮으면 L을 누르세요.

HOTAS One은 PC 모드로 연결한 후 버튼을 누르고 **조작법 → HOTAS 축 설정**에서 보정하세요. 브라우저가 장치를 인식해야 하며 보정값은 해당 브라우저에 저장됩니다. 웹용 조종석은 간소화된 계기판을 사용합니다. 그래픽 엔진은 [Three.js](docs/three.LICENSE.txt)입니다.

## Skybound V1.0

**[V1.0 Windows 64비트 EXE 다운로드](https://github.com/fast812/Insane-flight-simulator-/releases/download/v1.0.0/Skybound-win64.exe)** · [SHA-256](https://github.com/fast812/Insane-flight-simulator-/releases/download/v1.0.0/SHA256SUMS.txt)

미서명 빌드입니다. Windows Smart App Control이 실행을 차단할 수 있습니다. 차단되면 보안 설정을 유지하세요. SHA-256은 파일 일치 확인용이며 게시자 인증을 제공하지 않습니다.

### 성능과 조작

- F3로 기본 1280×800과 저사양 960×600 사이를 전환합니다. 저사양 모드에서는 구름을 숨기고 계기판 갱신 빈도를 낮춥니다. 비행 물리는 두 모드 모두 120Hz입니다.
- V1.0에서 계기판 텍스처의 색상 변환과 상하 반전을 줄이고 반복되는 글자를 캐시합니다. 기본 멀티샘플링을 껐습니다. 프레임 속도는 장치와 전원 설정에 따라 달라집니다.
- F1로 기체 선택 화면을 열고 닫습니다. 1~5로 Trainer, Acro, Racer, Sprint Jet, Falcon을 고르면 현재 모드가 재시작됩니다.
- C로 추적 → 조종석 → 전방 사선 시점을 순환합니다. 조종석에서 마우스 오른쪽 버튼을 누른 채 움직이거나 HOTAS 햇 스위치로 둘러봅니다. SDL 7번 버튼은 시점, 8번은 곡예 전환입니다.
- N은 고도 450m에서 곡예 연습을 시작합니다. 공중에서 J를 누르면 아케이드 곡예 조종으로 전환합니다. ←/→로 롤, ↓로 루프, A/D로 방향을 조절합니다. 배면이나 칼날 자세에서 조종간을 중립으로 놓으면 자세를 유지합니다. 6G를 넘으면 시야가 어두워집니다. 착륙 전 기체를 수평으로 맞추고 J로 일반 모드로 돌아오세요.
- E로 ENDLESS에 진입하거나 나갑니다. R로 새 코스를 생성합니다. 터널, 리프트, 낙석, 회전 날개, 이동문, 붕괴 다리가 무작위로 등장하며 45구간까지 간격과 폭이 줄어듭니다. 비행 구역은 좌우 80m, 고도 8~105m입니다. 기본 점수는 150점과 최대 65점의 속도 보너스입니다.
- G, X, E 코스에서 장애물과의 최소 간격이 5m 미만이면 100점, 2m 미만이면 300점, 1m 미만이면 500점입니다. 연속 성공은 최대 5배, 배면 통과는 추가 1,000점입니다. X 협곡에서 기체 아래쪽이 수면 3m 이내이고 전진 속력 조건을 충족하면 초당 50점을 얻습니다.
- 세 모드 모두 역방향으로 비행하면 실패합니다. 루프는 N 연습 모드를 권장합니다. 조종석은 공통 모델이며 기종별 성능은 게임용 근사치입니다.

## Windows 설치 안내

![고난도 회피 비행](preview.png)

### Windows 64비트용 단일 실행 파일

**[최신 Skybound EXE 다운로드](https://github.com/fast812/Insane-flight-simulator-/releases/latest/download/Skybound-win64.exe)** · [SHA-256](https://github.com/fast812/Insane-flight-simulator-/releases/latest/download/SHA256SUMS.txt)

GitHub 로그인 없이 위 링크로 받을 수 있습니다. 저장소의 downloads 폴더에는 이전 V0.3이 보관되어 있습니다.

EXE 하나만 내려받아 실행하세요. Python, Fly.bat, 별도 음원 설치가 필요 없습니다. 첫 화면까지 몇 초 걸릴 수 있습니다. 조이스틱 보정값은 `%LOCALAPPDATA%\Skybound\hotas.json`에 저장됩니다.

이 빌드에는 게시자 코드 서명이 없습니다. Windows Smart App Control이 차단할 수 있습니다. 차단되면 보안 설정을 유지하고 차단된 파일명과 메시지를 확인하세요. [Microsoft 안내](https://support.microsoft.com/en-gb/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions)

### 자동 설치 ZIP으로 실행하기

1. [V1.0 자동 설치 ZIP](https://github.com/fast812/Insane-flight-simulator-/releases/download/v1.0.0/Skybound-AutoSetup-win64.zip)을 내려받고 쓰기 가능한 폴더에 **모두 압축 풀기** 합니다.
2. **Fly.bat**을 더블클릭합니다. 64비트 Python 3.10~3.14가 없으면 WinGet으로 Python 3.14를 현재 사용자 계정에 설치합니다. Windows나 WinGet에서 확인을 요청하면 내용을 검토하세요.
3. 첫 실행 시 인터넷으로 Panda3D와 pygame-ce를 게임 폴더의 전용 환경에 설치하고 게임을 시작합니다. 다음부터 같은 Fly.bat으로 실행하세요.

Windows x64용입니다. WinGet이 없으면 Microsoft Store에서 앱 설치 관리자를 업데이트하세요. Smart App Control이 배치 파일이나 구성 요소를 차단하면 실행을 중단하고 보안 설정을 유지하세요.

실행 오류가 나면 콘솔에 표시된 메시지를 확인하세요. Fly.bat만 옮기거나 ZIP 안에서 실행하면 게임 파일을 찾을 수 없습니다. Python을 교체한 뒤 오류가 지속되면 게임을 종료하고 프로젝트 안의 .venv 폴더 이름을 .venv-old로 바꾼 후 다시 실행하세요.

### 조작 방법

Windows에서 Fly.bat을 더블클릭하세요. 게임 창을 선택하면 키보드로 조종됩니다.

- W를 약 13초 누르고 61 kt 이상에서 ↓를 약 0.9초 눌러 이륙합니다. 상승을 유지하려면 짧게 반복합니다.
- ↑/↓ 기수 내림/올림, ←/→ 좌우 기울임, A/D 러더, W/S 출력 증가/감소, Space 지상 제동
- P 일시정지, R 초기화, Esc 종료
- 짧은 착륙 연습은 이륙 직후 S를 3초간 눌러 출력을 줄이고 수평으로 활주로에 내려오면 Space로 제동합니다.
- 활주로 밖에 닿거나 심한 충격으로 착륙하면 충돌로 판정합니다. 건물과 나무에는 충돌 판정이 없습니다.

### V0.3 비행 조작

- F / V로 플랩을 10°씩 펼치거나 접습니다. 최대 30°이며 양력과 항력이 증가합니다.
- Page Up / Page Down으로 기수 올림과 내림 트림을 조절합니다. T로 중립에 맞춥니다.
- B로 약풍 → 강풍 → 무풍을 순환합니다. 동쪽으로 부는 바람과 상하 난기류가 비행 경로를 바꿉니다.
- C로 추적 시점과 프로펠러를 볼 수 있는 전방 사선 시점을 전환합니다. M으로 합성 엔진음을 끄거나 켭니다.

- H로 랜딩기어를 접거나 폅니다. 지상에서는 잠기며, 완전히 내리기까지 3초 걸립니다. 기어를 내리면 항력이 증가하고, 전개 중이거나 접힌 상태로 착륙하면 충돌합니다.

### V0.3.2 CRAZY 협곡

X를 누르면 강풍이 부는 붉은 협곡에서 출발합니다. X를 다시 누르면 자유비행, G는 EXPERT 전환, R은 현재 코스 재시작입니다. 102초 안에 24개 장애물을 피하세요.
첫 두 장애물은 왼쪽으로 피하고, 세 번째 수문을 넘기 위해 미리 상승하세요. 청록색 화살표는 통과 방향입니다. 날개까지 수면 8m와 상한 92m 사이에 유지하세요.
오른쪽 지도는 전방 약 470m를 보여줍니다. 빨간 선은 좌우 이동 벽, 노란 선은 수문과 다리입니다. 위아래 통과 방향은 상단 안내에서 확인합니다.
각 구간에서 150점과 속도 보너스(최대 65점)를 받습니다. 자동 비행과 충돌 테스트는 canyon_checks.py로 실행합니다.

### V0.3.1 EXPERT 장애물 회피

G를 누르면 강풍과 난기류가 고정된 코스에서 공중 출발합니다. 다시 G를 누르면 자유비행으로 돌아가고 R로 현재 모드를 재시작합니다.
첫 장애물은 왼쪽으로 피합니다. 노란색은 고정 장애물, 분홍색은 이동 장애물입니다. 화살표 방향으로 비행하고 화면 상단에서 다음 방향을 확인하세요. 코스 양쪽 벽의 청록색 선 사이에서 기체 전체가 고도 26~92m를 유지해야 합니다. 후진하거나 경계를 벗어나면 실패합니다.
100초 이내에 장애물 22개(이동식 11개 포함)를 피하면 완주합니다. 꼬리가 각 장애물을 벗어날 때 100점과 속도 보너스(초속 1m당 1점, 최대 60점)를 받습니다.

## HOTAS One
USB 연결 전에 PC 모드로 설정하세요. F2를 누르고 중립, 오른쪽, 당기기, 러더 오른쪽, 최소 출력, 최대 출력 순으로 각각 Enter를 누릅니다. 다른 조종축은 중립으로 두세요. 설정은 hotas.json에 저장됩니다. 출력 레버를 현재 출력에 맞추면 연동됩니다. 첫 버튼은 제동입니다. 연결 해제 시 현재 출력이 유지됩니다. W/S로 변경하세요. 장치가 보이지 않으면 Windows joy.cpl에서 인식 여부를 확인하세요.

K로 키보드 전용 모드를 켜거나 해제합니다. SDL 버튼 번호를 1부터 셀 때 2/3은 플랩 전개/회수, 4/5는 트림 올림/내림, 6은 랜딩기어입니다. 드라이버에 따라 실물 버튼 표기와 다를 수 있습니다.

## 개발

Windows x64, Python 3.14 환경에서 소스용 의존성을 설치한 다음 아래 명령으로 EXE를 다시 만들 수 있습니다.

```powershell
.\.venv\Scripts\python.exe -m pip install PyInstaller==6.22.3
.\.venv\Scripts\python.exe build_windows.py
.\dist\Skybound-v1.0-win64.exe --self-test
```

배포판에는 Python 3.14.2, Panda3D 1.10.16, pygame-ce 2.5.8이 포함됩니다. [pygame-ce 소스 및 라이선스](https://github.com/pygame-community/pygame-ce/tree/2.5.8)

v4_checks.py는 곡예, 니어미스 및 무한 모드를 검사합니다. checks.py는 이착륙과 기어, 입력, 충돌, 강풍에서의 자동 회피 비행을 검사합니다. preview.py는 회피 코스에서 FPS를 측정하고 화면을 저장합니다.
sounds 폴더에는 make_sounds.py로 만든 배기음, 프로펠러, 기류, 밸브 음원이 들어 있습니다. OpenAL에서 RPM, 출력, 속도, 플랩과 기어 상태에 맞춰 재생합니다. 실제 항공기 녹음이 아닌 합성음입니다.

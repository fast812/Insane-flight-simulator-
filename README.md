# Insane-flight-simulator-

## Skybound V0.3.2

![고난도 회피 비행](preview.png)

### Windows 64비트용 단일 실행 파일

**[최신 Skybound EXE 다운로드](https://github.com/fast812/Insane-flight-simulator-/releases/latest/download/Skybound-win64.exe)** · [SHA-256](https://github.com/fast812/Insane-flight-simulator-/releases/latest/download/SHA256SUMS.txt)

GitHub 로그인 없이 위 링크로 받을 수 있습니다. 저장소의 downloads 폴더에는 이전 V0.3이 보관되어 있습니다.

EXE 하나만 내려받아 실행하세요. Python, Fly.bat, 별도 음원 설치가 필요 없습니다. 첫 화면까지 몇 초 걸릴 수 있습니다. 조이스틱 보정값은 `%LOCALAPPDATA%\Skybound\hotas.json`에 저장됩니다.

이 빌드에는 게시자 코드 서명이 없습니다. Windows Smart App Control이 차단할 수 있습니다. 차단되면 보안 설정을 유지하고 차단된 파일명과 메시지를 확인하세요. [Microsoft 안내](https://support.microsoft.com/en-gb/windows/security/threat-malware-protection/smart-app-control-frequently-asked-questions)

### 소스 코드로 실행하기

1. GitHub에서 **Code → Download ZIP**을 선택하고 쓰기 가능한 폴더에 **모두 압축 풀기**를 실행합니다.
2. Python이 없다면 [Python 3.14 64비트](https://www.python.org/downloads/windows/)를 설치합니다. 설치 화면에 Add python.exe to PATH가 보이면 선택하세요.
3. 압축을 푼 폴더에서 **Fly.bat**을 더블클릭합니다. 처음에는 인터넷을 통해 Panda3D와 pygame-ce를 전용 가상환경에 설치합니다. 설치 중에는 창을 닫지 마세요.
4. 이후에는 같은 파일로 바로 실행할 수 있습니다. 조이스틱 없이도 키보드로 조종할 수 있습니다.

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
.\dist\Skybound-v0.3.2-win64.exe --self-test
```

배포판에는 Python 3.14.2, Panda3D 1.10.16, pygame-ce 2.5.8이 포함됩니다. [pygame-ce 소스 및 라이선스](https://github.com/pygame-community/pygame-ce/tree/2.5.8)

checks.py는 이착륙과 기어, 입력, 충돌, 강풍에서의 자동 회피 비행을 검사합니다. preview.py는 회피 코스에서 FPS를 측정하고 화면을 저장합니다.
sounds 폴더에는 make_sounds.py로 만든 배기음, 프로펠러, 기류, 밸브 음원이 들어 있습니다. OpenAL에서 RPM, 출력, 속도, 플랩과 기어 상태에 맞춰 재생합니다. 실제 항공기 녹음이 아닌 합성음입니다.

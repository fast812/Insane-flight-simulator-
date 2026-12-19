# Insane-flight-simulator-

## Skybound V0.1

![비행장 화면](preview.png)

### 처음 설치하기

Windows에서 Python 3.14를 설치한 뒤 프로젝트 폴더에서 PowerShell로 다음 명령을 실행하세요.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\Fly.bat
```

### 조작 방법

Windows에서 Fly.bat을 더블클릭하세요. 게임 창을 선택하면 키보드로 조종됩니다.

- W를 약 11초 누르고 51 kt 이상에서 ↓를 약 0.5초 눌러 이륙합니다. 상승을 유지하려면 짧게 반복합니다.
- ↑/↓ 기수 내림/올림, ←/→ 좌우 기울임, A/D 러더, W/S 출력 증가/감소, Space 지상 제동
- P 일시정지, R 초기화, Esc 종료
- 짧은 착륙 연습은 이륙 직후 S를 3초간 눌러 출력을 줄이고 수평으로 활주로에 내려오면 Space로 제동합니다.
- 활주로 밖에 닿거나 심한 충격으로 착륙하면 충돌로 판정합니다. 건물과 나무에는 충돌 판정이 없습니다.

## HOTAS One
USB 연결 전에 PC 모드로 설정하세요. F2를 누르고 중립, 오른쪽, 당기기, 러더 오른쪽, 최소 출력, 최대 출력 순으로 각각 Enter를 누릅니다. 다른 조종축은 중립으로 두세요. 설정은 hotas.json에 저장됩니다. 출력 레버를 현재 출력에 맞추면 연동됩니다. 첫 버튼은 제동입니다. 연결 해제 시 현재 출력이 유지됩니다. W/S로 변경하세요. 장치가 보이지 않으면 Windows joy.cpl에서 인식 여부를 확인하세요.

## 개발
Python 3.14.2에서 python -m venv .venv 실행 후 .venv\Scripts\python -m pip install -r requirements.txt 로 재설치 가능합니다.
checks.py는 입력과 비행 모델 테스트, preview.py는 창을 잠시 열어 정지 상태 FPS를 측정합니다. V0.1은 간이 비행 모델을 사용합니다.

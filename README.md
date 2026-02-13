# PLC UDP Monitor

PLC에서 전송하는 UDP 데이터를 실시간으로 모니터링하는 웹 애플리케이션입니다.

## 실행 방법

### 1. 백엔드 (Flask) 실행

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

백엔드가 `http://localhost:5000`에서 실행됩니다.

### 2. 프론트엔드 (React) 실행

새 터미널에서:

```bash
cd frontend
npm install
npm run dev
```

프론트엔드가 `http://localhost:5173`에서 실행됩니다.

### 3. 사용 방법

1. 브라우저에서 `http://localhost:5173` 접속
2. **바인딩 IP**: UDP 수신에 사용할 IP (기본: `0.0.0.0` - 모든 인터페이스)
3. **포트**: 수신할 UDP 포트 (기본: `5212`)
4. **UDP 연결** 버튼 클릭
5. PLC에서 해당 IP:Port로 데이터 전송 시 실시간으로 표시됩니다.

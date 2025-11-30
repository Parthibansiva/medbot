@echo off
echo ===================================================
echo Setting up and Running Med Chatbot App
echo ===================================================

echo.
echo [1/2] Starting Backend Server...
echo The backend will run on http://192.168.249.206:8000
start "Backend Server" cmd /k "pip install -r requirements.txt && uvicorn api:app --host 0.0.0.0 --port 8000 --reload"

echo.
echo [2/2] Starting Mobile App...
echo Options:
echo  - Scan QR code with Expo Go (Android/iOS)
echo  - Press 'w' in the terminal to run on Web
echo  - Press 'a' for Android Emulator, 'i' for iOS Simulator
cd mobile
start "Mobile App" cmd /k "npx expo start"

echo.
echo Both services are starting. Please check the new windows.
pause

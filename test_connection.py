import requests
import sys

BACKEND_URL = "http://192.168.71.206:8000"

print("="*50)
print("BACKEND CONNECTION TEST")
print("="*50)

# Test 1: Check if backend is running
print(f"\n[1] Testing connection to {BACKEND_URL}...")
try:
    response = requests.get(BACKEND_URL, timeout=5)
    if response.status_code == 200:
        print(f"[OK] Backend is running!")
        print(f"Response: {response.json()}")
    else:
        print(f"[FAIL] Backend returned status code: {response.status_code}")
except requests.exceptions.ConnectionError:
    print("[FAIL] Cannot connect to backend. Is the server running?")
    print("\nTroubleshooting:")
    print("1. Make sure you ran 'run_app.bat'")
    print("2. Check if the backend window shows 'Uvicorn running on...'")
    print("3. Check Windows Firewall settings")
    sys.exit(1)
except Exception as e:
    print(f"[FAIL] Error: {e}")
    sys.exit(1)

print("\n" + "="*50)
print("TEST COMPLETE - Backend is accessible!")
print("="*50)

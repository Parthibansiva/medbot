import os
import sys
from dotenv import load_dotenv
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Load environment variables
load_dotenv()

print("="*50)
print("DIAGNOSTIC TEST START")
print("="*50)

# 1. Check API Keys
groq_key = os.environ.get("GROQ_API_KEY")
eleven_key = os.environ.get("ELEVENLABS_API_KEY") or os.environ.get("ELEVEN_API_KEY")

print(f"GROQ_API_KEY: {'Found' if groq_key else 'MISSING'}")
print(f"ELEVENLABS_API_KEY: {'Found' if eleven_key else 'MISSING'}")

if not groq_key:
    print("ERROR: Cannot proceed without GROQ_API_KEY")
    sys.exit(1)

# 2. Test Imports
print("\nTesting Imports...")
try:
    from voice_of_the_patient import transcribe_with_groq
    print("[OK] voice_of_the_patient imported")
except Exception as e:
    print(f"[FAIL] voice_of_the_patient import failed: {e}")
    sys.exit(1)

try:
    from voice_of_the_doctor import text_to_speech_with_elevenlabs
    print("[OK] voice_of_the_doctor imported")
except Exception as e:
    print(f"[FAIL] voice_of_the_doctor import failed: {e}")
    sys.exit(1)

# 3. Test Transcription (Mocking if no file exists)
print("\nTesting Transcription...")
test_audio = "final.mp3" # Using existing file if available
if not os.path.exists(test_audio):
    # Create a dummy file if needed, but better to skip if not present
    print(f"[WARN] {test_audio} not found, skipping transcription test.")
else:
    try:
        print(f"Transcribing {test_audio}...")
        # We use a try/catch block for the actual API call
        text = transcribe_with_groq(
            GROQ_API_KEY=groq_key,
            audio_filepath=test_audio,
            stt_model="whisper-large-v3"
        )
        print(f"[OK] Transcription success: {text[:50].encode('utf-8', 'replace').decode('utf-8')}...")
    except Exception as e:
        print(f"[FAIL] Transcription failed: {e}")
        import traceback
        traceback.print_exc()

# 4. Test TTS
print("\nTesting TTS...")
try:
    output_file = "test_response.mp3"
    print(f"Generating speech to {output_file}...")
    result = text_to_speech_with_elevenlabs(
        input_text="Hello, this is a test.",
        output_filepath=output_file,
        translate=False # Skip translation for basic test
    )
    if result and os.path.exists(output_file):
        print(f"[OK] TTS success: File created at {result}")
        os.remove(output_file)
    else:
        print("[FAIL] TTS failed: No file created")
except Exception as e:
    print(f"[FAIL] TTS failed: {e}")
    import traceback
    traceback.print_exc()

print("="*50)
print("DIAGNOSTIC TEST COMPLETE")
print("="*50)

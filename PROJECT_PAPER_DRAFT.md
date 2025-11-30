# AI-Powered Multimodal Medical Assistant: A Technical Overview

## Abstract
This paper presents the design and implementation of an AI-powered medical assistant application designed to provide accessible, preliminary medical consultation. The system leverages a multimodal approach, accepting text, audio, and image inputs from users to simulate a natural consultation with a doctor. Built on a React Native mobile frontend and a FastAPI backend, the application integrates advanced Large Language Models (LLMs) for diagnosis, Whisper for speech-to-text, and ElevenLabs for text-to-speech synthesis, creating a seamless and empathetic user experience.

## 1. Introduction
Access to timely medical advice is a global challenge. This project aims to bridge the gap by developing a "AI Doctor" that is available 24/7. Unlike simple symptom checkers, this system engages in a conversational dialogue, remembers context, analyzes visual symptoms (e.g., skin conditions), and communicates via voice, making it accessible to users with varying levels of literacy and tech-savviness.

## 2. System Architecture
The system follows a client-server architecture:

*   **Client (Mobile App)**: A cross-platform mobile application built with React Native and Expo. It handles user interaction, audio recording, image capture, and local state management.
*   **Server (Backend)**: A Python-based REST API built with FastAPI. It acts as the orchestrator, processing requests, managing temporary files, and interfacing with external AI services.
*   **AI Services**:
    *   **Inference Engine (Groq)**: Powers the LLM (Llama 3) for rapid text generation and vision capabilities.
    *   **Speech-to-Text (Groq/Whisper)**: Converts user voice messages to text.
    *   **Text-to-Speech (ElevenLabs)**: Converts the AI's textual response into natural-sounding speech.

## 3. Key Modules and Implementation

### 3.1. The Frontend (Mobile Application)
*   **Framework**: React Native with Expo.
*   **Core Features**:
    *   **Chat Interface**: A dynamic chat UI supporting text bubbles, image rendering, and inline audio playback controls.
    *   **Multimodal Input**: Users can type, record voice messages (using `expo-av`), or upload/capture images (using `expo-image-picker`).
    *   **Session Management**: Utilizes `AsyncStorage` to persist chat history locally, allowing users to manage multiple consultation sessions.
    *   **Audio Management**: Custom implementation for per-message audio control, allowing users to listen to specific responses.

### 3.2. The Backend (FastAPI)
*   **Framework**: FastAPI (Python).
*   **Role**: Handles the `/chat` endpoint which accepts `multipart/form-data` (audio, image, text, history).
*   **Context Management**: Parses the chat history sent from the client to maintain conversation context, ensuring the AI remembers previous details (e.g., duration of symptoms).

### 3.3. The "Brain" (Intelligence & Vision)
*   **File**: `brain_of_the_doctor.py` & `api.py`
*   **Models**:
    *   **Text-only queries**: Uses `llama-3.3-70b-versatile` for high-quality medical reasoning.
    *   **Vision queries**: Uses `meta-llama/llama-4-scout-17b-16e-instruct` to analyze uploaded medical images.
*   **System Prompting**: Engineered prompts ensure the AI acts as an empathetic, professional doctor, asking clarifying questions before diagnosing and suggesting remedies.

### 3.4. The "Voice of the Patient" (Speech Recognition)
*   **File**: `voice_of_the_patient.py`
*   **Technology**: OpenAI's Whisper model (via Groq API `whisper-large-v3`).
*   **Function**: Transcribes user audio files into text with high accuracy, handling medical terminology effectively.

### 3.5. The "Voice of the Doctor" (Speech Synthesis)
*   **File**: `voice_of_the_doctor.py`
*   **Technology**: ElevenLabs API.
*   **Function**: Generates high-quality, human-like audio responses. The system supports multi-language output (e.g., English, Tamil) based on user preference.

## 4. Workflow
1.  **Input**: User sends a message (Text, Audio, or Image).
2.  **Processing**:
    *   If Audio: Backend saves temp file -> Transcribes via Whisper -> Text.
    *   If Image: Backend saves temp file -> Encodes to Base64.
3.  **Reasoning**: The aggregated text and image are sent to the LLM along with the conversation history and system prompt.
4.  **Response Generation**: The LLM generates a text response (diagnosis/advice).
5.  **Audio Synthesis**: The text response is converted to audio via ElevenLabs.
6.  **Output**: The Text, Audio (Base64), and Transcription are returned to the mobile app for display and playback.

## 5. Key Features
*   **Context Retention**: The bot remembers details from earlier in the conversation (e.g., "10 days ago").
*   **Visual Analysis**: Capable of analyzing visible symptoms from photos.
*   **Voice-First Interaction**: Full voice support for both input and output.
*   **Privacy-Focused**: Temporary files are sanitized and deleted immediately after processing.

## 6. Future Scope
*   Integration with Electronic Health Records (EHR).
*   Real-time video consultation capabilities.
*   On-device processing for enhanced privacy.

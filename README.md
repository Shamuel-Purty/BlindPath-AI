# BlindPath AI

### See the world through sound.

BlindPath AI is an AI-powered visual assistance prototype designed to help visually impaired users understand their surroundings through voice-based interaction, object detection, text recognition, and AI-powered image analysis.

## 🌐 Live Demo

**[Launch BlindPath AI](https://blindpath-ai-gfle.onrender.com)**


##  Features

- **Voice Assistant:** Interact with BlindPath AI using voice commands.
- **Object Detection:** Identify common objects and their approximate positions using AI.
- **Find Objects:** Ask the assistant to locate specific objects, such as a phone.
- **Text Recognition (OCR):** Extract and read text from the camera feed.
- **Ask Vision:** Ask questions about captured images using Google's Gemini AI.
- **Scene Description:** Receive descriptions of the visible surroundings.
- **Speech Interaction:** Listen to AI-generated responses.
- **Reading Controls:** Stop, continue, and restart text reading.
- **Camera Integration:** Capture visual information using the device camera.

##  Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Object Detection | TensorFlow.js, COCO-SSD |
| OCR | Tesseract.js |
| AI Vision | Google Gemini API |
| Backend | Python, Flask |
| Deployment | Render |
| Version Control | Git, GitHub |

##  Project Architecture

```text
BlindPath-AI/
│
├── index.html
├── css/
│   └── style.css
│
├── js/
│   ├── app.js
│   ├── camera.js
│   ├── speech.js
│   ├── vision.js
│   ├── ocr.js
│   ├── find-object.js
│   ├── ask-vision.js
│   └── voice-assistant.js
│
└── backend/
    ├── app.py
    ├── requirements.txt
    └── .env
```

##  Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/Shamuel-Purty/BlindPath-AI.git
cd BlindPath-AI
```

### 2. Create a virtual environment

```bash
cd backend
python -m venv venv
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` directory:

```env
GEMINI_API_KEY=your_gemini_api_key
```

### 5. Start the backend

```bash
python app.py
```

### 6. Open the application

Visit:

```text
http://127.0.0.1:5000/
```

##  Privacy & Security

- Gemini image analysis is initiated through explicit user actions.
- Captured images are sent to the Gemini API for visual analysis.
- API credentials are stored in environment variables rather than committed to GitHub.
- Camera access requires user permission.

##  Important Disclaimer

BlindPath AI is an experimental assistive technology prototype intended to provide visual information through audio interaction.

It is not a certified mobility aid and does not guarantee obstacle detection, safe navigation, or collision avoidance. It should not replace a white cane, guide dog, or other established mobility assistance.

##  Future Improvements

- Native Android application.
- Improved object detection and recognition.
- Enhanced OCR accuracy.
- Multilingual voice interaction.
- More natural conversational assistance.
- Offline AI capabilities.
- Dedicated wake-word activation.

##  Developer

**Shamuel Purty**

GitHub: [@Shamuel-Purty](https://github.com/Shamuel-Purty)

---

*BlindPath AI — See the world through sound.*

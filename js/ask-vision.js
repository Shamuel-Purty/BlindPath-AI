
/* ==========================================
   BlindPath AI - Ask Vision
========================================== */

const bpAskVisionButton = document.getElementById("askVisionBtn");
const bpAskVisionPanel = document.getElementById("askVisionPanel");

const bpVisionQuestion = document.getElementById("visionQuestion");
const bpAskVisionSubmit = document.getElementById("askVisionSubmit");

const bpAskVisionStatus = document.getElementById("askVisionStatus");
const bpVisionAnswer = document.getElementById("visionAnswer");

const bpVisionReadButton = document.getElementById("visionReadAloud");
const bpVisionStopButton = document.getElementById("visionStopReading");

let bpVisionAnswerText = "";
let bpVisionRequestRunning = false;

// Open and close Ask Vision panel
bpAskVisionButton.addEventListener("click", () => {

    bpAskVisionPanel.classList.toggle("active");

    if (bpAskVisionPanel.classList.contains("active")) {
        bpVisionQuestion.focus();
    }

});

// Capture camera image and send it to Gemini
async function bpAskGeminiVision() {

    if (bpVisionRequestRunning) return;

    const video = document.getElementById("cameraFeed");

    if (!video.srcObject || video.readyState < 2) {
        bpAskVisionStatus.textContent =
            "Please start the camera before asking a question.";
        return;
    }

    const question = bpVisionQuestion.value.trim();

    if (!question) {
        bpAskVisionStatus.textContent =
            "Please enter your question first.";
        bpVisionQuestion.focus();
        return;
    }

    bpVisionRequestRunning = true;
    bpAskVisionSubmit.disabled = true;
    bpVisionReadButton.disabled = true;

    bpVisionAnswerText = "";
    bpVisionAnswer.textContent = "Waiting for AI response...";

    bpAskVisionStatus.textContent =
        "Capturing image and analysing with Gemini...";

    try {

        // Capture current camera frame
        const canvas = document.createElement("canvas");

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const context = canvas.getContext("2d");

        context.drawImage(
            video,
            0,
            0,
            canvas.width,
            canvas.height
        );

        // Convert image to JPEG
        const imageData = canvas.toDataURL(
            "image/jpeg",
            0.85
        );

        // Send image and question to Flask
        const response = await fetch(
            "http://127.0.0.1:5000/api/ask-vision",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    question: question,
                    image: imageData
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Unable to analyse the image."
            );
        }

        bpVisionAnswerText = result.answer;

        bpVisionAnswer.textContent = bpVisionAnswerText;

        bpAskVisionStatus.textContent =
            "Analysis completed successfully.";

        bpVisionReadButton.disabled = false;

    } catch (error) {

        console.error("Ask Vision error:", error);

        bpVisionAnswer.textContent =
            "Unable to generate an answer.";

        bpAskVisionStatus.textContent =
            error.message || "Something went wrong.";

    } finally {

        bpVisionRequestRunning = false;
        bpAskVisionSubmit.disabled = false;

    }
}

// Read Gemini answer aloud
function bpReadVisionAnswer() {

    if (!bpVisionAnswerText) return;

    if (!("speechSynthesis" in window)) {
        bpAskVisionStatus.textContent =
            "Speech is not supported in this browser.";
        return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(
        bpVisionAnswerText
    );

    utterance.lang = "en-IN";

    const rateSlider = document.getElementById("speechRate");

    utterance.rate = rateSlider
        ? parseFloat(rateSlider.value)
        : 1;

    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
        bpAskVisionStatus.textContent = "Reading AI response...";
        bpVisionStopButton.disabled = false;
    };

    utterance.onend = () => {
        bpAskVisionStatus.textContent = "Finished reading response.";
        bpVisionStopButton.disabled = true;
    };

    utterance.onerror = () => {
        bpAskVisionStatus.textContent = "Unable to play the response.";
        bpVisionStopButton.disabled = true;
    };

    window.speechSynthesis.speak(utterance);

}

// Stop reading
function bpStopVisionReading() {

    window.speechSynthesis.cancel();

    bpVisionStopButton.disabled = true;

    bpAskVisionStatus.textContent =
        "Speech stopped.";

}

// Button events
bpAskVisionSubmit.addEventListener(
    "click",
    bpAskGeminiVision
);

bpVisionReadButton.addEventListener(
    "click",
    bpReadVisionAnswer
);

bpVisionStopButton.addEventListener(
    "click",
    bpStopVisionReading
);

// Voice input for Ask Vision
(() => {
    const voiceButton = document.getElementById("startVoiceInput");
    const voiceStatus = document.getElementById("voiceInputStatus");
    const questionInput = document.getElementById("visionQuestion");

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        voiceButton.disabled = true;
        voiceStatus.textContent =
            "Voice recognition is not supported in this browser. Please type your question.";
        return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    voiceButton.addEventListener("click", () => {
        try {
            recognition.start();
            voiceButton.disabled = true;
            voiceStatus.textContent = "Listening... Speak your question.";
        } catch (error) {
            voiceStatus.textContent =
                "Unable to start the microphone. Please try again.";
        }
    });

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;

        questionInput.value = transcript;

        voiceStatus.textContent =
            "Voice captured successfully. Review your question and press Capture & Ask.";
    };

    recognition.onerror = (event) => {
        voiceStatus.textContent =
            event.error === "not-allowed"
                ? "Microphone permission denied. Please allow microphone access."
                : "Voice recognition failed. Please try again or type your question.";
    };

    recognition.onend = () => {
        voiceButton.disabled = false;
    };
})();

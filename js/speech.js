
/* ==========================================
   BlindPath AI - Speech Engine
   Browser Web Speech API
========================================== */

let bpVoiceEnabled = false;
let bpLastSpokenText = "";
let bpCurrentSceneText = "";
let bpLastSpeechTime = 0;

const bpVoiceToggleButton =
    document.getElementById("voiceToggle");

const bpSpeechRate =
    document.getElementById("speechRate");

const bpVoiceStatus =
    document.getElementById("voiceStatus");

// Enable or disable voice output.
function bpSetVoiceEnabled(enabled) {

    bpVoiceEnabled = enabled;

    if (bpVoiceEnabled) {

        bpVoiceToggleButton.textContent = "Voice: On";
        bpVoiceStatus.textContent = "Voice assistance enabled.";

        // Speak the latest scene when voice is enabled.
        if (bpCurrentSceneText) {
            speakSceneDescription(bpCurrentSceneText, true);
        }

    } else {

        bpVoiceToggleButton.textContent = "Voice: Off";
        bpVoiceStatus.textContent = "Voice assistance disabled.";

        window.speechSynthesis.cancel();
    }
}

// Handle manual Voice On/Off button clicks.
bpVoiceToggleButton.addEventListener("click", () => {
    bpSetVoiceEnabled(!bpVoiceEnabled);
});

// Speak a scene description.
function speakSceneDescription(text, force = false) {

    bpCurrentSceneText = text;

    if (!bpVoiceEnabled || !text) {
        return;
    }

    if (!("speechSynthesis" in window)) {
        bpVoiceStatus.textContent =
            "Speech synthesis is not supported by this browser.";
        return;
    }

    const normalizedText = text.trim();

    if (!normalizedText) return;

    // Avoid repeating the same sentence.
    if (
        normalizedText === bpLastSpokenText &&
        !force
    ) {
        return;
    }

    // Avoid speaking too frequently when the scene changes.
    const now = Date.now();

    if (
        !force &&
        now - bpLastSpeechTime < 3500
    ) {
        return;
    }

    window.speechSynthesis.cancel();

    const utterance =
        new SpeechSynthesisUtterance(normalizedText);

    utterance.lang = "en-IN";
    utterance.rate = parseFloat(bpSpeechRate.value);
    utterance.pitch = 1;
    utterance.volume = 1;

    utterance.onstart = () => {
        bpVoiceStatus.textContent = "Speaking scene description...";
    };

    utterance.onend = () => {
        bpVoiceStatus.textContent = "Voice assistance ready.";
    };

    utterance.onerror = (event) => {
        console.error("Speech error:", event.error);

        bpVoiceStatus.textContent =
            "Unable to play speech. Check your audio output.";
    };

    bpLastSpokenText = normalizedText;
    bpLastSpeechTime = now;

    window.speechSynthesis.speak(utterance);
}

// Stop any ongoing speech.
function stopVoiceOutput() {

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    bpVoiceStatus.textContent = "Speech stopped.";
}


// Track the currently active assistant speech
let bpActiveSpeechCancel = null;

// Speak responses from the central BlindPath voice assistant
function bpSpeakAssistantResponse(text) {

    return new Promise((resolve) => {

        if (!text || !("speechSynthesis" in window)) {
            resolve(false);
            return;
        }

        // Stop any previous assistant speech
        if (bpActiveSpeechCancel) {
            bpActiveSpeechCancel();
        }

        // Pause microphone recognition
        if (typeof bpPauseVoiceAssistantListening === "function") {
            bpPauseVoiceAssistantListening();
        }

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        utterance.lang = "en-IN";
        utterance.rate = parseFloat(bpSpeechRate.value);
        utterance.pitch = 1;
        utterance.volume = 1;

        let finished = false;

        const finishSpeaking = (success) => {

            if (finished) return;

            finished = true;
            bpActiveSpeechCancel = null;

            if (typeof bpResumeVoiceAssistantListening === "function") {
                bpResumeVoiceAssistantListening();
            }

            resolve(success);
        };

        // Save the cancellation function
        bpActiveSpeechCancel = () => {
            finishSpeaking(false);
        };

        utterance.onend = () => {
            finishSpeaking(true);
        };

        utterance.onerror = (event) => {

            console.error("Assistant speech error:", event.error);

            finishSpeaking(false);
        };

        window.speechSynthesis.speak(utterance);
    });
}


// Stop the currently active assistant speech
function bpStopAssistantSpeech() {

    if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }

    if (bpActiveSpeechCancel) {
        bpActiveSpeechCancel();
    }
}

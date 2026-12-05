
/*
 * BlindPath AI - Voice Assistant
 * Central controller for voice interaction.
 */

// Voice assistant elements
const bpVoiceAssistantButton = document.getElementById("voiceAssistantButton");
const bpVoiceAssistantStatus = document.getElementById("voiceAssistantStatus");

// Speech recognition support
const bpSpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

// Assistant state
let bpVoiceAssistantActive = false;
let bpRecognition = null;
let bpIsListening = false;
let bpIsSpeaking = false;
let bpIsProcessingCommand = false;
let bpListenRestartTimer = null;

// Check browser support
if (!bpSpeechRecognition) {
    console.warn("Speech recognition is not supported in this browser.");
} else {

    bpRecognition = new bpSpeechRecognition();

    bpRecognition.lang = "en-IN";
    bpRecognition.continuous = false;
    bpRecognition.interimResults = false;
    bpRecognition.maxAlternatives = 1;

    bpRecognition.onstart = () => {
        bpIsListening = true;
        bpVoiceAssistantStatus.textContent =
            "Listening. Speak your command.";
    };

    bpRecognition.onresult = async (event) => {
        const command = event.results[0][0].transcript.trim();
        const text = command.toLowerCase();

        console.log("Voice command:", command);

       // Turn off voice assistant using a voice command
        if (
            text.includes("turn off blind path") ||
            text.includes("stop blind path") ||
            text.includes("deactivate blind path") ||
            text.includes("blindpath stop") ||
            text.includes("blind path stop")
        ) {
            console.log("Voice intent: TURN_OFF_ASSISTANT");

            bpStopVoiceAssistantWithConfirmation();

                bpVoiceAssistantButton.disabled = false;
                bpStopVoiceAssistantButton.disabled = true;

            return;
        }

       // Handle stop commands at any time
        if (
            text.includes("stop reading") ||
            text.includes("stop speaking") ||
            text.includes("be quiet")
        ) {
            console.log("Voice intent: STOP_SPEECH");

            if (bpOcrReadingActive) {
                bpStopRecognizedSpeech();
            } else if (typeof bpStopAssistantSpeech === "function") {
                bpStopAssistantSpeech();
            }

            return;
        }

        // Ignore ordinary commands while the assistant is speaking
        if (bpIsSpeaking) {
            return;
        }

        bpVoiceAssistantStatus.textContent = "You said: " + command;
        bpIsProcessingCommand = true;

        try {
            await bpProcessVoiceCommand(command);
        } catch (error) {
            console.error("Voice command error:", error);
            bpVoiceAssistantStatus.textContent = "Unable to process that command.";
        } finally {
            bpIsProcessingCommand = false;

            if (bpVoiceAssistantActive && !bpIsSpeaking && !bpIsListening) {
                bpScheduleVoiceListening(500);
            }
        }
    };

    bpRecognition.onerror = (event) => {
        console.warn("Voice recognition:", event.error);

        if (event.error === "no-speech") {
            bpVoiceAssistantStatus.textContent =
                "I didn't hear anything. Listening again...";
            return;
        }

        if (event.error === "not-allowed") {
            bpVoiceAssistantActive = false;
            if (bpListenRestartTimer) {
                clearTimeout(bpListenRestartTimer);
                bpListenRestartTimer = null;
            }
            bpVoiceAssistantStatus.textContent =
                "Microphone permission denied. Please allow microphone access.";
            bpVoiceAssistantButton.disabled = false;
            bpStopVoiceAssistantButton.disabled = true;
            return;
        }

        bpVoiceAssistantStatus.textContent =
            "Voice recognition interrupted. Please try again.";
    };

    bpRecognition.onend = () => {
        bpIsListening = false;

        if (
            bpVoiceAssistantActive &&
            (bpIsSpeaking || !bpIsProcessingCommand)
        ) {
            bpVoiceAssistantStatus.textContent =
                "Listening for your next command...";

            bpScheduleVoiceListening(800);
        }
    };
}

// Start voice assistant
// Start voice assistant
function bpStartVoiceAssistant() {

    if (!bpSpeechRecognition) {
        bpVoiceAssistantStatus.textContent =
            "Voice recognition is not supported in this browser.";
        return;
    }

    if (bpVoiceAssistantActive) return;

    bpVoiceAssistantActive = true;

    bpVoiceAssistantStatus.textContent =
        "Blind Path is activated.";

    bpSpeakAssistantResponse(
        "Blind Path is activated."
    );

    bpListenForCommand();
}
function bpScheduleVoiceListening(delay = 500) {
    if (bpListenRestartTimer) {
        clearTimeout(bpListenRestartTimer);
    }

    bpListenRestartTimer = setTimeout(() => {
        bpListenRestartTimer = null;
        bpListenForCommand();
    }, delay);
}
// Listen for a command
function bpListenForCommand() {

    if (!bpVoiceAssistantActive || bpIsListening ) {
        return;
    }

    try {
        bpRecognition.start();
    } catch (error) {
        console.error("Unable to start recognition:", error);
    }
}

// Stop voice assistant
function bpStopVoiceAssistant() {

    bpVoiceAssistantActive = false;

    if (bpListenRestartTimer) {
        clearTimeout(bpListenRestartTimer);
        bpListenRestartTimer = null;
    }

    if (bpRecognition && bpIsListening) {
        bpRecognition.stop();
    }

    window.speechSynthesis.cancel();

    bpIsListening = false;
    bpIsSpeaking = false;

    bpVoiceAssistantStatus.textContent =
        "Voice assistant stopped.";
}

// Stop voice assistant with spoken confirmation
async function bpStopVoiceAssistantWithConfirmation() {

    await bpSpeakAssistantResponse(
        "Blind Path is deactivated."
    );

    bpStopVoiceAssistant();
}

// Voice assistant button controls
const bpStopVoiceAssistantButton =
    document.getElementById("stopVoiceAssistantButton");

bpVoiceAssistantButton.addEventListener("click", () => {
    bpStartVoiceAssistant();
});

bpStopVoiceAssistantButton.addEventListener("click", () => {
    bpStopVoiceAssistant();
});

// Update button states
bpVoiceAssistantButton.addEventListener("click", () => {
    bpVoiceAssistantButton.disabled = true;
    bpStopVoiceAssistantButton.disabled = false;
});

bpStopVoiceAssistantButton.addEventListener("click", () => {
    bpVoiceAssistantButton.disabled = false;
    bpStopVoiceAssistantButton.disabled = true;
});

async function bpProcessVoiceCommand(command) {

    const text = command.toLowerCase().trim();

        // Turn camera ON using voice commands
        if (
            text.includes("turn on camera") ||
            text.includes("start camera") ||
            text.includes("camera on")
        ) {
            const video = document.getElementById("cameraFeed");

            if (video.srcObject) {
                await bpSpeakAssistantResponse(
                    "The camera is already on."
                );
                return;
            }

            bpVoiceAssistantStatus.textContent =
                "Starting camera...";

            const started = await bpActivateCamera();

            const response = started
                ? "Camera is now on. Object detection has started."
                : "I couldn't start the camera. Please check camera permissions.";

            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);

            return;
        }

        // Turn camera OFF using voice commands
        if (
            text.includes("turn off camera") ||
            text.includes("stop camera") ||
            text.includes("camera off")
        ) {
            bpDeactivateCamera();

            const response = "Camera is now off. ";

            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);

            return;
        }

        // Check camera status
        if (
            text.includes("camera status") ||
            text.includes("is camera on") ||
            text.includes("is the camera on")
        ) {
            const video = document.getElementById("cameraFeed");
            const cameraIsOn = !!video.srcObject;

            const response = cameraIsOn
                ? "The camera is currently on."
                : "The camera is currently off.";

            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);

            return;
        }

       // Enable spoken scene descriptions
        if (
            text.includes("turn on voice") ||
            text.includes("enable voice assistance") ||
            text.includes("voice on")
        ) {
            bpSetVoiceEnabled(true);

            const response = "voice assistance is activated.";

            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);

            return;
        }

        // Disable spoken scene descriptions
        if (
            text.includes("turn off voice") ||
            text.includes("disable voice assistance") ||
            text.includes("voice off")
        ) {
            const response = "voice assistance is deactivated.";

            // Speak before disabling voice output.
            await bpSpeakAssistantResponse(response);

            bpSetVoiceEnabled(false);

            bpVoiceAssistantStatus.textContent =
                "voice assistance is deactivated. Voice commands are still active.";

            return;
        }

        // Continue OCR reading from the last completed section
        if (
            text.includes("continue reading") ||
            text.includes("resume reading")
        ) {
            if (typeof bpContinueRecognizedText === "function") {
                bpVoiceAssistantStatus.textContent = "Continuing reading...";
                await bpContinueRecognizedText();
            }
            return;
        }

    // Restart OCR reading from the beginning
    if (
        text.includes("read again") ||
        text.includes("start reading again")
    ) {
        if (typeof bpRestartRecognizedText === "function") {
            bpVoiceAssistantStatus.textContent = "Restarting reading...";
            await bpRestartRecognizedText();
        }
        return;
    }

   
    // Describe Scene
    if (
        text.includes("describe") ||
        text.includes("surroundings") ||
        text.includes("around me")
    ) {
        console.log("Voice intent: DESCRIBE_SCENE");

        if (typeof detectionRunning === "undefined" || !detectionRunning) {
            const response = "Please start the camera first so I can describe your surroundings.";
            bpVoiceAssistantStatus.textContent = response;
            bpSpeakAssistantResponse(response);
            return;
        }

        const response =
            bpCurrentSceneText ||
            "I cannot identify any recognizable objects right now.";

        bpVoiceAssistantStatus.textContent = "Describing your surroundings...";
        bpSpeakAssistantResponse(response);

        return;
    }


    
    // Find Object
    if (
        text.includes("find") ||
        text.includes("where is") ||
        text.includes("where's") ||
        text.includes("locate")
    ) {
        console.log("Voice intent: FIND_OBJECT");

        if (!detectionRunning) {
            const response = "Please start the camera first so I can find an object.";
            bpVoiceAssistantStatus.textContent = response;
            bpSpeakAssistantResponse(response);
            return;
        }

        // Extract the requested object from the command
        const target = text
            .replace(/^(please\s+)?(find|locate|where is|where's)\s+/, "")
            .replace(/^(my|the)\s+/, "")
            .trim();

        if (!target || target === "object") {
            const response = "Which object would you like me to find?";
            bpVoiceAssistantStatus.textContent = response;
            bpSpeakAssistantResponse(response);
            return;
        }

        const targetInput = document.getElementById("targetObject");
        targetInput.value = target;

        bpStartObjectSearch();

        return;
    }

    
    
    // Read Text
    if (
        text.includes("read") ||
        text.includes("reading") ||
        text.includes("what is written") ||
        text.includes("what's written")
    ) {
        console.log("Voice intent: READ_TEXT");

        if (!detectionRunning) {
            const response = "Please start the camera first so I can read the text.";
            bpVoiceAssistantStatus.textContent = response;
            bpSpeakAssistantResponse(response);
            return;
        }

        bpVoiceAssistantStatus.textContent = "Scanning text...";

        try {
            await scanText();

            if (bpRecognizedText) {
                bpVoiceAssistantStatus.textContent = "Reading recognized text...";
                await bpReadRecognizedText();
            } else {
                const response = "I could not find readable text. Please adjust the camera and try again.";
                bpVoiceAssistantStatus.textContent = response;
                await bpSpeakAssistantResponse(response);
            }
        } catch (error) {
            console.error("Voice OCR error:", error);
            const response = "Something went wrong while reading the text.";
            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);
        }

        return;
    }


    // Ask Vision
    if (
        text.includes("ask vision") ||
        text.includes("ask blindpath") ||
        text.includes("ask blind path") ||
        text.includes("blind park") ||
        text.includes("blind part") ||
        text.includes("what is") ||
        text.includes("what's") ||
        text.includes("tell me") ||
        text.includes("explain this")
    ) {
        console.log("Voice intent: ASK_VISION");

        const questionInput = document.getElementById("visionQuestion");

        // Remove the Ask Vision activation phrase
        const question = text
            .replace(/^(please\s+)?(ask vision|ask blindpath|ask blind path|blind park|blind part)[, ]*/i, "")
            .trim();

        if (!question) {
            const response = "What would you like to know about what the camera sees?";
            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);
            return;
        }

        // Fill the question field
        questionInput.value = question;
        bpVisionAnswerText = "";
        bpVoiceAssistantStatus.textContent =
            "Sending your question to Gemini...";

        try {
            await bpAskGeminiVision();

            if (bpVisionAnswerText) {
                bpVoiceAssistantStatus.textContent =
                    "Gemini has answered your question.";

                await bpSpeakAssistantResponse(bpVisionAnswerText);
            } else {
                const response =
                    "I couldn't get an answer. Please check the camera and try again.";

                bpVoiceAssistantStatus.textContent = response;
                await bpSpeakAssistantResponse(response);
            }

        } catch (error) {
            console.error("Voice Ask Vision error:", error);

            const response =
                "Something went wrong while analysing the image.";

            bpVoiceAssistantStatus.textContent = response;
            await bpSpeakAssistantResponse(response);
        }

        return;
    }

    // Help
    if (text.includes("help")) {
        bpVoiceAssistantStatus.textContent =
            "Available commands: Describe Scene, Find Object, Read Text and Ask Vision.";
        return;
    }

    console.log("Voice intent: UNKNOWN");
    bpVoiceAssistantStatus.textContent =
        "Sorry, I didn't understand that command.";
}

// Pause microphone recognition while BlindPath is speaking
function bpPauseVoiceAssistantListening() {
    bpIsSpeaking = true;

    if (bpListenRestartTimer) {
        clearTimeout(bpListenRestartTimer);
        bpListenRestartTimer = null;
    }

    // Keep recognition active so interruption commands can be heard.
    if (bpVoiceAssistantActive && !bpIsListening) {
        bpScheduleVoiceListening(300);
    }
}
// Resume microphone recognition after BlindPath finishes speaking
function bpResumeVoiceAssistantListening() {
    bpIsSpeaking = false;

    if (bpVoiceAssistantActive && !bpIsProcessingCommand) {
        bpScheduleVoiceListening(500);
    }
}

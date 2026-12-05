// ==========================================
// BlindPath AI - OCR Text Reader
// ==========================================

const bpReadTextButton = document.getElementById("readTextBtn");
const bpOcrStatus = document.getElementById("ocrStatus");
const bpOcrText = document.getElementById("ocrText");
const bpReadAloudButton = document.getElementById("readAloudBtn");
const bpStopReadingButton = document.getElementById("stopReadingBtn");
const bpOcrVideo = document.getElementById("cameraFeed");
const bpOcrSpeechRate = document.getElementById("speechRate");

let bpRecognizedText = "";

// Scan text from the current camera frame
async function scanText() {

    if (!bpOcrVideo.srcObject || bpOcrVideo.readyState < 2) {
        bpOcrStatus.textContent = "Please start the camera before scanning.";
        return;
    }

    if (typeof Tesseract === "undefined") {
        bpOcrStatus.textContent = "OCR library could not be loaded. Check your internet connection.";
        return;
    }

    bpReadTextButton.disabled = true;
    bpReadAloudButton.disabled = true;

    bpRecognizedText = "";
    bpOcrChunks = [];
    bpOcrCurrentChunk = 0;
    bpOcrStopRequested = false;
    bpOcrText.textContent = "Processing...";
    bpOcrStatus.textContent = "Preparing image for text recognition...";

    // Capture and preprocess camera frame
    const bpOcrCanvas = document.createElement("canvas");

    // Upscale image by 1.5x
    const bpScaleFactor = 1.5;

    bpOcrCanvas.width =
        Math.round(bpOcrVideo.videoWidth * bpScaleFactor);

    bpOcrCanvas.height =
        Math.round(bpOcrVideo.videoHeight * bpScaleFactor);

    const bpOcrContext = bpOcrCanvas.getContext("2d");

    // Improve text visibility
    bpOcrContext.filter =
        "grayscale(100%) contrast(135%)";

    // Draw enhanced camera image
    bpOcrContext.drawImage(
        bpOcrVideo,
        0,
        0,
        bpOcrCanvas.width,
        bpOcrCanvas.height
    );

    // Reset filter
    bpOcrContext.filter = "none";

    try {

        const result = await Tesseract.recognize(
            bpOcrCanvas,
            "eng",
            {
                logger: function (progress) {

                    if (progress.status === "recognizing text") {

                        const percentage = Math.round(
                            progress.progress * 100
                        );

                        bpOcrStatus.textContent =
                            `Recognizing text: ${percentage}%`;
                    }
                }
            }
        );

        bpRecognizedText = result.data.text.trim();

        if (bpRecognizedText) {

            bpOcrText.textContent = bpRecognizedText;

            bpOcrStatus.textContent =
                "Text recognition completed.";

            bpReadAloudButton.disabled = false;

        } else {

            bpOcrText.textContent =
                "No readable text was found.";

            bpOcrStatus.textContent =
                "Try moving the camera closer to the text and scan again.";
        }

    } catch (error) {

        console.error("OCR error:", error);

        bpOcrText.textContent =
            "Unable to recognize text.";

        bpOcrStatus.textContent =
            "OCR failed. Please try again.";

    } finally {

        bpReadTextButton.disabled = false;
    }
}



// ==========================================
// Resumable OCR Speech Reader
// ==========================================

let bpOcrChunks = [];
let bpOcrCurrentChunk = 0;
let bpOcrReadingActive = false;
let bpOcrStopRequested = false;

// Divide recognized text into manageable chunks
function bpCreateOcrChunks(text, maxLength = 450) {
    const lines = text
        .split(/\n+/)
        .map(line => line.trim())
        .filter(line => line.length > 0);

    const chunks = [];

    for (const line of lines) {
        if (line.length <= maxLength) {
            chunks.push(line);
        } else {
            for (let i = 0; i < line.length; i += maxLength) {
                chunks.push(line.slice(i, i + maxLength));
            }
        }
    }

    return chunks;
}

// Read recognized text
async function bpReadRecognizedText() {

    if (!bpRecognizedText || bpOcrReadingActive) return;

    if (typeof bpSpeakAssistantResponse !== "function") {
        bpOcrStatus.textContent = "Speech service is unavailable.";
        return;
    }

    if (bpOcrChunks.length === 0) {
        bpOcrChunks = bpCreateOcrChunks(bpRecognizedText);
        bpOcrCurrentChunk = 0;
    }

    bpOcrReadingActive = true;
    bpOcrStopRequested = false;

    bpReadAloudButton.disabled = true;
    bpStopReadingButton.disabled = false;

    while (
        bpOcrCurrentChunk < bpOcrChunks.length &&
        !bpOcrStopRequested
    ) {

        bpOcrStatus.textContent =
            `Reading section ${bpOcrCurrentChunk + 1} of ${bpOcrChunks.length}...`;

        const success = await bpSpeakAssistantResponse(
            bpOcrChunks[bpOcrCurrentChunk]
        );

        if (!success || bpOcrStopRequested) break;

        bpOcrCurrentChunk++;
    }

    bpOcrReadingActive = false;

    bpStopReadingButton.disabled = true;
    bpReadAloudButton.disabled = !bpRecognizedText;

    if (bpOcrCurrentChunk >= bpOcrChunks.length) {

        bpOcrStatus.textContent = "Finished reading text.";
        bpOcrChunks = [];
        bpOcrCurrentChunk = 0;

    } else if (bpOcrStopRequested) {

        bpOcrStatus.textContent =
            "Reading stopped. You can continue from the last completed section.";

    } else {

        bpOcrStatus.textContent = "Reading interrupted.";
    }
}


// Continue from the saved section
async function bpContinueRecognizedText() {

    if (!bpOcrChunks.length || bpOcrReadingActive) return;

    await bpReadRecognizedText();
}


// Restart from the beginning
async function bpRestartRecognizedText() {

    if (bpOcrReadingActive) return;

    bpOcrChunks = [];
    bpOcrCurrentChunk = 0;

    await bpReadRecognizedText();
}


// Stop current reading
function bpStopRecognizedSpeech() {

    if (!bpOcrReadingActive) return;

    bpOcrStopRequested = true;
    bpStopAssistantSpeech();

    bpOcrStatus.textContent = "Stopping reading...";
}



// Button events
bpReadTextButton.addEventListener("click", scanText);

bpReadAloudButton.addEventListener(
    "click",
    bpReadRecognizedText
);

bpStopReadingButton.addEventListener(
    "click",
    bpStopRecognizedSpeech
);
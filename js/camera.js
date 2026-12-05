
let cameraStream = null;

const video = document.getElementById("cameraFeed");
const placeholder = document.getElementById("cameraPlaceholder");
const status = document.getElementById("cameraStatus");
const message = document.getElementById("cameraMessage");

const startButton = document.getElementById("startCamera");
const stopButton = document.getElementById("stopCamera");

async function startCamera() {
    try {
        if (!navigator.mediaDevices?.getUserMedia) {
            throw new Error("Camera access is not supported here. Use HTTPS or localhost.");
        }

        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: { ideal: "environment" }
            },
            audio: false
        });

        video.srcObject = cameraStream;
        await video.play();

        video.style.display = "block";
        placeholder.style.display = "none";

        status.textContent = "Camera Active";
        message.textContent = "Camera is active. You can now view your surroundings.";

        startButton.disabled = true;
        stopButton.disabled = false;

    } catch (error) {
        console.error("Camera error:", error);

        message.textContent =
            error.name === "NotAllowedError"
                ? "Camera permission denied. Please allow camera access."
                : error.message || "Unable to start camera.";

        status.textContent = "Camera Off";
    }
}

function stopCamera() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    video.srcObject = null;
    video.style.display = "none";
    placeholder.style.display = "flex";

    status.textContent = "Camera Off";
    message.textContent = "Camera is currently inactive.";

    startButton.disabled = false;
    stopButton.disabled = true;
}

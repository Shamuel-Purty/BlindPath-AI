
const bpStartButton = document.getElementById("startCamera");
const bpStopButton = document.getElementById("stopCamera");

// Start camera and object detection.
async function bpActivateCamera() {
    await startCamera();

    const video = document.getElementById("cameraFeed");

    if (video.srcObject) {
        await startObjectDetection();
        return true;
    }

    return false;
}

// Stop object detection and camera.
function bpDeactivateCamera() {
    stopObjectDetection();
    stopCamera();
}

// Manual camera button controls.
bpStartButton.addEventListener("click", async () => {
    await bpActivateCamera();
});

bpStopButton.addEventListener("click", () => {
    bpDeactivateCamera();
});

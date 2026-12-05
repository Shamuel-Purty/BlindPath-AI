
const bpStartButton = document.getElementById("startCamera");
const bpStopButton = document.getElementById("stopCamera");

bpStartButton.addEventListener("click", async () => {
    await startCamera();

    const video = document.getElementById("cameraFeed");

    if (video.srcObject) {
        await startObjectDetection();
    }
});

bpStopButton.addEventListener("click", () => {
    stopObjectDetection();
    stopCamera();
});

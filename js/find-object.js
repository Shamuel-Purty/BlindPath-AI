// ==========================================
// BlindPath AI - Find Object
// ==========================================

const bpFindObjectButton = document.getElementById("findObjectBtn");
const bpFindObjectPanel = document.getElementById("findObjectPanel");
const bpTargetInput = document.getElementById("targetObject");
const bpStartFindingButton = document.getElementById("startFindingBtn");
const bpStopFindingButton = document.getElementById("stopFindingBtn");
const bpFindObjectStatus = document.getElementById("findObjectStatus");

let bpFindObjectSearching = false;
let bpTargetObjectName = "";
let bpObjectFound = false;

// Common names mapped to COCO-SSD categories
const bpObjectAliases = {
    phone: "cell phone",
    mobile: "cell phone",
    mobilephone: "cell phone",
    cellphone: "cell phone",
    tv: "tv",
    television: "tv",
    sofa: "couch",
};

// Normalize user input
function bpNormalizeObjectName(name) {
    return name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ");
}

// Open Find Object panel
bpFindObjectButton.addEventListener("click", () => {
    bpFindObjectPanel.classList.toggle("active");

    if (bpFindObjectPanel.classList.contains("active")) {
        bpTargetInput.focus();
    }
});

// Start searching
function bpStartObjectSearch() {

    const video = document.getElementById("cameraFeed");

    if (!video.srcObject || !detectionRunning) {
        bpFindObjectStatus.textContent =
            "Please start the camera before searching.";
        return;
    }

    const enteredName = bpNormalizeObjectName(
        bpTargetInput.value
    );

    if (!enteredName) {
        bpFindObjectStatus.textContent =
            "Please enter an object name.";
        return;
    }

    bpTargetObjectName =
        bpObjectAliases[enteredName.replace(/\s/g, "")] || enteredName;

    bpFindObjectSearching = true;
    bpObjectFound = false;

    bpFindObjectStatus.textContent =
        `Searching for ${bpTargetObjectName}... Keep the camera moving slowly.`;

    bpStartFindingButton.disabled = true;
    bpStopFindingButton.disabled = false;

    bpTargetInput.disabled = true;
}

// Check detections from vision.js
function updateFindObjectDetections(objects) {

    if (!bpFindObjectSearching || bpObjectFound) {
        return;
    }

    const matchingObject = objects.find(object => {

        const detectedName = bpNormalizeObjectName(object.class);

        return detectedName === bpTargetObjectName;
    });

    if (!matchingObject) {
        bpFindObjectStatus.textContent =
            `Still searching for ${bpTargetObjectName}...`;
        return;
    }

    bpObjectFound = true;
    bpFindObjectSearching = false;

    const position = matchingObject.position.replace("-", " ");

    const message =
        `Found ${bpTargetObjectName} near the ${position} of the camera view.`;

    bpFindObjectStatus.textContent = message;

    bpStartFindingButton.disabled = false;
    bpStopFindingButton.disabled = true;
    bpTargetInput.disabled = false;

    // Speak the result
    if ("speechSynthesis" in window) {

        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(message);

        utterance.lang = "en-IN";
        utterance.rate = 1;

        window.speechSynthesis.speak(utterance);
    }
}

// Stop searching
function bpStopObjectSearch() {

    bpFindObjectSearching = false;
    bpObjectFound = false;

    bpStartFindingButton.disabled = false;
    bpStopFindingButton.disabled = true;
    bpTargetInput.disabled = false;

    bpFindObjectStatus.textContent =
        "Object search stopped.";
}

// Button events
bpStartFindingButton.addEventListener(
    "click",
    bpStartObjectSearch
);

bpStopFindingButton.addEventListener(
    "click",
    bpStopObjectSearch
);
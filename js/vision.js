
// ==========================================
// BlindPath AI - Spatial Intelligence Engine
// TensorFlow.js + COCO-SSD
// ==========================================

let detectionModel = null;
let detectionRunning = false;
let detectionFrame = null;
let detectionBusy = false;
let lastDetectionTime = 0;

const predictionHistory = [];
const HISTORY_LIMIT = 3;
const canvas = document.getElementById("detectionCanvas");
const ctx = canvas.getContext("2d");

const aiStatus = document.getElementById("aiStatus");
const detectionList = document.getElementById("detectionList");
const sceneDescription =
    document.getElementById("sceneDescription");

// ------------------------------------------
// 1. LOAD AI MODEL
// ------------------------------------------

async function loadVisionModel() {
    if (detectionModel) return detectionModel;

    aiStatus.textContent = "Loading AI vision model...";

    try {
        await tf.ready();

        detectionModel = await cocoSsd.load({
            base: "lite_mobilenet_v2"
        });

        aiStatus.textContent = "AI model loaded successfully.";

        return detectionModel;

    } catch (error) {
        console.error("Model loading error:", error);

        aiStatus.textContent =
            "Unable to load AI model. Check your internet connection.";

        throw error;
    }
}

// ------------------------------------------
// 2. START OBJECT DETECTION
// ------------------------------------------

async function startObjectDetection() {
    const video = document.getElementById("cameraFeed");

    if (!video.srcObject) return;

    try {
        await loadVisionModel();

        detectionRunning = true;
        detectionBusy = false;
        lastDetectionTime = 0;

        aiStatus.textContent = "Analyzing your surroundings...";
        predictionHistory.length = 0;

        detectionLoop(video);

    } catch (error) {
        console.error(error);
    }
}

// ------------------------------------------
// 3. CONTINUOUS DETECTION LOOP
// ------------------------------------------

async function detectionLoop(video) {
    if (!detectionRunning) return;

    detectionFrame = requestAnimationFrame(() => {
        detectionLoop(video);
    });

    const now = performance.now();

    if (now - lastDetectionTime < 700 || detectionBusy) {
        return;
    }

    if (video.readyState < 2 || !video.videoWidth) {
        return;
    }

    lastDetectionTime = now;
    detectionBusy = true;

    try {
        const predictions = await detectionModel.detect(
            video,
            10,
            0.55
        );

        if (!detectionRunning) return;

        const spatialObjects = predictions.map(object =>
            analyzeObject(object, video.videoWidth, video.videoHeight)
        );

        const stableObjects =
            stabilizePredictions(spatialObjects);

        const prioritizedObjects =
            prioritizeObjects(stableObjects);

        // Update Find Object search
        updateFindObjectDetections(stableObjects);

        drawDetections(prioritizedObjects, video);

        displayDetections(prioritizedObjects);

        generateSceneDescription(prioritizedObjects);

    } catch (error) {
        console.error("Detection error:", error);

        aiStatus.textContent = "Detection encountered an error.";

    } finally {
        detectionBusy = false;
    }
}

// ------------------------------------------
// 4. SPATIAL ANALYSIS
// ------------------------------------------

function analyzeObject(object, frameWidth, frameHeight) {

    const [x, y, width, height] = object.bbox;

    const centerX = x + width / 2;
    const centerY = y + height / 2;

    const horizontalRatio = centerX / frameWidth;
    const verticalRatio = centerY / frameHeight;

    let horizontalPosition;

    if (horizontalRatio < 0.33) {
        horizontalPosition = "left";
    } else if (horizontalRatio > 0.66) {
        horizontalPosition = "right";
    } else {
        horizontalPosition = "center";
    }

    let verticalPosition;

    if (verticalRatio < 0.33) {
        verticalPosition = "upper";
    } else if (verticalRatio > 0.66) {
        verticalPosition = "lower";
    } else {
        verticalPosition = "middle";
    }

    let position;

    if (verticalPosition === "middle") {
        position = horizontalPosition;
    } else if (horizontalPosition === "center") {
        position = `${verticalPosition}-center`;
    } else {
        position = `${verticalPosition}-${horizontalPosition}`;
    }

    const areaRatio =
        (width * height) / (frameWidth * frameHeight);

    const distanceFromCenter = Math.sqrt(
        Math.pow(horizontalRatio - 0.5, 2) +
        Math.pow(verticalRatio - 0.5, 2)
    );

    return {
        ...object,

        position,

        horizontalPosition,
        verticalPosition,

        areaRatio,

        distanceFromCenter
    };
}

// ------------------------------------------
// 5. CONTEXT PRIORITIZATION
// ------------------------------------------

function prioritizeObjects(objects) {

    return objects
        .map(object => {

            const confidenceScore = object.score;

            const sizeScore = Math.min(
                object.areaRatio * 5,
                1
            );

            const centralityScore = Math.max(
                0,
                1 - object.distanceFromCenter / 0.71
            );

            // Attention-ranking heuristic.
            // This is not a safety or danger score.

            const priorityScore =
                (confidenceScore * 0.65) +
                (sizeScore * 0.20) +
                (centralityScore * 0.15);

            return {
                ...object,
                priorityScore
            };
        })
        .sort((a, b) =>
            b.priorityScore - a.priorityScore
        );
}

// ------------------------------------------
// 6. DRAW ACCURATE DETECTION BOXES
// ------------------------------------------

function drawDetections(objects, video) {

    const frameWidth = video.videoWidth;
    const frameHeight = video.videoHeight;

    const displayWidth = video.clientWidth;
    const displayHeight = video.clientHeight;

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Match the video element's object-fit: contain layout.
    const scale = Math.min(
        canvas.width / frameWidth,
        canvas.height / frameHeight
    );

    const offsetX =
        (canvas.width - frameWidth * scale) / 2;

    const offsetY =
        (canvas.height - frameHeight * scale) / 2;

    objects.forEach(object => {

        const [x, y, width, height] = object.bbox;

        const boxX = x * scale + offsetX;
        const boxY = y * scale + offsetY;
        const boxWidth = width * scale;
        const boxHeight = height * scale;

        ctx.strokeStyle = "#55D6BE";
        ctx.lineWidth = 2;

        ctx.strokeRect(
            boxX,
            boxY,
            boxWidth,
            boxHeight
        );

        const label =
            `${object.class} ${(object.score * 100).toFixed(0)}%`;

        ctx.font = "13px Arial";

        const textWidth = ctx.measureText(label).width;

        const labelY = Math.max(19, boxY);

        ctx.fillStyle = "#55D6BE";

        ctx.fillRect(
            boxX,
            labelY - 19,
            textWidth + 12,
            19
        );

        ctx.fillStyle = "#10221F";

        ctx.fillText(
            label,
            boxX + 6,
            labelY - 5
        );
    });
}

// ------------------------------------------
// 7. DISPLAY SPATIAL DETECTIONS
// ------------------------------------------

function stabilizePredictions(objects) {

    // Save the object categories detected in this frame.
    predictionHistory.push(
        [...new Set(objects.map(object => object.class))]
    );

    // Keep only the latest three frames.
    if (predictionHistory.length > HISTORY_LIMIT) {
        predictionHistory.shift();
    }

    // Count how many frames recognized each category.
    const stableClasses = new Set();

    for (const object of objects) {

        const appearances = predictionHistory.filter(
            frame => frame.includes(object.class)
        ).length;

        if (appearances >= 2) {
            stableClasses.add(object.class);
        }
    }

    // Return the latest detections belonging to stable categories.
    return objects.filter(object =>
        stableClasses.has(object.class)
    );
}

function displayDetections(objects) {

    detectionList.replaceChildren();

    if (objects.length === 0) {
        aiStatus.textContent = "No recognizable objects detected.";

        return;
    }

    aiStatus.textContent =
        `${objects.length} object(s) detected.`;

    objects.forEach(object => {

        const item = document.createElement("li");

        item.textContent =
            `${object.class} — ` +
            `${(object.score * 100).toFixed(1)}% confidence — ` +
            `${object.position.replace("-", " ")} of camera view`;

        detectionList.appendChild(item);
    });
}

// ------------------------------------------
// 8. GENERATE SCENE DESCRIPTION
// ------------------------------------------

function generateSceneDescription(objects) {

    if (objects.length === 0) {
        sceneDescription.textContent =
            "I cannot identify any recognizable objects right now.";

        return;
    }

    const importantObjects = objects.slice(0, 3);

    const descriptions = importantObjects.map(object => {

        const name = object.class;
        const position = object.position.replace("-", " ");

        return `${name} near the ${position} of the camera view`;
    });

    let sentence;

    if (descriptions.length === 1) {
        sentence = `I can see ${descriptions[0]}.`;

    } else if (descriptions.length === 2) {
        sentence =
            `I can see ${descriptions[0]} and ${descriptions[1]}.`;

    } else {
        sentence =
            `I can see ${descriptions[0]}, ` +
            `${descriptions[1]}, and ${descriptions[2]}.`;
    }

    sceneDescription.textContent = sentence;

    speakSceneDescription(sentence);
}

// ------------------------------------------
// 9. STOP DETECTION
// ------------------------------------------

function stopObjectDetection() {

    detectionRunning = false;

    if (detectionFrame !== null) {
        cancelAnimationFrame(detectionFrame);
        detectionFrame = null;
    }

    detectionBusy = false;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    detectionList.replaceChildren();

    sceneDescription.textContent =
        "Start the camera to analyze your surroundings.";

    aiStatus.textContent = "AI detection stopped.";
    predictionHistory.length = 0;
    stopVoiceOutput();
}


/* =====================================
   TAB NAVIGATION
===================================== */

document.querySelectorAll(".tab-btn").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".panel").forEach(panel => {
            panel.classList.remove("active");
        });

        document.querySelectorAll(".tab-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        document.getElementById(button.dataset.tab)
            .classList.add("active");

        button.classList.add("active");

    });

});


/* =====================================
   IMAGE RECOGNITION VARIABLES
===================================== */

const IMAGE_URL = "./image_model/";

let imageModel = null;
let webcam = null;
let imageRunning = false;
let imageLoopId = null;


/* =====================================
   LOAD IMAGE MODEL
===================================== */

async function loadImageModel() {

    if (imageModel) return;

    updateStatus("imageStatus", "Loading image model...");

    imageModel = await tmImage.load(
        IMAGE_URL + "model.json",
        IMAGE_URL + "metadata.json"
    );

    updateStatus(
        "imageStatus",
        "Image model loaded successfully!",
        true
    );

}


/* =====================================
   START IMAGE RECOGNITION
===================================== */

async function startImageRecognition() {

    const startBtn = document.getElementById("startImage");

    startBtn.disabled = true;

    try {

        await loadImageModel();

        webcam = new tmImage.Webcam(320, 240, true);

        await webcam.setup();
        await webcam.play();

        document.getElementById("cameraPlaceholder")
            .style.display = "none";

        document.getElementById("webcam-container").innerHTML = "";

        document.getElementById("webcam-container")
            .appendChild(webcam.canvas);

        imageRunning = true;

        document.getElementById("stopImage").disabled = false;

        updateStatus(
            "imageStatus",
            "Camera is active. Recognizing images...",
            true
        );

        imageLoop();

    } catch (error) {

        console.error(error);

        if (webcam) {
            webcam.stop();
            webcam = null;
        }

        startBtn.disabled = false;

        updateStatus(
            "imageStatus",
            "Unable to start camera or load model. Check model files and permissions.",
            false,
            true
        );

    }

}


/* =====================================
   IMAGE PREDICTION LOOP
===================================== */

async function imageLoop() {

    if (!imageRunning) return;

    webcam.update();

    try {

        const predictions = await imageModel.predict(webcam.canvas);

        displayPredictions(
            predictions,
            "imagePredictions"
        );

    } catch (error) {

        console.error("Image prediction error:", error);

    }

    if (imageRunning) {
        imageLoopId = requestAnimationFrame(imageLoop);
    }

}


/* =====================================
   STOP IMAGE RECOGNITION
===================================== */

function stopImageRecognition() {

    imageRunning = false;

    if (imageLoopId) {
        cancelAnimationFrame(imageLoopId);
        imageLoopId = null;
    }

    if (webcam) {
        webcam.stop();
        webcam = null;
    }

    document.getElementById("webcam-container").innerHTML = "";

    document.getElementById("cameraPlaceholder")
        .style.display = "block";

    document.getElementById("startImage").disabled = false;
    document.getElementById("stopImage").disabled = true;

    updateStatus("imageStatus", "Camera stopped.");

}


/* =====================================
   AUDIO RECOGNITION VARIABLES
===================================== */

const AUDIO_URL = "./audio_model/";

let audioRecognizer = null;
let audioRunning = false;


/* =====================================
   LOAD AUDIO MODEL
===================================== */

async function loadAudioModel() {

    if (audioRecognizer) return;

    updateStatus("audioStatus", "Loading audio model...");

    audioRecognizer = speechCommands.create(
        "BROWSER_FFT",
        undefined,
        AUDIO_URL + "model.json",
        AUDIO_URL + "metadata.json"
    );

    await audioRecognizer.ensureModelLoaded();

    updateStatus(
        "audioStatus",
        "Audio model loaded successfully!",
        true
    );

}


/* =====================================
   START AUDIO RECOGNITION
===================================== */

async function startAudioRecognition() {

    const startBtn = document.getElementById("startAudio");

    startBtn.disabled = true;

    try {

        await loadAudioModel();

        audioRunning = true;

        document.getElementById("stopAudio").disabled = false;

        updateStatus(
            "audioStatus",
            "Microphone active. Listening...",
            true
        );

        const labels = audioRecognizer.wordLabels();

        await audioRecognizer.listen(result => {

            if (!audioRunning) return;

            const scores = Array.from(result.scores);

            const predictions = scores.map((score, index) => ({
                className: labels[index],
                probability: score
            }));

            predictions.sort((a, b) =>
                b.probability - a.probability
            );

            displayPredictions(
                predictions,
                "audioPredictions"
            );

            const best = predictions[0];

            if (best) {

                document.getElementById("audioResult")
                    .textContent = best.className;

                document.getElementById("audioConfidence")
                    .textContent =
                    "Confidence: " +
                    (best.probability * 100).toFixed(1) + "%";

            }

        }, {
            includeSpectrogram: false,
            probabilityThreshold: 0.50,
            invokeCallbackOnNoiseAndUnknown: true,
            overlapFactor: 0.50
        });

    } catch (error) {

        console.error(error);

        audioRunning = false;

        startBtn.disabled = false;

        document.getElementById("stopAudio").disabled = true;

        updateStatus(
            "audioStatus",
            "Unable to start audio recognition. Check model files and microphone permissions.",
            false,
            true
        );

    }

}


/* =====================================
   STOP AUDIO RECOGNITION
===================================== */

function stopAudioRecognition() {

    audioRunning = false;

    if (audioRecognizer) {
        audioRecognizer.stopListening();
    }

    document.getElementById("startAudio").disabled = false;
    document.getElementById("stopAudio").disabled = true;

    document.getElementById("audioResult").textContent =
        "Audio stopped.";

    document.getElementById("audioConfidence").textContent =
        "Start listening to recognize sounds.";

    updateStatus("audioStatus", "Microphone stopped.");

}


/* =====================================
   DISPLAY PREDICTIONS
===================================== */

function displayPredictions(predictions, containerId) {

    const container = document.getElementById(containerId);

    container.innerHTML = "";

    predictions.forEach(prediction => {

        const percentage =
            (prediction.probability * 100).toFixed(1);

        const item = document.createElement("div");
        item.className = "prediction";

        const info = document.createElement("div");
        info.className = "prediction-info";

        const name = document.createElement("strong");
        name.textContent = prediction.className;

        const score = document.createElement("span");
        score.textContent = percentage + "%";

        info.appendChild(name);
        info.appendChild(score);

        const progress = document.createElement("div");
        progress.className = "progress";

        const fill = document.createElement("div");
        fill.className = "progress-fill";
        fill.style.width = percentage + "%";

        progress.appendChild(fill);

        item.appendChild(info);
        item.appendChild(progress);

        container.appendChild(item);

    });

}


/* =====================================
   STATUS MESSAGE
===================================== */

function updateStatus(
    elementId,
    message,
    success = false,
    error = false
) {

    const element = document.getElementById(elementId);

    element.textContent = message;

    element.className = "status";

    if (success) {
        element.classList.add("ready");
    }

    if (error) {
        element.classList.add("error");
    }

}


/* =====================================
   BUTTON EVENT LISTENERS
===================================== */

document.getElementById("startImage")
    .addEventListener("click", startImageRecognition);

document.getElementById("stopImage")
    .addEventListener("click", stopImageRecognition);

document.getElementById("startAudio")
    .addEventListener("click", startAudioRecognition);

document.getElementById("stopAudio")
    .addEventListener("click", stopAudioRecognition);


/* =====================================
   CLEANUP WHEN LEAVING WEBSITE
===================================== */

window.addEventListener("beforeunload", () => {

    imageRunning = false;

    if (webcam) {
        webcam.stop();
    }

    if (audioRecognizer) {
        audioRecognizer.stopListening();
    }

});

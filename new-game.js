import { playBerryCollectSound } from "./bus-audio.js?v=2";

const GAME_DURATION_MS = 20_000;
const SHAKE_ENDPOINT = 0.22;
const MIN_SHAKE_INTERVAL_MS = 220;
const CURSOR_TRAIL_SPACING = 24;
const MAX_CURSOR_TRAILS = 100;
const BEST_SCORE_KEY = "rosa-berry-shake-best-score";
const BERRY_POSITIONS = [
  [34, 24], [48, 18], [62, 25], [28, 37],
  [42, 34], [57, 39], [72, 36], [36, 50],
  [51, 47], [65, 53], [43, 62], [58, 60]
];

const camera = document.querySelector("#gameCamera");
const gameContainer = document.querySelector(".berry-game");
const playerStage = document.querySelector("#playerStage");
const berryBasket = document.querySelector("#berryBasket");
const berryCounter = document.querySelector("#berryCounter");
const liveBerryCount = document.querySelector("#liveBerryCount");
const startButton = document.querySelector("#startGame");
const timerElement = document.querySelector("#gameTimer");
const statusElement = document.querySelector("#gameStatus");
const playerStateElement = document.querySelector("#playerState");
const scoreElement = document.querySelector("#playerScore");
const bestScoreElement = document.querySelector("#bestScore");
const scorePanel = document.querySelector("#scorePanel");
const berryLayer = document.querySelector("#treeBerries");
const berryTrailLayer = document.querySelector("#berryTrailLayer");
const gameBackground = document.querySelector("#gameBackground");
const exitButton = document.querySelector("#exitGame");

if (
  !camera ||
  !gameContainer ||
  !playerStage ||
  !berryBasket ||
  !berryCounter ||
  !liveBerryCount ||
  !startButton ||
  !timerElement ||
  !statusElement ||
  !playerStateElement ||
  !scoreElement ||
  !bestScoreElement ||
  !scorePanel ||
  !berryLayer ||
  !berryTrailLayer ||
  !gameBackground ||
  !exitButton
) {
  throw new Error("The berry game is missing required elements.");
}

const localHour = new Date().getHours();
gameBackground.src = localHour >= 8 && localHour < 18
  ? "images/route-c-scene.jpg"
  : "images/route-c-scene-night.jpg";

const player = { lastEndpoint: 0, lastBerryAt: 0 };
let berryLandmarker = null;
let cameraStream = null;
let poseFrame = null;
let timerInterval = null;
let lastVideoTime = -1;
let berryCursor = 0;
let gameEndsAt = 0;
let gameActive = false;
let score = 0;
let bestScore = 0;
let lastTrailPoint = null;

function readBestScore() {
  try {
    const storedScore = window.localStorage.getItem(BEST_SCORE_KEY);
    if (storedScore === null) return 0;

    const parsedScore = Number(storedScore);
    if (
      storedScore.trim() === "" ||
      !Number.isSafeInteger(parsedScore) ||
      parsedScore < 0
    ) {
      throw new Error("The saved berry score is invalid.");
    }

    return parsedScore;
  } catch (error) {
    console.error("Could not read the saved berry score.", error);
    statusElement.textContent = "Your personal record could not be read.";
    return 0;
  }
}

function saveBestScore(value) {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(value));
    bestScore = value;
    bestScoreElement.textContent = String(bestScore);
    return true;
  } catch (error) {
    console.error("Could not save the berry score.", error);
    return false;
  }
}

bestScore = readBestScore();
bestScoreElement.textContent = String(bestScore);

for (const [x, y] of BERRY_POSITIONS) {
  const berry = document.createElement("span");
  berry.className = "tree-berry";
  berry.style.left = `${x}%`;
  berry.style.top = `${y}%`;
  berryLayer.append(berry);
}

function setPlayerState(message, isShaking = false) {
  if (playerStateElement.textContent !== message) {
    playerStateElement.textContent = message;
  }
  playerStage.classList.toggle("is-shaking", isShaking);
}

function leaveBerryTrail(event) {
  if (event.pointerType !== "mouse") return;

  const point = { x: event.clientX, y: event.clientY };
  if (
    lastTrailPoint &&
    Math.hypot(point.x - lastTrailPoint.x, point.y - lastTrailPoint.y) < CURSOR_TRAIL_SPACING
  ) {
    return;
  }
  lastTrailPoint = point;

  if (berryTrailLayer.childElementCount >= MAX_CURSOR_TRAILS) {
    berryTrailLayer.firstElementChild?.remove();
  }

  const berry = document.createElement("img");
  berry.className = "berry-cursor-trail";
  berry.src = "images/berry.png";
  berry.alt = "";
  berry.setAttribute("aria-hidden", "true");
  berry.style.left = `${point.x}px`;
  berry.style.top = `${point.y}px`;
  berry.addEventListener("animationend", () => berry.remove(), { once: true });
  berryTrailLayer.append(berry);
}

function setTimer(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  timerElement.textContent = `00:${String(seconds).padStart(2, "0")}`;
  timerElement.setAttribute("aria-label", `${seconds} seconds remaining`);
}

function animateBerry() {
  const sourceBerry = berryLayer.children[berryCursor % berryLayer.children.length];
  berryCursor += 1;
  if (!sourceBerry) return;

  const sourceRect = sourceBerry.getBoundingClientRect();
  const targetRect = liveBerryCount.getBoundingClientRect();
  const berry = document.createElement("span");
  berry.className = "berry-flight";
  berry.style.left = `${sourceRect.left + sourceRect.width / 2}px`;
  berry.style.top = `${sourceRect.top + sourceRect.height / 2}px`;
  berry.style.setProperty(
    "--berry-dx",
    `${targetRect.left + targetRect.width / 2 - sourceRect.left - sourceRect.width / 2}px`
  );
  berry.style.setProperty(
    "--berry-dy",
    `${targetRect.top + targetRect.height / 2 - sourceRect.top - sourceRect.height / 2}px`
  );
  document.body.append(berry);
  berry.addEventListener("animationend", () => berry.remove(), { once: true });
}

function awardBerry(timestamp) {
  score += 1;
  scoreElement.textContent = String(score);
  liveBerryCount.textContent = String(score);
  berryCounter.setAttribute("aria-label", `${score} berries collected`);
  player.lastBerryAt = timestamp;
  playBerryCollectSound();
  animateBerry();
}

function finishCamera() {
  if (poseFrame !== null) {
    cancelAnimationFrame(poseFrame);
    poseFrame = null;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  if (berryLandmarker) {
    berryLandmarker.close();
    berryLandmarker = null;
  }

  camera.pause();
  camera.srcObject = null;
  playerStage.classList.remove("camera-active");
  setPlayerState("Ready to play");
}

function endRound() {
  if (!gameActive) return;
  gameActive = false;
  berryBasket.src = "images/berry-basket-full.png";
  berryCounter.hidden = true;
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
  setTimer(0);
  finishCamera();

  let resultMessage = `Time's up! You picked ${score} berries.`;
  if (score > bestScore) {
    if (saveBestScore(score)) {
      resultMessage += " New personal record!";
    } else {
      resultMessage += " The new record could not be saved.";
    }
  } else {
    resultMessage += ` Your record is ${bestScore}.`;
  }
  scorePanel.hidden = false;
  scorePanel.classList.remove("is-visible");
  gameContainer.classList.add("is-finished");
  requestAnimationFrame(() => scorePanel.classList.add("is-visible"));
  statusElement.textContent = resultMessage;
  startButton.disabled = false;
  startButton.textContent = "Play again";
}

function failRound(error, message) {
  console.error("Could not run the berry game.", error);
  gameActive = false;
  berryCounter.hidden = true;
  if (timerInterval !== null) {
    window.clearInterval(timerInterval);
    timerInterval = null;
  }
  finishCamera();
  statusElement.textContent = message;
  startButton.disabled = false;
  startButton.textContent = "Try again";
}

function detectRaisedArms(pose) {
  const leftShoulder = pose[11];
  const rightShoulder = pose[12];
  const leftWrist = pose[15];
  const rightWrist = pose[16];
  const landmarks = [leftShoulder, rightShoulder, leftWrist, rightWrist];

  if (
    landmarks.some((landmark) => !landmark || (landmark.visibility ?? 1) < 0.4) ||
    Math.abs(rightShoulder.x - leftShoulder.x) < 0.035
  ) {
    return null;
  }

  const raised = leftWrist.y < leftShoulder.y - 0.02 &&
    rightWrist.y < rightShoulder.y - 0.02;
  if (!raised) return null;

  const shoulderCenterX = (leftShoulder.x + rightShoulder.x) / 2;
  const shoulderWidth = Math.abs(rightShoulder.x - leftShoulder.x);
  const wristCenterX = (leftWrist.x + rightWrist.x) / 2;

  return (wristCenterX - shoulderCenterX) / shoulderWidth;
}

function trackPlayer(pose, timestamp) {
  if (!pose) {
    player.lastEndpoint = 0;
    setPlayerState("Step into camera view");
    return;
  }

  const swingPosition = detectRaisedArms(pose);
  if (swingPosition === null) {
    player.lastEndpoint = 0;
    setPlayerState("Raise both arms");
    return;
  }

  const endpoint = swingPosition <= -SHAKE_ENDPOINT
    ? -1
    : swingPosition >= SHAKE_ENDPOINT
      ? 1
      : 0;

  if (endpoint !== 0) {
    if (
      player.lastEndpoint !== 0 &&
      endpoint !== player.lastEndpoint &&
      timestamp - player.lastBerryAt >= MIN_SHAKE_INTERVAL_MS
    ) {
      awardBerry(timestamp);
    }
    player.lastEndpoint = endpoint;
  }

  const justPickedBerry = timestamp - player.lastBerryAt < 450;
  setPlayerState(
    justPickedBerry ? "Berry picked!" : "Shake left and right!",
    true
  );
}

function processPoseResult(result, timestamp) {
  trackPlayer(result.landmarks?.[0] ?? null, timestamp);
}

function updateRoundTimer() {
  const remaining = gameEndsAt - performance.now();
  if (remaining <= 0) {
    endRound();
    return;
  }
  setTimer(remaining);
}

function trackPose(timestamp) {
  if (!gameActive || !berryLandmarker) return;

  if (camera.readyState >= 2 && camera.currentTime !== lastVideoTime) {
    lastVideoTime = camera.currentTime;
    try {
      const result = berryLandmarker.detectForVideo(camera, timestamp);
      processPoseResult(result, timestamp);
    } catch (error) {
      failRound(error, "Pose tracking stopped. Check the camera and try again.");
      return;
    }
  }

  poseFrame = requestAnimationFrame(trackPose);
}

function startRound() {
  score = 0;
  liveBerryCount.textContent = "0";
  berryCounter.setAttribute("aria-label", "0 berries collected");
  berryCounter.hidden = false;
  scorePanel.hidden = true;
  scorePanel.classList.remove("is-visible");
  scoreElement.textContent = "0";
  player.lastEndpoint = 0;
  player.lastBerryAt = 0;
  setPlayerState("Get ready");
  statusElement.textContent = "Raise both arms and shake quickly from side to side!";
  startButton.textContent = "Game in progress";
  startButton.disabled = true;
  gameEndsAt = performance.now() + GAME_DURATION_MS;
  gameActive = true;
  lastVideoTime = -1;
  updateRoundTimer();
  timerInterval = window.setInterval(updateRoundTimer, 100);
  poseFrame = requestAnimationFrame(trackPose);
}

async function prepareAndStartGame() {
  gameContainer.classList.remove("is-finished");
  berryBasket.src = "images/berry-basket-empty.png";
  berryCounter.hidden = true;
  scorePanel.hidden = true;
  scorePanel.classList.remove("is-visible");
  startButton.disabled = true;
  startButton.textContent = "Preparing camera...";
  statusElement.textContent = "Allow camera access and wait for pose tracking to load.";

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera access requires HTTPS or localhost.");
    }

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });
    camera.srcObject = cameraStream;
    await camera.play();
    playerStage.classList.add("camera-active");
    setPlayerState("Finding your pose...");

    const { FilesetResolver, PoseLandmarker } = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs"
    );
    const visionFiles = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    const options = {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task"
      },
      runningMode: "VIDEO",
      numPoses: 1,
      minPoseDetectionConfidence: 0.45,
      minPosePresenceConfidence: 0.45,
      minTrackingConfidence: 0.45
    };

    try {
      berryLandmarker = await PoseLandmarker.createFromOptions(visionFiles, {
        ...options,
        baseOptions: { ...options.baseOptions, delegate: "GPU" }
      });
    } catch (gpuError) {
      console.warn("GPU pose tracking is unavailable; retrying with CPU.", gpuError);
      berryLandmarker = await PoseLandmarker.createFromOptions(visionFiles, {
        ...options,
        baseOptions: { ...options.baseOptions, delegate: "CPU" }
      });
    }

    startRound();
  } catch (error) {
    failRound(
      error,
      "Camera or pose tracking could not start. Allow camera access and try again."
    );
  }
}

startButton.addEventListener("click", () => {
  void prepareAndStartGame();
});

exitButton.addEventListener("click", () => {
  if (gameActive) {
    gameActive = false;
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
    finishCamera();
  }

  window.location.replace("index.html#route-c");
});

document.addEventListener("pointermove", leaveBerryTrail, { passive: true });

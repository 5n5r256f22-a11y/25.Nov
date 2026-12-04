const startButton = document.querySelector(".game-start");
const artwork = document.querySelector(".artwork");
const backgroundArtwork = document.querySelector(".background-artwork");
const bus = document.querySelector(".bus");
const passenger = document.querySelector(".passenger");
const busSceneThemeToggle = document.querySelector("#busSceneThemeToggle");
const busMarkButton = document.querySelector("#busMarkButton");
const routePage = document.querySelector("#routePage");
const routePageBack = document.querySelector("#routePageBack");
const routeStationA = document.querySelector("#routeStationA");
const routeStationC = document.querySelector("#routeStationC");
const routeStationF = document.querySelector("#routeStationF");
const routeSceneC = document.querySelector("#routeSceneC");
const routeSceneArtwork = document.querySelector(".route-scene-artwork");
const routeSceneThemeToggle = document.querySelector("#routeSceneThemeToggle");
const routeSceneCMapButton = document.querySelector("#routeSceneCMapButton");
const routeCGameStart = document.querySelector("#routeCGameStart");
const routeSceneF = document.querySelector("#routeSceneF");
const routeSceneFBack = document.querySelector("#routeSceneFBack");
const routeSceneFImage = document.querySelector("#routeSceneFImage");
const routeMediaStatus = document.querySelector("#routeMediaStatus");
const cleaningScene = document.querySelector("#cleaningScene");
const cameraVideo = document.querySelector("#handCamera");
const exitButton = document.querySelector("#exitGame");
const frostCanvas = document.querySelector("#frostCanvas");
const wipeCursor = document.querySelector("#wipeCursor");
const cleaningStatus = document.querySelector("#cleaningStatus");
const sharedSyncStatus = document.querySelector("#sharedSyncStatus");
const cursorTrailLayer = document.querySelector("#cursorTrailLayer");
const frostContext = frostCanvas?.getContext("2d");
const windowSceneThemeToggle = document.querySelector("#windowSceneThemeToggle");
const SUPABASE_URL = "https://kylnuumedxjrxhssibby.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_bpYYzE9jY--Z5M07egJnOw_5DvSe5ag";
const GAME_RESET_DELAY = 5 * 60 * 1000;
const CURSOR_TRAIL_SPACING = 20;
const MAX_CURSOR_TRAILS = 180;
const HAND_LOSS_GRACE_MS = 100;
const CAMERA_PERMISSION_STATUS = "Connecting to the camera. Please allow access.";
const ROUTE_C_GAME_START_DELAY = 3000;
const ROUTE_SCENE_F_FRAMES = [
  "images/bus-window-frame-1.jpg",
  "images/bus-window-frame-2.jpg",
  "images/bus-window-frame-3.jpg",
  "images/bus-window-frame-4.png"
];

if (
  !startButton ||
  !artwork ||
  !backgroundArtwork ||
  !bus ||
  !passenger ||
  !busSceneThemeToggle ||
  !busMarkButton ||
  !routePage ||
  !routePageBack ||
  !routeStationA ||
  !routeStationC ||
  !routeStationF ||
  !routeSceneC ||
  !routeSceneArtwork ||
  !routeSceneThemeToggle ||
  !routeSceneCMapButton ||
  !routeCGameStart ||
  !routeSceneF ||
  !routeSceneFBack ||
  !routeSceneFImage ||
  !routeMediaStatus ||
  !cleaningScene ||
  !cameraVideo ||
  !exitButton ||
  !frostCanvas ||
  !wipeCursor ||
  !cleaningStatus ||
  !sharedSyncStatus ||
  !cursorTrailLayer ||
  !windowSceneThemeToggle ||
  !frostContext
) {
  throw new Error("The window-cleaning scene is missing required elements.");
}

let routeCGameStartTimeout = null;
let routeSceneFFrameIndex = 0;
let routeSceneFFrameInterval = null;
let busSceneDaytimeOverride = null;
let routeSceneDaytimeOverride = null;

ROUTE_SCENE_F_FRAMES.slice(1).forEach((source) => {
  const frame = new Image();
  frame.src = source;
});

function closeRoutePage() {
  if (routePage.hidden) return;
  routePage.hidden = true;
  artwork.hidden = false;
  busMarkButton.focus();
}

function openRouteSceneC() {
  routePage.hidden = true;
  updateRouteSceneForLocalTime();
  routeCGameStart.hidden = true;
  routeSceneC.hidden = false;
  routeSceneCMapButton.focus();
  routeCGameStartTimeout = window.setTimeout(() => {
    routeCGameStartTimeout = null;
    if (!routeSceneC.hidden) {
      routeCGameStart.hidden = false;
    }
  }, ROUTE_C_GAME_START_DELAY);
}

function closeRouteSceneC() {
  if (routeSceneC.hidden) return;
  routeSceneC.hidden = true;
  if (routeCGameStartTimeout !== null) {
    window.clearTimeout(routeCGameStartTimeout);
    routeCGameStartTimeout = null;
  }
  routeCGameStart.hidden = true;
  routePage.hidden = false;
  routeStationC.focus();
}

function showNextRouteSceneFFrame() {
  routeSceneFFrameIndex = (routeSceneFFrameIndex + 1) % ROUTE_SCENE_F_FRAMES.length;
  routeSceneFImage.src = ROUTE_SCENE_F_FRAMES[routeSceneFFrameIndex];
}

function openRouteSceneF() {
  routePage.hidden = true;
  routeSceneF.hidden = false;
  routeSceneFBack.focus();
  routeMediaStatus.textContent = "";
  routeSceneFFrameIndex = 0;
  routeSceneFImage.src = ROUTE_SCENE_F_FRAMES[routeSceneFFrameIndex];
  if (routeSceneFFrameInterval !== null) {
    window.clearInterval(routeSceneFFrameInterval);
  }
  routeSceneFFrameInterval = window.setInterval(showNextRouteSceneFFrame, 1000);
}

function closeRouteSceneF() {
  if (routeSceneF.hidden) return;
  if (routeSceneFFrameInterval !== null) {
    window.clearInterval(routeSceneFFrameInterval);
    routeSceneFFrameInterval = null;
  }
  routeSceneF.hidden = true;
  routePage.hidden = false;
  routeStationF.focus();
}

busMarkButton.addEventListener("click", () => {
  artwork.hidden = true;
  routePage.hidden = false;
  routePageBack.focus();
});

busSceneThemeToggle.addEventListener("click", () => {
  const isCurrentlyDaytime = backgroundArtwork.getAttribute("src") === "images/bus-scene-day.jpg";
  busSceneDaytimeOverride = !isCurrentlyDaytime;
  updateBusSceneBackgroundForLocalTime();
});

windowSceneThemeToggle.addEventListener("click", () => {
  const isCurrentlyDaytime = backgroundArtwork.getAttribute("src") === "images/guildhall-day-roof.jpg";
  windowSceneDaytimeOverride = !isCurrentlyDaytime;
  updateWindowBackgroundForLocalTime();
});

routePageBack.addEventListener("click", closeRoutePage);

routeStationA.addEventListener("click", closeRoutePage);
routeStationA.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    closeRoutePage();
  }
});

routeStationC.addEventListener("click", openRouteSceneC);
routeStationC.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openRouteSceneC();
  }
});

routeStationF.addEventListener("click", openRouteSceneF);
routeStationF.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openRouteSceneF();
  }
});

routeSceneCMapButton.addEventListener("click", closeRouteSceneC);
routeSceneThemeToggle.addEventListener("click", () => {
  const isCurrentlyDaytime = routeSceneArtwork.getAttribute("src") === "images/route-c-scene.jpg";
  routeSceneDaytimeOverride = !isCurrentlyDaytime;
  updateRouteSceneForLocalTime();
});
routeSceneFBack.addEventListener("click", closeRouteSceneF);
routeSceneFImage.addEventListener("error", () => {
  console.error("Could not load a bus-window slideshow frame.", routeSceneFImage.src);
  routeMediaStatus.textContent = "A slideshow image could not be loaded.";
});

routeCGameStart.addEventListener("click", () => {
  window.location.assign("new-game.html");
});

window.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!routeSceneC.hidden) {
    closeRouteSceneC();
    return;
  }
  if (!routeSceneF.hidden) {
    closeRouteSceneF();
    return;
  }
  closeRoutePage();
});

if (window.location.hash === "#route-c") {
  openRouteSceneC();
}

let cameraStream = null;
let handLandmarker = null;
let handFrame = null;
let handTrackingSession = 0;
let lastVideoTime = -1;
let lastHandDetectionAt = 0;
let previousHandPoint = null;
let previousHandGesture = null;
let activeStroke = null;
let supabaseClientPromise = null;
let sharedChannel = null;
let sharedHistoryLoaded = false;
let drawingStrokes = [];
let pendingRealtimeStrokes = [];
const seenStrokeIds = new Set();
let windowBackgroundTimeout = null;
let windowSceneDaytimeOverride = null;
let busSceneBackgroundTimeout = null;
let gameResetTimeout = null;
let gameStartedAt = null;
let gameResetAt = null;
let gameHasReset = false;
let gameParticipantId = null;
let sharedPresenceInitialized = false;
let lastStrokeBroadcastAt = 0;
let broadcastErrorReported = false;
let lastCursorTrailPoint = null;

function setCleaningStatus(message) {
  if (message === CAMERA_PERMISSION_STATUS) {
    if (cleaningStatus.textContent === message) return;

    const permissionSentence = document.createElement("span");
    permissionSentence.className = "original-text-color";
    permissionSentence.textContent = "Please allow access.";
    cleaningStatus.replaceChildren(
      document.createTextNode("Connecting to the camera. "),
      permissionSentence
    );
    return;
  }

  if (cleaningStatus.textContent !== message) {
    cleaningStatus.textContent = message;
  }
}

function setSharedSyncStatus(message) {
  sharedSyncStatus.textContent = message;
  sharedSyncStatus.hidden = !message;
}

function addCursorTrailMark(x, y) {
  const mark = document.createElement("img");
  mark.className = "cursor-trail";
  mark.src = "images/bus-wheel.png";
  mark.alt = "";
  mark.setAttribute("aria-hidden", "true");
  mark.style.left = `${x}px`;
  mark.style.top = `${y}px`;
  mark.addEventListener("animationend", () => mark.remove(), { once: true });
  cursorTrailLayer.append(mark);

  while (cursorTrailLayer.childElementCount > MAX_CURSOR_TRAILS) {
    cursorTrailLayer.firstElementChild?.remove();
  }
}

function leaveCursorTrail(event) {
  if (event.pointerType !== "mouse") return;

  const currentPoint = { x: event.clientX, y: event.clientY };
  if (!lastCursorTrailPoint) {
    lastCursorTrailPoint = currentPoint;
    addCursorTrailMark(currentPoint.x, currentPoint.y);
    return;
  }

  const deltaX = currentPoint.x - lastCursorTrailPoint.x;
  const deltaY = currentPoint.y - lastCursorTrailPoint.y;
  const distance = Math.hypot(deltaX, deltaY);
  const markCount = Math.floor(distance / CURSOR_TRAIL_SPACING);
  if (markCount === 0) return;

  for (let index = 1; index <= markCount; index += 1) {
    const progress = (index * CURSOR_TRAIL_SPACING) / distance;
    addCursorTrailMark(
      lastCursorTrailPoint.x + deltaX * progress,
      lastCursorTrailPoint.y + deltaY * progress
    );
  }

  const consumedDistance = markCount * CURSOR_TRAIL_SPACING;
  lastCursorTrailPoint = {
    x: lastCursorTrailPoint.x + deltaX * (consumedDistance / distance),
    y: lastCursorTrailPoint.y + deltaY * (consumedDistance / distance)
  };
}

function scheduleGameReset(session) {
  if (gameResetTimeout !== null) {
    window.clearTimeout(gameResetTimeout);
    gameResetTimeout = null;
  }
  if (gameHasReset || gameStartedAt === null) return;

  gameResetAt = gameStartedAt + GAME_RESET_DELAY;
  const expectedResetAt = gameResetAt;
  gameResetTimeout = window.setTimeout(() => {
    gameResetTimeout = null;
    void resetSharedWindow(session, expectedResetAt, true);
  }, Math.max(0, expectedResetAt - Date.now()));
}

function clearLocalSharedDrawing() {
  activeStroke = null;
  drawingStrokes = [];
  seenStrokeIds.clear();
  pendingRealtimeStrokes = [];
  previousHandPoint = null;
  previousHandGesture = null;
  wipeCursor.hidden = true;
  redrawFrostCanvas();
}

async function deleteSharedStrokesBefore(timestamp) {
  const client = await getSupabaseClient();
  const { error } = await client
    .from("window_strokes")
    .delete()
    .lt("created_at", new Date(timestamp).toISOString());

  if (error) throw error;
}

async function trackSharedGamePresence(session) {
  if (!isActiveSession(session) || !sharedChannel || gameStartedAt === null) return;

  const status = await sharedChannel.track({
    participantId: gameParticipantId,
    startedAt: gameStartedAt,
    resetAt: gameHasReset ? gameResetAt : null
  });
  if (status !== "ok") {
    throw new Error(`Could not update shared game presence: ${status}.`);
  }
}

function getSharedGameParticipants() {
  if (!sharedChannel) return [];

  return Object.values(sharedChannel.presenceState())
    .flat()
    .filter((participant) =>
      participant &&
      typeof participant.participantId === "string" &&
      Number.isFinite(Number(participant.startedAt))
    );
}

async function reconcileSharedGamePresence(session) {
  if (!isActiveSession(session) || !sharedChannel) return;

  const participants = getSharedGameParticipants();
  const otherParticipants = participants.filter(
    (participant) => participant.participantId !== gameParticipantId
  );
  const participantStartedAt = participants
    .map((participant) => Number(participant.startedAt))
    .filter(Number.isFinite);
  const resetTimes = participants
    .map((participant) => Number(participant.resetAt))
    .filter((timestamp) => Number.isFinite(timestamp) && timestamp > 0);

  if (!sharedPresenceInitialized) {
    sharedPresenceInitialized = true;
    if (otherParticipants.length === 0) {
      try {
        await deleteSharedStrokesBefore(gameStartedAt);
      } catch (error) {
        console.error("Could not clear previous shared window strokes.", error);
        setSharedSyncStatus("The window is reset locally, but previous shared drawings could not be cleared.");
      }
    } else if (participantStartedAt.length > 0) {
      gameStartedAt = Math.min(...participantStartedAt);
    }
  } else if (participantStartedAt.length > 0) {
    gameStartedAt = Math.min(gameStartedAt, ...participantStartedAt);
  }

  const completedResetAt = resetTimes.length > 0
    ? Math.min(...resetTimes)
    : gameHasReset
      ? gameResetAt
      : null;
  if (completedResetAt !== null) {
    gameHasReset = true;
    gameResetAt = completedResetAt;
    if (gameResetTimeout !== null) {
      window.clearTimeout(gameResetTimeout);
      gameResetTimeout = null;
    }
  } else {
    scheduleGameReset(session);
  }

  await trackSharedGamePresence(session);
}

function broadcastSharedEvent(event, payload) {
  if (!sharedChannel) return;

  void sharedChannel.send({ type: "broadcast", event, payload }).then((status) => {
    if (status !== "ok") throw new Error(`Realtime broadcast returned ${status}.`);
    broadcastErrorReported = false;
  }).catch((error) => {
    console.error(`Could not broadcast ${event}.`, error);
    if (!broadcastErrorReported && !cleaningScene.hidden) {
      setSharedSyncStatus("Live updates are unavailable; shared changes may be delayed.");
      broadcastErrorReported = true;
    }
  });
}

function broadcastStrokePoint(stroke, point, force = false) {
  const now = performance.now();
  if (!force && now - lastStrokeBroadcastAt < 80) return;
  lastStrokeBroadcastAt = now;
  broadcastSharedEvent("stroke-point", {
    id: stroke.id,
    mode: stroke.mode,
    point,
    brush_size: stroke.brush_size,
    created_at: stroke.created_at
  });
}

function handleSharedStrokePoint(payload, session) {
  if (
    !isActiveSession(session) ||
    !payload?.id ||
    !["wipe", "frost"].includes(payload.mode) ||
    !Number.isFinite(payload.point?.x) ||
    !Number.isFinite(payload.point?.y)
  ) {
    return;
  }

  const pointCreatedAt = Date.parse(payload.created_at);
  const cutoff = gameHasReset ? gameResetAt : gameStartedAt;
  if (
    Number.isFinite(cutoff) &&
    Number.isFinite(pointCreatedAt) &&
    pointCreatedAt < cutoff
  ) {
    return;
  }

  const stroke = drawingStrokes.find((item) => item.id === payload.id);
  if (stroke?.completed || activeStroke?.id === payload.id) return;

  const point = {
    x: Math.max(0, Math.min(1, payload.point.x)),
    y: Math.max(0, Math.min(1, payload.point.y))
  };
  if (!stroke) {
    const newStroke = {
      id: payload.id,
      mode: payload.mode,
      points: [point],
      brush_size: payload.brush_size,
      created_at: payload.created_at || new Date().toISOString()
    };
    addSharedStroke(newStroke, false);
    return;
  }

  const previousPoint = stroke.points.at(-1);
  if (!previousPoint) {
    stroke.points.push(point);
    return;
  }
  if (previousPoint.x === point.x && previousPoint.y === point.y) return;

  stroke.points.push(point);
  const requestedBrushWidth = Number(stroke.brush_size) * window.innerWidth;
  applyFrostStroke(
    { x: previousPoint.x * window.innerWidth, y: previousPoint.y * window.innerHeight },
    { x: point.x * window.innerWidth, y: point.y * window.innerHeight },
    stroke.mode === "wipe",
    Number.isFinite(requestedBrushWidth)
      ? Math.max(1, Math.min(getWipeBrushWidth(), requestedBrushWidth))
      : getStrokeBrushWidth(stroke.mode)
  );
}

function handleSharedWindowReset(payload, session) {
  if (!isActiveSession(session)) return;

  const resetAt = Number(payload?.resetAt);
  const startedAt = Number(payload?.startedAt);
  if (
    !Number.isFinite(resetAt) ||
    resetAt <= 0 ||
    !Number.isFinite(startedAt) ||
    startedAt <= 0 ||
    resetAt !== startedAt + GAME_RESET_DELAY
  ) {
    return;
  }

  const sharedSessionMatches = startedAt === gameStartedAt ||
    getSharedGameParticipants().some(
      (participant) => Number(participant.startedAt) === startedAt
    );
  if (!sharedSessionMatches) return;

  if (gameHasReset && gameResetAt <= resetAt) return;
  gameStartedAt = startedAt;
  gameHasReset = true;
  gameResetAt = resetAt;
  if (gameResetTimeout !== null) {
    window.clearTimeout(gameResetTimeout);
    gameResetTimeout = null;
  }
  clearLocalSharedDrawing();
  void trackSharedGamePresence(session).catch((error) => {
    console.error("Could not update shared game reset presence.", error);
  });
}

async function resetSharedWindow(session, resetAt, broadcast) {
  if (
    !isActiveSession(session) ||
    gameHasReset ||
    gameStartedAt === null ||
    resetAt !== gameStartedAt + GAME_RESET_DELAY
  ) {
    return;
  }

  gameHasReset = true;
  gameResetAt = resetAt;
  if (gameResetTimeout !== null) {
    window.clearTimeout(gameResetTimeout);
    gameResetTimeout = null;
  }
  clearLocalSharedDrawing();

  if (broadcast) {
    broadcastSharedEvent("window-reset", { startedAt: gameStartedAt, resetAt });
  }
  void trackSharedGamePresence(session).catch((error) => {
    console.error("Could not update shared game reset presence.", error);
  });

  try {
    await deleteSharedStrokesBefore(resetAt);
  } catch (error) {
    console.error("Could not clear shared window strokes after the timed reset.", error);
    setSharedSyncStatus("The window reset here, but shared saved drawings could not be cleared.");
  }
}

function getSupabaseClient() {
  if (!supabaseClientPromise) {
    supabaseClientPromise = import(
      "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"
    ).then(({ createClient }) => createClient(
      SUPABASE_URL,
      SUPABASE_PUBLISHABLE_KEY
    )).catch((error) => {
      supabaseClientPromise = null;
      throw error;
    });
  }
  return supabaseClientPromise;
}

function getWipeBrushWidth() {
  return Math.max(54, Math.min(108, window.innerWidth * 0.075));
}

function getStrokeBrushWidth(mode) {
  const wipeBrushWidth = getWipeBrushWidth();
  return mode === "frost" ? wipeBrushWidth * 0.32 : wipeBrushWidth;
}

function drawFrostLayer() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);

  frostCanvas.width = Math.round(width * pixelRatio);
  frostCanvas.height = Math.round(height * pixelRatio);
  frostContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  frostContext.globalCompositeOperation = "source-over";
  frostContext.globalAlpha = 1;

  const frost = frostContext.createLinearGradient(0, 0, width, height);
  frost.addColorStop(0, "rgba(244, 249, 253, 0.84)");
  frost.addColorStop(0.52, "rgba(235, 243, 249, 0.78)");
  frost.addColorStop(1, "rgba(248, 251, 254, 0.85)");
  frostContext.fillStyle = frost;
  frostContext.fillRect(0, 0, width, height);

  for (let index = 0; index < 8; index += 1) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const radius = 80 + Math.random() * 180;
    const haze = frostContext.createRadialGradient(x, y, 0, x, y, radius);
    haze.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    haze.addColorStop(1, "rgba(238, 246, 252, 0)");
    frostContext.fillStyle = haze;
    frostContext.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
}

function applyFrostStroke(from, to, erase, brushWidth = getWipeBrushWidth()) {
  frostContext.globalCompositeOperation = erase ? "destination-out" : "source-over";
  frostContext.globalAlpha = 1;
  frostContext.lineCap = "round";
  frostContext.lineJoin = "round";
  frostContext.lineWidth = brushWidth;
  frostContext.strokeStyle = erase ? "#000" : "rgba(235, 243, 249, 0.82)";
  frostContext.beginPath();
  frostContext.moveTo(from.x, from.y);
  frostContext.lineTo(to.x, to.y);
  frostContext.stroke();
}

function toNormalizedPoint(point) {
  const width = Math.max(1, window.innerWidth);
  const height = Math.max(1, window.innerHeight);
  return {
    x: Math.max(0, Math.min(1, point.x / width)),
    y: Math.max(0, Math.min(1, point.y / height))
  };
}

function createActiveStroke(mode, point) {
  return {
    id: crypto.randomUUID(),
    mode,
    points: [toNormalizedPoint(point)],
    brush_size: getStrokeBrushWidth(mode) / Math.max(1, window.innerWidth),
    created_at: new Date().toISOString()
  };
}

function renderStoredStroke(stroke) {
  if (
    !stroke ||
    !["wipe", "frost"].includes(stroke.mode) ||
    !Array.isArray(stroke.points) ||
    stroke.points.length < 2
  ) {
    return;
  }

  const size = Number(stroke.brush_size);
  const brushWidth = Number.isFinite(size)
    ? Math.max(1, Math.min(getWipeBrushWidth(), size * window.innerWidth))
    : getStrokeBrushWidth(stroke.mode);
  const erase = stroke.mode === "wipe";

  for (let index = 1; index < stroke.points.length; index += 1) {
    const from = stroke.points[index - 1];
    const to = stroke.points[index];
    if (
      !Number.isFinite(from?.x) ||
      !Number.isFinite(from?.y) ||
      !Number.isFinite(to?.x) ||
      !Number.isFinite(to?.y)
    ) {
      continue;
    }

    applyFrostStroke(
      { x: from.x * window.innerWidth, y: from.y * window.innerHeight },
      { x: to.x * window.innerWidth, y: to.y * window.innerHeight },
      erase,
      brushWidth
    );
  }
}

function redrawFrostCanvas() {
  drawFrostLayer();
  drawingStrokes.forEach(renderStoredStroke);
  if (activeStroke) renderStoredStroke(activeStroke);
}

function addSharedStroke(stroke, render = true) {
  if (!stroke?.id || seenStrokeIds.has(stroke.id)) return;

  seenStrokeIds.add(stroke.id);
  drawingStrokes.push(stroke);
  drawingStrokes.sort(
    (first, second) => Date.parse(first.created_at) - Date.parse(second.created_at)
  );
  if (render) renderStoredStroke(stroke);
}

function handleRealtimeStroke(stroke, session) {
  if (!isActiveSession(session) || !stroke?.id) return;
  const cutoff = gameHasReset ? gameResetAt : gameStartedAt;
  if (
    Number.isFinite(cutoff) &&
    Number.isFinite(Date.parse(stroke.created_at)) &&
    Date.parse(stroke.created_at) < cutoff
  ) {
    return;
  }

  if (!sharedHistoryLoaded) {
    pendingRealtimeStrokes.push(stroke);
    return;
  }

  if (seenStrokeIds.has(stroke.id)) {
    const existing = drawingStrokes.find((item) => item.id === stroke.id);
    if (existing) {
      Object.assign(existing, stroke, { completed: true });
    }
    return;
  }

  addSharedStroke({ ...stroke, completed: true });
}

async function initializeSharedDrawing(session) {
  try {
    await trackSharedGamePresence(session);
    if (!isActiveSession(session)) return;

    await reconcileSharedGamePresence(session);
    if (!isActiveSession(session)) return;

    const client = await getSupabaseClient();
    const cutoff = gameHasReset ? gameResetAt : gameStartedAt;
    const { data, error } = await client
      .from("window_strokes")
      .select("id, mode, points, brush_size, created_at")
      .gt("created_at", new Date(cutoff).toISOString())
      .order("created_at", { ascending: true });

    if (error) throw error;
    if (!isActiveSession(session)) return;

    const currentCutoff = gameHasReset ? gameResetAt : gameStartedAt;
    const rowsById = new Map(drawingStrokes.map((stroke) => [stroke.id, stroke]));
    for (const stroke of data ?? []) {
      if (Date.parse(stroke.created_at) <= currentCutoff) continue;
      const existing = rowsById.get(stroke.id);
      if (existing) {
        Object.assign(existing, stroke, { completed: true });
      } else {
        rowsById.set(stroke.id, { ...stroke, completed: true });
      }
    }
    for (const stroke of pendingRealtimeStrokes) {
      if (Date.parse(stroke.created_at) <= currentCutoff) continue;
      if (!rowsById.has(stroke.id)) {
        rowsById.set(stroke.id, { ...stroke, completed: true });
      }
    }

    drawingStrokes = [...rowsById.values()].sort(
      (first, second) => Date.parse(first.created_at) - Date.parse(second.created_at)
    );
    drawingStrokes.forEach((stroke) => seenStrokeIds.add(stroke.id));
    pendingRealtimeStrokes = [];
    sharedHistoryLoaded = true;
    redrawFrostCanvas();
    await reconcileSharedGamePresence(session);
  } catch (error) {
    if (!isActiveSession(session)) return;
    sharedHistoryLoaded = true;
    const currentCutoff = gameHasReset ? gameResetAt : gameStartedAt;
    pendingRealtimeStrokes
      .filter((stroke) => Date.parse(stroke.created_at) > currentCutoff)
      .forEach((stroke) => addSharedStroke({ ...stroke, completed: true }));
    pendingRealtimeStrokes = [];
    console.error("Could not load shared window strokes; using the local window.", error);
    setSharedSyncStatus("Shared drawing unavailable; you can still draw locally.");
  }
}

async function saveSharedStroke(stroke) {
  try {
    const client = await getSupabaseClient();
    const { data, error } = await client
      .from("window_strokes")
      .insert({
        id: stroke.id,
        mode: stroke.mode,
        points: stroke.points,
        brush_size: stroke.brush_size
      })
      .select("id, mode, points, brush_size, created_at")
      .single();

    if (error) throw error;
    if (!data) throw new Error("Supabase returned no saved stroke.");

    const existing = drawingStrokes.find((item) => item.id === data.id);
    if (existing) {
      Object.assign(existing, data, { completed: true });
    }
  } catch (error) {
    console.error("Could not save the shared window stroke; keeping it locally.", error);
    if (!cleaningScene.hidden) {
      setSharedSyncStatus("This stroke is local only; shared storage is unavailable.");
    }
  }
}

function finishActiveStroke() {
  if (!activeStroke) return;
  const stroke = activeStroke;
  activeStroke = null;

  if (stroke.points.length < 2) return;

  stroke.completed = true;
  if (!drawingStrokes.some((item) => item.id === stroke.id)) {
    drawingStrokes.push(stroke);
  }
  seenStrokeIds.add(stroke.id);
  void saveSharedStroke(stroke);
}

async function startSharedDrawing(session) {
  try {
    const client = await getSupabaseClient();
    if (!isActiveSession(session)) return;

    let initializationStarted = false;
    sharedChannel = client
      .channel("window-strokes", {
        config: {
          broadcast: { self: false },
          presence: { key: gameParticipantId }
        }
      })
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "window_strokes" },
        (payload) => handleRealtimeStroke(payload.new, session)
      )
      .on("broadcast", { event: "stroke-point" }, ({ payload }) => {
        handleSharedStrokePoint(payload, session);
      })
      .on("broadcast", { event: "window-reset" }, ({ payload }) => {
        handleSharedWindowReset(payload, session);
      })
      .on("presence", { event: "sync" }, () => {
        if (!sharedHistoryLoaded || !isActiveSession(session)) return;
        void reconcileSharedGamePresence(session).catch((error) => {
          console.error("Could not synchronize shared game presence.", error);
          setSharedSyncStatus("Shared game timing could not be synchronized.");
        });
      })
      .subscribe((status, error) => {
        if (!isActiveSession(session)) return;
        if (status === "SUBSCRIBED") {
          setSharedSyncStatus("");
          if (!initializationStarted) {
            initializationStarted = true;
            void initializeSharedDrawing(session);
          }
        } else if (["CHANNEL_ERROR", "TIMED_OUT", "CLOSED"].includes(status)) {
          console.error("Live shared drawing updates are unavailable.", error ?? status);
          setSharedSyncStatus("Live updates are unavailable; saved strokes may not appear yet.");
        }
      });
  } catch (error) {
    if (!isActiveSession(session)) return;
    sharedHistoryLoaded = true;
    pendingRealtimeStrokes.forEach((stroke) => addSharedStroke(stroke));
    pendingRealtimeStrokes = [];
    console.error("Could not load shared window strokes; using the local window.", error);
    setSharedSyncStatus("Shared drawing unavailable; you can still draw locally.");
  }
}

function jointAngleDegrees(first, joint, last) {
  const firstVector = [
    first.x - joint.x,
    first.y - joint.y,
    (first.z ?? 0) - (joint.z ?? 0)
  ];
  const lastVector = [
    last.x - joint.x,
    last.y - joint.y,
    (last.z ?? 0) - (joint.z ?? 0)
  ];
  const dotProduct = firstVector.reduce(
    (sum, component, index) => sum + component * lastVector[index],
    0
  );
  const magnitude = Math.hypot(...firstVector) * Math.hypot(...lastVector);

  if (magnitude === 0) return 0;

  const cosine = Math.max(-1, Math.min(1, dotProduct / magnitude));
  return Math.acos(cosine) * (180 / Math.PI);
}

function isFingerExtended(landmarks, mcp, pip, dip, tip) {
  return (
    jointAngleDegrees(landmarks[mcp], landmarks[pip], landmarks[dip]) > 145 &&
    jointAngleDegrees(landmarks[pip], landmarks[dip], landmarks[tip]) > 135
  );
}

function detectHandGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) return null;

  const indexExtended = isFingerExtended(landmarks, 5, 6, 7, 8);
  const middleExtended = isFingerExtended(landmarks, 9, 10, 11, 12);
  const ringExtended = isFingerExtended(landmarks, 13, 14, 15, 16);
  const pinkyExtended = isFingerExtended(landmarks, 17, 18, 19, 20);

  if (indexExtended && middleExtended && ringExtended && pinkyExtended) {
    return "wipe";
  }
  if (indexExtended && !middleExtended && !ringExtended && !pinkyExtended) {
    return "draw";
  }
  return null;
}

function trackHand(timestamp) {
  if (
    handLandmarker &&
    cameraVideo.readyState >= 2 &&
    cameraVideo.currentTime !== lastVideoTime
  ) {
    lastVideoTime = cameraVideo.currentTime;
    const result = handLandmarker.detectForVideo(cameraVideo, timestamp);
    const landmarks = result.landmarks?.[0];
    const indexTip = landmarks?.[8];
    const gesture = detectHandGesture(landmarks);

    if (!indexTip || !gesture) {
      if (
        !previousHandPoint ||
        timestamp - lastHandDetectionAt >= HAND_LOSS_GRACE_MS
      ) {
        finishActiveStroke();
        previousHandPoint = null;
        previousHandGesture = null;
        lastHandDetectionAt = 0;
        wipeCursor.hidden = true;
        setCleaningStatus("Open your palm to clear frost or point with one finger to draw.");
      }
    } else {
      lastHandDetectionAt = timestamp;
      const point = {
        x: (1 - indexTip.x) * window.innerWidth,
        y: indexTip.y * window.innerHeight
      };
      const strokeMode = gesture === "wipe" ? "wipe" : "frost";
      const cursorImage = gesture === "wipe"
        ? "images/open-palm.png?v=2"
        : "images/pointing-finger.png?v=2";
      if (wipeCursor.getAttribute("src") !== cursorImage) {
        wipeCursor.src = cursorImage;
      }
      wipeCursor.classList.toggle("wipe-cursor-pointing", gesture === "draw");
      wipeCursor.hidden = false;
      wipeCursor.style.left = `${point.x}px`;
      wipeCursor.style.top = `${point.y}px`;

      if (!previousHandPoint || previousHandGesture !== gesture) {
        finishActiveStroke();
        activeStroke = createActiveStroke(strokeMode, point);
        broadcastStrokePoint(activeStroke, activeStroke.points[0], true);
      } else {
        const deltaX = point.x - previousHandPoint.x;
        const deltaY = point.y - previousHandPoint.y;
        const isDrawing = gesture === "draw";
        const isMoving = isDrawing
          ? Math.hypot(deltaX, deltaY) > 1
          : Math.abs(deltaX) > 1 && Math.abs(deltaX) > Math.abs(deltaY) * 0.55;

        if (isMoving) {
          if (activeStroke.points.length >= 2000) {
            finishActiveStroke();
            activeStroke = createActiveStroke(strokeMode, previousHandPoint);
          }
          applyFrostStroke(
            previousHandPoint,
            point,
            gesture === "wipe",
            getStrokeBrushWidth(strokeMode)
          );
          const normalizedPoint = toNormalizedPoint(point);
          activeStroke.points.push(normalizedPoint);
          broadcastStrokePoint(activeStroke, normalizedPoint);
        }
      }

      previousHandPoint = point;
      previousHandGesture = gesture;
      setCleaningStatus(
        gesture === "wipe"
          ? "Move your open palm left and right to clear the frost."
          : "Point with one finger and move it to draw frost."
      );
    }
  }

  handFrame = requestAnimationFrame(trackHand);
}

function stopCamera() {
  finishActiveStroke();

  if (handFrame !== null) {
    cancelAnimationFrame(handFrame);
    handFrame = null;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  if (handLandmarker) {
    handLandmarker.close();
    handLandmarker = null;
  }

  cameraVideo.pause();
  cameraVideo.srcObject = null;
  previousHandPoint = null;
  previousHandGesture = null;
  lastHandDetectionAt = 0;
  wipeCursor.hidden = true;
}

function stopSharedDrawing() {
  const channel = sharedChannel;
  sharedChannel = null;
  sharedHistoryLoaded = false;
  pendingRealtimeStrokes = [];
  sharedPresenceInitialized = false;
  gameParticipantId = null;
  gameStartedAt = null;
  gameResetAt = null;
  gameHasReset = false;
  if (gameResetTimeout !== null) {
    window.clearTimeout(gameResetTimeout);
    gameResetTimeout = null;
  }

  if (!channel || !supabaseClientPromise) return;

  void supabaseClientPromise
    .then((client) => client.removeChannel(channel))
    .catch((error) => {
      console.error("Could not close the shared drawing channel.", error);
    });
}

function isActiveSession(session) {
  return session === handTrackingSession && !cleaningScene.hidden;
}

async function startHandTracking(session) {
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Camera access requires HTTPS or localhost.");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 480, max: 640 },
        height: { ideal: 360, max: 480 }
      },
      audio: false
    });
    if (!isActiveSession(session)) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    cameraStream = stream;
    cameraVideo.srcObject = cameraStream;
    await cameraVideo.play();
    if (!isActiveSession(session)) return;

    const { FilesetResolver, HandLandmarker } = await import(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs"
    );
    if (!isActiveSession(session)) return;

    const visionFiles = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    if (!isActiveSession(session)) return;

    const handLandmarkerOptions = {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      },
      runningMode: "VIDEO",
      numHands: 1,
      minHandDetectionConfidence: 0.6,
      minTrackingConfidence: 0.5
    };
    let landmarker;
    try {
      landmarker = await HandLandmarker.createFromOptions(visionFiles, {
        ...handLandmarkerOptions,
        baseOptions: { ...handLandmarkerOptions.baseOptions, delegate: "GPU" }
      });
    } catch (gpuError) {
      console.warn("GPU hand tracking is unavailable; retrying with CPU.", gpuError);
      if (!isActiveSession(session)) return;
      landmarker = await HandLandmarker.createFromOptions(visionFiles, {
        ...handLandmarkerOptions,
        baseOptions: { ...handLandmarkerOptions.baseOptions, delegate: "CPU" }
      });
    }
    if (!isActiveSession(session)) {
      landmarker.close();
      return;
    }

    handLandmarker = landmarker;
    setCleaningStatus("Open your palm to clear frost or point with one finger to draw.");
    handFrame = requestAnimationFrame(trackHand);
  } catch (error) {
    if (!isActiveSession(session)) return;

    console.error("Could not start local camera hand tracking.", error);
    stopCamera();
    const message = error.name === "NotAllowedError"
      ? "Camera permission is required. Allow access, then refresh the page."
      : error.message === "Camera access requires HTTPS or localhost."
        ? "Camera access requires HTTPS or localhost."
        : error.name === "NotFoundError"
          ? "No camera was found."
          : "Could not start the camera or hand-tracking model. Check the camera and internet connection.";
    setCleaningStatus(message);
  }
}

let busAudioContext = null;
let busEngineOscillator = null;
let busEnginePulseOscillator = null;
let busEngineFilter = null;
let busEngineGain = null;
let busNoiseBuffer = null;
let busAudioFrame = null;
let lastBusPhase = null;
let lastBusAudioUpdate = 0;
let passengerGreetingCount = 0;
let busAudioResumePending = false;
let busAudioUnavailable = false;

function playBrakeSound() {
  const startTime = busAudioContext.currentTime;
  const source = busAudioContext.createBufferSource();
  const filter = busAudioContext.createBiquadFilter();
  const gain = busAudioContext.createGain();

  source.buffer = busNoiseBuffer;
  filter.type = "bandpass";
  filter.frequency.value = 1100;
  filter.Q.value = 0.7;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.045, startTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.9);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(busAudioContext.destination);
  source.start(startTime);
  source.stop(startTime + 0.95);
}

function playBusDoorSound(isOpening) {
  const startTime = busAudioContext.currentTime;
  const source = busAudioContext.createBufferSource();
  const filter = busAudioContext.createBiquadFilter();
  const noiseGain = busAudioContext.createGain();
  const motor = busAudioContext.createOscillator();
  const motorGain = busAudioContext.createGain();

  source.buffer = busNoiseBuffer;
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(isOpening ? 650 : 1150, startTime);
  filter.frequency.exponentialRampToValueAtTime(isOpening ? 1450 : 420, startTime + 0.42);
  filter.Q.value = 0.8;
  noiseGain.gain.setValueAtTime(0.0001, startTime);
  noiseGain.gain.exponentialRampToValueAtTime(0.04, startTime + 0.06);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.62);
  source.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(busAudioContext.destination);
  source.start(startTime);
  source.stop(startTime + 0.65);

  motor.type = "triangle";
  motor.frequency.setValueAtTime(isOpening ? 105 : 145, startTime);
  motor.frequency.exponentialRampToValueAtTime(isOpening ? 72 : 88, startTime + 0.38);
  motorGain.gain.setValueAtTime(0.0001, startTime);
  motorGain.gain.exponentialRampToValueAtTime(isOpening ? 0.026 : 0.032, startTime + 0.04);
  motorGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.44);
  motor.connect(motorGain);
  motorGain.connect(busAudioContext.destination);
  motor.start(startTime);
  motor.stop(startTime + 0.46);
}

function playRestaurantDoorSound() {
  const startTime = busAudioContext.currentTime;
  const doorSource = busAudioContext.createBufferSource();
  const doorFilter = busAudioContext.createBiquadFilter();
  const doorGain = busAudioContext.createGain();

  doorSource.buffer = busNoiseBuffer;
  doorFilter.type = "bandpass";
  doorFilter.frequency.setValueAtTime(620, startTime);
  doorFilter.frequency.exponentialRampToValueAtTime(1450, startTime + 0.18);
  doorFilter.frequency.exponentialRampToValueAtTime(480, startTime + 0.5);
  doorFilter.Q.value = 1.1;
  doorGain.gain.setValueAtTime(0.0001, startTime);
  doorGain.gain.exponentialRampToValueAtTime(0.024, startTime + 0.06);
  doorGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.55);
  doorSource.connect(doorFilter);
  doorFilter.connect(doorGain);
  doorGain.connect(busAudioContext.destination);
  doorSource.start(startTime);
  doorSource.stop(startTime + 0.58);
}

function playButtonHoverSound() {
  if (!busAudioContext || busAudioContext.state !== "running") return;

  const startTime = busAudioContext.currentTime;
  const oscillator = busAudioContext.createOscillator();
  const gain = busAudioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(820, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(410, startTime + 0.08);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.09, startTime + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.09);
  oscillator.connect(gain);
  gain.connect(busAudioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + 0.1);
}

function playPassengerGreeting() {
  if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance !== "function") {
    console.warn("Passenger greeting is not supported by this browser.");
    return;
  }

  const greetingStyles = [
    { pitch: 1.5, rate: 1.17, voicePattern: /(?:\bboy\b|\bchild\b|\bkid\b|\bmale\b|david|daniel|james|mark|tom)/i },
    { pitch: 1.65, rate: 1.12, voicePattern: /(?:\bgirl\b|\bchild\b|\bkid\b|\bfemale\b|samantha|karen|moira|tessa|victoria|zira|susan)/i },
    { pitch: 0.85, rate: 0.88, voicePattern: /(?:grandma|grandmother|elder|old lady)/i }
  ];
  const style = greetingStyles[passengerGreetingCount % greetingStyles.length];
  const englishVoices = window.speechSynthesis.getVoices()
    .filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const greeting = new SpeechSynthesisUtterance("Cheers!");
  greeting.lang = "en-US";
  greeting.rate = style.rate;
  greeting.pitch = style.pitch;
  greeting.volume = 0.8;
  greeting.voice = englishVoices.find((voice) => style.voicePattern.test(voice.name))
    || englishVoices[passengerGreetingCount % Math.max(englishVoices.length, 1)]
    || null;
  passengerGreetingCount += 1;
  greeting.onerror = (event) => {
    console.error("Could not play passenger greeting.", event.error);
  };
  window.speechSynthesis.speak(greeting);
}

function playEngineStartSound() {
  const startTime = busAudioContext.currentTime;
  const oscillator = busAudioContext.createOscillator();
  const filter = busAudioContext.createBiquadFilter();
  const gain = busAudioContext.createGain();

  oscillator.type = "sawtooth";
  oscillator.frequency.setValueAtTime(48, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(135, startTime + 0.35);
  oscillator.frequency.exponentialRampToValueAtTime(78, startTime + 0.9);
  oscillator.frequency.exponentialRampToValueAtTime(55, startTime + 1.7);
  filter.type = "lowpass";
  filter.frequency.value = 720;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(0.075, startTime + 0.12);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.8);
  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(busAudioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + 1.85);
}

function updateBusAudio() {
  busAudioFrame = null;
  if (!busAudioContext || busAudioContext.state !== "running") return;

  let phase = null;
  if (cleaningScene.hidden && !bus.hidden) {
    const animation = bus.getAnimations().find((item) => item.animationName === "bus-route");
    const currentTime = animation?.currentTime;
    const duration = Number(animation?.effect?.getTiming().duration);
    if (typeof currentTime === "number" && Number.isFinite(duration) && duration > 0) {
      phase = currentTime % duration;
    }
  }

  let targetGain = 0;
  let engineFrequency = 45;
  if (phase !== null) {
    const phaseSeconds = phase / 1000;
    if (lastBusPhase !== null && phase >= lastBusPhase) {
      const duration = Number(bus.getAnimations().find((item) => item.animationName === "bus-route")
        ?.effect?.getTiming().duration);
      if (lastBusPhase < duration * 0.25 && phase >= duration * 0.25) {
        playBrakeSound();
      }
      if (lastBusPhase < duration * 0.26 && phase >= duration * 0.26) {
        playBusDoorSound(true);
      }
      if (lastBusPhase < duration * 0.31 && phase >= duration * 0.31) {
        playPassengerGreeting();
      }
      if (lastBusPhase < duration * 0.445 && phase >= duration * 0.445) {
        playBusDoorSound(false);
      }
      if (lastBusPhase < duration * 0.5 && phase >= duration * 0.5) {
        playEngineStartSound();
      }
      if (lastBusPhase < duration * 0.6 && phase >= duration * 0.6) {
        playRestaurantDoorSound();
      }
    }

    if (phaseSeconds < 5) {
      targetGain = 0.065 * Math.min(phaseSeconds / 1.2, 1);
      engineFrequency = 52 + phaseSeconds * 2.2;
    } else if (phaseSeconds < 10) {
      targetGain = 0.022;
      engineFrequency = 43;
    } else {
      const departureSeconds = phaseSeconds - 10;
      targetGain = 0.075 * Math.max(0, 1 - departureSeconds / 10);
      engineFrequency = 55 + 58 * Math.exp(-departureSeconds / 1.1);
    }
  }

  lastBusPhase = phase;
  const now = busAudioContext.currentTime;

  if (now - lastBusAudioUpdate >= 0.08) {
    busEngineGain.gain.setTargetAtTime(targetGain, now, 0.12);
    busEngineOscillator.frequency.setTargetAtTime(engineFrequency, now, 0.1);
    busEnginePulseOscillator.frequency.setTargetAtTime(7 + engineFrequency * 0.06, now, 0.1);
    busEngineFilter.frequency.setTargetAtTime(220 + engineFrequency * 5, now, 0.15);
    lastBusAudioUpdate = now;
  }

  busAudioFrame = requestAnimationFrame(updateBusAudio);
}

function enableBusAudio(userGesture = false) {
  if (busAudioUnavailable) return;

  try {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      throw new Error("Web Audio is not supported by this browser.");
    }

    if (!busAudioContext) {
      busAudioContext = new AudioContextConstructor();
      busEngineOscillator = busAudioContext.createOscillator();
      busEngineFilter = busAudioContext.createBiquadFilter();
      busEngineGain = busAudioContext.createGain();
      busNoiseBuffer = busAudioContext.createBuffer(
        1,
        Math.floor(busAudioContext.sampleRate * 1.1),
        busAudioContext.sampleRate
      );
      const noise = busNoiseBuffer.getChannelData(0);
      for (let index = 0; index < noise.length; index += 1) {
        noise[index] = Math.random() * 2 - 1;
      }

      busEngineOscillator.type = "sawtooth";
      busEngineOscillator.frequency.value = 45;
      busEngineFilter.type = "lowpass";
      busEngineFilter.frequency.value = 420;
      busEngineGain.gain.value = 0;
      const enginePulse = busAudioContext.createGain();
      const pulseDepth = busAudioContext.createGain();
      busEnginePulseOscillator = busAudioContext.createOscillator();
      busEnginePulseOscillator.frequency.value = 9;
      enginePulse.gain.value = 0.8;
      pulseDepth.gain.value = 0.16;
      busEnginePulseOscillator.connect(pulseDepth);
      pulseDepth.connect(enginePulse.gain);
      busEngineOscillator.connect(busEngineFilter);
      busEngineFilter.connect(enginePulse);
      enginePulse.connect(busEngineGain);
      busEngineGain.connect(busAudioContext.destination);
      busEngineOscillator.start();
      busEnginePulseOscillator.start();
    }

    if (busAudioContext.state === "running") {
      if (busAudioFrame === null) {
        busAudioFrame = requestAnimationFrame(updateBusAudio);
      }
      document.removeEventListener("pointerdown", enableBusAudioFromGesture);
      document.removeEventListener("keydown", enableBusAudioFromGesture);
      return;
    }

    if (busAudioResumePending && !userGesture) return;
    busAudioResumePending = true;
    void busAudioContext.resume().then(() => {
      busAudioResumePending = false;
      document.removeEventListener("pointerdown", enableBusAudioFromGesture);
      document.removeEventListener("keydown", enableBusAudioFromGesture);
      if (busAudioFrame === null) {
        busAudioFrame = requestAnimationFrame(updateBusAudio);
      }
    }).catch((error) => {
      busAudioResumePending = false;
      if (error.name === "NotAllowedError" && !userGesture) {
        console.info("Audio autoplay was blocked; waiting for user interaction.");
        return;
      }
      console.error("Could not enable bus sound.", error);
    });
  } catch (error) {
    busAudioUnavailable = true;
    console.error("Could not initialize bus sound.", error);
  }
}

function enableBusAudioFromGesture() {
  enableBusAudio(true);
}

document.addEventListener("pointerdown", enableBusAudioFromGesture);
document.addEventListener("keydown", enableBusAudioFromGesture);
document.addEventListener("pointermove", leaveCursorTrail, { passive: true });
enableBusAudio();

document.querySelectorAll(".game-start, .exit-game").forEach((control) => {
  control.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "mouse") playButtonHoverSound();
  });
});

function isLocalDaytime() {
  const hour = new Date().getHours();
  return hour >= 8 && hour < 18;
}

function updateWindowBackgroundForLocalTime() {
  const isDaytime = windowSceneDaytimeOverride ?? isLocalDaytime();
  const imagePath = isDaytime
    ? "images/guildhall-day-roof.jpg"
    : "images/guildhall-night-roof.jpg";

  if (backgroundArtwork.getAttribute("src") !== imagePath) {
    backgroundArtwork.src = imagePath;
  }
  backgroundArtwork.alt = isDaytime
    ? "An illustration of a Guildhall building in daylight"
    : "An illustration of a Guildhall building at night";
  windowSceneThemeToggle.setAttribute("aria-pressed", String(isDaytime));
  windowSceneThemeToggle.setAttribute(
    "aria-label",
    isDaytime ? "Switch to nighttime scene" : "Switch to daytime scene"
  );
}

function updateBusSceneBackgroundForLocalTime() {
  if (!cleaningScene.hidden) return;

  const isDaytime = busSceneDaytimeOverride ?? isLocalDaytime();
  const imagePath = isDaytime
    ? "images/bus-scene-day.jpg"
    : "images/bus-scene-night.jpg";

  if (backgroundArtwork.getAttribute("src") !== imagePath) {
    backgroundArtwork.src = imagePath;
  }
  backgroundArtwork.alt = isDaytime
    ? "Rosa's Thai restaurant and nearby buildings in daylight"
    : "Rosa's Thai restaurant and nearby buildings at night";
  busSceneThemeToggle.setAttribute("aria-pressed", String(isDaytime));
  busSceneThemeToggle.setAttribute(
    "aria-label",
    isDaytime ? "Switch to nighttime scene" : "Switch to daytime scene"
  );
}

function scheduleBusSceneBackgroundChange() {
  if (busSceneBackgroundTimeout !== null) {
    window.clearTimeout(busSceneBackgroundTimeout);
  }

  const now = new Date();
  const nextChange = new Date(now);
  if (now.getHours() < 8) {
    nextChange.setHours(8, 0, 0, 0);
  } else if (now.getHours() < 18) {
    nextChange.setHours(18, 0, 0, 0);
  } else {
    nextChange.setDate(nextChange.getDate() + 1);
    nextChange.setHours(8, 0, 0, 0);
  }

  busSceneBackgroundTimeout = window.setTimeout(() => {
    busSceneBackgroundTimeout = null;
    updateBusSceneBackgroundForLocalTime();
    scheduleBusSceneBackgroundChange();
  }, nextChange.getTime() - now.getTime());
}

function updateRouteSceneForLocalTime() {
  const isDaytime = routeSceneDaytimeOverride ?? isLocalDaytime();
  const imagePath = isDaytime
    ? "images/route-c-scene.jpg"
    : "images/route-c-scene-night.jpg";

  if (routeSceneArtwork.getAttribute("src") !== imagePath) {
    routeSceneArtwork.src = imagePath;
  }
  routeSceneArtwork.alt = isDaytime
    ? "Colorful hand-drawn street with brick buildings, trees, and a curved sidewalk"
    : "Nighttime version of the colorful hand-drawn street scene";
  routeSceneThemeToggle.setAttribute("aria-pressed", String(isDaytime));
  routeSceneThemeToggle.setAttribute(
    "aria-label",
    isDaytime ? "Switch to nighttime scene" : "Switch to daytime scene"
  );
}

function scheduleWindowBackgroundChange() {
  if (windowBackgroundTimeout !== null) {
    window.clearTimeout(windowBackgroundTimeout);
  }

  const now = new Date();
  const nextChange = new Date(now);
  if (now.getHours() < 8) {
    nextChange.setHours(8, 0, 0, 0);
  } else if (now.getHours() < 18) {
    nextChange.setHours(18, 0, 0, 0);
  } else {
    nextChange.setDate(nextChange.getDate() + 1);
    nextChange.setHours(8, 0, 0, 0);
  }

  windowBackgroundTimeout = window.setTimeout(() => {
    windowBackgroundTimeout = null;
    if (cleaningScene.hidden) return;
    updateWindowBackgroundForLocalTime();
    scheduleWindowBackgroundChange();
  }, nextChange.getTime() - now.getTime());
}

updateBusSceneBackgroundForLocalTime();
scheduleBusSceneBackgroundChange();

startButton.addEventListener("click", () => {
  const session = ++handTrackingSession;
  gameStartedAt = Date.now();
  gameResetAt = gameStartedAt + GAME_RESET_DELAY;
  gameHasReset = false;
  gameParticipantId = crypto.randomUUID();
  sharedPresenceInitialized = false;
  lastStrokeBroadcastAt = 0;
  broadcastErrorReported = false;
  updateWindowBackgroundForLocalTime();
  scheduleWindowBackgroundChange();
  startButton.hidden = true;
  busMarkButton.hidden = true;
  bus.hidden = true;
  passenger.hidden = true;
  cleaningScene.hidden = false;
  drawingStrokes = [];
  seenStrokeIds.clear();
  pendingRealtimeStrokes = [];
  sharedHistoryLoaded = false;
  activeStroke = null;
  setSharedSyncStatus("");
  drawFrostLayer();
  scheduleGameReset(session);
  void startSharedDrawing(session);
  setCleaningStatus(CAMERA_PERMISSION_STATUS);
  void startHandTracking(session);
});

exitButton.addEventListener("click", () => {
  handTrackingSession += 1;
  stopCamera();
  stopSharedDrawing();
  setSharedSyncStatus("");
  if (windowBackgroundTimeout !== null) {
    window.clearTimeout(windowBackgroundTimeout);
    windowBackgroundTimeout = null;
  }
  cleaningScene.hidden = true;
  updateBusSceneBackgroundForLocalTime();
  busMarkButton.hidden = false;
  bus.hidden = false;
  passenger.hidden = false;
  startButton.hidden = false;

  const busWheels = bus.querySelectorAll(".bus-wheel");
  bus.style.animation = "none";
  busWheels.forEach((wheel) => {
    wheel.style.animation = "none";
  });
  passenger.style.animation = "none";
  startButton.style.animation = "none";
  void bus.offsetWidth;
  bus.style.animation = "";
  busWheels.forEach((wheel) => {
    wheel.style.animation = "";
  });
  passenger.style.animation = "";
  startButton.style.animation = "";
});

window.addEventListener("resize", () => {
  if (!cleaningScene.hidden) {
    redrawFrostCanvas();
  }
});

window.addEventListener("pagehide", () => {
  handTrackingSession += 1;
  stopCamera();
  stopSharedDrawing();
  if (windowBackgroundTimeout !== null) {
    window.clearTimeout(windowBackgroundTimeout);
    windowBackgroundTimeout = null;
  }
}, { once: true });

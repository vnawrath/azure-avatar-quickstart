import { startAvatar, speakText, stopAvatar } from "./avatar";

let synth: any = null;

const video = document.getElementById("avatarVideo") as HTMLVideoElement;
const input = document.getElementById("line") as HTMLInputElement;
const speakBtn = document.getElementById("speakBtn") as HTMLButtonElement;
const stopBtn = document.getElementById("stopBtn") as HTMLButtonElement;

console.log("🎬 App loaded");

// Add video element debug listeners
video.addEventListener("loadedmetadata", () => {
  console.log(
    "📹 Video metadata loaded - dimensions:",
    video.videoWidth,
    "x",
    video.videoHeight
  );
});

video.addEventListener("loadeddata", () => {
  console.log("📹 Video data loaded");
});

video.addEventListener("canplay", () => {
  console.log("📹 Video can play");
});

video.addEventListener("playing", () => {
  console.log("📹 Video is playing");
});

video.addEventListener("emptied", () => {
  console.log("📹 Video emptied");
});

video.addEventListener("stalled", () => {
  console.log("📹 Video stalled");
});

// Handle example sentence clicks
document.querySelectorAll(".example-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const text = btn.getAttribute("data-text");
    if (text) {
      input.value = text;
    }
  });
});

// Auto-start on first speak button click
speakBtn.onclick = async () => {
  try {
    // Start avatar if not already started
    if (!synth) {
      console.log("Starting avatar session...");
      speakBtn.textContent = "Starting...";
      speakBtn.disabled = true;

      synth = await startAvatar(video);

      console.log("✅ Avatar ready!");
      speakBtn.textContent = "Speak";
      speakBtn.disabled = false;
    }

    // Now speak
    const text = input.value.trim() || "Hello! I'm Lisa, your AI assistant.";
    speakBtn.disabled = true;

    await speakText(synth, text);

    speakBtn.disabled = false;
  } catch (error) {
    console.error("❌ Error:", error);
    speakBtn.textContent = "Speak (Error - check console)";
    speakBtn.disabled = false;
  }
};

stopBtn.onclick = async () => {
  if (!synth) return;

  try {
    stopBtn.disabled = true;
    speakBtn.disabled = true;

    await stopAvatar(synth);

    video.srcObject = null;
    synth = null;

    stopBtn.disabled = false;
    speakBtn.disabled = false;
    speakBtn.textContent = "Speak";
  } catch (error) {
    console.error("❌ Stop error:", error);
    stopBtn.disabled = false;
  }
};

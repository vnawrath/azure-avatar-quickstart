import * as SpeechSDK from "microsoft-cognitiveservices-speech-sdk";

type TokenResp = { token: string; region: string };

let synthesizer: any = null;
let peerConnection: RTCPeerConnection | null = null;

export async function startAvatar(videoEl: HTMLVideoElement) {
  console.log("🚀 Starting avatar...");

  // Get token from your server
  const { token, region } = (await fetch(
    "http://localhost:3001/speech-token"
  ).then((r) => r.json())) as TokenResp;

  console.log("✓ Token received for region:", region);

  // Speech config
  const speechConfig = SpeechSDK.SpeechConfig.fromAuthorizationToken(
    token,
    region
  );
  speechConfig.speechSynthesisVoiceName = "en-US-JennyMultilingualNeural";

  console.log("✓ Speech config created");

  // Fetch ICE server credentials from your server
  console.log("Fetching ICE server configuration...");
  const iceResponse = await fetch("http://localhost:3001/ice-servers");

  if (!iceResponse.ok) {
    throw new Error(`Failed to fetch ICE servers: ${iceResponse.statusText}`);
  }

  const iceData = await iceResponse.json();
  console.log("✓ ICE server configuration received:", iceData);

  // Avatar config - use default video format
  const avatarCharacter = "lisa";
  const avatarStyle = "casual-sitting";

  // Don't specify video format - let Azure use defaults
  const avatarConfig = new (SpeechSDK as any).AvatarConfig(
    avatarCharacter,
    avatarStyle
  );
  console.log(
    `✓ Avatar config: ${avatarCharacter}, ${avatarStyle} (using default video format)`
  );

  // Create synthesizer
  synthesizer = new (SpeechSDK as any).AvatarSynthesizer(
    speechConfig,
    avatarConfig
  );
  console.log("✓ Synthesizer created");

  // Create peer connection with proper ICE server configuration
  peerConnection = new RTCPeerConnection({
    iceServers: [
      {
        urls: iceData.Urls || iceData.urls,
        username: iceData.Username || iceData.username,
        credential: iceData.Password || iceData.password || iceData.credential,
      },
    ],
  });
  console.log("✓ Peer connection created with ICE servers");

  // Create a single MediaStream to collect all tracks
  const mediaStream = new MediaStream();
  let trackCount = 0;

  // Handle incoming tracks - combine them into one stream
  peerConnection.ontrack = (event) => {
    console.log(
      "✓ Received track:",
      event.track.kind,
      "readyState:",
      event.track.readyState
    );
    console.log("  Track ID:", event.track.id);

    // Add this track to our combined media stream
    mediaStream.addTrack(event.track);
    trackCount++;
    console.log(
      `  Added ${event.track.kind} track to combined stream (${trackCount} total)`
    );

    // Once we have both video and audio tracks, attach to video element
    if (trackCount >= 2) {
      console.log("✓ All tracks received, attaching to video element");
      console.log(
        "  Combined stream tracks:",
        mediaStream.getTracks().map((t) => `${t.kind}:${t.readyState}`)
      );

      videoEl.srcObject = mediaStream;
      videoEl.muted = false; // Unmute to hear audio

      // Ensure video starts playing
      videoEl
        .play()
        .then(() => {
          console.log("✓ Video element playing!");
        })
        .catch((err) => {
          console.error("Video play error:", err);
        });
    }
  };

  peerConnection.onicecandidate = (event) => {
    console.log(
      "ICE candidate:",
      event.candidate ? "generated" : "gathering complete"
    );
  };

  peerConnection.oniceconnectionstatechange = () => {
    console.log("ICE connection state:", peerConnection!.iceConnectionState);
  };

  peerConnection.onconnectionstatechange = () => {
    console.log("Connection state:", peerConnection!.connectionState);
  };

  peerConnection.onicegatheringstatechange = () => {
    console.log("ICE gathering state:", peerConnection!.iceGatheringState);
  };

  // CRITICAL: Add transceivers for video and audio BEFORE starting avatar
  peerConnection.addTransceiver("video", { direction: "sendrecv" });
  peerConnection.addTransceiver("audio", { direction: "sendrecv" });
  console.log("✓ Added video and audio transceivers");

  // Start avatar session
  console.log("Starting avatar session (awaiting promise)...");

  try {
    const result = await synthesizer.startAvatarAsync(peerConnection);
    console.log("✅ Avatar started successfully!", result);
    return synthesizer;
  } catch (error) {
    console.error("❌ Failed to start avatar:", error);
    throw error;
  }
}

export async function speakText(synth: any, text: string) {
  if (!text?.trim()) text = "Hello! I'm Lisa, your AI assistant.";

  console.log("🗣️ Speaking:", text);

  try {
    // speakTextAsync also returns a promise!
    const result = await synth.speakTextAsync(text);
    console.log("✅ Speech completed");
    return result;
  } catch (error) {
    console.error("❌ Speech error:", error);
    throw error;
  }
}

export async function stopAvatar(synth: any) {
  console.log("Stopping avatar...");

  try {
    if (synth) {
      // stopAvatarAsync also returns a promise!
      await synth.stopAvatarAsync();
      console.log("✅ Avatar stopped");

      if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
      }
      synthesizer = null;
    }
  } catch (error) {
    console.error("❌ Error stopping avatar:", error);
    throw error;
  }
}

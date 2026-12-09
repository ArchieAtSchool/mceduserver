const http = require("http");
const WebSocket = require("ws");
const crypto = require("crypto");

// Render automatically provides the PORT environment variable
const PORT = process.env.PORT || 10000;

// 1. Create an HTTP server (required for Render health checks)
const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Minecraft Education WebSocket Server is running!\n");
});

// 2. Attach the WebSocket server to the HTTP server
const wss = new WebSocket.Server({ server });

// Helper function to send slash commands to Minecraft
function runCommand(ws, cmd) {
  ws.send(
    JSON.stringify({
      header: {
        version: 1,
        requestId: crypto.randomUUID(),
        messagePurpose: "commandRequest",
        messageType: "commandRequest",
      },
      body: {
        commandLine: cmd,
      },
    })
  );
}

// Helper function to subscribe to in-game events
function subscribeEvent(ws, eventName) {
  ws.send(
    JSON.stringify({
      header: {
        version: 1,
        requestId: crypto.randomUUID(),
        messagePurpose: "subscribe",
        messageType: "commandRequest",
      },
      body: {
        eventName: eventName,
      },
    })
  );
}

// 3. Handle Minecraft connections
wss.on("connection", (ws) => {
  console.log("Minecraft Education connected!");

  // Send a welcome message in chat and listen for player chat messages
  runCommand(ws, "say §aConnected to Render WebSocket Server!");
  subscribeEvent(ws, "PlayerMessage");

  ws.on("message", (data) => {
    const packet = JSON.parse(data);

    // Check if a player sent a chat message (ignore messages sent by the server itself)
    if (
      packet.header?.eventName === "PlayerMessage" &&
      packet.body?.type === "chat"
    ) {
      const message = packet.body.message.trim().toLowerCase();

      // Custom command 1: !hello
      if (message === "!hello") {
        runCommand(ws, "say Hello from Render!");
      }

      if (message == "!tnt") {
        runCommand(ws, "fill ~ ~ ~ ~10 ~100 ~10 tnt");
        runCommand(ws, "say BOOM")
      }

      // Custom command 2: !house (builds a small stone box near the player)
      if (message === "!house") {
        runCommand(ws, "say Building a starter shelter...");
        runCommand(ws, "fill ~2 ~ ~2 ~6 ~3 ~6 stone hollow");
        runCommand(ws, "setblock ~4 ~ ~2 air");
        runCommand(ws, "setblock ~4 ~1 ~2 air");
      }
    }
  });

  ws.on("close", () => {
    console.log("Minecraft Education disconnected.");
  });
});

// Bind to 0.0.0.0 as required by Render
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server listening on port ${PORT}`);
});

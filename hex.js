
(() => {
  "use strict";

  const launcher = document.createElement("button");
  launcher.id = "hex-launcher";
  launcher.type = "button";
  launcher.textContent = "✦ Ask Hex";
  launcher.setAttribute("aria-label", "Open chat with Hex");

  const panel = document.createElement("section");
  panel.id = "hex-panel";
  panel.setAttribute("aria-label", "Hex assistant");

  panel.innerHTML = `
    <div class="hex-head">
      <strong>Hex</strong>
      <div class="hex-actions">
        <button type="button" id="hex-theme" aria-label="Toggle appearance">◐</button>
        <button type="button" id="hex-close" aria-label="Close chat">×</button>
      </div>
    </div>

    <div class="hex-notice">
      I'm Hade's portfolio assistant. Messages may be stored so Hade can review and improve the experience. Please don't share sensitive information.
    </div>

    <div class="hex-consent" id="hex-consent">
      <p>Before chatting, please agree that your messages may be processed and stored for this conversation.</p>
      <label>
        <input id="hex-agree" type="checkbox">
        I agree to the privacy notice.
      </label>
      <button id="hex-start" type="button">Start chatting</button>
    </div>

    <div class="hex-messages" id="hex-messages" hidden></div>

    <div class="hex-suggestions" id="hex-suggestions" hidden>
      <button type="button">Who is Hade?</button>
      <button type="button">Show me his projects</button>
      <button type="button">What services does he offer?</button>
    </div>

    <div class="hex-error" id="hex-error" role="status"></div>

    <form class="hex-form" id="hex-form" hidden>
      <input
        id="hex-input"
        maxlength="2000"
        autocomplete="off"
        placeholder="Ask me something..."
        aria-label="Your message"
      >
      <button type="submit">Send</button>
    </form>

    <div class="hex-foot">
      You can close this panel anytime. Clear chat clears this browser session only.
    </div>
  `;

  document.body.append(launcher, panel);

  const $ = id => document.getElementById(id);

  let conversationId = null;
  let sessionToken = null;
  let busy = false;

  const storageKey = "hex_session_v1";

  function showError(message) {
    $("hex-error").textContent = message || "";
  }

  function addMessage(message, sender) {
    const element = document.createElement("div");
    element.className = "hex-msg " + sender;
    element.textContent = message;

    $("hex-messages").appendChild(element);
    $("hex-messages").scrollTop =
      $("hex-messages").scrollHeight;
  }

  function revealChat() {
    $("hex-consent").hidden = true;
    $("hex-messages").hidden = false;
    $("hex-suggestions").hidden = false;
    $("hex-form").hidden = false;

    addMessage(
      "Hello! I can help you learn about Hade, his projects, and services.",
      "assistant"
    );
  }

  async function invokeFunction(body) {
    if (
      typeof supabaseClient === "undefined" ||
      !supabaseClient.functions
    ) {
      throw new Error("Supabase is not available on this page.");
    }

    const { data, error } =
      await supabaseClient.functions.invoke("hex-chat", {
        body
      });

    if (error) throw error;

    if (!data || data.error) {
      throw new Error(
        data?.error || "The chat service did not return a response."
      );
    }

    return data;
  }

  async function startChat() {
    if (!$("hex-agree").checked) {
      showError("Please agree to the privacy notice first.");
      return;
    }

    showError("");
    $("hex-start").disabled = true;

    try {
      const data = await invokeFunction({
        action: "start",
        consent: true
      });

      conversationId = data.conversation_id;
      sessionToken = data.session_token;

      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          conversationId,
          sessionToken
        })
      );

      revealChat();
    } catch (error) {
      showError(
        error.message || "Could not start the chat. Please try again."
      );
    } finally {
      $("hex-start").disabled = false;
    }
  }

  async function sendMessage(message) {
    message = message.trim();

    if (!message || busy || !conversationId || !sessionToken) {
      return;
    }

    busy = true;
    showError("");

    addMessage(message, "user");
    $("hex-input").value = "";

    const typing = document.createElement("div");
    typing.className = "hex-typing";
    typing.textContent = "Hex is thinking…";

    $("hex-messages").appendChild(typing);

    try {
      const data = await invokeFunction({
        action: "message",
        conversation_id: conversationId,
        session_token: sessionToken,
        message
      });

      typing.remove();

      addMessage(
        data.reply || "I couldn't prepare a reply. Please try again.",
        "assistant"
      );

    } catch (error) {
      typing.remove();

      showError(
        error.message || "Message could not be sent."
      );
    } finally {
      busy = false;
    }
  }

  launcher.addEventListener("click", () => {
    panel.classList.toggle("open");
  });

  $("hex-close").addEventListener("click", () => {
    panel.classList.remove("open");
  });

  $("hex-start").addEventListener("click", startChat);

  $("hex-form").addEventListener("submit", event => {
    event.preventDefault();
    sendMessage($("hex-input").value);
  });

  $("hex-suggestions").addEventListener("click", event => {
    if (event.target.tagName === "BUTTON") {
      sendMessage(event.target.textContent);
    }
  });

  $("hex-theme").addEventListener("click", () => {
    const light = panel.dataset.light !== "1";

    panel.dataset.light = light ? "1" : "0";
    panel.style.background = light ? "#fff" : "#151515";
    panel.style.color = light ? "#222" : "#f6f3ec";

    panel.querySelectorAll(".hex-msg:not(.user)").forEach(element => {
      element.style.background = light ? "#f3f0e9" : "#201e1a";
    });
  });

  // Restore the current browser session when available.
  try {
    const saved = JSON.parse(
      sessionStorage.getItem(storageKey) || "null"
    );

    if (saved?.conversationId && saved?.sessionToken) {
      conversationId = saved.conversationId;
      sessionToken = saved.sessionToken;
      revealChat();
    }
  } catch {
    sessionStorage.removeItem(storageKey);
  }
})();
      

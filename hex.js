
(() => {
  "use strict";

  // Prevent duplicate Hex widgets.
  if (document.getElementById("hex-launcher")) return;

  // =========================================
  // MASCOT IMAGE CONFIGURATION
  // =========================================

  const mascotImages = {
    wave: "mascot/hex-wave.png",
    kiss: "mascot/hex-kiss.png",
    sleep: "mascot/hex-sleep.png",
    celebrate: "mascot/hex-celebrate.png",
    heart: "mascot/hex-heart.png",
    confused: "mascot/hex-confused.png",
    crying: "mascot/hex-crying.png"
  };

  // =========================================
  // CREATE HEX LAUNCHER
  // =========================================

  const launcher = document.createElement("button");

  launcher.id = "hex-launcher";
  launcher.type = "button";
  launcher.textContent = "✦ Ask Hex";
  launcher.setAttribute("aria-label", "Open chat with Hex");

  // Floating mascot beside the launcher.
  const floatingMascot = document.createElement("img");

  floatingMascot.className = "hex-floating-mascot";
  floatingMascot.src = mascotImages.wave;
  floatingMascot.alt = "Hex mascot";
  floatingMascot.setAttribute("aria-hidden", "true");

  // =========================================
  // CREATE CHAT PANEL
  // =========================================

  const panel = document.createElement("section");

  panel.id = "hex-panel";
  panel.setAttribute("aria-label", "Hex assistant");
  panel.dataset.theme = "dark";

  panel.innerHTML = `
    <div class="hex-head">

      <img
        class="hex-panel-mascot"
        id="hex-panel-mascot"
        src="${mascotImages.wave}"
        alt="Hex mascot"
      >

      <strong>Hex</strong>

      <div class="hex-actions">

        <button
          type="button"
          id="hex-theme"
          aria-label="Switch to light mode"
          title="Switch theme"
        >
          <span class="hex-theme-icon hex-sun">☀</span>
          <span class="hex-theme-icon hex-moon">☾</span>
          <span class="hex-theme-knob"></span>
        </button>

        <button
          type="button"
          id="hex-clear"
          aria-label="Clear chat"
        >Clear</button>

        <button
          type="button"
          id="hex-close"
          aria-label="Close chat"
        >×</button>

      </div>
    </div>

    <div class="hex-notice">
      I'm Hade's portfolio assistant. Messages may be stored
      so Hade can review and improve the experience.
      Please don't share sensitive information.
    </div>

    <div class="hex-consent" id="hex-consent">

      <p>
        Before chatting, please agree that your messages may
        be processed and stored for this conversation.
      </p>

      <label>
        <input id="hex-agree" type="checkbox">
        I agree to the privacy notice.
      </label>

      <button id="hex-start" type="button">
        Start chatting
      </button>

    </div>

    <div
      class="hex-messages"
      id="hex-messages"
      hidden
    ></div>

    <div
      class="hex-suggestions"
      id="hex-suggestions"
      hidden
    >
      <button type="button">Who is Hade?</button>
      <button type="button">Show me his projects</button>
      <button type="button">What services does he offer?</button>
    </div>

    <div
      class="hex-error"
      id="hex-error"
      role="status"
      aria-live="polite"
    ></div>

    <form
      class="hex-form"
      id="hex-form"
      hidden
    >

      <input
        id="hex-input"
        maxlength="2000"
        autocomplete="off"
        placeholder="Ask me something..."
        aria-label="Your message"
        required
      >

      <button type="submit">Send</button>

    </form>

    <div class="hex-foot">
      You can close this panel anytime.
      Clear chat clears this browser session only.
    </div>
  `;

  // Add all Hex elements to the page.
  document.body.append(
    launcher,
    panel,
    floatingMascot
  );

  const $ = id => document.getElementById(id);

  const panelMascot = $("hex-panel-mascot");

  // =========================================
  // MASCOT CONTROLLER
  // =========================================

  function setMascot(state) {
    const image = mascotImages[state] || mascotImages.wave;

    floatingMascot.src = image;
    panelMascot.src = image;
  }

  // =========================================
  // SESSION VARIABLES
  // =========================================

  let conversationId = null;
  let sessionToken = null;
  let busy = false;
  let welcomed = false;

  const storageKey = "hex_session_v1";
  const messagesKey = "hex_messages_v1";

  // =========================================
  // THEME
  // =========================================

  function setTheme(theme) {
    const light = theme === "light";

    panel.dataset.theme = light ? "light" : "dark";

    $("hex-theme").setAttribute(
      "aria-label",
      light ? "Switch to dark mode" : "Switch to light mode"
    );

    $("hex-theme").setAttribute(
      "title",
      light ? "Switch to dark mode" : "Switch to light mode"
    );
  }

  $("hex-theme").addEventListener("click", () => {
    const nextTheme =
      panel.dataset.theme === "dark" ? "light" : "dark";

    setTheme(nextTheme);
  });

  // =========================================
  // OPEN AND CLOSE PANEL
  // =========================================

  function openPanel() {
    panel.classList.add("open");

    launcher.hidden = true;
    floatingMascot.hidden = true;

    setMascot("wave");
  }

  function closePanel() {
    panel.classList.remove("open");

    launcher.hidden = false;
    floatingMascot.hidden = false;

    setMascot("wave");
  }

  launcher.addEventListener("click", openPanel);

  $("hex-close").addEventListener("click", closePanel);

  // =========================================
  // ERROR HANDLING
  // =========================================

  function showError(message) {
    $("hex-error").textContent = message || "";
  }

  // =========================================
  // MESSAGE DISPLAY
  // =========================================

  function addMessage(message, sender) {
    const element = document.createElement("div");

    element.className = "hex-msg " + sender;
    element.textContent = message;

    $("hex-messages").appendChild(element);

    $("hex-messages").scrollTop =
      $("hex-messages").scrollHeight;
  }

  // =========================================
  // SAVE CONVERSATION DISPLAY
  // =========================================

  function saveMessages() {
    try {
      const messages = Array.from(
        $("hex-messages").querySelectorAll(".hex-msg")
      ).map(element => ({
        text: element.textContent,
        sender: element.classList.contains("user")
          ? "user"
          : "assistant"
      }));

      sessionStorage.setItem(
        messagesKey,
        JSON.stringify(messages)
      );

    } catch {
      // Storage may be unavailable.
    }
  }

  function restoreMessages() {
    try {
      const messages = JSON.parse(
        sessionStorage.getItem(messagesKey) || "[]"
      );

      if (Array.isArray(messages)) {
        messages.forEach(message => {

          if (
            typeof message.text === "string" &&
            ["user", "assistant"].includes(message.sender)
          ) {
            addMessage(message.text, message.sender);
          }

        });
      }

    } catch {
      sessionStorage.removeItem(messagesKey);
    }
  }

  // =========================================
  // REVEAL CHAT
  // =========================================

  function revealChat(restore = false) {
    $("hex-consent").hidden = true;
    $("hex-messages").hidden = false;
    $("hex-suggestions").hidden = false;
    $("hex-form").hidden = false;

    if (restore) {
      restoreMessages();
    }

    if (
      !welcomed &&
      $("hex-messages").children.length === 0
    ) {
      addMessage(
        "Hello! I can help you learn about Hade, his projects, and services.",
        "assistant"
      );

      setMascot("heart");

      saveMessages();

    } else {
      setMascot("wave");
    }

    welcomed = true;
  }

  // =========================================
  // SUPABASE EDGE FUNCTION
  // =========================================

  async function invokeFunction(body) {

    if (
      typeof supabaseClient === "undefined" ||
      !supabaseClient ||
      !supabaseClient.functions
    ) {
      throw new Error(
        "Supabase is not available on this page. Please check your Supabase setup."
      );
    }

    const { data, error } =
      await supabaseClient.functions.invoke(
        "hex-chat-",
        { body }
      );

    if (error) {
      throw new Error(
        error.message ||
        "Could not connect to the Hex service."
      );
    }

    if (!data || data.error) {
      throw new Error(
        data?.error ||
        "The chat service did not return a response."
      );
    }

    return data;
  }

  // =========================================
  // START CHAT
  // =========================================

  async function startChat() {

    if (!$("hex-agree").checked) {
      showError(
        "Please agree to the privacy notice first."
      );

      setMascot("confused");
      return;
    }

    if (busy) return;

    busy = true;
    showError("");

    setMascot("sleep");

    $("hex-start").disabled = true;

    try {

      const data = await invokeFunction({
        action: "start",
        consent: true
      });

      if (
        !data.conversation_id ||
        !data.session_token
      ) {
        throw new Error(
          "The server did not return a valid chat session."
        );
      }

      conversationId = data.conversation_id;
      sessionToken = data.session_token;

      sessionStorage.setItem(
        storageKey,
        JSON.stringify({
          conversationId,
          sessionToken
        })
      );

      sessionStorage.removeItem(messagesKey);

      revealChat();

      $("hex-input").focus();

    } catch (error) {

      showError(
        error.message ||
        "Could not start the chat. Please try again."
      );

      setMascot("crying");

    } finally {

      busy = false;
      $("hex-start").disabled = false;

    }
  }

  $("hex-start").addEventListener("click", startChat);

  // =========================================
  // SEND MESSAGE
  // =========================================

  async function sendMessage(message) {

    message = message.trim();

    if (
      !message ||
      busy ||
      !conversationId ||
      !sessionToken
    ) {
      return;
    }

    busy = true;
    showError("");

    setMascot("sleep");

    addMessage(message, "user");
    saveMessages();

    $("hex-input").value = "";

    const typing = document.createElement("div");

    typing.className = "hex-typing";
    typing.textContent = "Hex is thinking…";

    $("hex-messages").appendChild(typing);

    const sendButton = $("hex-form").querySelector(
      'button[type="submit"]'
    );

    sendButton.disabled = true;

    try {

      const data = await invokeFunction({
        action: "message",
        conversation_id: conversationId,
        session_token: sessionToken,
        message
      });

      typing.remove();

      addMessage(
        data.reply ||
        "I couldn't prepare a reply. Please try again.",
        "assistant"
      );

      setMascot("celebrate");

      saveMessages();

    } catch (error) {

      typing.remove();

      showError(
        error.message ||
        "Message could not be sent."
      );

      setMascot("crying");

    } finally {

      busy = false;
      sendButton.disabled = false;
      $("hex-input").focus();

    }
  }

  $("hex-form").addEventListener("submit", event => {
    event.preventDefault();
    sendMessage($("hex-input").value);
  });

  // =========================================
  // SUGGESTED QUESTIONS
  // =========================================

  $("hex-suggestions").addEventListener("click", event => {

    const button = event.target.closest("button");

    if (
      button &&
      $("hex-suggestions").contains(button)
    ) {
      sendMessage(button.textContent);
    }

  });

  // =========================================
  // CLEAR CHAT
  // =========================================

  function clearChat() {

    if (busy) {
      showError(
        "Please wait until Hex finishes responding."
      );
      return;
    }

    conversationId = null;
    sessionToken = null;
    welcomed = false;

    sessionStorage.removeItem(storageKey);
    sessionStorage.removeItem(messagesKey);

    $("hex-messages").replaceChildren();

    $("hex-messages").hidden = true;
    $("hex-suggestions").hidden = true;
    $("hex-form").hidden = true;

    $("hex-consent").hidden = false;
    $("hex-agree").checked = false;

    showError("");

    setMascot("wave");
  }

  $("hex-clear").addEventListener("click", clearChat);

  // =========================================
  // RESTORE EXISTING SESSION
  // =========================================

  try {

    const saved = JSON.parse(
      sessionStorage.getItem(storageKey) || "null"
    );

    if (
      saved?.conversationId &&
      saved?.sessionToken
    ) {

      conversationId = saved.conversationId;
      sessionToken = saved.sessionToken;

      revealChat(true);

    }

  } catch {

    sessionStorage.removeItem(storageKey);
    sessionStorage.removeItem(messagesKey);

  }

  // Start with the dark theme.
  setTheme("dark");

  // Start with the waving mascot.
  setMascot("wave");

})();
 "Message could not be sent."
      );

    } finally {

      busy = false;
      sendButton.disabled = false;
      $("hex-input").focus();

    }
  }

  $("hex-form").addEventListener("submit", event => {
    event.preventDefault();
    sendMessage($("hex-input").value);
  });

  // =========================================
  // SUGGESTED QUESTIONS
  // =========================================

  $("hex-suggestions").addEventListener("click", event => {

    const button = event.target.closest("button");

    if (
      button &&
      $("hex-suggestions").contains(button)
    ) {
      sendMessage(button.textContent);
    }

  });

  // =========================================
  // CLEAR CHAT
  // =========================================

  function clearChat() {

    if (busy) {
      showError(
        "Please wait until Hex finishes responding."
      );
      return;
    }

    conversationId = null;
    sessionToken = null;
    welcomed = false;

    sessionStorage.removeItem(storageKey);
    sessionStorage.removeItem(messagesKey);

    $("hex-messages").replaceChildren();

    $("hex-messages").hidden = true;
    $("hex-suggestions").hidden = true;
    $("hex-form").hidden = true;

    $("hex-consent").hidden = false;
    $("hex-agree").checked = false;

    showError("");
  }

  $("hex-clear").addEventListener("click", clearChat);

  // =========================================
  // RESTORE EXISTING SESSION
  // =========================================

  try {

    const saved = JSON.parse(
      sessionStorage.getItem(storageKey) || "null"
    );

    if (
      saved?.conversationId &&
      saved?.sessionToken
    ) {

      conversationId = saved.conversationId;
      sessionToken = saved.sessionToken;

      revealChat(true);

    }

  } catch {

    sessionStorage.removeItem(storageKey);
    sessionStorage.removeItem(messagesKey);

  }

    // Start with the dark theme.
  setTheme("dark");

  // Start with the waving mascot.
  setMascot("wave");

})();

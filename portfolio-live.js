
(async function () {
  const db = supabaseClient;

  const escapeHTML = (value = "") =>
    String(value).replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
      '"': "&quot;", "'": "&#39;"
    }[c]));

  const safeURL = value => {
    try {
      const url = new URL(value);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  };

  // LOAD PUBLISHED PROJECTS
  async function loadProjects() {
    const { data, error } = await db
      .from("projects")
      .select("*")
      .eq("published", true)
      .order("sort_order", { ascending: true });

    const container = document.querySelector(".projects");
    if (error) {
      container.innerHTML = '<p class="note">Unable to load projects right now.</p>';
      console.error(error);
      return;
    }

    if (!data.length) {
      container.innerHTML = '<p class="note">New projects will appear here soon.</p>';
      return;
    }

    container.innerHTML = data.map((p, i) => `
      <article class="project" data-project="${i}">
        <div class="project-image">
          ${safeURL(p.image_url)
            ? `<img src="${escapeHTML(safeURL(p.image_url))}" alt="${escapeHTML(p.title)}" style="width:100%;height:100%;object-fit:cover">`
            : `<div><span>${escapeHTML(p.title)}</span><small>${escapeHTML(p.category || "PROJECT")}</small></div>`}
        </div>
        <div class="project-info">
          <h3>${escapeHTML(p.title)}</h3>
          <p>${escapeHTML(p.summary || "")}</p>
          <span class="view">VIEW PROJECT ↗</span>
        </div>
      </article>
    `).join("");

     container.querySelectorAll(".project").forEach((card, i) => {
  card.addEventListener("click", () => openLiveProject(data[i]));
});

const shimmerTimers = new WeakMap();

function playProjectShimmer(card) {
  card.querySelector(".project-shimmer")?.remove();

  // Force the browser to register the removal before restarting.
  void card.offsetWidth;

  const shine = document.createElement("span");
    
  const shine = document.createElement("span");
  shine.className = "project-shimmer";
  card.appendChild(shine);

  shine.addEventListener("animationend", () => {
    shine.remove();
  });
}

const shimmerObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    const card = entry.target;

    if (entry.isIntersecting) {
      if (!shimmerTimers.has(card)) {
        playProjectShimmer(card);

        const timer = setInterval(() => {
          playProjectShimmer(card);
        }, 4000);

        shimmerTimers.set(card, timer);
      }
    } else {
      clearInterval(shimmerTimers.get(card));
      shimmerTimers.delete(card);
    }
  });
}, {
  threshold: 0.2
});

container.querySelectorAll(".project").forEach(card => {
  shimmerObserver.observe(card);
});
  
  }

  // PROJECT DETAILS
  function openLiveProject(p) {
    document.getElementById("modalTitle").textContent = p.title || "";
    document.getElementById("modalDescription").textContent = p.description || p.summary || "";

    const features = Array.isArray(p.features) ? p.features : [];
    document.getElementById("modalFeatures").innerHTML =
      features.map(f => `<li>${escapeHTML(f)}</li>`).join("");

    const link = document.getElementById("modalLink");
    const url = safeURL(p.website_url);
    link.style.display = url ? "inline-block" : "none";
    link.href = url || "#";

    document.getElementById("projectModal").classList.add("open");
  }

  // LOAD APPROVED REVIEWS
  async function loadReviews() {
    const { data, error } = await db
      .from("reviews")
      .select("customer_name,rating,feedback,created_at")
      .eq("approved", true)
      .order("created_at", { ascending: false });

    const list = document.getElementById("reviewList");

    if (error) {
      list.innerHTML = '<p class="note">Unable to load reviews right now.</p>';
      console.error(error);
      return;
    }

    list.innerHTML = data.length
      ? data.map(r => `
          <div class="review-item">
            <strong>${escapeHTML(r.customer_name)}</strong>
            <div class="stars">${"★".repeat(r.rating)}</div>
            <p>${escapeHTML(r.feedback)}</p>
          </div>
        `).join("")
      : '<p class="note">No approved reviews yet.</p>';
  }

  // SUBMIT REVIEWS FOR APPROVAL
  window.submitReview = async function (e) {
    e.preventDefault();

    const name = document.getElementById("reviewName").value.trim();
    const feedback = document.getElementById("reviewText").value.trim();
    const rating = document.querySelectorAll("#rating button.active").length;

    if (!rating) {
      alert("Please select a star rating.");
      return;
    }

    const button = document.querySelector(".review-form button.submit");
    button.disabled = true;
    button.textContent = "SUBMITTING...";

    const { error } = await db.from("reviews").insert([{
      customer_name: name,
      rating,
      feedback,
      approved: false
    }]);

    button.disabled = false;
    button.textContent = "SUBMIT REVIEW";

    if (error) {
      console.error(error);
      alert("Sorry, your review could not be submitted. Please try again.");
      return;
    }

    e.target.reset();
    document.querySelectorAll("#rating button").forEach(b => b.classList.remove("active"));

    alert("Thank you! Your review has been submitted and is waiting for approval.");
  };

  // LOAD WEBSITE SETTINGS
  async function loadSettings() {
    const { data, error } = await db
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error || !data) {
      console.error(error);
      return;
    }

    if (data.biography) {
      const bio = document.querySelector("#about .about-copy > p");
      if (bio) bio.textContent = data.biography;
    }

    const links = document.querySelectorAll("#contact .contact-links a");
    const values = [
      data.email ? "mailto:" + data.email : "",
      safeURL(data.instagram_url),
      safeURL(data.facebook_url),
      safeURL(data.telegram_url)
    ];

    links.forEach((link, i) => {
      if (values[i]) link.href = values[i];
    });

    const quote = document.querySelector('#contact a[href^="mailto:"]');
    if (quote && data.email) {
      quote.href = "mailto:" + data.email + "?subject=Website%20Project%20Inquiry";
    }
  }

  // REMOVE DEMO-ONLY MESSAGES
  const reviewNote = document.querySelector(".review-form .note");
  if (reviewNote) {
    reviewNote.textContent = "Reviews are submitted privately and displayed after approval.";
  }

  const portfolioNote = document.querySelector("#portfolio .note");
  if (portfolioNote) portfolioNote.remove();

  await Promise.all([
    loadProjects(),
    loadReviews(),
    loadSettings()
  ]);
})();
    

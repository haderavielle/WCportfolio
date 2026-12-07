

(async function () {
  const db = supabaseClient;

  async function calculateRatings() {
    const { data, error } = await db
      .from("reviews")
      .select("rating")
      .eq("approved", true);

    if (error) {
      console.error("Rating calculation error:", error);
      return;
    }

    const reviews = data || [];
    const total = reviews.length;

    const average = total
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / total
      : 0;

    const percentage = (average / 5) * 100;

    const counts = [5, 4, 3, 2, 1].map(star =>
      reviews.filter(r => r.rating === star).length
    );

    const breakdown = [5, 4, 3, 2, 1].map((star, i) => {
      const count = counts[i];
      const percent = total ? (count / total) * 100 : 0;

      return `
        <div style="display:flex;align-items:center;gap:10px;margin:9px 0">
          <span style="width:30px;font-size:12px">${star} ★</span>
          <div style="flex:1;height:8px;background:#302a20;border-radius:20px;overflow:hidden">
            <div style="width:${percent}%;height:100%;background:#d6b46a"></div>
          </div>
          <span style="width:42px;text-align:right;font-size:12px;color:#aaa49a">
            ${percent.toFixed(0)}%
          </span>
        </div>
      `;
    }).join("");

    const card = document.querySelector(".review-card");
    if (!card) return;

    let summary = document.getElementById("ratingSummary");

    if (!summary) {
      summary = document.createElement("div");
      summary.id = "ratingSummary";
      summary.style.cssText =
        "border:1px solid #302a20;background:#111;padding:22px;margin:18px 0 25px";

      const heading = card.querySelector("h3");
      heading.insertAdjacentElement("afterend", summary);
    }

    summary.innerHTML = `
      <div style="display:flex;align-items:center;gap:18px;margin-bottom:20px">
        <div>
          <div style="font:42px 'Playfair Display',serif;color:#d6b46a">
            ${average.toFixed(1)}
          </div>
          <div style="color:#d6b46a;letter-spacing:3px">★★★★★</div>
          <div style="font-size:11px;color:#aaa49a">
            ${total} approved ${total === 1 ? "review" : "reviews"}
          </div>
        </div>
        <div style="margin-left:auto;text-align:right">
          <div style="font:28px 'Playfair Display',serif;color:#d6b46a">
            ${percentage.toFixed(0)}%
          </div>
          <div style="font-size:11px;color:#aaa49a">Rating score</div>
        </div>
      </div>
      <div style="border-top:1px solid #302a20;padding-top:12px">
        <strong style="font-size:12px">Rating breakdown</strong>
        ${breakdown}
      </div>
    `;
  }

  calculateRatings();
})();

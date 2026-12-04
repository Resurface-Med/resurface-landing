import gsap from "gsap";

/**
 * How it works, in three acts: the year and module are picked, the ready-made
 * decks for it fill in, then the real practice session appears and one
 * answer lands.
 *
 * One timeline with a label per act. Each act lights its own caption, so the
 * steps underneath and the animation cannot fall out of step with each other.
 *
 * Motion is deliberately springy — back.out and a squash on landing — because
 * the section is an explainer, not a dashboard. Easing does the work that a
 * cartoon would otherwise need a character for.
 */
export function buildHowTimeline() {
  const root = document.querySelector("[data-how-demo]");
  if (!root) return null;

  const q = (s) => root.querySelector(s);
  const qa = (s) => Array.from(root.querySelectorAll(s));

  const app = q("[data-app]");
  const crumb = q("[data-crumb]");
  const years = q('[data-list="years"]');
  const modules = q('[data-list="modules"]');
  const yearRows = qa('[data-list="years"] [data-row]');
  const moduleRows = qa('[data-list="modules"] [data-row]');
  const pickYear = q('[data-list="years"] [data-pick]');
  const pickModule = q('[data-list="modules"] [data-pick]');
  const pickScreen = q('[data-screen="pick"]');
  const deckScreen = q('[data-screen="decks"]');
  const ansScreen = q('[data-screen="answer"]');
  const decks = qa("[data-deck]");
  const countEl = q("[data-count]");
  const opts = qa("[data-opt]");
  const fill = q("[data-fill]");
  const steps = qa("[data-step]");

  if (!app || !pickScreen) return null;

  const total = Number(root.dataset.total) || 0;
  const correct = opts.find((o) => o.dataset.correct);
  const counter = { n: 0 };

  const clearState = () => {
    opts.forEach((el) => {
      el.classList.remove("is-pending", "is-correct", "is-faded");
    });
    [pickYear, pickModule].forEach((el) => el?.classList.remove("is-pending"));
  };

  /** Light the step the animation is on, and only that one. */
  const step = (i) => () => steps.forEach((el, j) => el.classList.toggle("is-on", j === i));

  // Reduced motion gets the end state and the last step lit — the section still
  // explains itself, it simply does not move.
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    gsap.set([app, ansScreen], { autoAlpha: 1 });
    app.classList.add("is-session");
    clearState();
    opts.forEach((el) => {
      el.classList.add(el.dataset.correct ? "is-correct" : "is-faded");
    });
    gsap.set(fill, { width: "15%" });
    step(2)();
    return null;
  }

  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.12, defaults: { ease: "power2.out" } });

  tl.set(app, { autoAlpha: 0, scale: 0.96, y: 10 })
    .set([pickScreen, deckScreen, ansScreen], { autoAlpha: 0 })
    .set(years, { xPercent: 0, autoAlpha: 1 })
    .set(modules, { xPercent: 100, autoAlpha: 0 })
    .set([...yearRows, ...moduleRows], { autoAlpha: 0, y: 8, scale: 1 })
    .set(decks, { autoAlpha: 0, scale: 0.9, y: 8 })
    .set(opts, { autoAlpha: 0, y: 6 })
    .set(fill, { width: "0%" })
    .set(counter, { n: 0 })
    .call(() => {
      app.classList.remove("is-session");
      clearState();
      crumb.textContent = "Your course";
      countEl.textContent = "0";
    });

  // ── ACT 1 — pick the year, then the module ──────────────────────────
  tl.addLabel("pick")
    .call(step(0), null, "pick")
    .to(app, { autoAlpha: 1, scale: 1, y: 0, duration: 0.5 }, "pick")
    .to(pickScreen, { autoAlpha: 1, duration: 0.3 }, "pick+=0.2")
    .to(yearRows, { autoAlpha: 1, y: 0, duration: 0.35, stagger: 0.07 }, "pick+=0.3")
    .call(() => pickYear?.classList.add("is-pending"), null, "pick+=1.05")
    .to(pickYear, { scale: 0.97, duration: 0.1 }, "pick+=1.05")
    .to(pickYear, { scale: 1, duration: 0.3, ease: "back.out(3)" }, "pick+=1.15")
    // The list slides across to the modules for that year.
    .call(() => { crumb.textContent = "Year 2"; }, null, "pick+=1.5")
    .to(years, { xPercent: -100, autoAlpha: 0, duration: 0.4, ease: "power2.inOut" }, "pick+=1.5")
    .to(modules, { xPercent: 0, autoAlpha: 1, duration: 0.4, ease: "power2.inOut" }, "pick+=1.5")
    .to(moduleRows, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.05 }, "pick+=1.6")
    .call(() => pickModule?.classList.add("is-pending"), null, "pick+=2.35")
    .to(pickModule, { scale: 0.97, duration: 0.1 }, "pick+=2.35")
    .to(pickModule, { scale: 1, duration: 0.3, ease: "back.out(3)" }, "pick+=2.45");

  // ── ACT 2 — the ready-made decks for it ─────────────────────────────
  tl.addLabel("decks", "pick+=2.85")
    .call(step(1), null, "decks")
    .to(pickScreen, { autoAlpha: 0, duration: 0.25 }, "decks")
    .to(deckScreen, { autoAlpha: 1, duration: 0.3 }, "decks+=0.15")
    .to(
      decks,
      { autoAlpha: 1, scale: 1, y: 0, duration: 0.45, stagger: 0.09, ease: "back.out(2)" },
      "decks+=0.25",
    )
    .to(
      counter,
      {
        n: total,
        duration: 0.9,
        ease: "power1.out",
        onUpdate: () => { countEl.textContent = String(Math.round(counter.n)); },
      },
      "decks+=0.3",
    );

  // ── ACT 3 — practice session: select, then confirm ──────────────────
  tl.addLabel("answer", "decks+=1.9")
    .call(step(2), null, "answer")
    .call(() => {
      app.classList.add("is-session");
      opts.forEach((el) => el.classList.remove("is-pending", "is-correct", "is-faded"));
    }, null, "answer")
    .to(deckScreen, { autoAlpha: 0, duration: 0.25 }, "answer")
    .to(ansScreen, { autoAlpha: 1, duration: 0.3 }, "answer+=0.2")
    .to(opts, { autoAlpha: 1, y: 0, duration: 0.28, stagger: 0.05 }, "answer+=0.28")
    .to(fill, { width: "15%", duration: 0.45, ease: "power2.out" }, "answer+=0.35")
    // Pending selection (blue), then correct — same states as QuestionCard.
    .call(() => {
      correct?.classList.add("is-pending");
    }, null, "answer+=1.2")
    .call(() => {
      opts.forEach((el) => {
        el.classList.remove("is-pending");
        el.classList.add(el.dataset.correct ? "is-correct" : "is-faded");
      });
    }, null, "answer+=1.75")
    .to(correct, { scale: 1.03, duration: 0.14 }, "answer+=1.75")
    .to(correct, { scale: 1, duration: 0.3, ease: "elastic.out(1, 0.5)" }, "answer+=1.89");

  // Hold on the confirmed answer, then straight back into the loop.
  tl.addLabel("out", "answer+=2.6")
    .to(app, { autoAlpha: 0, scale: 0.97, duration: 0.28 }, "out")
    .call(() => {
      app.classList.remove("is-session");
      clearState();
      steps.forEach((el) => el.classList.remove("is-on"));
    }, null, "out");

  return tl;
}

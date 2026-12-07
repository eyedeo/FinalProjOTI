(function () {
  const CURSOR = '<span class="clippy-bubble__cursor">|</span>';
  function type(el) {
    clearInterval(el._t);
    const full = el.dataset.text || "";
    const speed = Number(el.dataset.speed) || 30;
    el.classList.remove("is-done");
    el.innerHTML = '<span class="clippy-bubble__text"></span>' + CURSOR;
    const out = el.querySelector(".clippy-bubble__text");
    let i = 0;
    el._t = setInterval(function () {
      out.textContent = full.slice(0, ++i);
      if (i >= full.length) { clearInterval(el._t); el.classList.add("is-done"); }
    }, speed);
  }
  window.ClippyBubble = { type: type, init: function (root) {
    (root || document).querySelectorAll(".clippy-bubble").forEach(type);
  }};
  document.addEventListener("DOMContentLoaded", function () { ClippyBubble.init(); });
})();

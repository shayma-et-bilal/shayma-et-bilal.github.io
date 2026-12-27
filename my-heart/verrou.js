/* L'écran de code, le même que sur /ma-paix/. Le code et les textes se règlent dans contenu.js.
   Il cache la page, il ne la protège pas vraiment : le code se lit dans les fichiers du site. */
(function () {
  "use strict";
  var C = window.COEUR || {}, code = String(C.code || "").replace(/\D/g, ""), boite = document.getElementById("verrou");
  // ferme : on attend encore le code ; part : ce qui est tapé (0 à 1), les mots du cœur s'allument avec ; touche : l'heure du dernier appui
  var V = window.VERROU = { ferme: code !== "", part: 0, touche: -1e4 };
  if (!V.ferme) { document.body.classList.remove("verrou"); boite.remove(); return; }

  function creer(nom, classe, parent) { var e = document.createElement(nom); if (classe) e.className = classe; parent.appendChild(e); return e; }
  var phrase = creer("p", "code-phrase", boite), indice = creer("p", "code-indice", boite), points = creer("div", "code-points", boite), clavier = creer("div", "code-clavier", boite), voix = creer("p", "code-voix", boite);
  phrase.textContent = C.codePhrase || ""; indice.textContent = C.indice || "";
  indice.setAttribute("role", "status"); voix.setAttribute("role", "status"); points.setAttribute("aria-hidden", "true");
  for (var i = 0; i < code.length; i++) creer("i", "", points);
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "effacer"].forEach(function (k) {
    if (!k) return creer("span", "", clavier);
    var b = creer("button", k === "effacer" ? "effacer" : "", clavier); b.type = "button"; b.dataset.k = k;
    if (k !== "effacer") return creer("b", "", b).textContent = k;
    b.setAttribute("aria-label", "Effacer");
    b.innerHTML = '<svg viewBox="0 0 28 28" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 6h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H10l-7-8z"/><path d="M13.500 10.500l7 7M20.500 10.500l-7 7"/></svg>';
  });

  // Sur téléphone, la barre du navigateur fausse l'unité vh : on mesure la hauteur visible
  function mesurer() { boite.style.setProperty("--h", innerHeight / 100 + "px"); }
  mesurer(); addEventListener("resize", mesurer);

  var saisie = "", bloque = false, appuyee = null, doigt = false;
  function vibrer(v) { if (navigator.vibrate) navigator.vibrate(v); }
  function afficher() {
    for (var i = 0; i < code.length; i++) points.children[i].classList.toggle("plein", i < saisie.length);
    V.part = saisie.length / code.length;
  }
  function appuyer(k) {
    var b = clavier.querySelector('[data-k="' + k + '"]'); if (!b || bloque) return;
    V.touche = performance.now(); b.classList.add("appui"); setTimeout(function () { b.classList.remove("appui"); }, 130); vibrer(12);
    saisie = k === "effacer" ? saisie.slice(0, -1) : saisie + k;
    if (indice.textContent !== (C.indice || "")) indice.textContent = C.indice || "";
    boite.classList.remove("rate"); afficher(); voix.textContent = saisie.length + " sur " + code.length;
    if (saisie.length === code.length) { bloque = true; if (saisie === code) ouvrir(); else refuser(); }
  }
  function refuser() {
    boite.classList.add("faux", "rate"); indice.textContent = C.codeFaux || ""; voix.textContent = ""; V.part = 0; vibrer([40, 60, 40]);
    setTimeout(function () { boite.classList.remove("faux"); saisie = ""; afficher(); bloque = false; }, 620);
  }
  function ouvrir() {
    V.ferme = false; boite.classList.add("ouvre"); indice.textContent = voix.textContent = ""; vibrer([20, 40, 40]);
    (function attendre() {                                            // la page finit de se préparer, le doigt se lève (sinon il toucherait le cœur) : les points restent allumés
      if (!document.body.classList.contains("pret") || (doigt && performance.now() - V.touche < 4000)) return setTimeout(attendre, 80);
      setTimeout(function () { boite.classList.add("part"); }, 300);
      setTimeout(function () { document.body.classList.remove("verrou"); boite.remove(); document.dispatchEvent(new Event("ouvert")); }, 750);
    })();
  }
  // L'appui compte dès que le doigt touche. Le clic ne sert qu'au clavier et aux lecteurs d'écran.
  clavier.addEventListener("pointerdown", function (e) { var b = e.target.closest("button"); if (!b || e.button) return; appuyee = b; doigt = true; appuyer(b.dataset.k); });
  ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { doigt = false; }); });
  clavier.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (e.detail && appuyee === b) { appuyee = null; return; } appuyer(b.dataset.k); });
  document.addEventListener("keydown", function (e) {
    if (!V.ferme || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = /^[0-9]$/.test(e.key) ? e.key : e.key === "Backspace" ? "effacer" : ""; if (k) { e.preventDefault(); appuyer(k); }
  });
})();

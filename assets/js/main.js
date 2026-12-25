/*
 * Sheedoz – accueil et pages « Cas d'usage ».
 * Animations option A : transform et opacity seulement, chacune jouée une seule fois
 * quand sa section entre à l'écran. Aucun suivi, aucun cookie.
 */
/* Menu : panneau « Cas d'usage » sur ordinateur, plein écran sur iPhone. */
(function () {
  'use strict';

  if (!document.querySelector('.menu')) return;
  var racine = document.documentElement;
  var entete = document.querySelector('.entete');
  var declencheur = document.querySelector('.menu-declencheur');
  var mega = document.getElementById('mega');
  var icone = document.querySelector('.menu-icone');
  var horsMenu = document.querySelectorAll('main, .pied, .lien-evitement');
  var petit = window.matchMedia('(max-width:859px)');

  function ouvrirMega(ouvert) {
    declencheur.setAttribute('aria-expanded', ouvert);
    mega.classList.toggle('est-ouvert', ouvert);
  }
  function ouvrirMenu(ouvert) {
    racine.classList.toggle('menu-ouvert', ouvert);
    icone.setAttribute('aria-expanded', ouvert);
    icone.setAttribute('aria-label', ouvert ? 'Fermer le menu' : 'Ouvrir le menu');
    horsMenu.forEach(function (el) { el.inert = ouvert; }); // le clavier et le lecteur d'écran restent dans le menu
  }

  declencheur.addEventListener('click', function () { ouvrirMega(declencheur.getAttribute('aria-expanded') !== 'true'); });
  icone.addEventListener('click', function () { ouvrirMenu(icone.getAttribute('aria-expanded') !== 'true'); });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (racine.classList.contains('menu-ouvert')) { ouvrirMenu(false); icone.focus(); }
    else if (mega.classList.contains('est-ouvert')) { ouvrirMega(false); declencheur.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (!mega.contains(e.target) && !declencheur.contains(e.target)) ouvrirMega(false);
  });
  // Tabulation hors du panneau : il se referme.
  mega.parentNode.addEventListener('focusout', function (e) {
    if (e.relatedTarget && !mega.parentNode.contains(e.relatedTarget)) ouvrirMega(false);
  });
  entete.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { ouvrirMega(false); ouvrirMenu(false); });
  });
  if (petit.addEventListener) petit.addEventListener('change', function () { ouvrirMega(false); ouvrirMenu(false); });
})();

(function () {
  'use strict';

  if (!('IntersectionObserver' in window)) {
    // Navigateur très ancien : tout est affiché directement dans son état final.
    document.documentElement.classList.remove('js');
    document.querySelectorAll('.tache--cible').forEach(function (t) { t.classList.add('est-cochee'); });
    document.querySelectorAll('.barre__remplissage').forEach(function (b) { b.style.transform = 'scaleX(1)'; });
    document.querySelectorAll('.progression__pourcent').forEach(function (p) { p.textContent = '100 %'; });
    document.querySelectorAll('.etape--prochain').forEach(function (e) { e.classList.add('est-prochain'); });
    return;
  }

  /* Promesse 1 : l'objectif, puis les étapes une par une, puis le prochain pas (≈ 2,7 s). */
  function jouerEtapes(scene) {
    var lignes = scene.querySelectorAll('.monte');
    lignes.forEach(function (ligne, i) {
      setTimeout(function () { ligne.classList.add('est-visible'); }, i === 0 ? 0 : 350 + i * 350);
    });
    setTimeout(function () { scene.querySelector('.etape--prochain').classList.add('est-prochain'); }, 2300);
  }

  /* Promesse 2 : la case se coche et la petite gerbe part du cercle.
     Mêmes réglages que l'app (src/features/celebration/particles.ts, niveau « tache ») :
     14 confettis, 0,95 s, gravité 700, fondu à partir de 65 %, environ 1 sur 10 en brun, pas de crème. */
  var COULEURS = ['#D6724A', '#B85C3A', '#D9A441', '#A8B9A3'];
  var BRUN = '#4B2E2A';

  function couleur(r) {
    if (r < 0.1) return BRUN;
    return COULEURS[Math.min(3, Math.floor(((r - 0.1) / 0.9) * 4))];
  }

  function gerbe(scene, caseEl) {
    if (!scene.animate) return;
    var s = scene.getBoundingClientRect();
    var c = caseEl.getBoundingClientRect();
    var x0 = c.left - s.left + c.width / 2;
    var y0 = c.top - s.top + c.height / 2;
    var duree = 0.95, gravite = 700, pas = 12;

    for (var i = 0; i < 14; i++) {
      var taille = 5 + 3 * Math.random();
      var rond = Math.random() < 0.35;
      var p = document.createElement('span');
      p.className = 'confetti';
      p.setAttribute('aria-hidden', 'true');
      p.style.width = taille + 'px';
      p.style.height = (rond ? taille : taille * 1.6) + 'px';
      p.style.borderRadius = rond ? '50%' : '1px';
      p.style.background = couleur(Math.random());
      p.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)';
      scene.appendChild(p);

      var angle = (-90 + (Math.random() * 130 - 65)) * Math.PI / 180;
      var vitesse = 220 + 160 * Math.random();
      var vx = Math.cos(angle) * vitesse, vy = Math.sin(angle) * vitesse;
      var rotation = Math.random() * 1080 - 540;
      var images = [];
      for (var k = 0; k <= pas; k++) {
        var t = duree * k / pas;
        var debutFondu = duree * 0.65;
        images.push({
          transform: 'translate(' + (x0 + vx * t) + 'px,' + (y0 + vy * t + 0.5 * gravite * t * t) + 'px) rotate(' + rotation * t + 'deg)',
          opacity: t < debutFondu ? 1 : Math.max(0, 1 - (t - debutFondu) / (duree - debutFondu))
        });
      }
      p.animate(images, { duration: duree * 1000, easing: 'linear', fill: 'forwards' })
        .onfinish = (function (el) { return function () { el.remove(); }; })(p);
    }
  }

  function jouerCoche(scene) {
    setTimeout(function () {
      var tache = scene.querySelector('.tache--cible');
      tache.classList.add('est-cochee');
      gerbe(scene, tache.querySelector('.tache__case'));
    }, 600);
  }

  /* Page « Atteindre ses objectifs » : pluie de confettis légère, une seule fois, quand la barre atteint 100 %.
     Rien si « Réduire les animations » est activé. */
  function pluie(scene) {
    if (!scene.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var teintes = ['#D6724A', '#D9A441', '#A8B9A3'];
    var largeur = scene.clientWidth, hauteur = scene.clientHeight;
    for (var i = 0; i < 36; i++) {
      var taille = 6 + 4 * Math.random();
      var p = document.createElement('span');
      p.className = 'confetti';
      p.setAttribute('aria-hidden', 'true');
      p.style.width = taille + 'px';
      p.style.height = (i % 3 ? taille * 1.6 : taille) + 'px';
      p.style.borderRadius = i % 3 ? '1px' : '50%';
      p.style.background = teintes[i % teintes.length];
      p.style.opacity = 0;
      scene.appendChild(p);

      var x = Math.random() * largeur, derive = Math.random() * 80 - 40, tour = Math.random() * 1080 - 540;
      p.animate([
        { transform: 'translate(' + x + 'px,-20px) rotate(0deg)', opacity: 1 },
        { opacity: 1, offset: 0.75 },
        { transform: 'translate(' + (x + derive) + 'px,' + (hauteur + 20) + 'px) rotate(' + tour + 'deg)', opacity: 0 }
      ], { duration: 1800 + 900 * Math.random(), delay: 600 * Math.random(), easing: 'cubic-bezier(.3,.2,.7,.9)' })
        .onfinish = (function (el) { return function () { el.remove(); }; })(p);
    }
  }

  /* Promesse 3 : de 40 % à 60, 80 puis 100 %, puis la renarde en fondu (≈ 2,9 s). */
  function jouerProgression(scene) {
    var barre = scene.querySelector('.barre__remplissage');
    var pourcent = scene.querySelector('.progression__pourcent');
    [60, 80, 100].forEach(function (v, i) {
      setTimeout(function () {
        barre.style.transform = 'scaleX(' + v / 100 + ')';
        pourcent.textContent = v + ' %';
      }, 800 + i * 550);
    });
    if (scene.hasAttribute('data-confettis')) setTimeout(function () { pluie(scene); }, 1900);
    setTimeout(function () {
      var fin = scene.querySelector('.progression__fin');
      if (fin.animate) {
        fin.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease', fill: 'forwards' });
      } else {
        fin.style.opacity = 1;
      }
    }, 2350);
  }

  var SCENES = { etapes: jouerEtapes, coche: jouerCoche, progression: jouerProgression };

  var observateur = new IntersectionObserver(function (entrees) {
    entrees.forEach(function (entree) {
      if (!entree.isIntersecting) return;
      var el = entree.target;
      observateur.unobserve(el);
      el.classList.add('est-visible');
      var jouer = SCENES[el.getAttribute('data-scene')];
      if (jouer) setTimeout(function () { jouer(el); }, 250);
    });
  }, { threshold: 0.35 });

  document.querySelectorAll('.apparition').forEach(function (el) { observateur.observe(el); });

  /* Mobile : le bouton fixe du bas n'apparaît qu'une fois le bouton du haut de page sorti de l'écran,
     pour ne pas lui faire concurrence. Sur ordinateur, le CSS le masque : l'en-tête a déjà le sien. */
  var boutonHero = document.querySelector('.bouton--hero');
  if (boutonHero) {
    var enAttente = false;
    var majBoutonFixe = function () {
      enAttente = false;
      document.documentElement.classList.toggle('cta-depasse', boutonHero.getBoundingClientRect().bottom <= 0);
    };
    // Écoute passive du défilement, une seule mesure par image affichée.
    window.addEventListener('scroll', function () {
      if (!enAttente) { enAttente = true; requestAnimationFrame(majBoutonFixe); }
    }, { passive: true });
    majBoutonFixe();
  }
})();

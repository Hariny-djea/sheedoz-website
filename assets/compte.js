// Pages ouvertes depuis les e-mails de compte. Le jeton arrive après le « # » :
// il n'est donc jamais envoyé à l'hébergeur du site. Il n'est utilisé qu'au
// toucher du bouton, pour qu'un antivirus de messagerie ne le consomme pas.
(function () {
  var URL_AUTH = "https://khbnsidleqhuobcnmxte.supabase.co/auth/v1";
  var CLE_PUBLIQUE = "sb_publishable_LClP01nN6DirzgU1DrtnvA_vEctjCPX"; // clé publique, déjà présente dans l'app

  var jeton = new URLSearchParams(window.location.hash.slice(1)).get("token_hash") || "";
  var surIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  async function appel(methode, chemin, corps, session) {
    var entetes = { apikey: CLE_PUBLIQUE, "content-type": "application/json" };
    if (session) entetes.authorization = "Bearer " + session;
    var reponse = await fetch(URL_AUTH + chemin, {
      method: methode, headers: entetes, body: corps ? JSON.stringify(corps) : undefined
    });
    var donnees = await reponse.json().catch(function () { return {}; });
    if (!reponse.ok) {
      var erreur = new Error(donnees.msg || "Erreur " + reponse.status);
      erreur.code = donnees.error_code || "";
      erreur.status = reponse.status;
      throw erreur;
    }
    return donnees;
  }

  window.Compte = {
    jeton: jeton,
    valider: async function (type) {
      return (await appel("POST", "/verify", { type: type, token_hash: jeton })).access_token;
    },
    changerMotDePasse: function (motDePasse, session) {
      return appel("PUT", "/user", { password: motDePasse }, session);
    },
    // La page ne garde aucune session ouverte.
    fermer: function (session) {
      return session ? appel("POST", "/logout?scope=local", null, session).catch(function () {}) : null;
    },
    lienInutilisable: function (erreur) {
      return erreur.code === "otp_expired" || erreur.status === 403;
    },
    message: function (erreur) {
      return erreur.status === 429
        ? "Trop d’essais d’affilée. Patiente quelques minutes, puis réessaie."
        : "La connexion n’a pas abouti. Vérifie ton réseau, puis réessaie.";
    },
    afficher: function (id) {
      document.querySelectorAll("main > section").forEach(function (s) { s.hidden = s.id !== id; });
      document.querySelectorAll(".ios").forEach(function (e) { e.hidden = !surIOS; });
      document.querySelectorAll(".pas-ios").forEach(function (e) { e.hidden = surIOS; });
      var titre = document.querySelector("#" + id + " h1");
      if (titre) { titre.tabIndex = -1; titre.focus(); }
    }
  };
})();

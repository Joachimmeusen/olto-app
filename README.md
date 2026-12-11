# Olto — maquette cliquable (PWA)

Maquette UI/UX à tester sur téléphone : écrans de la marque validés, navigation réelle, **fausses données**.
Pas de compte, pas de serveur, pas de clé, aucun appel réseau : tout est statique.

- Régénérer : `python3 design-ecrans/build_app.py` (assemble les écrans « Après » de `build_rebranding.py`)
- Tester en local : `python3 -m http.server 8140 --directory olto-app`
- Installer : ouvrir l'URL HTTPS sur le téléphone → Partager → « Sur l'écran d'accueil » (iPhone) / menu ⋮ → « Installer l'application » (Android)
- Hors ligne : service worker (réseau d'abord, cache en secours)
- Parcours câblés : ouverture, Home (boissons), Recipes (recherche, filtres, catégorie, Saved, recette + 3 onglets, ajouter au Planner / Smart list, adapter avec l'IA, noter), mode cuisine, Planner (génération), Smart list (cocher), Me (profil, préférences, abonnement, annulation, suppression).
- Ce qui n'est pas câblé affiche « Pas encore dans la maquette ».

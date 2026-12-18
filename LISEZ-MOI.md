# Allédjes 2.0 — Guide d'installation (≈ 30 minutes)

Tout est ici :

| Dossier / fichier | Rôle |
|---|---|
| `site/` | Le site (HTML, CSS, JS) + PWA (manifeste, service worker, icônes) |
| `backend/installer-backend.html` | Page qui crée les tables et les règles de sécurité dans Nhost, en un clic |
| `backend/schema.sql` | Le même schéma en SQL (au cas où, ou pour lecture) |
| `backend/worker/` | Le « Worker » Cloudflare : envoi/lecture des photos, vidéos, sons (R2) + Studio IA |

Comme GitHub fait des siennes, on n'en a pas besoin : le site se téléverse **directement** dans Cloudflare Pages.

---

## Étape 1 — Nhost (base de données + connexion)

1. Crée un projet sur **nhost.io** (nom : Allédjes). Note le **sous-domaine** et la **région** (visibles dans l'adresse du projet).
2. Ouvre `backend/installer-backend.html` dans ton navigateur. Entre sous-domaine, région et **clé admin** (Nhost → Settings → Environment Variables → `NHOST_ADMIN_SECRET`), puis **Installer**. Tu dois voir « TERMINÉ ✔ ».
3. **Connexion Google** : Nhost → Authentication → Sign-in methods → Google. Il demande un *Client ID* et un *Client secret* :
   - va sur console.cloud.google.com → APIs & Services → Credentials → *Create OAuth client ID* (type « Web application ») ;
   - dans « Authorized redirect URIs », mets : `https://TON-SOUS-DOMAINE.auth.TA-REGION.nhost.run/v1/signin/provider/google/callback`
   - copie le Client ID et le secret dans Nhost.
4. Nhost → Authentication → URL Configuration : mets l'adresse de ton site (étape 3) dans **Client URL** et dans **Allowed Redirect URLs**.

## Étape 2 — Cloudflare R2 + Worker (photos, vidéos, sons, IA)

Il faut Node.js sur un ordinateur (nodejs.org), puis dans un terminal :

```
cd backend/worker
npx wrangler login
npx wrangler r2 bucket create alledjes-media
npx wrangler secret put NHOST_JWT_SECRET
npx wrangler deploy
```

- `NHOST_JWT_SECRET` = la **clé** du secret JWT de ton projet Nhost (la valeur « key » du `HASURA_GRAPHQL_JWT_SECRET`, qui ressemble à `{"type":"HS256","key":"xxxxxxxx…"}` : copie seulement ce qu'il y a après `"key":`, sans guillemets).
- `wrangler deploy` affiche l'adresse du Worker (ex. `https://alledjes-api.toncompte.workers.dev`). Garde-la.
- Dans `wrangler.toml`, remplace `ALLOWED_ORIGINS` par l'adresse exacte de ton site (étape 3), puis relance `npx wrangler deploy`.

## Étape 3 — Le site sur Cloudflare Pages

1. Ouvre `site/js/config.js` et remplace : `subdomain` (Nhost), `region` (Nhost), `workerUrl` (adresse du Worker). Ce sont des valeurs publiques : aucun secret ici.
2. Cloudflare → Workers & Pages → Create → **Pages** → **Upload assets** → glisse le **contenu** du dossier `site/` → Deploy. Tu obtiens `https://xxx.pages.dev`.
3. Retourne aux étapes 1.4 et 2 pour y mettre cette adresse exacte (sans « / » à la fin).

## Installer l'application (PWA)

Sur téléphone, ouvre le site : bouton **Installer** en haut (Android/Chrome), ou Partager → « Sur l'écran d'accueil » (iPhone/Safari).

---

## Ce qui est nouveau

- **Nouvelle présentation** (thème chaud orange/or) et navigation mobile en bas.
- **Profils façon réseau social** : photo de couverture, grande photo de profil, onglets Publications / À propos / Amis, boutons Ajouter / Message.
- **Messagerie façon Messenger** : liste de discussions avec recherche, pastilles de non-lus, bulles groupées, séparateurs de jours, « Vu ».
- **Photo** : appareil photo intégré (ou galerie) + éditeur : 8 filtres, luminosité, contraste, texte, stickers, dessin.
- **Sons** : enregistrement direct ou envoi de fichiers (mp3, m4a, wav… 25 Mo) avec lecteur dans la publication.
- **Recherche d'amis par nom/pseudo** + message envoyé avec la demande ; le message s'ouvre en conversation quand l'ami accepte.
- **6 vraies leçons** (vidéo, photo, affiche, code, scénario, musique) avec exercices et quiz, progression enregistrée.
- **Challenges réels** (participations visibles), **Talents réels** (annuaire filtrable), **Studio IA réel** (Workers AI).
- Signalement, blocage, suppression de publication et **suppression du compte** avec toutes les données.

## À savoir (honnêteté)

- Les liens des médias sont publics mais impossibles à deviner (identifiant aléatoire) ; ils ne sont pas listés ailleurs que dans l'application.
- L'âge 15–25 ans est déclaratif (date de naissance saisie), vérifiée côté base.
- Les signalements sont enregistrés dans la table `reports` : consulte-les dans la console Hasura de Nhost.
- Pour supprimer aussi le compte Google/Nhost lui-même (et pas seulement le profil), passe par le tableau de bord Nhost → Authentication → Users.
- Je n'ai pas pu tester contre ton vrai projet Nhost/Cloudflare (je n'y ai pas accès). J'ai testé : le schéma sur un vrai PostgreSQL, et toute l'application dans un navigateur avec un faux backend. Si une étape de ce guide échoue, envoie-moi le message d'erreur exact.

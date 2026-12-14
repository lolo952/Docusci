# DocuSci — React, Python, FastAPI et Docker

Cette version reprend l’interface React de l’aperçu DocuSci et la connecte à une API Python FastAPI autonome. Elle conserve la même page de connexion, le même espace de travail, la bibliothèque, la conversation unique, les citations, le profil et les indicateurs LLMOps.

## Architecture

- **Interface** : React 19, TypeScript, Vite et Tailwind CSS. Les écrans et composants visuels reprennent l’application DocuSci affichée dans l’aperçu.
- **API** : FastAPI, comptes e-mail/mot de passe, confirmation d’adresse, réinitialisation du mot de passe, extraction PDF/TXT/Markdown, recherche vectorielle et réponses diffusées en continu.
- **Données** : PostgreSQL avec pgvector; l’historique, les passages, les événements IA et les comptes restent dans la base.
- **Fichiers** : volume Docker privé, organisé par compte; l’API vérifie le propriétaire pour chaque opération.
- **Déploiement** : services `frontend`, `api` et `db`. Nginx sert l’interface et transmet les appels `/api` à FastAPI, sans exposer de clé IA au navigateur.

## Démarrage avec Docker Compose

1. Copiez `.env.example` vers `.env`.
2. Remplissez `POSTGRES_PASSWORD` et `JWT_SECRET_KEY`. Générez deux valeurs longues et différentes, par exemple avec `openssl rand -hex 32`. Utilisez une valeur hexadécimale pour le mot de passe PostgreSQL afin qu’elle soit sûre dans l’URL de connexion.
3. Configurez un fournisseur **compatible avec l’API OpenAI** dans `LLM_BASE_URL` et `LLM_API_KEY`, puis choisissez `CHAT_MODEL` et `EMBEDDING_MODEL`. Pour utiliser un fournisseur distinct pour les embeddings (ex. Groq pour le chat et Gemini pour les embeddings), renseignez aussi `EMBEDDING_BASE_URL` et `EMBEDDING_API_KEY` (sinon `LLM_BASE_URL` et `LLM_API_KEY` sont réutilisés). Le modèle d’embeddings doit renvoyer exactement `EMBEDDING_DIMENSIONS` valeurs; la dimension est fixée dans le schéma PostgreSQL à la première création.
4. Lancez `docker compose up --build`.
5. Ouvrez DocuSci sur `http://localhost:8501`; la documentation de l’API est sur `http://localhost:8000/docs`.

Sans identifiants de fournisseur IA, la connexion, les profils et le stockage restent disponibles, mais l’indexation et les réponses IA ne peuvent pas aboutir. Aucun secret ni clé de fournisseur n’est inclus dans cette archive.

En mode local (`MAIL_MODE=console`), l’inscription et la récupération de mot de passe affichent un lien local à usage unique. Pour un déploiement public, configurez le serveur SMTP, `MAIL_MODE=smtp`, `FRONTEND_BASE_URL` et `API_BASE_URL`; ne laissez pas le mode console en production. Les boutons Google et Lovable conservent l’apparence de l’aperçu, mais ces connexions nécessitent leur propre configuration OAuth et ne sont pas actives dans ce paquet autonome.

## Développement local sans Docker

Backend, avec PostgreSQL/pgvector accessible :

```bash
cd backend
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Interface :

```bash
cd frontend
npm ci
npm run dev
```

L’interface de développement écoute aussi sur le port 8501 et transmet `/api` à `http://localhost:8000`.

## Données et limites

Les documents acceptés sont les PDF avec texte sélectionnable, TXT et Markdown, jusqu’à 25 Mo et 600 pages. Les PDF image/scannés ne passent pas par OCR. La taille de texte indexable est limitée à 1,5 million de caractères. Les valeurs sont centralisées dans `.env`.

Conservez `EMBEDDING_DIMENSIONS` identique au modèle choisi pour tous les documents d’une même base. Le modifier après l’indexation nécessite une migration des vecteurs; supprimer le volume PostgreSQL efface toutes les données. Cette version autonome crée son schéma au premier démarrage; pour faire évoluer une base existante, ajoutez les nouvelles colonnes avec votre outil de migration avant le déploiement.

## Commandes utiles

```bash
docker compose up --build
docker compose logs -f api
docker compose down
```

`docker compose down -v` supprime aussi les volumes persistants et donc les documents et l’historique.

Tests du découpage de passages :

```bash
cd backend
PYTHONPATH=. python -m unittest discover -s tests
```

Vérification de l’interface :

```bash
cd frontend
npm ci
npm run build
```

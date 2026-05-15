# Booking Lead Page (React + Vite)

Page de reservation apres scan QR code pour lead.

## Lancer le projet

```bash
npm install
npm run dev
```

## Parametres URL

La page lit:

- `token`: token du QR code
- `coach`: nom du coach

Exemple:

```text
http://localhost:5173/?token=LEADCOACH2026&coach=Nadia
```

## Ce qui est inclus

- Verification du token
- Calendrier mensuel interactif
- Blocage des heures deja prises
- Formulaire ultra-court (prenom + telephone)
- Soumission en mode API reel ou mode mock local

## Variables d environnement

Creer `.env` (ou `.env.production`) si besoin:

```bash
VITE_TOKEN_OPEN_MODE=true
VITE_BOOKING_API_BASE_URL=https://ton-backend.com/api
```

- `VITE_TOKEN_OPEN_MODE=true`: accepte tout token valide en format
- `VITE_BOOKING_API_BASE_URL`: si defini, l app appelle une API reelle

## Contrat API (pour Expo + web)

### Recuperer les creneaux pris

`GET /slots?coach=...&token=...&from=YYYY-MM-DD&to=YYYY-MM-DD`

Reponse:

```json
{
  "takenSlots": ["2026-05-16T09:30", "2026-05-16T14:00"]
}
```

### Envoyer une reservation

`POST /bookings`

Payload principal:

```json
{
  "coach": "Nadia",
  "token": "LEADCOACH2026",
  "firstName": "Lina",
  "phone": "0600000000",
  "duration": "30 min",
  "goal": "Reprendre le sport",
  "consent": true,
  "slotDateTime": "2026-05-16T09:30",
  "slotDate": "2026-05-16",
  "slotTime": "09:30",
  "source": "qr-lead-page-vite",
  "createdAt": "2026-05-15T10:30:00.000Z"
}
```

Notes:

- `firstName`, `lastName` et `phone` sont les seuls champs obligatoires cote formulaire.
- `goal` est facultatif.

Reponse attendue:

```json
{
  "bookingId": "BK-ABC123",
  "status": "saved",
  "mode": "api"
}
```

## Mode mock (sans backend)

Si `VITE_BOOKING_API_BASE_URL` est absent:

- Les creneaux pris sont generes avec donnees bouchons
- Les soumissions sont stockees dans `localStorage`

Ce mode est pratique pour la demo, mais Expo ne pourra pas lire ces donnees depuis un autre appareil.

## Build production

```bash
npm run build
```

Le contenu deployable est genere dans `dist`.

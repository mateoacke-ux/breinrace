# Whoop-connector voor Claude

De namen van knoppen in Cloudflare en Whoop kunnen iets afwijken.

Snelste weg: open `index.html` op de website en klik **Zet op Cloudflare**. Dat vervangt stap 1 en 2. Ga daarna verder met stap 3.

## 1. Worker maken
1. Maak een gratis account op https://dash.cloudflare.com.
2. Ga naar **Workers & Pages** → **Create** → **Worker**. Noem hem `whoop` en klik **Deploy**.
3. Klik **Edit code**, wis alles, plak de volledige inhoud van `worker.js` en klik **Deploy**.

## 2. Opslag koppelen
1. Ga naar **Storage & Databases** → **KV** en maak een namespace `whoop`.
2. Open je Worker → **Bindings** → **Add** → **KV namespace**.
3. Variabele: `WHOOP_KV`. Namespace: `whoop`. Opslaan.

## 3. Whoop-app maken
1. Open de website van je Worker: `https://whoop.<jouw-naam>.workers.dev`. Daar staat je Redirect URL.
2. Ga naar https://developer-dashboard.whoop.com en log in met je Whoop-account.
3. Maak een app, vink alle leesrechten (`read:...`) aan en vul die Redirect URL in.
4. Je krijgt een Client ID en een Client Secret.

## 4. Invullen op je website
Vul op de website van je Worker de Client ID, het Client Secret en een zelfgekozen toegangscode in (minstens 16 tekens). Klik **Opslaan**. Doe dit meteen na stap 2 en 3: tot dan kan iedereen met de link het formulier invullen.

## 5. Verbinden met Claude
1. Claude → **Instellingen** → **Connectors** → **Aangepaste connector toevoegen**.
2. Naam: `Whoop`. URL: `https://whoop.<jouw-naam>.workers.dev/mcp`.
3. Klik **Verbinden**, vul je toegangscode in en log in bij Whoop.
4. Vraag in een nieuwe chat: "Hoe was mijn recovery deze week?"

## Goed om te weten
- De connector kan alleen lezen.
- Je Client Secret, toegangscode en Whoop-toegang staan in jouw eigen Cloudflare-opslag. Je metingen worden daar niet bewaard.
- Alles intrekken: wijzig je toegangscode op de website en verbind daarna opnieuw.

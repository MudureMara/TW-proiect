Testarea endpoint-urilor backend a fost realizată folosind **Postman**.

## 1. Date de probă utilizate
* **Utilizatori:**
  * `User One` (`user1@test.com`) – creator grup (`role: "admin"`)
  * `User Two` (`user2@test.com`) – membru alăturat prin cod (`role: "member"`)
  * `User Three` (`user3@test.com`) – utilizator extern (nu face parte din Grupul 1)

## 2. Scenarii de testare și rezultate obținute

| Modul | Endpoint & Metodă | Scenariu testat | Status HTTP | Rezultat obținut |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST /auth/register` | Înregistrare utilizator cu date valide | `201 Created` | Utilizator salvat în `users.json` cu parolă hash-uită |
| **Auth** | `POST /auth/register` | Înregistrare cu email deja existent | `400 Bad Request` | Mesaj de eroare; nu se creează duplicat |
| **Auth** | `POST /auth/login` | Autentificare cu credențiale corecte | `200 OK` | Returnează token JWT valid |
| **Auth** | `GET /groups` | Accesare rută protejată fără token | `401 / 403` | Cerere blocată de `verifyToken` |
| **Grupuri** | `POST /groups/create-group` | Creare grup nou de către utilizator autentificat | `201 Created` | Grup salvat + creator adăugat automat ca `admin` |
| **Grupuri** | `POST /groups/join` | Alăturare cu cod valid (`User Two`) | `201 Created` | Adăugat în `group_members.json` cu `role: "member"` |
| **Grupuri** | `POST /groups/join` | Alăturare cu cod inexistent | `404 Not Found` | Mesaj: `"Nu exista niciun grup cu acest cod!"` |
| **Grupuri** | `POST /groups/join` | Alăturare într-un grup în care userul e deja membru | `409 Conflict` | Mesaj: `"Esti deja membru in acest grup!"` |
| **Grupuri** | `GET /groups/:groupID/members` | Listare membri de către un membru al grupului | `200 OK` | Returnează lista membrilor fără `password_hash` |
| **Grupuri** | `GET /groups/:groupID/members` | Listare membri de către `User Three` (extern) | `403 Forbidden` | Acces refuzat |
| **Sarcini** | `POST /groups/:groupID/tasks` | Creare sarcină nouă atribuită lui `User Two` | `201 Created` | Sarcină salvată în `tasks.json` + notificare creată în `notifications.json` pentru `User Two` |
| **Sarcini** | `GET /groups/:groupID/tasks` | Listare sarcini ale grupului | `200 OK` | Returnează sarcinile grupului incluzând `assigned_to_name` |
| **Sarcini** | `PUT /tasks/:id/status` | Actualizare status din `"todo"` în `"done"` | `200 OK` | Status actualizat în `tasks.json` |
| **Sarcini** | `DELETE /tasks/:id` | Ștergere sarcină existentă | `200 OK` | Sarcină eliminată din `tasks.json` |
| **UI + Grupuri** | Dashboard (`+ Grup nou`) | Creare grup din modal și reîncărcare automată a listei | `201 Created` | Grupul apare instant pe Dashboard cu cod unic generat și badge `Admin` |
| **UI + Grupuri** | Dashboard (`Intră cu cod`) | Alăturare utilizator secundar cu codul copiat din card | `201 Created` | Utilizatorul intră în grup și apare în lista de membri a grupului |
| **UI + Sarcini** | Dashboard -> `Deschide` | Navigare către `tasks.html?groupId=...` | `200 OK` | Dropdown-ul de grup se pre-selectează, sarcinile sunt filtrate, iar bara de context afișează membrii grupului |
| **UI + Sarcini** | `tasks.html` (`+ Sarcină nouă`) | Creare sarcină cu responsabil atribuit din grupul curent | `201 Created` | Sarcina apare în listă cu tag-ul colorat al grupului și numele responsabilului |

---

## 3. Erori identificate pe parcurs și limitări cunoscute

### Erori rezolvate în timpul dezvoltării:
1. **Lipsa variabilei `JWT_SECRET` la rularea pe alt mediu:** Deoarece `.env` este exclus prin `.gitignore`, semnarea token-ului la login genera `Error: secretOrPrivateKey must have a value`
2. **Compararea tipurilor de date la parametrii din URL:** `req.params.id` este primit ca `string`, iar ID-urile din JSON sunt salvate ca `number`. Rezolvat prin conversia explicită cu `parseInt()`.
3. **Generarea ID-urilor după ștergere:** Calculul `tasks.length + 1` putea genera ID-uri duplicate după apelarea `DELETE /tasks/:id`. Înlocuit cu `Math.max(...ids) + 1`.
4. Accesarea `/public/login.html` returna `Cannot GET` deoarece `express.static('public')` mapează conținutul directorului `public` direct la rădăcina serverului (`/login.html`). Rezolvat prin configurarea `express.static` în `server.js` și rutarea corectă la `/login.html`.

### Limitări cunoscute ale versiunii curente:
* **Permisiuni simplificate pe operațiile `PUT` / `DELETE` la sarcini:** În versiunea curentă cu fișiere JSON, verificarea apartenenței la grup pe rutele `/tasks/:id` a fost simplificată pentru rapiditatea integrării cu frontend-ul (presupunând că interfața afișează doar sarcinile grupului curent). Într-o versiune de producție, această verificare va fi reintrodusă la nivel de middleware.
* **Persistența în fișiere JSON:** Scrierea sincronă în fișiere locale (`fs.writeFileSync`) este potrivită pentru dezvoltare, dar nu suportă concurență ridicată; migrarea către o bază de date relațională (PostgreSQL) reprezintă următorul pas de scalare.

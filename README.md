# Planify – Platformă web pentru organizarea și gestionarea activităților personale și de grup

## Cuprins
1. [Cerinte functionale & nefunctionale](docs/requirements.md)

2. [Scenarii de utilizare](docs/use-cases.md)

3. [Mock-ups ecrane principale](docs/wireframes)

4. [Arhitectura sistemului](docs/architecture.md)
   
5. [Date si rute API](docs/data-model.md)

6. [Plan de implementare](docs/implementation-plan.md)

7. [Testing](docs/testing.dm)

## 1. Descrierea proiectului

Planify este o platformă web destinată organizării și gestionării activităților personale și de grup. Aplicația urmărește centralizarea mai multor funcționalități organizatorice într-un singur spațiu digital, eliminând necesitatea utilizării mai multor aplicații separate pentru gestionarea sarcinilor, cheltuielilor, evenimentelor și documentelor.

Platforma permite utilizatorilor să creeze grupuri, să partajeze liste de sarcini, să monitorizeze cheltuielile comune, să calculeze balanțele financiare dintre membri și să organizeze evenimente prin intermediul unui calendar comun.

Aplicația va fi accesibilă prin browser și va beneficia de o interfață responsive, adaptată atât pentru desktop, cât și pentru dispozitive mobile.

## 2. Problema abordată

Organizarea activităților comune presupune adesea utilizarea mai multor aplicații pentru notițe, liste, calendare, comunicare și evidența cheltuielilor. Această fragmentare poate conduce la pierderea informațiilor, dificultăți de coordonare și lipsa unei evidențe clare a responsabilităților și contribuțiilor financiare.

Planify își propune să rezolve această problemă prin oferirea unei platforme centralizate, în care membrii unui grup pot colabora și pot avea acces la informațiile comune.

## 3. Obiectivele proiectului

- Centralizarea activităților personale și de grup într-o singură aplicație.
- Facilitarea coordonării sarcinilor și responsabilităților între membrii unui grup.
- Sincronizarea în timp real a listelor partajate.
- Automatizarea calculării cheltuielilor și a balanțelor financiare individuale.
- Simplificarea planificării evenimentelor prin intermediul unui calendar comun.
- Asigurarea unui spațiu comun pentru stocarea și accesarea documentelor.


## 4. Utilizatori vizați

Aplicația se adresează următoarelor categorii de utilizatori:

- Familii care doresc să își organizeze responsabilitățile casnice și cheltuielile comune.
- Grupuri de prieteni care planifică excursii, evenimente sau activități comune.
- Colegi de apartament care doresc să împartă sarcinile și cheltuielile.
- Studenți care organizează activități și proiecte în grup.
- Orice persoane care doresc să își gestioneze mai eficient activitățile cotidiene.

## 5. Funcționalități propuse

### Funcționalități obligatorii

- Înregistrarea și autentificarea utilizatorilor.
- Crearea și administrarea grupurilor.
- Invitarea membrilor într-un grup prin intermediul unui link.
- Crearea și gestionarea listelor de sarcini partajate.
- Atribuirea sarcinilor și stabilirea termenelor-limită.
- Sincronizarea în timp real a modificărilor.
- Înregistrarea cheltuielilor comune.
- Calcularea automată a balanțelor financiare dintre membrii grupului.

### Funcționalități importante

- Calendar comun pentru organizarea evenimentelor și rezervărilor introduse manual.
- Încărcarea și organizarea documentelor pe categorii.
- Accesarea și descărcarea documentelor de către membrii autorizați.

### Funcționalități opționale

- Notificări prin e-mail.
- Alerte pentru sarcini și documente apropiate de termenul-limită.
- Exportarea listelor și a rapoartelor financiare.

## 6. Tehnologii alese

**Frontend:** HTML, CSS, JavaScript

**Backend:** Node.js, Express.js

**Comunicare în timp real:** Socket.IO / WebSocket

**Persistența datelor:**
- PostgreSQL pentru stocarea datelor structurate.
- MinIO pentru stocarea documentelor și fișierelor.

**Notificări și comunicare externă:** Nodemailer, pentru trimiterea invitațiilor de grup prin e-mail

**Autentificare și securitate:**
- JWT pentru autentificarea utilizatorilor.
- bcrypt pentru stocarea securizată a parolelor.

**Versionare și colaborare:** Git, GitHub

## 7. Membrii echipei și responsabilități

Proiectul este realizat de o echipă formată din doi studenți. Responsabilitățile sunt distribuite astfel încât fiecare membru să contribuie la dezvoltarea bazei de date, având totodată responsabilități principale distincte în dezvoltarea frontend-ului și backend-ului. Mudure Mara se va ocupa mai mult de Frontend si imbunatatirea UX, iar Macovei Oana de gestionarea Backend si configurarea serviciului MinIO. Baza de date va fi actualizata pe parcurs de ambii membrii.

### Responsabilități comune

Ambele studente vor colabora la:
- Analiza cerințelor și proiectarea arhitecturii aplicației.
- Proiectarea modelului de date și stabilirea relațiilor dintre entități.
- Implementarea și optimizarea bazei de date PostgreSQL.
- Integrarea bazei de date cu aplicația.
- Testarea funcționalităților și verificarea integrității datelor.
- Gestionarea repository-ului GitHub și versionarea codului.
- Realizarea documentației și pregătirea prezentării finale.

## 8. Funcționalități implementate
* **Autentificare și autorizare:** Înregistrare cont nou (`/auth/register`), autentificare (`/auth/login`) cu generare de token JWT și protejarea rutelor private prin middleware-ul `verifyToken`.
* **Gestionarea grupurilor:** Crearea unui grup nou cu generare automată de cod unic de invitație (`group_code`), alăturarea într-un grup existent pe baza codului, listarea grupurilor utilizatorului și vizualizarea membrilor unui grup.
* **Gestionarea sarcinilor (Tasks):** Crearea de sarcini într-un grup (cu titlu, descriere, prioritate, termen limită și atribuire liberă către oricare membru), listarea sarcinilor grupului, actualizarea statusului (`todo`, `in_progress`, `done`) sau a detaliilor și ștergerea sarcinilor.
* **Sistem de notificări:** Generarea automată a notificărilor persistente pentru membrii grupului la adăugarea unei sarcini noi.
* **Integrare UI Dashboard & Sarcini:**
  * Vizualizarea grupurilor active pe Dashboard cu afisarea codului de invitatie, a listei de membri si a rolului
  * Crearea unui grup nou (`POST /groups/create-group`) si alaturarea intr-un grup existent pe baza de cod (`POST /groups/join`) direct din modalele dedicate din Dashboard
  * Deschiderea unui grup din Dashboard redirectioneaza catre pagina de sarcini (`tasks.html?groupId=...`) cu filtrarea automata a sarcinilor si afisarea unei bare de context (cod grup, membri, roluri).
  * Inregistrare si autentificare, conectat la rutele `/auth`, cu salvarea token-ului JWT in browser si redirectionare automata catre spatiul de lucru
    
### Instructiuni de instalare
```bash
   git clone https://github.com/MudureMara/TW-proiect.git
   cd <nume_folder_cu_repo_clonat>
   npm install
```
_rulare_: `node server.js`

Site-ul web poate fi accesat la: _http://localhost:3000/_

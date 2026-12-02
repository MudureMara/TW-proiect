## 1. Arhitectura Bazei de Date
Schema bazei de date foloseset tipurile de date cunoscute in PostgreSQL. Aceasta este normalizata si cuprinde 9 entitati principale:
* **Entitati de baza:** `users`, `groups` (grupurile de colaborare) si `group_members` (roluri si permisiuni în grup).
* **Entitati operationale:** `tasks` (sarcini partajate), `events` (calendar), `documents` (metadatele fisierelor stocate in MinIO), `notifications`.
* **Entitati financiare:** `expenses` (cheltuielile inregistrate) si `expenses_splits` (calcularea datoriilor per membru).

<img width="1252" height="872" alt="db" src="https://github.com/user-attachments/assets/50e87900-14d4-49c7-98a7-6a42cb403de1" />

## 2. Endpoint-uri si Specificatii
Momentan, aplicatia foloseste fisiere JSON din directorul `/data` si sunt accesate prin functionalitatea `fs` din Node.js.

### Autentificare & Utilizatori
- **POST /auth/register**
- **POST /auth/login**
```json
{
  "id": 1,
  "email": "unu@text.com",
  "password_hash": "$2b$10$",
  "name": "User One",
  "created_at": "2026-11-23T19:14:18.906Z"
}
```

### Grupuri
- **GET /groups** - lista grupurilor curente ale userului curent
- **POST /create-group** - creearea unui grup
- **POST /groups/join** - invitarea altor utilizatori
- **GET /groups/:groupID/members** - lista membrilor din grup
```json
{
  "id": 1,
  "group_name": "First group",
  "group_code": "A2KUWQ",
  "created_by": 2,
  "created_at": "2026-11-24T10:06:00.242Z"
}
```

```json
{
  "id": 1,
  "group_id": 1,
  "user_id": 2,
  "role": "admin",
  "joined_at": "2026-11-24T10:06:00.245Z"
}
```
*Relatie* Users & Groups (N:M): Realizată prin group_members (user_id -> users.id, group_id -> groups.id).

### Sarcini
- **GET /groups/:groupID/tasks** - lista tuturor sarcinilor grupului
- **POST /groups/:groupID/tasks** - creearea unei sarcini noi in grup + notificarea membrilor
- **PUT /tasks/:id/status** - actualizarea starii sarcinii odata cu diferite modificari
- **DELETE /tasks/:id** - stergere sarcina
```json
{
  "id": 1,
  "group_id": 1,
  "title": "Pregătește prezentarea",
  "description": "Slide-urile pentru arhitectura backend",
  "status": "todo",
  "priority": "high",
  "due_date": "2026-12-01",
  "assigned_to": 2,
  "created_by": 1,
  "created_at": "2026-11-25T08:25:00.000Z"
}
```
*Relatie* Groups & Tasks (1:N): Un grup conține mai multe sarcini (tasks.group_id -> groups.id).
*Relatie* Users & Tasks (1:N): Un utilizator poate crea sarcini (created_by) și poate fi responsabil pentru mai multe sarcini (assigned_to).

### Cheltuieli
- **GET /groups/:groupID/expenses** - afisarea istoricului cheltuielilor din grup
- **POST /groups/:groupID/expenses** - inregistrarea unei noi cheltuieli
```
{
  "amount": 150.00,
  "category": "Shopping",
  "split_type": "EQUAL",
  "splits": [
    { "user_id": 1, "amount_owed": 75.00 },
    { "user_id": 2, "amount_owed": 75.00 }
  ]
}
```

- **GET /groups/:groupID/balance** - calcularea cheltuielilor si returneaza datoriile membrilor din grup

### Documente
- **POST /groups/:groupID/documents** - incarcare fisier in MinIO si inregistrarea datelor in baza de dete
- **GET /groups/:groupID/documents** - lista documentelor salvate
- **GET /documents/:id/download** - generare si returnare a unui URL din MinIO pentru a descarca si vizualiza documentul

### Caledar
- **GET groups/:groupID/events** - afisarea evenimentelor dintr-un grup cu specificatii despre ora de inceput si final
**POST groups/:groupID/events** - creeare eveniment nou in calendar
- **DELETE /events/:id** - stergere eveniment

### Notificari
- **GET /notifications** - afiseaza notificarile
```json
{
  "id": 1,
  "user_id": 2,
  "group_id": 1,
  "message": "Sarcina noua",
  "is_read": false,
  "created_at": "2026-11-25T08:25:00.000Z"
}
```
*Relatie* Users & Notifications (1:N): Fiecare notificare aparține unui utilizator destinatar (notifications.user_id -> users.id).

### Servicii
Avand in vedere ca aplicatia se foloseste de evenimente sincronizate in timp real, exista cateva evenimente emise critice functionarii:
- `task_created` / `task_updated` - trimitere notificare catre toti membrii cu noul status
- `join_group_room(groupID)` - dupa autentificare/invitatie, utilizatorul este inregistrat in noul grup
- `expanse_added` - notificare catre toti membrii cu noua balanta automata calculata

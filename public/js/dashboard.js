const token = localStorage.getItem('planifyToken');
const savedUser = localStorage.getItem('planifyUser');


if (!token || !savedUser) {
    window.location.href = 'login.html';
}

let currentUser = {};

try {
    currentUser = JSON.parse(savedUser);
} catch (error) {
    localStorage.removeItem('planifyUser');
    localStorage.removeItem('planifyToken');
    window.location.href = 'login.html';
}

const groupsContainer = document.getElementById('groupsContainer');
const upcomingTasksContainer = document.getElementById('upcomingTasksContainer');
const dashboardMessage = document.getElementById('dashboardMessage');

const groupsCount = document.getElementById('groupsCount');
const tasksCount = document.getElementById('tasksCount');

const userName = currentUser.name || 'Utilizator';
const firstName = userName.trim().split(' ')[0];
const userInitial = userName.trim().charAt(0).toUpperCase() || 'U';


document.getElementById('sidebarUserName').textContent = userName;
document.getElementById('sidebarAvatar').textContent = userInitial;
document.getElementById('headerAvatar').textContent = userInitial;

document.getElementById('welcomeMessage').textContent =
    `Bun venit, ${firstName}! Iată ce se întâmplă în spațiile tale.`;


document.getElementById('logoutButton').addEventListener('click', () => {
    localStorage.removeItem('planifyToken');
    localStorage.removeItem('planifyUser');
    window.location.href = 'login.html';
});


async function apiRequest(url) {
    const response = await fetch(url, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        localStorage.removeItem('planifyToken');
        localStorage.removeItem('planifyUser');
        window.location.href = 'login.html';
        throw new Error('Sesiunea a expirat. Autentifică-te din nou.');
    }

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'A apărut o eroare la încărcarea datelor.');
    }

    return data;
}


function formatDate(dateValue) {
    if (!dateValue) {
        return 'Fără termen';
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return 'Dată indisponibilă';
    }

    return date.toLocaleDateString('ro-RO', {
        day: 'numeric',
        month: 'short'
    });
}


function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}


function renderGroups(groups, memberCounts) {
    groupsContainer.replaceChildren();

    if (!groups.length) {
        groupsContainer.appendChild(
            createElement(
                'p',
                'empty-message',
                'Nu faci încă parte din niciun grup. Grupurile tale vor apărea aici.'
            )
        );
        return;
    }

    groups.forEach(group => {
        const card = createElement('article', 'group-item');

        const icon = createElement('div', 'group-icon', 'G');
        const title = createElement('h3', '', group.group_name);
        const members = createElement(
            'p',
            '',
            `${memberCounts[group.id] ?? '—'} membri`
        );

        const openButton = createElement(
            'button',
            'group-open-button',
            'Deschide'
        );

        openButton.type = 'button';
        openButton.addEventListener('click', () => {
            window.location.href = `tasks.html?groupId=${encodeURIComponent(group.id)}`;
        });

        card.append(icon, title, members, openButton);
        groupsContainer.appendChild(card);
    });
}


function renderUpcomingTasks(tasks) {
    upcomingTasksContainer.replaceChildren();

    const activeTasks = tasks
        .filter(task => task.status !== 'done' && task.status !== 'completed')
        .sort((a, b) => {
            if (!a.due_date) return 1;
            if (!b.due_date) return -1;

            return new Date(a.due_date) - new Date(b.due_date);
        })
        .slice(0, 5);

    if (!activeTasks.length) {
        upcomingTasksContainer.appendChild(
            createElement(
                'p',
                'empty-message',
                'Nu ai momentan sarcini de finalizat. Bucură-te de puțin timp liber!'
            )
        );
        return;
    }

    activeTasks.forEach(task => {
        const item = createElement('div', 'upcoming-task');

        const dot = createElement('div', 'task-status-dot');
        const info = createElement('div', 'task-info');
        const title = createElement('strong', '', task.title);
        const groupName = createElement('span', '', task.group_name || '');

        const date = createElement(
            'span',
            'task-date',
            formatDate(task.due_date)
        );

        info.append(title);

        if (groupName.textContent) {
            info.append(groupName);
        }

        item.append(dot, info, date);
        upcomingTasksContainer.appendChild(item);
    });
}


async function loadDashboard() {
    try {
        dashboardMessage.textContent = '';

        // 1. Încărcăm grupurile utilizatorului.
        const groups = await apiRequest('/groups');

        groupsCount.textContent = groups.length;

        // 2. Pentru fiecare grup încărcăm membrii și sarcinile.
        const groupDetails = await Promise.all(
            groups.map(async group => {
                const [membersResult, tasksResult] = await Promise.allSettled([
                    apiRequest(`/groups/${group.id}/members`),
                    apiRequest(`/groups/${group.id}/tasks`)
                ]);

                const members = membersResult.status === 'fulfilled'
                    ? membersResult.value
                    : [];

                const tasks = tasksResult.status === 'fulfilled'
                    ? tasksResult.value
                    : [];

                return {
                    group,
                    members,
                    tasks
                };
            })
        );

        const memberCounts = {};
        let allTasks = [];

        groupDetails.forEach(details => {
            memberCounts[details.group.id] = details.members.length;

            details.tasks.forEach(task => {
                allTasks.push({
                    ...task,
                    group_name: details.group.group_name
                });
            });
        });

        
        renderGroups(groups, memberCounts);
        renderUpcomingTasks(allTasks);

        
        const unfinishedTasks = allTasks.filter(task =>
            task.status !== 'done' && task.status !== 'completed'
        );

        tasksCount.textContent = unfinishedTasks.length;

        document.getElementById('bannerMessage').textContent =
            `Ai ${unfinishedTasks.length} sarcini de verificat în grupurile tale.`;

    } catch (error) {
        console.error('Eroare Dashboard:', error);

        dashboardMessage.textContent =
            error.message || 'Nu am putut încărca informațiile Dashboard-ului.';

        groupsContainer.replaceChildren(
            createElement('p', 'empty-message', 'Grupurile nu au putut fi încărcate.')
        );

        upcomingTasksContainer.replaceChildren(
            createElement('p', 'empty-message', 'Sarcinile nu au putut fi încărcate.')
        );
    }
}

loadDashboard();
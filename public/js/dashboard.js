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
const bothNames = userName.trim();
const userInitial = userName.trim().charAt(0).toUpperCase() || 'U';

document.getElementById('sidebarUserName').textContent = userName;
document.getElementById('sidebarAvatar').textContent = userInitial;
document.getElementById('headerAvatar').textContent = userInitial;

document.getElementById('welcomeMessage').textContent =
    `Bun venit, ${bothNames}! Iată ce se întâmplă în spațiile tale.`;

document.getElementById('logoutButton').addEventListener('click', () => {
    localStorage.removeItem('planifyToken');
    localStorage.removeItem('planifyUser');
    window.location.href = 'login.html';
});

async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        method: options.method || 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            ...(options.body ? { 'Content-Type': 'application/json' } : {})
        },
        body: options.body ? JSON.stringify(options.body) : undefined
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

function renderGroups(groups, membersByGroup) {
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
        const groupInitial = (group.group_name || 'G').trim().charAt(0).toUpperCase();

        const isAdmin = group.role === 'admin' || group.created_by === currentUser.id;
        const icon = createElement('div', 'group-icon', groupInitial);
        const titleRow = createElement('div', 'group-title-row');
        const title = createElement('h3', '', group.group_name);

        const codeBadge = createElement(
            'button',
            'group-code-badge',
            group.group_code ? `Cod: ${group.group_code}` : 'Fără cod'
        );
        codeBadge.type = 'button';
        codeBadge.title = 'Click pentru a copia codul de invitație';

        if (group.group_code) {
            codeBadge.addEventListener('click', async () => {
                try {
                    await navigator.clipboard.writeText(group.group_code);
                    const originalText = codeBadge.textContent;
                    codeBadge.textContent = 'Copiat! ✓';
                    setTimeout(() => {
                        codeBadge.textContent = originalText;
                    }, 1500);
                } catch (err) {
                    console.error('Nu s-a putut copia codul:', err);
                }
            });
        }
        titleRow.append(title, codeBadge);

        const members = membersByGroup[group.id] || [];
        const membersWrapper = createElement('div', 'group-members-list');

        if (!members.length) {
            membersWrapper.appendChild(createElement('span', 'member-pill', 'Fără membri'));
        } 
        else {
            const visibleMembers = members.slice(0, 3);
            visibleMembers.forEach(member => {
                const baseName = member.name || member.email || 'Membru';
                const isMemberAdmin = member.role === 'admin' || member.id === group.created_by;
                const displayName = isMemberAdmin ? `👑 ${baseName}` : baseName;

                const pill = createElement(
                    'span',
                    isMemberAdmin ? 'member-pill member-pill-admin' : 'member-pill',
                    displayName
                );
                pill.title = isMemberAdmin ? `${baseName} (Admin grup)` : `${baseName} (Membru)`;
                membersWrapper.appendChild(pill);
            });

            if (members.length > 3) {
                membersWrapper.appendChild(
                    createElement('span', 'member-pill member-pill-more', `+${members.length - 3}`)
                );
            }
        }

        const openButton = createElement(
            'button',
            'group-open-button',
            'Deschide'
        );
        openButton.type = 'button';
        openButton.addEventListener('click', () => {
            window.location.href = `tasks.html?groupId=${encodeURIComponent(group.id)}`;
        });

        card.append(icon, titleRow, membersWrapper, openButton);        groupsContainer.appendChild(card);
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

        const groups = await apiRequest('/groups');
        groupsCount.textContent = groups.length;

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

        const membersByGroup = {};
        let allTasks = [];

        groupDetails.forEach(details => {
            membersByGroup[details.group.id] = details.members;

            details.tasks.forEach(task => {
                allTasks.push({
                    ...task,
                    group_name: details.group.group_name
                });
            });
        });

        renderGroups(groups, membersByGroup);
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

// Logica pentru modalul de creare grup
const groupModal = document.getElementById('groupModal');
const openGroupModalBtn = document.getElementById('openGroupModal');
const closeGroupModalBtn = document.getElementById('closeGroupModal');
const cancelGroupBtn = document.getElementById('cancelGroup');
const groupForm = document.getElementById('groupForm');
const groupNameInput = document.getElementById('groupName');
const groupFormMessage = document.getElementById('groupFormMessage');
const saveGroupButton = document.getElementById('saveGroupButton');

if (openGroupModalBtn && groupModal) {
    function openGroupModal() {
        groupForm.reset();
        groupFormMessage.textContent = '';
        groupModal.classList.add('is-open');
        groupModal.setAttribute('aria-hidden', 'false');
        groupNameInput.focus();
    }

    function closeGroupModal() {
        groupModal.classList.remove('is-open');
        groupModal.setAttribute('aria-hidden', 'true');
    }

    openGroupModalBtn.addEventListener('click', openGroupModal);
    closeGroupModalBtn.addEventListener('click', closeGroupModal);
    cancelGroupBtn.addEventListener('click', closeGroupModal);

    groupModal.addEventListener('click', event => {
        if (event.target === groupModal) {
            closeGroupModal();
        }
    });

    groupForm.addEventListener('submit', async event => {
        event.preventDefault();
        const groupName = groupNameInput.value.trim();

        if (!groupName) {
            groupFormMessage.textContent = 'Introdu un nume pentru grup.';
            return;
        }

        try {
            saveGroupButton.disabled = true;
            groupFormMessage.textContent = '';

            await apiRequest('/groups/create-group', {
                method: 'POST',
                body: { group_name: groupName }
            });

            closeGroupModal();
            await loadDashboard();
        } catch (error) {
            groupFormMessage.textContent = error.message || 'Nu am putut crea grupul.';
        } finally {
            saveGroupButton.disabled = false;
        }
    });
}

const joinGroupModal = document.getElementById('joinGroupModal');
const openJoinModalBtn = document.getElementById('openJoinModal');
const closeJoinModalBtn = document.getElementById('closeJoinModal');
const cancelJoinBtn = document.getElementById('cancelJoin');
const joinGroupForm = document.getElementById('joinGroupForm');
const inviteCodeInput = document.getElementById('inviteCodeInput');
const joinFormMessage = document.getElementById('joinFormMessage');
const submitJoinButton = document.getElementById('submitJoinButton');

if (openJoinModalBtn && joinGroupModal) {
    function openJoinModal() {
        joinGroupForm.reset();
        joinFormMessage.textContent = '';
        joinGroupModal.classList.add('is-open');
        joinGroupModal.setAttribute('aria-hidden', 'false');
        inviteCodeInput.focus();
    }

    function closeJoinModal() {
        joinGroupModal.classList.remove('is-open');
        joinGroupModal.setAttribute('aria-hidden', 'true');
    }

    openJoinModalBtn.addEventListener('click', openJoinModal);
    closeJoinModalBtn.addEventListener('click', closeJoinModal);
    cancelJoinBtn.addEventListener('click', closeJoinModal);

    joinGroupModal.addEventListener('click', event => {
        if (event.target === joinGroupModal) {
            closeJoinModal();
        }
    });

    joinGroupForm.addEventListener('submit', async event => {
        event.preventDefault();
        const code = inviteCodeInput.value.trim().toUpperCase();

        if (!code) {
            joinFormMessage.textContent = 'Introdu codul grupului.';
            return;
        }

        try {
            submitJoinButton.disabled = true;
            joinFormMessage.textContent = '';

            await apiRequest('/groups/join', {
                method: 'POST',
                body: { group_code: code }
            });

            closeJoinModal();
            await loadDashboard();
        } catch (error) {
            joinFormMessage.textContent = error.message || 'Cod invalid sau ești deja în grup.';
        } finally {
            submitJoinButton.disabled = false;
        }
    });
}

loadDashboard();
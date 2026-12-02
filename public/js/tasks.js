
const token = localStorage.getItem('planifyToken');
const savedUser = localStorage.getItem('planifyUser');

if (!token || !savedUser) {
    window.location.href = 'login.html';
}

let currentUser = {};

try {
    currentUser = JSON.parse(savedUser);
} catch {
    localStorage.removeItem('planifyToken');
    localStorage.removeItem('planifyUser');
    window.location.href = 'login.html';
}

const groupsContainer = document.getElementById('groupFilter');
const taskGroupSelect = document.getElementById('taskGroup');
const tasksContainer = document.getElementById('tasksContainer');
const statusFilter = document.getElementById('statusFilter');
const taskModal = document.getElementById('taskModal');
const taskForm = document.getElementById('taskForm');
const taskFormMessage = document.getElementById('taskFormMessage');
const tasksMessage = document.getElementById('tasksMessage');
const saveTaskButton = document.getElementById('saveTaskButton');
const groupContextBar = document.getElementById('groupContextBar'); 
let groups = [];
let allTasks = [];
let membersByGroup = {};

document.getElementById('sidebarUserName').textContent =
    currentUser.name || 'Utilizator';

const initial = (currentUser.name || 'U').trim().charAt(0).toUpperCase();
document.getElementById('sidebarAvatar').textContent = initial;
document.getElementById('headerAvatar').textContent = initial;

document.getElementById('logoutButton').addEventListener('click', () => {
    localStorage.removeItem('planifyToken');
    localStorage.removeItem('planifyUser');
    window.location.href = 'login.html';
});


async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Authorization': `Bearer ${token}`,
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers
        }
    });

    if (response.status === 401) {
        localStorage.removeItem('planifyToken');
        localStorage.removeItem('planifyUser');
        window.location.href = 'login.html';
        throw new Error('Sesiunea a expirat. Autentifică-te din nou.');
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || 'Operațiunea nu a putut fi efectuată.');
    }

    return data;
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

function formatDate(value) {
    if (!value) return 'Fără termen';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return 'Dată indisponibilă';

    return date.toLocaleDateString('ro-RO', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    });
}

function statusLabel(status) {
    const labels = {
        todo: 'De făcut',
        in_progress: 'În desfășurare',
        done: 'Finalizată',
        completed: 'Finalizată'
    };

    return labels[status] || status;
}

function priorityLabel(priority) {
    const labels = {
        low: 'Prioritate scăzută',
        medium: 'Prioritate medie',
        high: 'Prioritate ridicată'
    };

    return labels[priority] || 'Prioritate medie';
}

function updateSummary() {
    document.getElementById('allTasksCount').textContent = allTasks.length;

    const completed = allTasks.filter(task =>
        task.status === 'done' || task.status === 'completed'
    ).length;

    const active = allTasks.filter(task =>
        task.status === 'in_progress'
    ).length;

    document.getElementById('activeTasksCount').textContent = active;
    document.getElementById('completedTasksCount').textContent = completed;
}

function populateGroupSelects() {
    groupsContainer.replaceChildren(
        createElement('option', '', 'Toate grupurile')
    );
    groupsContainer.options[0].value = 'all';

    taskGroupSelect.replaceChildren(
        createElement('option', '', 'Alege grupul')
    );
    taskGroupSelect.options[0].value = '';

    groups.forEach(group => {
        const filterOption = createElement('option', '', group.group_name);
        filterOption.value = group.id;
        groupsContainer.appendChild(filterOption);

        const formOption = createElement('option', '', group.group_name);
        formOption.value = group.id;
        taskGroupSelect.appendChild(formOption);
    });
}

async function loadMembers(groupId) {
    const assigneeSelect = document.getElementById('taskAssignee');

    assigneeSelect.replaceChildren(
        createElement('option', '', 'Nimeni încă')
    );
    assigneeSelect.options[0].value = '';

    if (!groupId) return;

    try {
        if (!membersByGroup[groupId]) {
            membersByGroup[groupId] = await apiRequest(
                `/groups/${groupId}/members`
            );
        }

        membersByGroup[groupId].forEach(member => {
            const option = createElement('option', '', member.name);
            option.value = member.id;
            assigneeSelect.appendChild(option);
        });
    } catch (error) {
        taskFormMessage.textContent =
            'Nu am putut încărca membrii grupului: ' + error.message;
    }
}

async function updateGroupContextBar() {
    if (!groupContextBar) return;

    const selectedGroupId = groupsContainer.value;

    if (!selectedGroupId || selectedGroupId === 'all') {
        groupContextBar.style.display = 'none';
        groupContextBar.replaceChildren();
        return;
    }

    const group = groups.find(g => String(g.id) === String(selectedGroupId));
    if (!group) {
        groupContextBar.style.display = 'none';
        return;
    }

    if (!membersByGroup[group.id]) {
        try {
            membersByGroup[group.id] = await apiRequest(`/groups/${group.id}/members`);
        } catch (error) {
            console.error('Eroare membri context bar:', error);
        }
    }

    const members = membersByGroup[group.id] || [];
    groupContextBar.style.display = 'flex';
    groupContextBar.replaceChildren();

    const leftDiv = createElement('div', 'context-group-info');
    leftDiv.appendChild(createElement('span', 'context-group-title', `${group.group_name}`));

    const membersDiv = createElement('div', 'context-members');
    membersDiv.appendChild(createElement('span', 'context-members-label', `Membri (${members.length}):`));

    members.forEach(member => {
        const isAdmin = member.role === 'admin' || member.id === group.created_by;
        const chip = createElement(
            'span',
            isAdmin ? 'context-member-chip is-admin' : 'context-member-chip',
            isAdmin ? `👑 ${member.name} (Admin)` : member.name
        );
        membersDiv.appendChild(chip);
    });

    const resetBtn = createElement('button', 'reset-group-filter-btn', 'Vezi toate grupurile');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', () => {
        groupsContainer.value = 'all';
        window.history.replaceState({}, '', 'tasks.html');
        handleGroupFilterChange();
    });

    groupContextBar.append(leftDiv, membersDiv, resetBtn);
}

async function handleGroupFilterChange() {
    renderTasks();
    await updateGroupContextBar();
}

async function loadTasks() {
    tasksContainer.replaceChildren(
        createElement('p', 'task-loading', 'Se încarcă sarcinile...')
    );

    allTasks = [];

    const results = await Promise.allSettled(
        groups.map(group =>
            apiRequest(`/groups/${group.id}/tasks`).then(tasks =>
                tasks.map(task => ({
                    ...task,
                    group_name: group.group_name
                }))
            )
        )
    );

    const failedGroups = [];

    results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
            allTasks.push(...result.value);
        } else {
            failedGroups.push(groups[index].group_name);
            console.error('Nu s-au putut încărca sarcinile:', result.reason);
        }
    });

    updateSummary();
    renderTasks();

    if (failedGroups.length) {
        tasksMessage.textContent =
            `Nu s-au putut încărca sarcinile pentru: ${failedGroups.join(', ')}.`;
    } else {
        tasksMessage.textContent = '';
    }
}

function renderTasks() {
    tasksContainer.replaceChildren();

    const selectedGroup = groupsContainer.value;
    const selectedStatus = statusFilter.value;

    let filteredTasks = allTasks.filter(task => {
        const matchesGroup =
            selectedGroup === 'all' ||
            String(task.group_id) === selectedGroup;

        const matchesStatus =
            selectedStatus === 'all' ||
            task.status === selectedStatus ||
            (selectedStatus === 'done' && task.status === 'completed');

        return matchesGroup && matchesStatus;
    });

    filteredTasks.sort((a, b) => {
        if (!a.due_date) return 1;
        if (!b.due_date) return -1;
        return new Date(a.due_date) - new Date(b.due_date);
    });

    if (!filteredTasks.length) {
        const message = allTasks.length
            ? 'Nu există sarcini care să corespundă filtrelor selectate.'
            : 'Nu ai încă sarcini. Apasă „Sarcină nouă” pentru a adăuga prima activitate.';

        tasksContainer.appendChild(
            createElement('p', 'task-empty', message)
        );
        return;
    }

    filteredTasks.forEach(task => {
        const row = createElement('article', 'task-row');
        const mainInfo = createElement('div', 'task-main-info');

        const checkbox = createElement('input', 'task-check');
        checkbox.type = 'checkbox';
        checkbox.checked = task.status === 'done' || task.status === 'completed';
        checkbox.setAttribute('aria-label', 'Marchează sarcina ca finalizată');

        checkbox.addEventListener('change', () => {
            updateTaskStatus(
                task,
                checkbox.checked ? 'done' : 'todo'
            );
        });

        const titleArea = createElement('div', 'task-title-area');
        const title = createElement('h3', '', task.title);
        const description = createElement(
            'p',
            '',
            task.description || 'Fără descriere'
        );

        titleArea.append(title, description);

        const meta = createElement('div', 'task-meta');

        const colorIndex = Math.abs(Number(task.group_id) || 0) % 3;
        meta.appendChild(
            createElement('span', `task-group-tag group-color-${colorIndex}`, task.group_name)
        );

        const priorityClass = ['low', 'medium', 'high'].includes(task.priority)
            ? `priority-${task.priority}`
            : 'priority-medium';

        meta.appendChild(
            createElement('span', `priority-tag ${priorityClass}`, priorityLabel(task.priority))
        );

        const assigneeText = task.assigned_to_name
            ? `${task.assigned_to_name}`
            : 'Neatribuită';

        meta.appendChild(
            createElement('span', 'task-assignee-tag', assigneeText)
        );

        titleArea.append(title, description, meta);
        mainInfo.append(checkbox, titleArea);

        const controls = createElement('div', 'task-row-controls');

        const statusSelect = createElement('select', 'task-status-select');
        statusSelect.setAttribute('aria-label', 'Statusul sarcinii');

        const statusOptions = [
            ['todo', 'De făcut'],
            ['in_progress', 'În desfășurare'],
            ['done', 'Finalizată']
        ];

        statusOptions.forEach(([value, label]) => {
            const option = createElement('option', '', label);
            option.value = value;
            statusSelect.appendChild(option);
        });

        statusSelect.value =
            task.status === 'completed' ? 'done' : task.status;

        statusSelect.addEventListener('change', () => {
            updateTaskStatus(task, statusSelect.value);
        });

        const deleteButton = createElement(
            'button',
            'delete-task-button',
            '×'
        );
        deleteButton.type = 'button';
        deleteButton.title = 'Șterge sarcina';
        deleteButton.setAttribute('aria-label', 'Șterge sarcina');

        deleteButton.addEventListener('click', () => {
            deleteTask(task);
        });

        controls.append(statusSelect, deleteButton);

        const dueDate = createElement(
            'span',
            'task-due-date',
            formatDate(task.due_date)
        );

        row.append(mainInfo, dueDate, controls);
        tasksContainer.appendChild(row);
    });
}

async function updateTaskStatus(task, newStatus) {
    tasksMessage.textContent = '';

    try {
        await apiRequest(`/tasks/${task.id}/status`, {
            method: 'PUT',
            body: JSON.stringify({
                status: newStatus
            })
        });

        task.status = newStatus;
        updateSummary();
        renderTasks();
    } catch (error) {
        tasksMessage.textContent =
            'Nu am putut actualiza statusul: ' + error.message;
        renderTasks();
    }
}

async function deleteTask(task) {
    const confirmed = window.confirm(
        `Sigur dorești să ștergi sarcina „${task.title}”?`
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/tasks/${task.id}`, {
            method: 'DELETE'
        });

        allTasks = allTasks.filter(item => item.id !== task.id);
        updateSummary();
        renderTasks();
        tasksMessage.textContent = 'Sarcina a fost ștearsă.';
        tasksMessage.style.color = '#426B57';
    } catch (error) {
        tasksMessage.textContent =
            'Nu am putut șterge sarcina: ' + error.message;
        tasksMessage.style.color = '#B65E4E';
    }
}


function openModal() {
    taskForm.reset();
    taskFormMessage.textContent = '';
    document.getElementById('taskPriority').value = 'medium';
    document.getElementById('taskAssignee').replaceChildren(
        createElement('option', '', 'Nimeni încă')
    );
    document.getElementById('taskAssignee').options[0].value = '';

    if (groupsContainer.value && groupsContainer.value !== 'all') {
        taskGroupSelect.value = groupsContainer.value;
        loadMembers(groupsContainer.value);
    }

    taskModal.classList.add('is-open');
    taskModal.setAttribute('aria-hidden', 'false');
    document.getElementById('taskTitle').focus();
}

function closeModal() {
    taskModal.classList.remove('is-open');
    taskModal.setAttribute('aria-hidden', 'true');
}

document.getElementById('openTaskModal').addEventListener('click', () => {
    if (!groups.length) {
        tasksMessage.textContent =
            'Trebuie să faci parte dintr-un grup înainte de a crea o sarcină.';
        return;
    }

    openModal();
});

document.getElementById('closeTaskModal').addEventListener('click', closeModal);
document.getElementById('cancelTask').addEventListener('click', closeModal);

taskModal.addEventListener('click', event => {
    if (event.target === taskModal) closeModal();
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && taskModal.classList.contains('is-open')) {
        closeModal();
    }
});

taskGroupSelect.addEventListener('change', () => {
    taskFormMessage.textContent = '';
    loadMembers(taskGroupSelect.value);
});

groupsContainer.addEventListener('change', handleGroupFilterChange);
statusFilter.addEventListener('change', renderTasks);


taskForm.addEventListener('submit', async event => {
    event.preventDefault();

    taskFormMessage.textContent = '';

    const groupId = taskGroupSelect.value;
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    const priority = document.getElementById('taskPriority').value;
    const dueDate = document.getElementById('taskDueDate').value;
    const assignedTo = document.getElementById('taskAssignee').value;

    if (!groupId || !title) {
        taskFormMessage.textContent =
            'Alege un grup și completează titlul sarcinii.';
        return;
    }

    const body = {
        title,
        description,
        priority,
        due_date: dueDate || null,
        assigned_to: assignedTo || null
    };

    saveTaskButton.disabled = true;
    saveTaskButton.textContent = 'Se creează...';

    try {
        await apiRequest(`/groups/${groupId}/tasks`, {
            method: 'POST',
            body: JSON.stringify(body)
        });

        closeModal();
        await loadTasks();

        tasksMessage.textContent = 'Sarcina a fost creată cu succes!';
        tasksMessage.style.color = '#426B57';

    } catch (error) {
        taskFormMessage.textContent =
            'Nu am putut crea sarcina: ' + error.message;
    } finally {
        saveTaskButton.disabled = false;
        saveTaskButton.textContent = 'Creează sarcina';
    }
});


async function initTasksPage() {
    try {
        groups = await apiRequest('/groups');

        populateGroupSelects();

        if (!groups.length) {
            document.getElementById('allTasksCount').textContent = '0';
            document.getElementById('activeTasksCount').textContent = '0';
            document.getElementById('completedTasksCount').textContent = '0';

            tasksContainer.replaceChildren(
                createElement(
                    'p',
                    'task-empty',
                    'Nu faci încă parte din niciun grup. Creează sau alătură-te unui grup pentru a putea organiza sarcini.'
                )
            );
            return;
        }

        await loadTasks();

        
        const params = new URLSearchParams(window.location.search);
        const groupId = params.get('groupId');

        if (groupId && groups.some(group => String(group.id) === groupId)) {
            groupsContainer.value = groupId;
            taskGroupSelect.value = groupId;
            await handleGroupFilterChange();
            await loadMembers(groupId);
        }

    } catch (error) {
        console.error(error);
        tasksMessage.textContent =
            'Nu am putut încărca pagina: ' + error.message;

        tasksContainer.replaceChildren(
            createElement('p', 'task-empty', 'A apărut o problemă la încărcarea sarcinilor.')
        );
    }
}

initTasksPage();

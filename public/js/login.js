
const loginForm = document.getElementById('loginForm');
const loginMessage = document.getElementById('loginMessage');

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const submitButton = loginForm.querySelector('button[type="submit"]');

    loginMessage.textContent = '';
    loginMessage.className = 'form-message';

    submitButton.disabled = true;
    submitButton.textContent = 'Se verifică...';

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Autentificarea nu a reușit.');
        }

        if (!data.token || !data.user) {
            throw new Error('Răspunsul serverului nu conține datele necesare.');
        }

        localStorage.setItem('planifyToken', data.token);
        localStorage.setItem('planifyUser', JSON.stringify(data.user));

        loginMessage.textContent = 'Autentificare reușită! Se încarcă aplicația...';
        loginMessage.classList.add('success');

        window.location.href = 'dashboard.html';

    } catch (error) {
        loginMessage.textContent = error.message || 'Nu am putut contacta serverul.';
        loginMessage.classList.add('error');
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Autentificare <span>→</span>';
    }
});

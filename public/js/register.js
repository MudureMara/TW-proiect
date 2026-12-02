
const registerForm = document.getElementById('registerForm');
const registerMessage = document.getElementById('registerMessage');

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    const submitButton = registerForm.querySelector('button[type="submit"]');

    registerMessage.textContent = '';
    registerMessage.className = 'form-message';

    if (password !== confirmPassword) {
        registerMessage.textContent = 'Parolele nu coincid!';
        registerMessage.classList.add('error');
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = 'Se creează contul...';

    try {
        const response = await fetch('/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                name,
                email,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Înregistrarea nu a reușit.');
        }

        registerMessage.textContent =
            'Contul a fost creat cu succes! Vei fi redirecționat către autentificare.';

        registerMessage.classList.add('success');

        registerForm.reset();

        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1800);

    } catch (error) {
        registerMessage.textContent =
            error.message || 'Nu am putut contacta serverul.';

        registerMessage.classList.add('error');

    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Creează cont <span>→</span>';
    }
});

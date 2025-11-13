// Login and Register Form Validation
document.addEventListener('DOMContentLoaded', function() {
    
    // Login form validation
    const loginForm = document.querySelector('#login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            const username = document.querySelector('#username').value.trim();
            const password = document.querySelector('#password').value.trim();
            
            // Clear previous error messages
            clearErrorMessages();
            
            let hasErrors = false;
            
            // Username validation
            if (!username) {
                showError('username', 'Username is required');
                hasErrors = true;
            } else if (username.length < 3) {
                showError('username', 'Username must be at least 3 characters');
                hasErrors = true;
            }
            
            // Password validation
            if (!password) {
                showError('password', 'Password is required');
                hasErrors = true;
            } else if (password.length < 6) {
                showError('password', 'Password must be at least 6 characters');
                hasErrors = true;
            }
            
            if (hasErrors) {
                e.preventDefault();
            }
        });
    }
    
    // Register form validation
    const registerForm = document.querySelector('#register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', function(e) {
            const username = document.querySelector('#username').value.trim();
            const password = document.querySelector('#password').value.trim();
            
            // Clear previous error messages
            clearErrorMessages();
            
            let hasErrors = false;
            
            // Username validation
            if (!username) {
                showError('username', 'Username is required');
                hasErrors = true;
            } else if (username.length < 3) {
                showError('username', 'Username must be at least 3 characters');
                hasErrors = true;
            } else if (username.length > 20) {
                showError('username', 'Username must be less than 20 characters');
                hasErrors = true;
            } else if (!/^[a-zA-Z0-9_]+$/.test(username)) {
                showError('username', 'Username can only contain letters, numbers, and underscores');
                hasErrors = true;
            }
            
            // Password validation
            if (!password) {
                showError('password', 'Password is required');
                hasErrors = true;
            } else if (password.length < 6) {
                showError('password', 'Password must be at least 6 characters');
                hasErrors = true;
            } else if (password.length > 128) {
                showError('password', 'Password must be less than 128 characters');
                hasErrors = true;
            }
            
            if (hasErrors) {
                e.preventDefault();
            }
        });
    }
    
    // Real-time validation feedback
    const usernameField = document.querySelector('#username');
    const passwordField = document.querySelector('#password');
    
    if (usernameField) {
        usernameField.addEventListener('blur', function() {
            const username = this.value.trim();
            if (username && username.length < 3) {
                showError('username', 'Username must be at least 3 characters');
            } else if (username && !/^[a-zA-Z0-9_]+$/.test(username)) {
                showError('username', 'Username can only contain letters, numbers, and underscores');
            } else {
                clearError('username');
            }
        });
    }
    
    if (passwordField) {
        passwordField.addEventListener('blur', function() {
            const password = this.value.trim();
            if (password && password.length < 6) {
                showError('password', 'Password must be at least 6 characters');
            } else {
                clearError('password');
            }
        });
    }
    
    function showError(fieldId, message) {
        const field = document.querySelector('#' + fieldId);
        const errorDiv = document.createElement('div');
        errorDiv.className = 'text-danger small mt-1';
        errorDiv.id = fieldId + '-error';
        errorDiv.textContent = message;
        
        // Remove existing error
        clearError(fieldId);
        
        // Add new error
        field.parentNode.appendChild(errorDiv);
        field.classList.add('is-invalid');
    }
    
    function clearError(fieldId) {
        const field = document.querySelector('#' + fieldId);
        const errorDiv = document.querySelector('#' + fieldId + '-error');
        if (errorDiv) {
            errorDiv.remove();
        }
        if (field) {
            field.classList.remove('is-invalid');
            field.classList.add('is-valid');
        }
    }
    
    function clearErrorMessages() {
        document.querySelectorAll('.text-danger').forEach(error => error.remove());
        document.querySelectorAll('.is-invalid').forEach(field => {
            field.classList.remove('is-invalid');
        });
        document.querySelectorAll('.is-valid').forEach(field => {
            field.classList.remove('is-valid');
        });
    }
});
const BACKEND_URL = 'https://harvesttogo.is-great.org/back/login.php';

class MySQLAuthService {
    static userData = null;

    static async loginUser(email, password, rememberMe = false) {
        if (!email || !password) {
            throw new Error('Email and password are required');
        }

        const formData = new FormData();
        formData.append('email', email);
        formData.append('password', password);
        formData.append('rememberMe', rememberMe);

        try {
            const response = await fetch(BACKEND_URL, {
                method: 'POST',
                body: formData,
                credentials: 'include'
            });

            const data = await response.json();

            if (data.status === 'success') {
                const userData = data.data || data.user;
                if (!userData || typeof userData.role === 'undefined') {
                    throw new Error('Invalid user data received');
                }
                MySQLAuthService.userData = userData;
                return userData;
            } else {
                throw new Error(data.message || 'Login failed');
            }
        } catch (error) {
            throw error;
        }
    }

    static showRestrictedAccessDialog() {
        // Simple alert for restricted access (custom modal can be implemented if needed)
        alert(
            "Access Restricted\n\nThis website is only accessible to administrators.\nPlease use our mobile app to access your account."
        );
    }
}

export default MySQLAuthService;
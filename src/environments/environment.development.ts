export const environment = {
    production: false,
    apiUrl: 'http://127.0.0.1:8081',
    firebaseConfig: {
        apiKey: "AIzaSyCwDlMINGs4X5QnVL7pJUEDvWCvXang5vc",
        authDomain: "infirmerie-ukag.firebaseapp.com",
        databaseURL: "https://infirmerie-ukag-default-rtdb.firebaseio.com",
        projectId: "infirmerie-ukag",
        storageBucket: "infirmerie-ukag.firebasestorage.app",
        messagingSenderId: "819548470054",
        appId: "1:819548470054:web:491ce1e16436dc8a8e5fe7"
    },
    // Configuration alertes email (backend SMTP à brancher)
    emailAlertsEnabled: false,
    emailApiUrl: '',
    smtpHost: '',
    smtpPort: 587,
    smtpUser: '',
    smtpPassword: '',
    emailFrom: 'infirmerie@ukaguinee.org',
    emailAlertRecipients: {
        admin: '',
        logistique: '',
        medecin: ''
    }
};

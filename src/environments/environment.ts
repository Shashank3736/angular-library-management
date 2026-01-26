export const environment = {
    production: true,
    apiBaseUrl: 'http://localhost:8080/api/v1',
    auth: {
        loginEndpoint: '/auth/login',
        signupEndpoint: '/auth/signup',
        forgotPasswordEndpoint: '/auth/forgot-password',
        verifyAnswerEndpoint: '/auth/verify-answer',
        resetPasswordEndpoint: '/auth/reset-password'
    }
};

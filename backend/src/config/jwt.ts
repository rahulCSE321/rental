export const jwtConfig = {
    accessToken: {
        secret: process.env.JWT_SECRET || 'dev-secret-key-change-in-production',
        expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    },
    refreshToken: {
        secret: process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-in-production',
        expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    },
};

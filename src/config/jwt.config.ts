export const jwtConfig = () => ({
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-key',
    expiresIn: parseInt(process.env.JWT_EXPIRATION || '3600', 10),
  },
});

export const jwtConfig = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret === 'default-secret-key') {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set in production');
    }
  }

  return {
    jwt: {
      secret: secret || 'dev-only-change-me',
      expiresIn: parseInt(process.env.JWT_EXPIRATION || '3600', 10),
    },
  };
};

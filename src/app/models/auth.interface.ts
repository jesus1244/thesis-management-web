export interface Claims {
  exp: number;
  iat: number;
  auth_time?: number;
  jti?: string;
  iss: string;
  aud: string | string[];
  sub: string;
  typ?: string;
  azp?: string;
  nonce?: string;
  sid?: string;
  at_hash?: string;
  acr?: string;
  email_verified: boolean;
  preferred_username: string;
  [key: string]: any;
}

export interface AuthResponse {
  access_token: string;
  expires_in: number;
  claims?: Claims;
}

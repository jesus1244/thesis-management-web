export interface KeycloakToken {
  exp: number;               
  iat: number;                
  auth_time: number;         
  jti: string;           
  iss: string;               
  aud: string;           
  sub: string;                
  typ: string;               
  azp: string;                
  nonce?: string;             
  sid?: string;               
  at_hash?: string;           
  acr?: string;               
  email_verified: boolean;
  preferred_username: string;
  email: string;

  resource_access: {
    [service: string]: {
      roles: string[];
    };
  };
}
